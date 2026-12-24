"""What the server writes to its logs. Mirrors src/core/logger.ts, and the request log
in src/app.ts."""

import json
import logging
import sys
import time
from contextvars import ContextVar
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import Request, Response
from starlette.middleware.base import RequestResponseEndpoint

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# A ContextVar has a separate value for each request, even when several run at once.
request_id: ContextVar[str | None] = ContextVar("request_id", default=None)


async def log_request(request: Request, call_next: RequestResponseEndpoint) -> Response:
    """One line for each request. Everything logged while answering it has its id."""
    request_id.set(uuid4().hex)
    started = time.perf_counter()
    response = await call_next(request)
    fields = {
        "method": request.method,
        "path": raw_path(request),
        "status": response.status_code,
        "durationMs": round((time.perf_counter() - started) * 1000),
    }
    logger.info(
        "%(method)s %(path)s %(status)s in %(durationMs)s ms", fields, extra={"fields": fields}
    )
    return response


def raw_path(request: Request) -> str:
    """The path as it was sent, without the query, which could hold something private."""
    path: bytes = request.scope["raw_path"]
    return path.decode("latin-1")


class JsonFormatter(logging.Formatter):
    """One JSON object a line, so Fly's logs can be searched by field."""

    def format(self, record: logging.LogRecord) -> str:
        line = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname.lower(),
            "logger": record.name,
            "message": record.getMessage(),
            "requestId": request_id.get(),
            **getattr(record, "fields", {}),
        }
        if record.exc_info:
            line["error"] = self.formatException(record.exc_info)
        return json.dumps(line)


def configure_logging() -> None:
    """JSON on a server, and plain text in a terminal, where a person is reading."""
    handler = logging.StreamHandler()
    if not sys.stderr.isatty():
        handler.setFormatter(JsonFormatter())
    logging.basicConfig(level=get_settings().log_level.upper(), handlers=[handler], force=True)
    # Uvicorn's own request log includes the query. log_request replaces it.
    logging.getLogger("uvicorn.access").disabled = True
    # The Clerk SDK's HTTP client logs every address it asks, user ids included.
    logging.getLogger("httpx").setLevel(logging.WARNING)
