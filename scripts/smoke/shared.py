"""What the smokes share: their settings, their timeouts, and requests to the site."""

import asyncio
import json
import os
import re
import sys
import time
from collections.abc import AsyncIterator, Coroutine, Iterable
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from http.cookiejar import CookieJar, DefaultCookiePolicy
from urllib.parse import quote

import httpx

# The accepted range and the default of each timeout, in milliseconds.
TIMEOUT_MIN_MS, TIMEOUT_MAX_MS, TIMEOUT_DEFAULT_MS = 100, 60_000, 15_000
TOTAL_TIMEOUT_MIN_MS, TOTAL_TIMEOUT_MAX_MS, TOTAL_TIMEOUT_DEFAULT_MS = 1_000, 300_000, 60_000

# How a response's body may be compressed: what httpx can undo with no more packages.
ENCODINGS = ("gzip", "deflate")

type JsonRecord = dict[str, object]


class SmokeCheckError(Exception):
    """The site, or the smoke's own settings, failed a check."""


# ---- Settings ----


def resolve_base_url() -> httpx.URL:
    configured = os.environ.get("SMOKE_BASE_URL", "").strip()
    if not configured:
        raise SmokeCheckError(
            "SMOKE_BASE_URL must name the target of this check. There is no default: "
            "the Deployment's origin is committed in fly.toml, and a smoke check that "
            "infers its own target is one that can report on a site nobody asked about."
        )
    return parse_http_url(configured, "SMOKE_BASE_URL")


def parse_http_url(value: str, source: str) -> httpx.URL:
    """The URL in `value`. `source` is the variable it came from."""
    not_absolute = f'{source} must be an absolute HTTP(S) URL; received "{value}".'
    try:
        url = httpx.URL(value)
    except httpx.InvalidURL as error:
        raise SmokeCheckError(not_absolute) from error
    if url.scheme and url.scheme not in ("http", "https"):
        raise SmokeCheckError(f'{source} must use http or https; received "{url.scheme}:".')
    # httpx escapes a space in the host, and accepts any port.
    if not url.scheme or not url.host or "%" in url.host or (url.port or 0) > 65535:
        raise SmokeCheckError(not_absolute)
    return url


def is_bare_origin(url: httpx.URL) -> bool:
    return not (url.path.strip("/") or url.query or url.fragment)


def origin(url: httpx.URL) -> str:
    return f"{url.scheme}://{url.netloc.decode('ascii')}"


def tutor_path(slug: str) -> str:
    """The profile's page. The same characters stay unquoted as in the web app's own links."""
    return f"/tutors/{quote(slug, safe="!*'()")}"


def resolve_timeout_ms() -> int:
    """The limit on each request or browser wait."""
    return _parse_milliseconds(
        "SMOKE_TIMEOUT_MS",
        os.environ.get("SMOKE_TIMEOUT_MS", str(TIMEOUT_DEFAULT_MS)),
        TIMEOUT_MIN_MS,
        TIMEOUT_MAX_MS,
    )


def resolve_total_timeout_ms() -> int:
    """The limit on the whole check."""
    return _parse_milliseconds(
        "SMOKE_TOTAL_TIMEOUT_MS",
        os.environ.get("SMOKE_TOTAL_TIMEOUT_MS", str(TOTAL_TIMEOUT_DEFAULT_MS)),
        TOTAL_TIMEOUT_MIN_MS,
        TOTAL_TIMEOUT_MAX_MS,
    )


def _parse_milliseconds(name: str, value: str, minimum: int, maximum: int) -> int:
    if not re.fullmatch("[0-9]+", value) or not minimum <= int(value) <= maximum:
        raise SmokeCheckError(
            f"{name} must be an integer number of milliseconds between "
            f'{minimum} and {maximum}; received "{value}".'
        )
    return int(value)


# ---- Requests ----


@dataclass
class Requester:
    """Makes the smoke's requests, within SMOKE_TIMEOUT_MS each and
    SMOKE_TOTAL_TIMEOUT_MS from when it is created."""

    client: httpx.AsyncClient
    timeout_ms: int
    total_timeout_ms: int
    started_at: float = field(default_factory=time.monotonic)

    def remaining_ms(self, path: str) -> float:
        """What is left of the total. Raises, naming `path`, once it is used up."""
        remaining = self.total_timeout_ms - (time.monotonic() - self.started_at) * 1000
        if remaining <= 0:
            raise self._total_timeout_error(path)
        return remaining

    async def request(
        self,
        base_url: httpx.URL,
        path: str,
        *,
        method: str = "GET",
        accept: str = "application/json",
        json_body: str | None = None,
        follow_redirects: bool = True,
    ) -> httpx.Response:
        """The response, body included. It must come from the origin of `base_url`."""
        remaining_ms = self.remaining_ms(path)
        headers = {"Accept": accept}
        if json_body is not None:
            headers["Content-Type"] = "application/json"
        try:
            # httpx's own timeouts restart with each connect or read, so a response that
            # trickles out would never reach them. This one covers it all.
            async with asyncio.timeout(min(self.timeout_ms, remaining_ms) / 1000):
                response = await self.client.request(
                    method,
                    base_url.join(path),
                    headers=headers,
                    content=json_body,
                    follow_redirects=follow_redirects,
                )
        except TimeoutError as error:
            if remaining_ms <= self.timeout_ms:
                raise self._total_timeout_error(path) from error
            raise SmokeCheckError(
                f"{path}: request failed: timed out after {self.timeout_ms}ms"
            ) from error
        # Not only httpx's errors: a redirect to an impossible port raises another kind.
        except Exception as error:
            reason = str(error) or type(error).__name__  # some have no message
            raise SmokeCheckError(f"{path}: request failed: {reason}") from error

        if origin(response.url) != origin(base_url):
            raise SmokeCheckError(
                f'{path}: response redirected from configured origin "{origin(base_url)}" '
                f'to final origin "{origin(response.url)}".'
            )
        _require_readable(response, path)
        return response

    def _total_timeout_error(self, path: str) -> SmokeCheckError:
        return SmokeCheckError(
            f"{path}: overall smoke check timed out after {self.total_timeout_ms}ms. "
            "Increase SMOKE_TOTAL_TIMEOUT_MS only if this target is expected to be slow, "
            "or fix the slow or unavailable check."
        )


