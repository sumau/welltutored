"""Rules about Services with no database or HTTP in them.

Mirrors src/domain/services.ts, ways-to-learn.ts and uk-time.ts, and the order
from src/api/presenters/service-presenter.ts.
"""

from collections.abc import Iterable
from datetime import date, datetime
from enum import StrEnum
from typing import Protocol
from zoneinfo import ZoneInfo


class WayToLearn(StrEnum):
    """In the site's order."""

    ONE_TO_ONE = "one-to-one"
    PAIR = "pair"
    GROUP = "group"
    WALKING_TALKING_MOCK = "walking-talking-mock"
    WORKSHOP = "workshop"
    REVISION_COURSE = "revision-course"


class Intake(StrEnum):
    ACCEPTING = "accepting"
    LIMITED = "limited"
    FULL = "full"


class PriceUnit(StrEnum):
    PER_LESSON = "per-lesson"
    TOTAL = "total"


class ServiceLike(Protocol):
    """Anything with these attributes, so the rules don't depend on the table."""

    id: int | None
    way: WayToLearn
    starts_at: date | None
    ends_at: date | None


def uk_today() -> date:
    return datetime.now(ZoneInfo("Europe/London")).date()


def has_ended(starts_at: date | None, ends_at: date | None, today: date) -> bool:
    """Whether its last day is before today. An undated Service never ends."""
    last_day = ends_at or starts_at
    return last_day is not None and last_day < today


def in_service_order[S: ServiceLike](services: Iterable[S]) -> list[S]:
    """Undated Services first, by way to learn, then dated ones by start."""
    ways = list(WayToLearn)

    def key(service: S) -> tuple[date, int, int]:
        if service.starts_at is None:
            return (date.min, ways.index(service.way), service.id or 0)
        return (service.starts_at, 0, service.id or 0)

    return sorted(services, key=key)
