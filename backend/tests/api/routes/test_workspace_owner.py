"""What only the Owner does: manage Tutor profiles and accounts.

Ports the rest of workspace.lifecycle.integration.test.ts, with GET /workspace/me.
"""

from collections.abc import Callable

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.crud.tutors import find_editable_tutor, save_tutor_draft
from app.models import Tutor, WorkspaceAccount, WorkspaceRole

TUTORS = "/api/workspace/tutors"
ACCOUNTS = "/api/workspace/accounts"
ME = "/api/workspace/me"


@pytest.fixture
def owner(
    make_account: Callable[..., WorkspaceAccount], sign_in: Callable[[str], None]
) -> WorkspaceAccount:
    """Signed in, with no Tutor profile."""
    account = make_account("owner", WorkspaceRole.OWNER)
    sign_in("owner")
    return account


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", TUTORS),
        ("POST", TUTORS),
        ("POST", f"{TUTORS}/1"),
        ("PUT", f"{TUTORS}/1"),
        ("DELETE", f"{TUTORS}/1"),
        ("GET", ACCOUNTS),
        ("PATCH", f"{ACCOUNTS}/1"),
        ("DELETE", f"{ACCOUNTS}/1"),
    ],
)
def test_only_the_owner_gets_in(
    method: str,
    path: str,
    client: TestClient,
    sign_in: Callable[[str], None],
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    assert client.request(method, path).status_code == 401
    make_account("ada", WorkspaceRole.TUTOR, make_tutor("ada"))
    sign_in("ada")
    response = client.request(method, path)
    assert (response.status_code, response.json()) == (403, {"error": "Owner access required."})


@pytest.mark.usefixtures("owner")
def test_a_new_tutor_is_a_blank_draft(client: TestClient) -> None:
    created = client.post(TUTORS, json={"name": " Ada Lovelace "})
    assert created.status_code == 201
    tutor = created.json()
    assert (tutor["name"], tutor["slug"]) == ("Ada Lovelace", "ada-lovelace")
    assert (tutor["initials"], tutor["profileStatus"]) == ("AL", "draft")
    assert tutor["intake"] == "full"
    assert client.get("/api/tutors").json() == []
    assert client.get(TUTORS).json() == [tutor]

    for name in ("A", "   "):
        response = client.post(TUTORS, json={"name": name})
        assert response.status_code == 400
        assert response.json() == {"error": "Please check the tutor profile fields."}


@pytest.mark.usefixtures("owner")
def test_a_new_tutor_needs_a_free_accent(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr("app.crud.tutors.available_accents", lambda *_: [])
    response = client.post(TUTORS, json={"name": "Ada Lovelace"})
    assert response.status_code == 409
    assert response.json() == {"error": "All approved profile accents are already assigned."}


@pytest.mark.usefixtures("owner")
def test_archiving_hides_a_tutor_and_restoring_makes_a_draft(
    client: TestClient, make_tutor: Callable[..., int]
) -> None:
    url = f"{TUTORS}/{make_tutor('ada')}"
    archived = client.post(url)
    assert (archived.status_code, archived.json()["profileStatus"]) == (200, "archived")
    assert client.get("/api/tutors").json() == []
    assert "cache-control" not in client.get(TUTORS).headers
    restored = client.put(url)
    assert (restored.status_code, restored.json()["profileStatus"]) == (200, "draft")


@pytest.mark.usefixtures("owner")
def test_deleting_a_tutor_keeps_their_account(
    client: TestClient,
    session: Session,
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada = make_tutor("ada")
    account = make_account("ada", WorkspaceRole.TUTOR, ada)
    assert client.delete(f"{TUTORS}/{ada}").status_code == 204
    session.refresh(account)
    assert (account.role, account.tutor_id) == (WorkspaceRole.TUTOR, None)

    missing = client.delete(f"{TUTORS}/{ada}")
    assert (missing.status_code, missing.json()) == (404, {"error": "Tutor profile not found."})
    bad_id = client.delete(f"{TUTORS}/x")
    assert (bad_id.status_code, bad_id.json()) == (400, {"error": "Invalid tutor profile."})


@pytest.mark.usefixtures("owner")
def test_the_owner_sees_live_profiles_without_unpublished_edits(
    client: TestClient, session: Session, make_tutor: Callable[..., int]
) -> None:
    ada = session.get_one(Tutor, make_tutor("ada"))
    edited = find_editable_tutor(session, ada)
    edited.availability = "Unpublished"
    save_tutor_draft(session, ada, edited)
    [listed] = client.get(TUTORS).json()
    assert (listed["availability"], listed["profileStatus"]) == ("", "published")


@pytest.mark.usefixtures("owner")
def test_approving_an_account_gives_it_a_private_profile_at_its_next_visit(
    client: TestClient,
    sign_in: Callable[[str], None],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    account = make_account("ada", WorkspaceRole.PENDING)
    url = f"{ACCOUNTS}/{account.id}"
    sign_in("ada")
    waiting = client.get(ME)
    assert waiting.status_code == 200
    assert (waiting.json()["role"], waiting.json()["tutor"]) == ("pending", None)

    sign_in("owner")
    approved = client.patch(url, json={"role": "tutor"})
    assert approved.status_code == 200
    assert approved.json() == {
        "id": account.id,
        "role": "tutor",
        "email": "ada@example.test",
        "displayName": "Ada",
        "tutorId": None,
        "tutorName": None,
        "tutorProfileStatus": None,
    }

    sign_in("ada")
    tutor = client.get(ME).json()["tutor"]
    assert (tutor["name"], tutor["profileStatus"]) == ("Ada", "draft")
    assert client.get(ME).json()["tutor"]["id"] == tutor["id"]

    sign_in("owner")
    listed = {row["email"]: row for row in client.get(ACCOUNTS).json()}
    assert listed["ada@example.test"]["tutorId"] == tutor["id"]
    assert listed["ada@example.test"]["tutorProfileStatus"] == "draft"
    assert listed["owner@example.test"]["tutorId"] is None


def test_the_owner_can_be_a_tutor_too(
    client: TestClient, owner: WorkspaceAccount, make_tutor: Callable[..., int]
) -> None:
    ada = make_tutor("ada")
    url = f"{ACCOUNTS}/{owner.id}"
    linked = client.patch(url, json={"role": "owner", "tutorId": ada}).json()
    assert (linked["tutorId"], linked["tutorName"]) == (ada, "ada")
    assert client.get(ME).json()["tutor"]["id"] == ada
    unlinked = client.patch(url, json={"role": "owner", "tutorId": None})
    assert (unlinked.status_code, unlinked.json()["tutorId"]) == (200, None)


def test_assignments_that_are_refused(
    client: TestClient,
    owner: WorkspaceAccount,
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada = make_tutor("ada")
    make_account("ada", WorkspaceRole.TUTOR, ada)
    grace = make_account("grace", WorkspaceRole.PENDING)

    def change(account_id: object, **body: object) -> tuple[int, str]:
        response = client.patch(f"{ACCOUNTS}/{account_id}", json=body)
        return response.status_code, response.json()["error"]

    check = (400, "Please check the account assignment.")
    assert change(grace.id, role="admin") == check
    assert change("x", role="tutor") == check
    assert change(999_999_999, role="tutor") == (404, "Workspace account not found.")
    assert change(owner.id, role="tutor") == (400, "The owner account must remain an owner.")
    assert change(grace.id, role="owner") == (
        400,
        "Only the existing owner account can have the owner role.",
    )
    assert change(grace.id, role="pending", tutorId=ada) == (
        400,
        "Pending accounts cannot have a tutor profile.",
    )
    assert change(grace.id, role="tutor", tutorId=2_147_483_648) == check
    assert change(grace.id, role="tutor", tutorId=999_999_999) == (400, "Tutor profile not found.")
    assert change(grace.id, role="tutor", tutorId=ada) == (
        400,
        "That tutor profile is already assigned to another account.",
    )


def test_deleting_an_account_keeps_its_tutor(
    client: TestClient,
    session: Session,
    owner: WorkspaceAccount,
    make_tutor: Callable[..., int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada = make_tutor("ada")
    url = f"{ACCOUNTS}/{make_account('ada', WorkspaceRole.TUTOR, ada).id}"
    assert client.delete(url).status_code == 204
    assert session.get(Tutor, ada) is not None
    assert client.delete(url).status_code == 404

    refused = client.delete(f"{ACCOUNTS}/{owner.id}")
    assert refused.status_code == 400
    assert refused.json() == {"error": "The owner account cannot be deleted."}


@pytest.mark.usefixtures("owner")
def test_a_change_from_another_site_is_refused(client: TestClient) -> None:
    headers = {"origin": "https://evil.example"}
    response = client.post(TUTORS, json={"name": "Ada Lovelace"}, headers=headers)
    assert response.status_code == 403
