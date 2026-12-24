"""Ports the has-ended and Intake tests in services.test.ts, and covers the list order."""

from dataclasses import dataclass
from datetime import date

from app.domain.services import Intake, WayToLearn, has_ended, in_service_order, tutor_intake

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


@dataclass
class Offer:
    intake: Intake
    starts_at: date | None = None


def test_a_tutors_intake_is_the_most_open_among_their_services() -> None:
    full, limited, accepting = Offer(Intake.FULL), Offer(Intake.LIMITED), Offer(Intake.ACCEPTING)
    assert tutor_intake([full, limited, accepting], TODAY) == Intake.ACCEPTING
    assert tutor_intake([full, limited], TODAY) == Intake.LIMITED
    assert tutor_intake([full], TODAY) == Intake.FULL
    assert tutor_intake([], TODAY) == Intake.FULL


def test_a_dated_service_counts_towards_intake_until_the_day_it_starts() -> None:
    tomorrow = Offer(Intake.ACCEPTING, date(2026, 7, 15))
    today = Offer(Intake.ACCEPTING, TODAY)
    under_way = Offer(Intake.ACCEPTING, date(2026, 7, 1))
    assert tutor_intake([tomorrow], TODAY) == Intake.ACCEPTING
    assert tutor_intake([today], TODAY) == Intake.FULL
    assert tutor_intake([under_way, Offer(Intake.LIMITED)], TODAY) == Intake.LIMITED
