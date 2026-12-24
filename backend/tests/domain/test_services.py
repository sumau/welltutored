"""Ports the has-ended tests in services.test.ts, and covers the list order."""

from dataclasses import dataclass
from datetime import date

from app.domain.services import WayToLearn, has_ended, in_service_order

TODAY = date(2026, 7, 14)


def test_an_undated_service_never_ends() -> None:
    assert not has_ended(None, None, TODAY)


def test_a_run_is_current_through_its_end_day() -> None:
    assert not has_ended(date(2026, 7, 1), date(2026, 7, 14), TODAY)
    assert has_ended(date(2026, 7, 1), date(2026, 7, 13), TODAY)


def test_a_one_off_is_current_on_its_day_and_ends_the_day_after() -> None:
    assert not has_ended(date(2026, 7, 14), None, TODAY)
    assert has_ended(date(2026, 7, 13), None, TODAY)


@dataclass
class FakeService:
    id: int | None
    way: WayToLearn
    starts_at: date | None = None
    ends_at: date | None = None


def test_undated_services_come_first_by_way_then_dated_by_start() -> None:
    late = FakeService(1, WayToLearn.ONE_TO_ONE, date(2026, 8, 1))
    early = FakeService(2, WayToLearn.WORKSHOP, date(2026, 7, 1))
    pair = FakeService(3, WayToLearn.PAIR)
    one_to_one = FakeService(4, WayToLearn.ONE_TO_ONE)
    ordered = in_service_order([late, early, pair, one_to_one])
    assert [service.id for service in ordered] == [4, 3, 2, 1]
