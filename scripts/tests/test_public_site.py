import gzip
import time
import zlib
from collections.abc import Callable

import pytest

from scripts.smoke.settings import (
    TIMEOUT_MAX_MS,
    TIMEOUT_MIN_MS,
    TOTAL_TIMEOUT_MAX_MS,
    TOTAL_TIMEOUT_MIN_MS,
)
from scripts.tests.local_site import Exchange, LocalSite, Respond, SmokeResult, run_smoke

TUTOR = {
    "id": 1,
    "slug": "ada lovelace",
    "name": "Ada Lovelace",
    "subjects": ["Maths"],
    "resources": [],
}
RESOURCE = {
    "id": 2,
    "slug": "learning & mathematics",
    "title": "Learning Mathematics",
    "tutorSlug": TUTOR["slug"],
    "tutorName": TUTOR["name"],
    "type": "guide",
    "readMinutes": 5,
    "excerpt": "A short guide.",
    "publishedAt": "2026-01-01",
}
CATALOGUE = {"items": [RESOURCE], "page": 1, "pageSize": 20, "total": 1, "hasMore": False}
OK = {"status": "ok"}


def answer(body: object, status: int = 200) -> Respond:
    return lambda exchange: exchange.send_json(body, status)


def answer_text(body: str, content_type: str = "text/html") -> Respond:
    return lambda exchange: exchange.send(body.encode(), content_type)


HEALTHY: dict[str, Respond] = {
    "/api/healthz": answer(OK),
    "/api/tutors": answer([TUTOR | {"resources": [RESOURCE]}]),
    "/api/resources": answer(CATALOGUE),
    "/": Exchange.send_page,
    "/enquire": Exchange.send_page,
    "/tutors/ada%20lovelace": Exchange.send_page,
    "/api/enquiries": answer({"error": "Invalid enquiry."}, 400),
}

type StartPublicSite = Callable[..., LocalSite]


@pytest.fixture
def start_public_site(start_site: Callable[[Respond], LocalSite]) -> StartPublicSite:
    """Starts a healthy site, apart from the paths given."""

    def start(changes: dict[str, Respond] | None = None) -> LocalSite:
        answers = HEALTHY | (changes or {})
        return start_site(
            lambda exchange: answers.get(exchange.path, answer({"error": "Not found."}, 404))(
                exchange
            )
        )

    return start


def check(url: str, *arguments: str, **settings: str) -> SmokeResult:
    defaults = {
        "SMOKE_BASE_URL": url,
        "SMOKE_TIMEOUT_MS": "2000",
        "SMOKE_TOTAL_TIMEOUT_MS": "60000",
    }
    return run_smoke("public_site", *arguments, **defaults | settings)


# ---- Settings ----


def test_a_malformed_target_fails() -> None:
    result = check("not-a-url")

    assert result.exit_code == 1
    assert 'SMOKE_BASE_URL must be an absolute HTTP(S) URL; received "not-a-url".' in result.output


@pytest.mark.parametrize("arguments", [(), ("--allow-empty",)])
def test_requires_a_target_with_or_without_the_waiver(arguments: tuple[str, ...]) -> None:
    result = check("", *arguments)

    assert result.exit_code == 1
    assert "SMOKE_BASE_URL must name the target of this check. There is no default" in result.output


@pytest.mark.parametrize(
    ("name", "minimum", "maximum", "value"),
    [
        *(
            ("SMOKE_TIMEOUT_MS", TIMEOUT_MIN_MS, TIMEOUT_MAX_MS, value)
            for value in ("", "not-a-number", "0", "-1", "100.5", "60001", "Infinity", "NaN")
        ),
        *(
            ("SMOKE_TOTAL_TIMEOUT_MS", TOTAL_TIMEOUT_MIN_MS, TOTAL_TIMEOUT_MAX_MS, value)
            for value in ("", "not-a-number", "999", "1000.5", "300001", "Infinity", "NaN")
        ),
    ],
)
def test_an_invalid_timeout_fails_before_any_request(
    start_public_site: StartPublicSite, name: str, minimum: int, maximum: int, value: str
) -> None:
    site = start_public_site()

    result = check(site.url, **{name: value})

    assert result.exit_code == 1
    assert (
        f"{name} must be an integer number of milliseconds between {minimum} and {maximum}; "
        f'received "{value}".'
    ) in result.output
    assert site.requests == []


