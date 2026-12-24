"""Refuses changes sent from another website. Mirrors src/api/middleware/request-origin.ts.

A browser attaches the session cookie to a request whichever site sent it, so a
valid session doesn't prove the person meant to make the change. The browser also
says which site sent it, and a page can't forge that.
"""

import re
from urllib.parse import urlsplit

from fastapi import HTTPException, Request

from app.core.config import get_settings

DEFAULT_PORTS = {"http": ":80", "https": ":443"}


def normalise_origin(value: str) -> str | None:
    """`https://example.test` in one standard spelling, or None if it is anything
    more than an origin. A bare domain is read as https."""
    value = value.strip().lower()
    if value in ("", "null"):  # browsers send "null" for a page with no origin
        return None
    try:
        url = urlsplit(value if "://" in value else f"https://{value}")
    except ValueError:
        return None
    if url.scheme not in DEFAULT_PORTS or not url.netloc or "@" in url.netloc:
        return None
    if url.path not in ("", "/") or url.query or url.fragment:
        return None
    return f"{url.scheme}://{url.netloc.removesuffix(DEFAULT_PORTS[url.scheme])}"


def is_trusted_origin(value: str) -> bool:
    settings = get_settings()
    listed = re.split(r"[,\s]+", f"{settings.trusted_origins},{settings.cors_origins}")
    origin = normalise_origin(value)
    return origin is not None and origin in {normalise_origin(item) for item in listed}


def referer_origin(referer: str) -> str:
    """The origin of a full address: `https://example.test/page` without the page."""
    try:
        url = urlsplit(referer)
    except ValueError:
        return ""
    return f"{url.scheme}://{url.netloc}"


def require_trusted_origin(request: Request) -> None:
    """403 for a change from another site. A request with none of these headers
    didn't come from a browser, so there is no cookie to misuse, and it passes."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return

    origins = []
    if origin := request.headers.get("origin"):
        origins.append(origin)
    if referer := request.headers.get("referer"):
        origins.append(referer_origin(referer))

    cross_site = request.headers.get("sec-fetch-site", "").lower() == "cross-site"
    all_trusted = all(is_trusted_origin(origin) for origin in origins)
    all_the_same = len({normalise_origin(origin) for origin in origins}) <= 1
    if cross_site or not all_trusted or not all_the_same:
        raise HTTPException(403, "Access denied.")
