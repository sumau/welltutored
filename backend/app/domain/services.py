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


# The short description is shown in full on cards.
NOTE_MAX_LENGTH = 140

# How many ended Services What's on and a Tutor's profile show.
PAST_SERVICES_SHOWN = 6


class ServiceLike(Protocol):
    """Anything with these attributes, so the rules don't depend on the table."""

    id: int | None
    way: WayToLearn
    starts_at: date | None
    ends_at: date | None


class Bookable(Protocol):
    intake: Intake
    starts_at: date | None


def uk_today() -> date:
    return datetime.now(ZoneInfo("Europe/London")).date()


def has_ended(starts_at: date | None, ends_at: date | None, today: date) -> bool:
    """Whether its last day is before today. An undated Service never ends."""
    last_day = ends_at or starts_at
    return last_day is not None and last_day < today


def service_dates_problem(starts_at: date | None, ends_at: date | None) -> str | None:
    """What's wrong with a Service's dates, or None."""
    if ends_at is None:
        return None
    if starts_at is None:
        return "Give a start date before an end date."
    if ends_at < starts_at:
        return "The end can't be before the start."
    return None


def in_service_order[S: ServiceLike](services: Iterable[S]) -> list[S]:
    """Undated Services first, by way to learn, then dated ones by start."""
    ways = list(WayToLearn)

    def key(service: S) -> tuple[date, int, int]:
        if service.starts_at is None:
            return (date.min, ways.index(service.way), service.id or 0)
        return (service.starts_at, 0, service.id or 0)

    return sorted(services, key=key)


def tutor_intake(services: Iterable[Bookable], today: date) -> Intake:
    """A Tutor's Intake: the most open among their Services that can still be
    booked, and full when there are none. A dated Service can be booked until the
    day before it starts. Never stored, because a Service starting changes it
    overnight."""
    intakes = {
        service.intake
        for service in services
        if service.starts_at is None or service.starts_at > today
    }
    most_open_first = (Intake.ACCEPTING, Intake.LIMITED)
    return next((intake for intake in most_open_first if intake in intakes), Intake.FULL)