@asynccontextmanager
async def open_requester(timeout_ms: int, total_timeout_ms: int) -> AsyncIterator[Requester]:
    """A Requester whose client does only what a request asks for."""
    async with httpx.AsyncClient(
        timeout=None,  # the Requester's own
        trust_env=False,  # no proxy or certificates from the environment
        # No cookies: one page's could change what the next request gets.
        cookies=CookieJar(DefaultCookiePolicy(allowed_domains=[])),
        headers={"User-Agent": "welltutored-smoke", "Accept-Encoding": ", ".join(ENCODINGS)},
        event_hooks={"request": [_refuse_credentials]},
    ) as client:
        yield Requester(client, timeout_ms, total_timeout_ms)


async def _refuse_credentials(request: httpx.Request) -> None:
    """Runs for each redirect too. A browser refuses these, so httpx mustn't sign in."""
    if request.url.userinfo:
        raise ValueError("the URL includes credentials")


def _require_readable(response: httpx.Response, path: str) -> None:
    """httpx passes on a body it can't decode as it is, where a browser shows an error."""
    for name in response.headers.get_list("content-encoding", split_commas=True):
        if name.lower() not in (*ENCODINGS, "identity", ""):
            raise SmokeCheckError(f'{path}: request failed: unsupported content encoding "{name}".')


# ---- Checks on a response ----


def body_text(response: httpx.Response) -> str:
    """The body as UTF-8, whatever charset the response names."""
    return response.content.decode("utf-8-sig", errors="replace")


def content_type(response: httpx.Response) -> str:
    return str(response.headers.get("content-type", ""))


def expect_status(response: httpx.Response, expected: int, label: str) -> None:
    if response.status_code != expected:
        preview = re.sub(r"\s+", " ", body_text(response))[:180]
        raise SmokeCheckError(
            f"{label}: expected HTTP {expected}, received {response.status_code}."
            + (f" Body: {preview}" if preview else "")
        )


def parse_json(response: httpx.Response, label: str) -> object:
    if "application/json" not in content_type(response).lower():
        raise SmokeCheckError(
            f'{label}: expected JSON content, received "{content_type(response) or "none"}".'
        )
    try:
        return json.loads(body_text(response), parse_constant=_reject_constant)
    except ValueError as error:
        raise SmokeCheckError(f"{label}: response was not valid JSON.") from error


def _reject_constant(name: str) -> None:
    """Python reads NaN and Infinity, which aren't JSON and which a browser rejects."""
    raise ValueError(f"{name} is not JSON")


def require_record(value: object, label: str) -> JsonRecord:
    if not isinstance(value, dict):
        raise SmokeCheckError(f"{label}: expected a JSON object.")
    return value


def require_non_empty_string(value: object, field: str, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise SmokeCheckError(f'{label}: expected a non-empty "{field}" string.')
    return value


def is_integer(value: object) -> bool:
    """Whether a browser would call it one: 1.0 is, and true, an int in Python, isn't."""
    if isinstance(value, float):
        return value.is_integer()
    return isinstance(value, int) and not isinstance(value, bool)


def require_integer(value: object, field: str, label: str) -> int:
    if not isinstance(value, int | float) or not is_integer(value):
        raise SmokeCheckError(f'{label}: expected an integer "{field}".')
    return int(value)


def require_array(value: object, field: str, label: str) -> list[object]:
    if not isinstance(value, list):
        raise SmokeCheckError(f'{label}: expected an array "{field}".')
    return value


# ---- The result ----


def report_passed(
    name: str, base_url: httpx.URL, passed: Iterable[str], skipped: Iterable[str] = ()
) -> None:
    print(f"{name} smoke check passed for {origin(base_url)}")
    for check in passed:
        print(f"  ✓ {check}")
    for check in skipped:
        print(f"  - {check}")


def run(name: str, check: Coroutine[None, None, None]) -> int:
    """Runs an HTTP smoke, prints why it failed if it did, and returns its exit code."""
    try:
        asyncio.run(check)
    except SmokeCheckError as error:
        print(f"{name} smoke check failed: {error}", file=sys.stderr)
        return 1
    return 0
