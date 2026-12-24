"""The Health Check, which Fly asks before sending visitors to a new version.
Mirrors src/api/routes/health.ts and src/core/health-check.ts.
"""

import logging
from collections.abc import Callable

import anyio
from fastapi import APIRouter, Response

from app.api.schemas import HealthStatus
from app.core.db import ping_database

router = APIRouter()
logger = logging.getLogger(__name__)

# Above the time Neon takes to wake up, and below the 5s that fly.toml allows, so a
# slow database fails here rather than there.
DATABASE_TIMEOUT_SECONDS = 3


async def answers_in_time(ping: Callable[[], None], timeout_seconds: float) -> bool:
    try:
        with anyio.fail_after(timeout_seconds):
            # In a thread, because the query blocks. abandon_on_cancel stops waiting
            # for the thread when time runs out.
            await anyio.to_thread.run_sync(ping, abandon_on_cancel=True)
    except Exception:
        logger.exception("Health Check failed: database unavailable")
        return False
    return True


@router.get("/healthz", responses={503: {"model": HealthStatus}})
async def health_check(response: Response) -> HealthStatus:
    if await answers_in_time(ping_database, DATABASE_TIMEOUT_SECONDS):
        return HealthStatus(status="ok")
    response.status_code = 503
    return HealthStatus(status="unavailable")
