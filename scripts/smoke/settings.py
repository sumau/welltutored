"""The settings every smoke has: the site it checks and how long it waits. Also the site's
addresses, and the error a smoke fails with."""

import os
import re
from urllib.parse import quote

import httpx

# The accepted range and the default of each timeout, in milliseconds.
TIMEOUT_MIN_MS, TIMEOUT_MAX_MS, TIMEOUT_DEFAULT_MS = 100, 60_000, 15_000
TOTAL_TIMEOUT_MIN_MS, TOTAL_TIMEOUT_MAX_MS, TOTAL_TIMEOUT_DEFAULT_MS = 1_000, 300_000, 60_000


class SmokeCheckError(Exception):
    """The site, or the smoke's own settings, failed a check."""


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
