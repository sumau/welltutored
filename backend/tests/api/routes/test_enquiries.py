"""Sending an Enquiry, and who can read it. Ports enquiries.integration.test.ts."""

from collections.abc import Callable
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.api import enquiry_delivery
from app.crud.enquiries import set_delivery_status
from app.domain.enquiries import DeliveryStatus
from app.domain.services import Intake, WayToLearn
from app.models import Enquiry, Service, TutorProfileStatus, WorkspaceAccount, WorkspaceRole

URL = "/api/enquiries"
WORKSPACE_URL = "/api/workspace/enquiries"

DETAILS = {
    "name": "Parent Enquirer",
    "email": "parent@example.test",
    "studentName": "Student",
    "studentAge": "15",
    "subjectLevel": "GCSE History",
    "message": "Looking for weekly GCSE history support.",
}


@pytest.fixture
def make_open_tutor(session: Session, make_tutor: Callable[..., int]) -> Callable[..., int]:
    """Like make_tutor, with one Service that has this Intake."""

    def make(slug: str, intake: Intake = Intake.ACCEPTING, **changes: Any) -> int:
        tutor_id = make_tutor(slug, **changes)
        session.add(Service(tutor_id=tutor_id, way=WayToLearn.ONE_TO_ONE, intake=intake))
        session.commit()
        return tutor_id

    return make


@pytest.fixture
def fail_deliveries(monkeypatch: pytest.MonkeyPatch) -> Callable[[int], None]:
    """`fail_deliveries(1)` makes the next attempt to store a delivery status fail."""

    def fail(times: int) -> None:
        remaining = times

        def flaky(session: Session, enquiry_id: int, status: DeliveryStatus) -> None:
            nonlocal remaining
            if remaining > 0:
                remaining -= 1
                raise RuntimeError("Simulated delivery outage")
            set_delivery_status(session, enquiry_id, status)

        monkeypatch.setattr(enquiry_delivery, "set_delivery_status", flaky)

    return fail


def send(client: TestClient, tutor_slug: str) -> dict[str, Any]:
    response = client.post(URL, json={**DETAILS, "tutorSlug": tutor_slug})
    assert response.status_code == 201
    receipt: dict[str, Any] = response.json()
    return receipt


def stored_status(session: Session, enquiry_id: int) -> str:
    return session.get_one(Enquiry, enquiry_id).delivery_status


def test_a_valid_enquiry_is_saved_and_delivered(
    client: TestClient, session: Session, make_open_tutor: Callable[..., int]
) -> None:
    ada = make_open_tutor("ada", name="Ada Lovelace")

    receipt = send(client, "ada-lovelace")

    assert receipt.keys() == {"id", "tutorName", "receivedAt", "deliveryStatus", "message"}
    assert receipt["tutorName"] == "Ada Lovelace"
    assert receipt["deliveryStatus"] == "delivered"
    assert receipt["message"] == "Enquiry sent to Ada Lovelace."
    enquiry = session.get_one(Enquiry, receipt["id"])
    session.refresh(enquiry)
    assert enquiry.model_dump(exclude={"id", "created_at"}) == {
        "tutor_id": ada,
        "name": "Parent Enquirer",
        "email": "parent@example.test",
        "student_name": "Student",
        "student_age": "15",
        "subject_level": "GCSE History",
        "message": "Looking for weekly GCSE history support.",
        "delivery_status": "delivered",
    }


@pytest.mark.parametrize(("failures", "status"), [(1, "failed"), (2, "pending")])
def test_an_enquiry_is_kept_when_its_delivery_fails(
    failures: int,
    status: str,
    client: TestClient,
    session: Session,
    make_open_tutor: Callable[..., int],
    fail_deliveries: Callable[[int], None],
) -> None:
    """It stays pending when even the failure can't be stored."""
    make_open_tutor("ada")
    fail_deliveries(failures)

    receipt = send(client, "ada")

    assert receipt["deliveryStatus"] == status
    assert receipt["message"] == "Enquiry sent to ada."
    assert stored_status(session, receipt["id"]) == status


CHECK_DETAILS = "Please check the enquiry details."
SELECT_TUTOR = "Please select an available tutor."