@pytest.mark.parametrize("timeout_ms", [TIMEOUT_MIN_MS, TIMEOUT_MAX_MS])
def test_accepts_the_shortest_and_longest_timeout(
    start_public_site: StartPublicSite, timeout_ms: int
) -> None:
    result = check(start_public_site().url, SMOKE_TIMEOUT_MS=str(timeout_ms))

    assert result.exit_code == 0, result.output


def test_ignores_a_proxy_in_the_environment(start_public_site: StartPublicSite) -> None:
    result = check(start_public_site().url, http_proxy="http://127.0.0.1:9")

    assert result.exit_code == 0, result.output


# ---- A site that works ----


def test_a_healthy_site_passes(start_public_site: StartPublicSite) -> None:
    site = start_public_site()

    result = check(site.url)

    assert result.exit_code == 0, result.output
    assert f"Public site smoke check passed for {site.url}" in result.output
    assert result.passed == [
        "/api/healthz",
        "/api/tutors",
        "/api/resources",
        "/",
        "/enquire",
        "/tutors/ada%20lovelace",
        "POST /api/enquiries (invalid payload)",
        "/api/healthz after invalid enquiry",
    ]
    assert result.skipped == []
    assert site.requests == [
        "GET /api/healthz",
        "GET /api/tutors",
        "GET /api/resources",
        "GET /",
        "GET /enquire",
        "GET /tutors/ada%20lovelace",
        "POST /api/enquiries",
        "GET /api/healthz",
    ]
    # The live site must refuse it, so it has to stay empty.
    assert site.bodies[site.requests.index("POST /api/enquiries")] == b"{}"


def test_a_site_without_resources_passes(start_public_site: StartPublicSite) -> None:
    site = start_public_site({"/api/tutors": answer([TUTOR]), "/api/resources": answer([])})

    result = check(site.url)

    assert result.exit_code == 0, result.output
    assert result.skipped == []


def test_reads_json_as_utf_8(start_public_site: StartPublicSite) -> None:
    site = start_public_site(
        {
            "/api/healthz": answer_text('\ufeff{"status": "ok"}', "application/json"),
            "/api/tutors": answer_text(
                '[{"id": 1.0, "slug": "zoë", "name": "Zoë", "subjects": ["Art"], "resources": []}]',
                "Application/JSON; charset=latin-1",
            ),
            "/tutors/zo%C3%AB": Exchange.send_page,
        }
    )

    result = check(site.url)

    assert result.exit_code == 0, result.output


# ---- An empty site ----

EMPTY = {"/api/tutors": answer([]), "/api/resources": answer([])}


def test_an_empty_site_fails_without_the_waiver(start_public_site: StartPublicSite) -> None:
    result = check(start_public_site(EMPTY).url)

    assert result.exit_code == 1
    assert "/api/tutors: expected at least one published tutor." in result.output


def test_the_waiver_skips_only_what_an_empty_site_cannot_meet(
    start_public_site: StartPublicSite,
) -> None:
    site = start_public_site(EMPTY)

    result = check(site.url, "--allow-empty")

    assert result.exit_code == 0, result.output
    assert result.skipped == [
        "/api/tutors has a published Tutor (deployment is empty)",
        "/tutors/:slug (no published Tutor to address)",
    ]
    # The rest still runs. The public pages are what catch a broken Deployment.
    assert site.requests == [
        "GET /api/healthz",
        "GET /api/tutors",
        "GET /api/resources",
        "GET /",
        "GET /enquire",
        "POST /api/enquiries",
        "GET /api/healthz",
    ]


