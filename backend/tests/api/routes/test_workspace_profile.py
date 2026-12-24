"""Editing a Tutor's profile: drafts stay private until published.

Ports the profile parts of workspace.lifecycle.integration.test.ts.
"""

from collections.abc import Callable
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.api.routes import workspace_profile
from app.models import (
    Resource,
    ResourceStatus,
    Tutor,
    TutorProfileDraft,
    TutorProfileStatus,
    WorkspaceAccount,
    WorkspaceRole,
)

URL = "/api/workspace/profile"
DRAFT_URL = f"{URL}/draft"
ME = "/api/workspace/me"
ACCENT_TAKEN = {"error": "That profile accent is already in use by another tutor."}

COMPLETE: dict[str, Any] = {
    "firstName": "Ada",
    "lastName": "Lovelace",
    "initials": "AL",
    "subjects": ["Maths", "Physics"],
    "university": "University of London",
    "qualification": "BA Maths",
    "experience": "  Sep 2018 – Present | Maths teacher\n",
    "teachingIntro": "Lessons are calm, focused, and made for each student.",
    "teachingPoints": [
        {"title": "Clarity", "body": "We turn hard topics into clear steps."},
        {"title": "", "body": ""},
    ],
    "availability": "Weekday evenings",
    "tint": "#D98F7F",
}


