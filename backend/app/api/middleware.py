"""Rules for every request, whichever route it is for. Mirrors src/app.ts.

Middleware wraps the routes in layers: a request passes through each one on its way
in, and the response passes back out through them. main.py sets the order.
"""

import logging

from fastapi import HTTPException, Request, Response
from fastapi.responses import JSONResponse
from starlette.datastructures import Headers
from starlette.middleware.base import RequestResponseEndpoint
from starlette.middleware.cors import CORSMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.request_origin import is_trusted_origin
from app.core.logs import raw_path

logger = logging.getLogger(__name__)

MAX_BODY_BYTES = 100 * 1024
BODY_TOO_LARGE = "Request body is too large."


class TrustedOriginsOnly(CORSMiddleware):
    """403 when the browser says another site sent the request. Starlette's own class
    would run the route and only stop the other site from reading the answer, which is
    too late for an Enquiry. For our own sites, it adds the headers a browser wants."""

    def __init__(self, app: ASGIApp) -> None:
        super().__init__(app, allow_methods=["*"], allow_headers=["*"], allow_credentials=True)

    def is_allowed_origin(self, origin: str) -> bool:
        return is_trusted_origin(origin)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            origin = Headers(scope=scope).get("origin")
            if origin and not is_trusted_origin(origin):
                logger.warning("Refused a request from another site: %s", origin)
                refusal = JSONResponse({"error": "Access denied."}, status_code=403)
                return await refusal(scope, receive, send)
        await super().__call__(scope, receive, send)


async def json_for_unexpected_errors(
    request: Request, call_next: RequestResponseEndpoint
) -> Response:
    """A 500 that says nothing about the cause, which goes in the logs instead."""
    try:
        return await call_next(request)
    except Exception:
        logger.exception("Unexpected error in %s %s", request.method, raw_path(request))
        return JSONResponse({"error": "Internal server error."}, status_code=500)


class BodySizeLimit:
    """413 for a body over 100 KB. FastAPI's own `max_body_size` answers in plain text,
    not the `{"error": ...}` that the frontend expects."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        declared = Headers(scope=scope).get("content-length", "")
        if declared.isdecimal() and int(declared) > MAX_BODY_BYTES:
            refusal = JSONResponse({"error": BODY_TOO_LARGE}, status_code=413)
            return await refusal(scope, receive, send)

        # A body can also arrive in pieces with no declared size, so count them.
        received = 0

        async def counted_receive() -> Message:
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > MAX_BODY_BYTES:
                raise HTTPException(413, BODY_TOO_LARGE)
            return message

        await self.app(scope, counted_receive, send)
