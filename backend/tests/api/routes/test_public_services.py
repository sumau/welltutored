"""Ports the public tests in services.integration.test.ts. Hiding Tutors who
aren't published is in test_public_tutors.py."""

from collections.abc import Callable
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.domain.services import PriceUnit, WayToLearn, uk_today
from app.domain.subjects import SUBJECTS
from app.models import Service

URL = "/api/services"


def from_now(days: int) -> date:
    return uk_today() + timedelta(days=days)


def test_upcoming_and_past_services(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada, grace = make_tutor("ada"), make_tutor("grace")
    workshop = WayToLearn.WORKSHOP
    session.add_all(
        [
            Service(tutor_id=ada, way=workshop, title="undated"),
            Service(tutor_id=ada, way=workshop, title="soon", starts_at=from_now(2)),
            Service(tutor_id=grace, way=workshop, title="today", starts_at=from_now(0)),
            Service(
                tutor_id=ada,
                way=workshop,
                title="under way",
                starts_at=from_now(-3),
                ends_at=from_now(4),
            ),
            Service(
                tutor_id=ada,
                way=workshop,
                title="ended longer",
                starts_at=from_now(-20),
                ends_at=from_now(-5),
            ),
            Service(tutor_id=grace, way=workshop, title="ended", starts_at=from_now(-1)),
        ]
    )
    session.commit()

    def titles(when: str) -> list[str]:
        return [service["title"] for service in client.get(URL, params={"when": when}).json()]

    assert titles("upcoming") == ["under way", "today", "soon"]
    assert titles("past") == ["ended", "ended longer"]


@pytest.mark.parametrize("query", ["", "?when=someday"])
def test_a_missing_or_unknown_filter_is_400(client: TestClient, query: str) -> None:
    response = client.get(f"{URL}{query}")
    assert response.status_code == 400
    assert response.json() == {"error": "Give `when` as upcoming or past."}


def test_a_listed_service_names_its_tutor_and_what_it_covers(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada = make_tutor("old", name="Ada Lovelace", tint="#D98F7F", subjects=["Maths", "Physics"])
    session.add(
        Service(
            tutor_id=ada,
            way=WayToLearn.WORKSHOP,
            subject="Chemistry",
            price_pence=1500,
            price_unit=PriceUnit.TOTAL,
            starts_at=from_now(5),
        )
    )
    session.add(Service(tutor_id=ada, way=WayToLearn.WORKSHOP, starts_at=from_now(6)))
    session.commit()

    own_subject, any_subject = client.get(f"{URL}?when=upcoming").json()

    del own_subject["id"]
    assert own_subject == {
        "way": "workshop",
        "title": None,
        "note": None,
        "description": None,
        "subject": "Chemistry",
        "level": None,
        "pricePence": 1500,
        "priceUnit": "total",
        "minutes": None,
        "intake": "accepting",
        "maxStudents": None,
        "startsAt": from_now(5).isoformat(),
        "endsAt": None,
        "meetings": None,
        "schedule": None,
        "subjects": ["Chemistry"],
        "tutorName": "Ada Lovelace",
        "tutorSlug": "ada-lovelace",
        "tutorTint": "#D98F7F",
        "tutorIntake": "accepting",
    }
    assert (any_subject["subject"], any_subject["subjects"]) == (None, ["Maths", "Physics"])


def test_each_way_to_learn_lists_the_tutors_with_a_current_service_of_it(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    second, first = make_tutor("second", sort_order=2), make_tutor("first", sort_order=1)
    for tutor_id in (second, first, first):
        session.add(Service(tutor_id=tutor_id, way=WayToLearn.PAIR))
    session.add(Service(tutor_id=first, way=WayToLearn.WORKSHOP, starts_at=from_now(-1)))
    session.commit()

    ways = client.get("/api/ways-to-learn").json()

    assert [way["way"] for way in ways] == list(WayToLearn)
    assert ways[1]["label"] == "Pair"
    assert {way["way"]: [tutor["name"] for tutor in way["tutors"]] for way in ways} == {
        "one-to-one": [],
        "pair": ["first", "second"],
        "group": [],
        "walking-talking-mock": [],
        "workshop": [],
        "revision-course": [],
    }
    assert ways[1]["tutors"][0].keys() == {"name", "slug", "tint"}


def test_subjects_are_listed_alphabetically(client: TestClient) -> None:
    listed = client.get("/api/subjects").json()
    assert listed == list(SUBJECTS) == sorted(SUBJECTS)
