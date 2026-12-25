"""The Hostname Smoke: every other hostname redirects to the Public Origin, and Clerk
answers on its own.

Run it from the root: `uv run python -m scripts.smoke.hostnames`. It needs live DNS and
certificates, so it runs only in the Prod Smoke. docs/smoke-checks.md lists its settings
and what it checks.
"""

import os
import re
import sys

import httpx

from scripts.smoke.http import (
    Requester,
    expect_status,
    open_requester,
    parse_json,
    report_passed,
    require_record,
    run,
)
from scripts.smoke.settings import (
    SmokeCheckError,
    is_bare_origin,
    origin,
    parse_http_url,
    resolve_base_url,
    resolve_timeout_ms,
    resolve_total_timeout_ms,
)

# A page path with a query, so a redirect that drops either is caught.
REDIRECT_PROBE_PATH = "/enquire?smoke=redirect"


def resolve_redirect_sources(base_url: httpx.URL) -> list[httpx.URL]:
    """The origins that must permanently redirect to the target: every other hostname the
    Deployment answers on. Required, and checked before any request is made, like the
    target itself."""
    name = "SMOKE_REDIRECT_FROM"
    configured = [value for value in re.split(r"[,\s]+", os.environ.get(name, "")) if value]
    if not configured:
        raise SmokeCheckError(
            f"{name} must list the origins that redirect to the Public Origin, "
            "such as https://www.welltutored.co.uk."
        )
    sources = []
    for value in configured:
        source = parse_http_url(value, name)
        if not is_bare_origin(source):
            raise SmokeCheckError(f'{name} must list bare origins; received "{value}".')
        if origin(source) == origin(base_url):
            raise SmokeCheckError(f'{name} lists the target "{origin(base_url)}" itself.')
        sources.append(source)
    return sources


def resolve_clerk_frontend_api() -> httpx.URL:
    """The origin of the Deployment's Clerk production instance. Required, because
    Workspace sign-in is part of a usable Deployment."""
    name = "SMOKE_CLERK_FRONTEND_API"
    configured = os.environ.get(name, "").strip()
    if not configured:
        raise SmokeCheckError(
            f"{name} must name the Clerk production instance's Frontend API, "
            "such as https://clerk.welltutored.co.uk."
        )
    frontend_api = parse_http_url(configured, name)
    if not is_bare_origin(frontend_api):
        raise SmokeCheckError(f'{name} must be a bare origin; received "{configured}".')
    return frontend_api


async def check_redirect(requester: Requester, source: httpx.URL, target: httpx.URL) -> str:
    label = f"{origin(source)} redirects to {origin(target)}"
    # Not followed, so the response checked is the redirect, not wherever it leads.
    response = await requester.request(
        source, REDIRECT_PROBE_PATH, accept="text/html", follow_redirects=False
    )
    expect_status(response, 301, label)
    expected = str(target.join(REDIRECT_PROBE_PATH))
    location = response.headers.get("location")
    if location != expected:
        received = "none" if location is None else location
        raise SmokeCheckError(f'{label}: expected Location "{expected}", received "{received}".')
    return label


async def check_clerk_frontend_api(requester: Requester, frontend_api: httpx.URL) -> str:
    """Requested from Clerk directly, so a failure here is the instance, or its
    clerk.<domain> CNAME and certificate, not the Deployment. The environment type catches
    a development key shipped by mistake: it would still answer."""
    path = "/v1/environment"
    label = str(frontend_api.join(path))
    response = await requester.request(frontend_api, path)
    expect_status(response, 200, label)
    environment = require_record(parse_json(response, label), label)
    auth_config = require_record(environment.get("auth_config"), f"{label} auth_config")
    display_config = require_record(environment.get("display_config"), f"{label} display_config")
    if auth_config.get("object") != "auth_config":
        raise SmokeCheckError(f"{label}: unexpected auth_config object.")
    environment_type = display_config.get("instance_environment_type")
    if environment_type != "production":
        received = "none" if environment_type is None else environment_type
        raise SmokeCheckError(f'{label}: expected a production instance, received "{received}".')
    return label


async def check_hostnames() -> None:
    base_url = resolve_base_url()
    redirect_sources = resolve_redirect_sources(base_url)
    clerk_frontend_api = resolve_clerk_frontend_api()
    timeout_ms = resolve_timeout_ms()
    total_timeout_ms = resolve_total_timeout_ms()

    async with open_requester(timeout_ms, total_timeout_ms) as requester:
        passed = [await check_clerk_frontend_api(requester, clerk_frontend_api)]
        for source in redirect_sources:
            passed.append(await check_redirect(requester, source, base_url))
        requester.remaining_ms("hostname smoke check completion")

    report_passed("Hostname", base_url, passed)


def main() -> int:
    return run("Hostname", check_hostnames())


if __name__ == "__main__":
    sys.exit(main())