def test_the_waiver_skips_nothing_once_there_is_a_tutor(
    start_public_site: StartPublicSite,
) -> None:
    site = start_public_site()

    result = check(site.url, "--allow-empty")

    assert result.exit_code == 0, result.output
    assert result.skipped == []
    assert "GET /tutors/ada%20lovelace" in site.requests


# ---- Requests that fail ----


def slow(exchange: Exchange) -> None:
    time.sleep(0.8)
    exchange.send_json(OK)


def stall(exchange: Exchange) -> None:
    exchange.wfile.write(
        b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 15\r\n\r\n{"
    )
    time.sleep(0.8)


def trickle(exchange: Exchange) -> None:
    """Never quiet for long, so a timeout on each read wouldn't end it."""
    body = b'{"status":"ok"}'
    exchange.wfile.write(
        b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 15\r\n\r\n"
    )
    for byte in body:
        exchange.wfile.write(bytes([byte]))
        time.sleep(0.1)


@pytest.mark.parametrize("respond", [slow, stall, trickle])
def test_a_request_over_the_timeout_fails(
    start_public_site: StartPublicSite, respond: Respond
) -> None:
    result = check(start_public_site({"/api/healthz": respond}).url, SMOKE_TIMEOUT_MS="500")

    assert result.exit_code == 1
    assert "/api/healthz: request failed: timed out after 500ms" in result.output


def test_the_total_timeout_stops_a_series_of_slow_requests(
    start_public_site: StartPublicSite,
) -> None:
    site = start_public_site({"/api/healthz": slow, "/api/tutors": slow})

    result = check(site.url, SMOKE_TOTAL_TIMEOUT_MS="1000")

    assert result.exit_code == 1
    assert "/api/tutors: overall smoke check timed out after 1000ms." in result.output
    assert "SMOKE_TOTAL_TIMEOUT_MS" in result.output
    assert site.requests == ["GET /api/healthz", "GET /api/tutors"]


def test_a_dropped_connection_fails(start_public_site: StartPublicSite) -> None:
    def drop(exchange: Exchange) -> None:
        exchange.close_connection = True

    result = check(start_public_site({"/api/healthz": drop}).url)

    assert result.exit_code == 1
    assert "/api/healthz: request failed: " in result.output


def encoded(encoding: str, body: bytes) -> Respond:
    return lambda exchange: exchange.send(
        body, "application/json", headers={"Content-Encoding": encoding}
    )


@pytest.mark.parametrize("encoding", ["br", "zstd", "gzip, br", "unknown"])
def test_rejects_an_encoding_it_cannot_read(
    start_public_site: StartPublicSite, encoding: str
) -> None:
    """Even when the body turns out to be plain JSON, which a browser wouldn't show."""
    body = b'{"status": "ok"}'
    respond = encoded(encoding, gzip.compress(body) if "gzip" in encoding else body)

    result = check(start_public_site({"/api/healthz": respond}).url)

    assert result.exit_code == 1
    assert "/api/healthz: request failed: unsupported content encoding" in result.output


@pytest.mark.parametrize(
    ("encoding", "encode"),
    [
        ("gzip", gzip.compress),
        ("GZIP", gzip.compress),
        ("deflate", zlib.compress),
        ("identity", bytes),
    ],
)
def test_reads_a_compressed_response(
    start_public_site: StartPublicSite, encoding: str, encode: Callable[[bytes], bytes]
) -> None:
    respond = encoded(encoding, encode(b'{"status": "ok"}'))

    result = check(start_public_site({"/api/healthz": respond}).url)

    assert result.exit_code == 0, result.output


def test_rejects_a_redirect_to_another_origin(
    start_public_site: StartPublicSite, start_site: Callable[[Respond], LocalSite]
) -> None:
    destination = start_public_site()
    source = start_site(lambda exchange: exchange.redirect(destination.url + exchange.path))

    result = check(source.url)

    assert result.exit_code == 1
    assert (
        f'/api/healthz: response redirected from configured origin "{source.url}" '
        f'to final origin "{destination.url}".'
    ) in result.output


def test_keeps_no_cookies(start_public_site: StartPublicSite) -> None:
    """A page that loads only with a cookie from an earlier response is broken."""

    def set_cookie(exchange: Exchange) -> None:
        if "Cookie" in exchange.headers:
            exchange.send_json(OK)
        else:
            exchange.send(
                b"", status=302, headers={"Location": "/api/healthz", "Set-Cookie": "seen=1"}
            )

    result = check(start_public_site({"/api/healthz": set_cookie}).url)

    assert result.exit_code == 1
    assert "/api/healthz: request failed: Exceeded maximum allowed redirects." in result.output


# ---- Responses that are wrong ----


@pytest.mark.parametrize(
    ("path", "respond", "message"),
    [
        (
            "/api/healthz",
            answer({"error": "temporarily unavailable"}, 503),
            '/api/healthz: expected HTTP 200, received 503. Body: {"error": "temporarily '
            'unavailable"}',
        ),
        (
            "/api/healthz",
            answer({"status": "degraded"}),
            '/api/healthz: expected {"status":"ok"}.',
        ),
        (
            "/api/healthz",
            answer_text('{"status":', "application/json"),
            "/api/healthz: response was not valid JSON.",
        ),
        (
            "/api/healthz",
            answer_text('{"status": "ok", "load": NaN}', "application/json"),
            "/api/healthz: response was not valid JSON.",
        ),
        (
            "/api/healthz",
            answer_text('{"status": "ok"}'),
            '/api/healthz: expected JSON content, received "text/html".',
        ),
        (
            "/api/tutors",
            answer([TUTOR | {"resources": "not-an-array"}]),
            '/api/tutors[0]: expected an array "resources".',
        ),
        (
            "/api/tutors",
            answer([TUTOR | {"id": True}]),
            '/api/tutors[0]: expected an integer "id".',
        ),
        (
            "/api/tutors",
            answer([TUTOR | {"subjects": []}]),
            "/api/tutors[0]: expected at least one subject.",
        ),
        (
            "/api/resources",
            answer([RESOURCE | {"id": "not-an-integer"}]),
            '/api/resources[0]: expected an integer "id".',
        ),
        (
            "/api/resources",
            answer([RESOURCE | {"publishedAt": "20260101"}]),
            '/api/resources[0]: expected a valid "publishedAt" date.',
        ),
        (
            "/api/resources",
            answer(CATALOGUE | {"page": True}),
            "/api/resources: expected the first page.",
        ),
        (
            "/api/resources",
            answer(CATALOGUE | {"hasMore": 0}),
            '/api/resources: expected boolean "hasMore".',
        ),
        (
            "/api/resources",
            answer(CATALOGUE | {"total": 0}),
            "/api/resources: total was smaller than items.length.",
        ),
        ("/", answer({"html": False}), '/: expected HTML content, received "application/json".'),
        (
            "/",
            answer_text("<title>Another site</title>"),
            "/: response did not contain the Well Tutored document.",
        ),
        (
            "/api/enquiries",
            answer({"id": 1}, 201),
            "POST /api/enquiries (invalid payload): expected HTTP 400, received 201.",
        ),
        (
            "/api/enquiries",
            answer({}, 400),
            'POST /api/enquiries (invalid payload): expected a non-empty "error" string.',
        ),
    ],
)
def test_rejects_a_wrong_response(
    start_public_site: StartPublicSite, path: str, respond: Respond, message: str
) -> None:
    result = check(start_public_site({path: respond}).url)

    assert result.exit_code == 1
    assert f"Public site smoke check failed: {message}" in result.output


def test_rejects_a_site_that_the_invalid_enquiry_breaks(
    start_public_site: StartPublicSite,
) -> None:
    def health(exchange: Exchange) -> None:
        broken = "POST /api/enquiries" in exchange.server.requests
        exchange.send_json({"status": "down"} if broken else OK)

    result = check(start_public_site({"/api/healthz": health}).url)

    assert result.exit_code == 1
    assert '/api/healthz after invalid enquiry: expected status "ok".' in result.output
