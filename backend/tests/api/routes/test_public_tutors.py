"""The public tutor view, and above all what it must not show."""

from collections.abc import Callable
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.domain.services import Intake, WayToLearn, uk_today
from app.models import (
    Resource,
    ResourceStatus,
    Service,
    TutorProfileDraft,
    TutorProfileStatus,
)

URL = "/api/tutors"
CACHE = "public, max-age=30, stale-while-revalidate=60"

# Adding a field here makes it public. Written out, not taken from PublicTutor, so
# that a field added there by mistake fails the test.
PUBLIC_FIELDS = {
    "id",
    "slug",
    "name",
    "firstName",
    "lastName",
    "initials",
    "subjects",
    "profileSummary",
    "university",
    "qualification",
    "experience",
    "education",
    "teachingIntro",
    "teachingPoints",
    "availability",
    "intake",
    "tint",
    "resources",
}


def add_resource(session: Session, tutor_id: int, slug: str, status: ResourceStatus) -> None:
    session.add(
        Resource(
            slug=slug,
            tutor_id=tutor_id,
            title=slug,
            subject="History",
            level="GCSE",
            type="Guide",
            read_minutes=9,
            excerpt="An excerpt.",
            body="The private or public text.",
            published_at=date(2026, 1, 1),
            tint="#D98F7F",
            status=status,
        )
    )
    session.commit()


def test_only_the_public_fields_are_sent(
    client: TestClient, make_tutor: Callable[..., int]
) -> None:
    make_tutor("ada")
    [listed] = client.get(URL).json()
    profile = client.get(f"{URL}/ada").json()
    assert listed.keys() == PUBLIC_FIELDS
    assert profile.keys() == PUBLIC_FIELDS | {"services", "pastServices"}


@pytest.mark.parametrize("status", [TutorProfileStatus.DRAFT, TutorProfileStatus.ARCHIVED])
def test_a_tutor_who_is_not_published_appears_nowhere(
    status: TutorProfileStatus,
    client: TestClient,
    session: Session,
    make_tutor: Callable[..., int],
) -> None:
    hidden = make_tutor("hidden-slug", name="Hidden Tutor", profile_status=status)
    add_resource(session, hidden, "hidden-resource", ResourceStatus.PUBLISHED)
    yesterday, tomorrow = uk_today() - timedelta(days=1), uk_today() + timedelta(days=1)
    for starts_at in (None, yesterday, tomorrow):
        session.add(Service(tutor_id=hidden, way=WayToLearn.PAIR, starts_at=starts_at))
    session.commit()

    for slug in ("hidden-slug", "hidden-tutor"):
        response = client.get(f"{URL}/{slug}")
        assert (response.status_code, response.json()) == (404, {"error": "Tutor not found"})
    assert client.get("/api/resources/hidden-resource").status_code == 404
    for path in (
        "/tutors",
        "/resources",
        "/services?when=upcoming",
        "/services?when=past",
        "/ways-to-learn",
    ):
        response = client.get(f"/api{path}")
        assert response.status_code == 200
        assert "hidden" not in response.text.lower(), path


def test_unpublished_edits_stay_private(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada = make_tutor("ada", availability="Weekends")
    session.add(
        TutorProfileDraft(
            tutor_id=ada,
            name="Secret Name",
            first_name="Secret",
            last_name="Name",
            initials="SN",
            university="Secret",
            qualification="Secret",
            availability="Secret",
            tint="#D98F7F",
        )
    )
    add_resource(session, ada, "secret-draft", ResourceStatus.DRAFT)
    add_resource(session, ada, "shown", ResourceStatus.PUBLISHED)

    for response in (client.get(URL), client.get(f"{URL}/ada")):
        assert "secret" not in response.text.lower()
        assert "Weekends" in response.text
        assert "The private or public text." not in response.text  # only in /resources/{slug}
    assert [item["slug"] for item in client.get(f"{URL}/ada").json()["resources"]] == ["shown"]


def test_stored_values_are_tidied_for_visitors(
    client: TestClient, make_tutor: Callable[..., int]
) -> None:
    make_tutor(
        "old-slug",
        name="Zoë O'Neill",
        tint="#E7C5B5",
        teaching_intro="word " * 50,
        teaching_points=[
            {"title": "Clarity", "body": "We take it slowly."},
            {"title": "", "body": ""},
            {"title": "Half", "body": "Not yet"},
        ],
    )
    tutor = client.get(f"{URL}/zoe-o-neill").json()
    assert (tutor["slug"], tutor["firstName"], tutor["lastName"]) == (
        "zoe-o-neill",
        "Zoë",
        "O'Neill",
    )
    assert tutor["tint"] == "#D98F7F"
    assert len(tutor["teachingIntro"]) == 199
    assert tutor["teachingPoints"] == [{"title": "Clarity", "body": "We take it slowly."}]
    # The address stored when the profile was made still opens it.
    assert client.get(f"{URL}/old-slug").json() == tutor


def test_tutors_are_in_the_sites_order(client: TestClient, make_tutor: Callable[..., int]) -> None:
    make_tutor("second", sort_order=2)
    make_tutor("first", sort_order=1)
    assert [tutor["slug"] for tutor in client.get(URL).json()] == ["first", "second"]


def test_a_profile_shows_current_services_then_the_latest_past_ones(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada, grace = make_tutor("ada"), make_tutor("grace")
    today = uk_today()

    def add(title: str, starts: int | None = None, ends: int | None = None) -> None:
        session.add(
            Service(
                tutor_id=ada,
                way=WayToLearn.WORKSHOP,
                title=title,
                starts_at=None if starts is None else today + timedelta(days=starts),
                ends_at=None if ends is None else today + timedelta(days=ends),
            )
        )

    add("later", 10)
    add("under way", -3, 4)
    add("today", 0)
    add("ongoing")
    for days in range(1, 8):
        add(f"ended {days}", -20, -days)
    session.add(Service(tutor_id=grace, way=WayToLearn.PAIR, title="Someone else's"))
    session.commit()

    profile = client.get(f"{URL}/ada").json()

    assert [service["title"] for service in profile["services"]] == [
        "ongoing",
        "under way",
        "today",
        "later",
    ]
    assert [service["title"] for service in profile["pastServices"]] == [
        f"ended {days}" for days in range(1, 7)
    ]
    assert not {"tutorId", "createdAt", "updatedAt"} & profile["services"][0].keys()


def test_intake_follows_the_tutors_own_services(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada = make_tutor("ada", sort_order=1)
    make_tutor("grace", sort_order=2)
    session.add(Service(tutor_id=ada, way=WayToLearn.PAIR, intake=Intake.LIMITED))
    # Starts today, so it can no longer be booked.
    session.add(Service(tutor_id=ada, way=WayToLearn.WORKSHOP, starts_at=uk_today()))
    session.commit()

    assert [tutor["intake"] for tutor in client.get(URL).json()] == ["limited", "full"]
    assert client.get(f"{URL}/ada").json()["intake"] == "limited"
    [listed] = client.get("/api/services?when=upcoming").json()
    assert listed["tutorIntake"] == "limited"


def test_a_page_may_be_cached_but_not_a_404(
    client: TestClient, make_tutor: Callable[..., int]
) -> None:
    make_tutor("ada")
    for path in ("/tutors", "/tutors/ada", "/services?when=past", "/ways-to-learn"):
        assert client.get(f"/api{path}").headers["cache-control"] == CACHE, path
    assert "cache-control" not in client.get(f"{URL}/missing").headers