@pytest.mark.parametrize(
    ("changes", "error"),
    [
        ({"email": "not-an-email"}, CHECK_DETAILS),
        ({"email": "two@at@example.test"}, CHECK_DETAILS),
        ({"studentName": ""}, CHECK_DETAILS),
        ({"message": "Too short"}, CHECK_DETAILS),
        ({"tutorSlug": "nobody"}, SELECT_TUTOR),
        ({"tutorSlug": "full"}, SELECT_TUTOR),
        ({"tutorSlug": "draft"}, SELECT_TUTOR),
    ],
)
def test_an_invalid_enquiry_is_refused_and_not_saved(
    changes: dict[str, str],
    error: str,
    client: TestClient,
    session: Session,
    make_open_tutor: Callable[..., int],
) -> None:
    make_open_tutor("ada")
    make_open_tutor("full", Intake.FULL)
    make_open_tutor("draft", profile_status=TutorProfileStatus.DRAFT)

    response = client.post(URL, json={**DETAILS, "tutorSlug": "ada", **changes})

    assert (response.status_code, response.json()) == (400, {"error": error})
    assert session.exec(select(Enquiry)).all() == []


def test_a_tutor_takes_enquiries_while_any_service_is_open(
    client: TestClient, session: Session, make_open_tutor: Callable[..., int]
) -> None:
    ada = make_open_tutor("ada", Intake.FULL)
    session.add(Service(tutor_id=ada, way=WayToLearn.PAIR, intake=Intake.LIMITED))
    session.commit()
    assert send(client, "ada")["deliveryStatus"] == "delivered"


def test_only_the_owner_and_the_named_tutor_see_an_enquiry(
    client: TestClient,
    sign_in: Callable[[str], None],
    make_open_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada = make_open_tutor("ada")
    make_open_tutor("grace")
    to_ada, to_grace = send(client, "ada"), send(client, "grace")
    assert client.get(WORKSPACE_URL).status_code == 401

    make_account("owner", WorkspaceRole.OWNER)
    make_account("ada", WorkspaceRole.TUTOR, ada)
    make_account("pending", WorkspaceRole.PENDING)

    sign_in("owner")
    listed = {enquiry["id"] for enquiry in client.get(WORKSPACE_URL).json()}
    assert listed == {to_ada["id"], to_grace["id"]}

    sign_in("ada")
    assert client.get(WORKSPACE_URL).json() == [
        {
            **DETAILS,
            "id": to_ada["id"],
            "tutorId": ada,
            "tutorName": "ada",
            "deliveryStatus": "delivered",
            "createdAt": to_ada["receivedAt"],
        }
    ]

    sign_in("pending")
    assert client.get(WORKSPACE_URL).status_code == 403


def test_a_retry_delivers_a_failed_enquiry_or_says_it_still_cannot(
    client: TestClient,
    session: Session,
    sign_in: Callable[[str], None],
    make_open_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
    fail_deliveries: Callable[[int], None],
) -> None:
    make_account("ada", WorkspaceRole.TUTOR, make_open_tutor("ada"))
    fail_deliveries(1)
    enquiry_id = send(client, "ada")["id"]
    sign_in("ada")

    fail_deliveries(1)
    refused = client.post(f"{WORKSPACE_URL}/{enquiry_id}/retry")
    assert refused.status_code == 503
    assert refused.json() == {"error": "Delivery is still unavailable. Please try again later."}
    assert stored_status(session, enquiry_id) == "failed"

    retried = client.post(f"{WORKSPACE_URL}/{enquiry_id}/retry")
    assert retried.status_code == 200
    assert (retried.json()["id"], retried.json()["deliveryStatus"]) == (enquiry_id, "delivered")
    assert stored_status(session, enquiry_id) == "delivered"


def test_a_retry_is_refused_for_an_enquiry_the_account_cannot_see(
    client: TestClient,
    session: Session,
    sign_in: Callable[[str], None],
    make_open_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
    fail_deliveries: Callable[[int], None],
) -> None:
    make_account("ada", WorkspaceRole.TUTOR, make_open_tutor("ada"))
    make_account("pending", WorkspaceRole.PENDING)
    make_open_tutor("grace")
    fail_deliveries(1)
    to_grace = send(client, "grace")["id"]

    sign_in("ada")
    assert client.post(f"{WORKSPACE_URL}/{to_grace}/retry").status_code == 404
    bad_id = client.post(f"{WORKSPACE_URL}/not-a-number/retry")
    assert (bad_id.status_code, bad_id.json()) == (400, {"error": "Invalid enquiry."})
    sign_in("pending")
    assert client.post(f"{WORKSPACE_URL}/{to_grace}/retry").status_code == 403
    assert stored_status(session, to_grace) == "failed"
