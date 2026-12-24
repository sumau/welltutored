"""Sends visitors to the site's one address. Mirrors src/api/middleware/public-origin.ts."""

from urllib.parse import urlsplit

from fastapi import Request, Response
from fastapi.responses import RedirectResponse
from starlette.middleware.base import RequestResponseEndpoint

from app.api.request_origin import is_trusted_origin, normalise_origin
from app.core.config import get_settings
from app.core.logs import raw_path

# Fly's health checks ask the machine directly, not by the site's name.
HEALTH_CHECK_PATH = "/api/healthz"


def get_public_origin() -> str | None:
    """PUBLIC_ORIGIN, or None when it is unset, as it is locally. Raises if it is
    unusable, which main.py checks before the server starts."""
    configured = get_settings().public_origin.strip()
    if not configured:
        return None
    origin = normalise_origin(configured)
    if origin is None:
        raise ValueError(
            "PUBLIC_ORIGIN must be a bare origin such as https://example.test; "
            f'received "{configured}".'
        )
    if not is_trusted_origin(origin):
        raise ValueError(
            f'PUBLIC_ORIGIN "{origin}" is not listed in TRUSTED_ORIGINS, '
            "so every enquiry sent from it would be rejected."
        )
    return origin


async def redirect_to_public_origin(
    request: Request, call_next: RequestResponseEndpoint
) -> Response:
    """301 from any other hostname, such as www, to the same page on the Public Origin."""
    public_origin = get_public_origin()
    if public_origin is None or request.scope["path"] == HEALTH_CHECK_PATH:
        return await call_next(request)

    # Fly handles https before the request gets here, so only the host can differ.
    scheme = urlsplit(public_origin).scheme
    if normalise_origin(f"{scheme}://{request.headers.get('host', '')}") == public_origin:
        return await call_next(request)

    query = request.scope["query_string"].decode("latin-1")
    address = f"{public_origin}{raw_path(request)}" + (f"?{query}" if query else "")
    return RedirectResponse(address, status_code=301)
