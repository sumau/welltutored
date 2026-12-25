"""The signed-in Tutor's own Services."""

from collections.abc import Callable
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.domain.services import WayToLearn, uk_today
from app.models import Service, WorkspaceAccount, WorkspaceRole

URL = "/api/workspace/services"


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.get(URL).status_code == 401


def test_a_tutor_sees_only_her_own_services_with_ended_ones_marked(
    client: TestClient,
    session: Session,
    sign_in: Callable[[str], None],
    make_tutor: Callable[[str], int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada, grace = make_tutor("ada"), make_tutor("grace")
    make_account("ada", WorkspaceRole.TUTOR, ada)
    yesterday = uk_today() - timedelta(days=1)
    session.add(
        Service(tutor_id=ada, way=WayToLearn.WORKSHOP, title="Workshop", starts_at=yesterday)
    )
    session.add(Service(tutor_id=ada, way=WayToLearn.PAIR, title="Pair"))
    session.add(Service(tutor_id=grace, way=WayToLearn.PAIR, title="Someone else's"))
    session.commit()
    sign_in("ada")

    response = client.get(URL)

    assert response.status_code == 200
    assert [(service["title"], service["ended"]) for service in response.json()] == [
        ("Pair", False),
        ("Workshop", True),
    ]


@pytest.fixture
def as_ada(
    sign_in: Callable[[str], None],
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    """Signs in Ada, a published Tutor."""
    make_account("ada", WorkspaceRole.TUTOR, make_tutor("ada"))
    sign_in("ada")


@pytest.mark.usefixtures("as_ada")
def test_blank_text_is_null_and_meetings_need_a_date(client: TestClient) -> None:
    response = client.post(
        URL,
        json={
            "way": "one-to-one",
            "title": "   ",
            "note": "  Close reading.  ",
            "minutes": 60,
            "pricePence": 5500,
            "priceUnit": "per-lesson",
            "meetings": 4,
            "schedule": "Tuesdays",
        },
    )
    assert response.status_code == 201
    service = response.json()
    assert service.pop("id")
    assert service == {
        "way": "one-to-one",
        "title": None,
        "note": "Close reading.",
        "description": None,
        "subject": None,
        "level": None,
        "pricePence": 5500,
        "priceUnit": "per-lesson",
        "minutes": 60,
        "intake": "accepting",
        "maxStudents": None,
        "startsAt": None,
        "endsAt": None,
        "meetings": None,
        "schedule": None,
        "ended": False,
    }


@pytest.mark.usefixtures("as_ada")
def test_dates_are_kept_as_calendar_days(client: TestClient, session: Session) -> None:
    sent = {"startsAt": "2027-07-14", "endsAt": "2027-07-28", "meetings": 3}
    service = client.post(URL, json={"way": "revision-course", **sent}).json()
    assert {key: service[key] for key in sent} == sent
    assert session.get_one(Service, service["id"]).starts_at == date(2027, 7, 14)


CHECK_FIELDS = "Please check the service fields."


@pytest.mark.usefixtures("as_ada")
@pytest.mark.parametrize(
    ("fields", "error"),
    [
        ({"way": "chess"}, CHECK_FIELDS),
        ({"note": "x" * 141}, CHECK_FIELDS),
        ({"maxStudents": 0}, CHECK_FIELDS),
        ({"minutes": "60"}, CHECK_FIELDS),
        ({"minutes": True}, CHECK_FIELDS),
        ({"minutes": 2_147_483_648}, CHECK_FIELDS),
        ({"pricePence": 2_147_483_648}, CHECK_FIELDS),
        ({"intake": None}, CHECK_FIELDS),
        ({"startsAt": "2027-07-14T18:00"}, CHECK_FIELDS),
        ({"startsAt": "2027-02-30"}, "Please check the dates."),
        ({"endsAt": "2027-07-14"}, "Give a start date before an end date."),
        (
            {"startsAt": "2027-07-14", "endsAt": "2027-07-13"},
            "The end can't be before the start.",
        ),
        ({"priceUnit": "total"}, "Give a price before saying what it covers."),
        ({"subject": "Combined Science: Physics"}, "Choose a subject from the list."),
    ],
)
def test_a_service_that_does_not_make_sense_is_refused(
    fields: dict[str, object], error: str, client: TestClient
) -> None:
    response = client.post(URL, json={"way": "workshop", **fields})
    assert (response.status_code, response.json()) == (400, {"error": error})
    assert client.get(URL).json() == []


@pytest.mark.usefixtures("as_ada")
def test_a_free_service_with_the_longest_note_is_fine(client: TestClient) -> None:
    fields = {"way": "workshop", "note": "x" * 140, "pricePence": 0, "priceUnit": "total"}
    assert client.post(URL, json=fields).status_code == 201


@pytest.mark.usefixtures("as_ada")
def test_an_id_too_big_for_the_database_is_400(client: TestClient) -> None:
    assert client.delete(f"{URL}/2147483647").status_code == 404
    response = client.delete(f"{URL}/2147483648")
    assert (response.status_code, response.json()) == (400, {"error": "Invalid service."})


@pytest.mark.usefixtures("as_ada")
def test_an_edit_is_checked_against_what_is_there(client: TestClient) -> None:
    created = client.post(
        URL,
        json={
            "way": "workshop",
            "title": "Circle theorems",
            "subject": "Maths",
            "pricePence": 1500,
            "startsAt": "2027-07-14",
        },
    ).json()
    url = f"{URL}/{created['id']}"

    updated = client.patch(url, json={"intake": "limited", "title": None})
    assert updated.status_code == 200
    assert updated.json() == {**created, "intake": "limited", "title": None}

    assert client.patch(url, json={"endsAt": "2027-07-13"}).status_code == 400
    assert client.patch(url, json={"pricePence": None, "priceUnit": "total"}).status_code == 400
    assert client.patch(url, json={"subject": "Forces"}).status_code == 400
    assert client.patch(url, json={"way": None}).status_code == 400

    undated = client.patch(url, json={"startsAt": None, "meetings": 2}).json()
    assert (undated["startsAt"], undated["meetings"]) == (None, None)


@pytest.mark.usefixtures("as_ada")
def test_nobody_reaches_another_tutors_service_not_even_the_owner(
    client: TestClient,
    sign_in: Callable[[str], None],
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    url = f"{URL}/{client.post(URL, json={'way': 'pair'}).json()['id']}"
    make_account("grace", WorkspaceRole.TUTOR, make_tutor("grace"))
    make_account("owner", WorkspaceRole.OWNER, make_tutor("owner"))

    for name in ("grace", "owner"):
        sign_in(name)
        for response in (client.patch(url, json={"title": "Mine"}), client.delete(url)):
            assert (response.status_code, response.json()) == (404, {"error": "Service not found"})

    sign_in("ada")
    assert client.delete(url).status_code == 204
    assert client.delete(url).status_code == 404


@pytest.mark.usefixtures("as_ada")
def test_intake_follows_the_services_everywhere_it_is_shown(client: TestClient) -> None:
    def shown() -> set[str]:
        [listed] = client.get("/api/tutors").json()
        profile = client.get("/api/tutors/ada").json()
        own = client.get("/api/workspace/me").json()["tutor"]
        return {tutor["intake"] for tutor in (listed, profile, own)}

    assert shown() == {"full"}
    client.post(URL, json={"way": "one-to-one", "intake": "limited"})
    assert shown() == {"limited"}

    # A Service that starts today can't be booked, so it doesn't count.
    today = uk_today()
    workshop = client.post(URL, json={"way": "workshop", "startsAt": today.isoformat()}).json()
    assert shown() == {"limited"}
    later = (today + timedelta(days=2)).isoformat()
    client.patch(f"{URL}/{workshop['id']}", json={"startsAt": later})
    assert shown() == {"accepting"}
    client.delete(f"{URL}/{workshop['id']}")
    assert shown() == {"limited"}