@pytest.fixture
def ada(
    sign_in: Callable[[str], None],
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> int:
    """Signs in Ada, whose profile has never been published, and returns their Tutor id."""
    tutor_id = make_tutor(
        "ada-lovelace",
        name="Ada Lovelace",
        tint="#D98F7F",
        profile_status=TutorProfileStatus.DRAFT,
    )
    make_account("ada", WorkspaceRole.TUTOR, tutor_id)
    sign_in("ada")
    return tutor_id


@pytest.fixture
def published_ada(ada: int, client: TestClient) -> int:
    response = client.patch(URL, json={**COMPLETE, "status": "published"})
    assert response.status_code == 200, response.text
    return ada


def drafts(session: Session) -> list[TutorProfileDraft]:
    return list(session.exec(select(TutorProfileDraft)).all())


@pytest.mark.usefixtures("ada")
def test_a_draft_may_be_blank_but_cannot_be_published(client: TestClient) -> None:
    blank = {"firstName": "", "lastName": "", "subjects": [], "teachingPoints": []}
    saved = client.patch(URL, json={**blank, "status": "draft"})
    assert saved.status_code == 200
    assert saved.json()["profileStatus"] == "draft"

    refused = client.patch(URL, json={"status": "published"})
    assert refused.status_code == 400
    assert refused.json() == {"error": "Complete the profile before publishing it."}


@pytest.mark.usefixtures("published_ada")
def test_publishing_makes_the_profile_public(client: TestClient, session: Session) -> None:
    public = client.get("/api/tutors/ada-lovelace").json()
    assert public["experience"] == "Sep 2018 – Present | Maths teacher"
    assert public["subjects"] == ["Maths", "Physics"]
    # A blank teaching point doesn't block publishing, and isn't public.
    assert [point["title"] for point in public["teachingPoints"]] == ["Clarity"]
    own = client.get(ME).json()["tutor"]
    assert own["teachingPoints"] == COMPLETE["teachingPoints"]
    assert drafts(session) == []


def test_a_draft_changes_nothing_that_visitors_see(
    client: TestClient, session: Session, published_ada: int
) -> None:
    before = client.get("/api/tutors/ada-lovelace").json()

    changes = {"firstName": "Augusta", "availability": "Saturdays", "status": "draft"}
    saved = client.patch(URL, json=changes).json()

    assert (saved["name"], saved["availability"]) == ("Augusta Lovelace", "Saturdays")
    assert saved["profileStatus"] == "draft"
    assert saved["slug"] == "ada-lovelace"  # the live profile's address
    assert client.get(ME).json()["tutor"] == saved
    assert client.get("/api/tutors/ada-lovelace").json() == before
    live = session.get_one(Tutor, published_ada)
    assert (live.first_name, live.profile_status) == ("Ada", TutorProfileStatus.PUBLISHED)

    # A second save builds on the first, in the same draft.
    again = client.patch(URL, json={"education": " BA Maths "}).json()
    assert (again["firstName"], again["education"]) == ("Augusta", "BA Maths")
    assert again["profileStatus"] == "draft"
    assert len(drafts(session)) == 1

    published = client.patch(URL, json={"status": "published"}).json()
    assert (published["firstName"], published["profileStatus"]) == ("Augusta", "published")
    assert published["slug"] == "augusta-lovelace"
    assert drafts(session) == []
    assert client.get("/api/tutors/augusta-lovelace").json()["availability"] == "Saturdays"


@pytest.mark.usefixtures("published_ada")
def test_discarding_a_draft_brings_back_the_live_profile(
    client: TestClient, session: Session
) -> None:
    client.patch(URL, json={"firstName": "Augusta", "status": "draft"})
    discarded = client.delete(DRAFT_URL)
    assert discarded.status_code == 200
    assert discarded.json()["firstName"] == "Ada"
    assert discarded.json()["profileStatus"] == "published"
    assert drafts(session) == []


@pytest.mark.usefixtures("ada")
def test_there_is_nothing_to_go_back_to_before_the_first_publish(client: TestClient) -> None:
    response = client.delete(DRAFT_URL)
    assert response.status_code == 409
    assert response.json() == {"error": "There is no published profile to restore."}


def test_an_archived_profile_cannot_be_edited(
    client: TestClient, session: Session, ada: int
) -> None:
    session.get_one(Tutor, ada).profile_status = TutorProfileStatus.ARCHIVED
    session.commit()
    response = client.patch(URL, json={"status": "draft"})
    assert response.status_code == 409
    assert response.json() == {"error": "Restore the tutor profile before editing it."}


@pytest.mark.usefixtures("published_ada")
def test_an_accent_belongs_to_one_tutor(client: TestClient, make_tutor: Callable[..., int]) -> None:
    make_tutor("grace", tint="#E0D1B8")  # an older colour, shown as the approved #D8B267
    response = client.patch(URL, json={"tint": "#D8B267", "status": "draft"})
    assert (response.status_code, response.json()) == (409, ACCENT_TAKEN)

    offered = client.get(ME).json()["availableTutorAccents"]
    assert "#D8B267" not in offered
    assert "#D98F7F" in offered  # Ada's own


@pytest.mark.usefixtures("published_ada")
def test_an_accent_taken_at_the_last_moment_is_refused_too(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def taken(*_: object) -> None:
        raise IntegrityError("update", None, Exception("tutors_tint_unique"))

    monkeypatch.setattr(workspace_profile, "publish_tutor_profile", taken)
    response = client.patch(URL, json={"status": "published"})
    assert (response.status_code, response.json()) == (409, ACCENT_TAKEN)


CHECK_FIELDS = "Please check the profile fields."


@pytest.mark.usefixtures("ada")
@pytest.mark.parametrize(
    ("changes", "error"),
    [
        ({"availability": "a" * 121}, CHECK_FIELDS),
        ({"experience": "a" * 4001}, CHECK_FIELDS),
        ({"education": "a" * 4001}, CHECK_FIELDS),
        ({"firstName": None}, CHECK_FIELDS),
        ({"tint": "#123456"}, CHECK_FIELDS),
        ({"status": "archived"}, CHECK_FIELDS),
        ({"subjects": ["Maths", "Law", "Art", "Physics"]}, CHECK_FIELDS),
        ({"subjects": ["Essay writing"]}, "Choose subjects from the list."),
        ({"subjects": ["Maths", "Maths"]}, "Choose each subject once."),
    ],
)
def test_invalid_fields_are_refused(
    changes: dict[str, object], error: str, client: TestClient
) -> None:
    response = client.patch(URL, json={"status": "draft", **changes})
    assert (response.status_code, response.json()) == (400, {"error": error})


@pytest.mark.usefixtures("ada")
def test_the_profile_lists_published_resources_even_while_it_is_a_draft(
    client: TestClient, session: Session
) -> None:
    created = client.post("/api/workspace/resources", json={"title": "Essay plans"}).json()
    assert client.patch(URL, json={"status": "draft"}).json()["resources"] == []
    session.get_one(Resource, created["id"]).status = ResourceStatus.PUBLISHED
    session.commit()

    [listed] = client.patch(URL, json={"firstName": "Augusta"}).json()["resources"]
    assert (listed["title"], listed["tutorName"]) == ("Essay plans", "Ada Lovelace")


def test_a_profile_needs_an_account_with_a_tutor(
    client: TestClient,
    sign_in: Callable[[str], None],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    assert client.patch(URL, json={}).status_code == 401
    assert client.delete(DRAFT_URL).status_code == 401
    make_account("owner", WorkspaceRole.OWNER)
    sign_in("owner")
    assert client.patch(URL, json={}).status_code == 403
