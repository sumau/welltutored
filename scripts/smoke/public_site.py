"""The Public Site Smoke: the site is usable.

Run it from the root: `uv run python -m scripts.smoke.public_site`. It runs against the
production image in the CI Smoke and against the Deployment in the Prod Smoke, with the
same assertions on both. docs/smoke-checks.md lists its settings and what it checks.
"""

import re
import sys
from datetime import datetime
from urllib.parse import quote

import httpx

from scripts.smoke.shared import (
    JsonRecord,
    Requester,
    SmokeCheckError,
    body_text,
    content_type,
    expect_status,
    is_integer,
    open_requester,
    parse_json,
    report_passed,
    require_array,
    require_integer,
    require_non_empty_string,
    require_record,
    resolve_base_url,
    resolve_timeout_ms,
    resolve_total_timeout_ms,
    run,
)

# Named for the condition under which passing it is correct, not for what it skips: a
# stale one in CI should read as a bug.
ALLOW_EMPTY_FLAG = "--allow-empty"

# The dates a browser's Date.parse is sure to read. datetime.fromisoformat also takes
# others, such as 20260101.
BROWSER_DATE = re.compile(
    r"\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?", re.ASCII
)
SITE_TITLE = re.compile(r"<title>Well Tutored\b[^<]*</title>", re.ASCII | re.IGNORECASE)


def expect_resource(value: object, label: str) -> None:
    resource = require_record(value, label)
    require_integer(resource.get("id"), "id", label)
    for name in ("slug", "title", "tutorSlug", "tutorName", "type"):
        require_non_empty_string(resource.get(name), name, label)
    require_integer(resource.get("readMinutes"), "readMinutes", label)
    require_non_empty_string(resource.get("excerpt"), "excerpt", label)
    published_at = require_non_empty_string(resource.get("publishedAt"), "publishedAt", label)
    if not is_date(published_at):
        raise SmokeCheckError(f'{label}: expected a valid "publishedAt" date.')


def is_date(value: str) -> bool:
    if not BROWSER_DATE.fullmatch(value):
        return False
    try:
        datetime.fromisoformat(value)
    except ValueError:
        return False
    return True


def expect_tutor(value: object, label: str) -> JsonRecord:
    tutor = require_record(value, label)
    require_integer(tutor.get("id"), "id", label)
    require_non_empty_string(tutor.get("slug"), "slug", label)
    require_non_empty_string(tutor.get("name"), "name", label)
    if not require_array(tutor.get("subjects"), "subjects", label):
        raise SmokeCheckError(f"{label}: expected at least one subject.")
    require_array(tutor.get("resources"), "resources", label)
    return tutor


async def check_json(requester: Requester, base_url: httpx.URL, path: str) -> object:
    response = await requester.request(base_url, path)
    expect_status(response, 200, path)
    return parse_json(response, path)


async def check_health(requester: Requester, base_url: httpx.URL, label: str, problem: str) -> None:
    health = require_record(await check_json(requester, base_url, "/api/healthz"), label)
    if health.get("status") != "ok":
        raise SmokeCheckError(f"{label}: {problem}")


async def check_tutors(
    requester: Requester, base_url: httpx.URL, allows_empty: bool
) -> list[JsonRecord]:
    path = "/api/tutors"
    listed = require_array(await check_json(requester, base_url, path), path, path)
    if not listed and not allows_empty:
        raise SmokeCheckError(f"{path}: expected at least one published tutor.")
    tutors = [expect_tutor(tutor, f"{path}[{index}]") for index, tutor in enumerate(listed)]
    for index, tutor in enumerate(tutors):
        label = f"{path}[{index}].resources"
        for position, resource in enumerate(require_array(tutor["resources"], label, "tutor")):
            expect_resource(resource, f"{label}[{position}]")
    return tutors


async def check_resources(requester: Requester, base_url: httpx.URL) -> None:
    """Resources are hidden from visitors (PUBLIC_RESOURCES_ENABLED in the web app), so a
    usable Deployment needs none, and their pages are not checked. Restore both when that
    switch turns on; see issue #61."""
    path = "/api/resources"
    listed = await check_json(requester, base_url, path)
    if isinstance(listed, list):
        # Tolerated for a Deployment still serving the pre-pagination list shape.
        resources = listed
    else:
        catalogue = require_record(listed, path)
        resources = require_array(catalogue.get("items"), f"{path}.items", path)
        page = catalogue.get("page")
        if not is_integer(page) or page != 1:
            raise SmokeCheckError(f"{path}: expected the first page.")
        require_integer(catalogue.get("pageSize"), "pageSize", path)
        total = require_integer(catalogue.get("total"), "total", path)
        if not isinstance(catalogue.get("hasMore"), bool):
            raise SmokeCheckError(f'{path}: expected boolean "hasMore".')
        if total < len(resources):
            raise SmokeCheckError(f"{path}: total was smaller than items.length.")
    for index, resource in enumerate(resources):
        expect_resource(resource, f"{path}[{index}]")


async def check_page(requester: Requester, base_url: httpx.URL, path: str) -> None:
    response = await requester.request(base_url, path, accept="text/html")
    expect_status(response, 200, path)
    if "text/html" not in content_type(response).lower():
        raise SmokeCheckError(
            f'{path}: expected HTML content, received "{content_type(response) or "none"}".'
        )
    if not SITE_TITLE.search(body_text(response)):
        raise SmokeCheckError(f"{path}: response did not contain the Well Tutored document.")


async def check_invalid_enquiry(requester: Requester, base_url: httpx.URL) -> str:
    """An empty enquiry is refused. It fails validation before the tutor lookup and the
    database insertion, so this never creates an Enquiry, on the live site included."""
    label = "POST /api/enquiries (invalid payload)"
    response = await requester.request(base_url, "/api/enquiries", method="POST", json_body="{}")
    expect_status(response, 400, label)
    refusal = require_record(parse_json(response, label), label)
    require_non_empty_string(refusal.get("error"), "error", label)
    return label


async def check_public_site() -> None:
    base_url = resolve_base_url()
    timeout_ms = resolve_timeout_ms()
    total_timeout_ms = resolve_total_timeout_ms()
    passed: list[str] = []
    skipped: list[str] = []

    async with open_requester(timeout_ms, total_timeout_ms) as requester:
        await check_health(requester, base_url, "/api/healthz", 'expected {"status":"ok"}.')
        passed.append("/api/healthz")

        tutors = await check_tutors(requester, base_url, ALLOW_EMPTY_FLAG in sys.argv[1:])
        if not tutors:
            skipped.append("/api/tutors has a published Tutor (deployment is empty)")
        passed.append("/api/tutors")

        await check_resources(requester, base_url)
        passed.append("/api/resources")

        pages = ["/", "/enquire"]
        if tutors:
            # The same characters stay unquoted as in the web app's own links.
            pages.append(f"/tutors/{quote(str(tutors[0]['slug']), safe="!*'()")}")
        else:
            skipped.append("/tutors/:slug (no published Tutor to address)")
        for page in pages:
            await check_page(requester, base_url, page)
            passed.append(page)

        passed.append(await check_invalid_enquiry(requester, base_url))

        label = "/api/healthz after invalid enquiry"
        await check_health(requester, base_url, label, 'expected status "ok".')
        passed.append(label)

        requester.remaining_ms("public site smoke check completion")

    report_passed("Public site", base_url, passed, skipped)


def main() -> int:
    return run("Public site", check_public_site())


if __name__ == "__main__":
    sys.exit(main())
