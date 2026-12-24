"""Editing Resources: above all, that nobody edits another Tutor's.

Ports the Resource parts of workspace.lifecycle.integration.test.ts.
"""

from collections.abc import Callable
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.models import Resource, ResourceStatus, WorkspaceAccount, WorkspaceRole

URL = "/api/workspace/resources"
COMPLETE = {
    "subject": "History",
    "level": "GCSE",
    "type": "Guide",
    "excerpt": "How to plan an essay.",
    "body": "Start with the question, then choose your evidence.",
}


@pytest.fixture(autouse=True)
def accounts(make_tutor: Callable[..., int], make_account: Callable[..., WorkspaceAccount]) -> None:
    make_account("ada", WorkspaceRole.TUTOR, make_tutor("ada", tint="#D98F7F"))
    make_account("grace", WorkspaceRole.TUTOR, make_tutor("grace", tint="#D8B267"))
    make_account("owner", WorkspaceRole.OWNER)
    make_account("pending", WorkspaceRole.PENDING)


@pytest.fixture
def adas_draft(client: TestClient, sign_in: Callable[[str], None]) -> dict[str, Any]:
    """Made by Ada, who is left signed in."""
    sign_in("ada")
    response = client.post(URL, json={"title": "Essay plans"})
    assert response.status_code == 201
    draft: dict[str, Any] = response.json()
    return draft


def test_a_draft_needs_only_a_title(client: TestClient, adas_draft: dict[str, Any]) -> None:
    assert adas_draft["slug"].startswith("essay-plans-")
    expected = {
        "title": "Essay plans",
        "tutorName": "ada",
        "subject": "",
        "level": "",
        "type": "Study note",
        "excerpt": "",
        "body": "",
        "sections": [],
        "readMinutes": 1,
        "tint": "#D98F7F",
        "status": "draft",
    }
    assert {key: adas_draft[key] for key in expected} == expected

    for body in ({}, {"title": "Hi"}, {"title": "Essay plans", "subject": None}):
        response = client.post(URL, json=body)
        assert response.status_code == 400
        assert response.json() == {"error": "Please check the resource fields."}


def test_an_edit_changes_only_what_it_is_given(
    client: TestClient, session: Session, adas_draft: dict[str, Any]
) -> None:
    url = f"{URL}/{adas_draft['id']}"
    section = {"id": "one", "heading": "Start here", "body": "word " * 399}
    response = client.patch(url, json={"type": "Essay", "sections": [section]})
    assert response.status_code == 200
    assert response.json() == {
        **adas_draft,
        "type": "Essay",
        "sections": [section],
        "readMinutes": 3,
    }
    # The label is stored, not the name of its Python constant.
    stored = session.get_one(Resource, adas_draft["id"])
    session.refresh(stored)
    assert stored.type == "Essay"
    assert client.patch(url, json={"title": None}).status_code == 400


def test_only_a_complete_resource_can_be_published(
    client: TestClient, session: Session, adas_draft: dict[str, Any]
) -> None:
    url = f"{URL}/{adas_draft['id']}"
    refused = client.patch(url, json={"subject": "History", "status": "published"})
    assert refused.status_code == 400
    assert refused.json() == {"error": "Complete the resource before publishing it."}
    session.commit()  # would save the refused change if it had touched the row
    stored = session.get_one(Resource, adas_draft["id"])
    assert (stored.subject, stored.status) == ("", ResourceStatus.DRAFT)

    published = client.patch(url, json={**COMPLETE, "status": "published"})
    assert (published.status_code, published.json()["status"]) == (200, "published")
    assert client.get(f"/api/resources/{adas_draft['slug']}").status_code == 200


def test_each_account_lists_only_what_it_may_edit(
    client: TestClient,
    adas_draft: dict[str, Any],
    sign_in: Callable[[str], None],
    make_account: Callable[..., WorkspaceAccount],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    assert [resource["id"] for resource in client.get(URL).json()] == [adas_draft["id"]]
    sign_in("owner")
    assert [resource["id"] for resource in client.get(URL).json()] == [adas_draft["id"]]
    sign_in("grace")
    assert client.get(URL).json() == []
    sign_in("pending")
    assert client.get(URL).status_code == 403

    # A Tutor who couldn't be given a profile, because every accent is taken.
    monkeypatch.setattr("app.crud.workspace_accounts.new_draft_tutor", lambda *_: None)
    make_account("unassigned", WorkspaceRole.TUTOR)
    sign_in("unassigned")
    assert client.get(URL).json() == []


@pytest.mark.parametrize("path", [URL, "/api/workspace/articles"])
def test_nobody_changes_another_tutors_resource_but_the_owner(
    path: str, client: TestClient, adas_draft: dict[str, Any], sign_in: Callable[[str], None]
) -> None:
    url = f"{path}/{adas_draft['id']}"

    sign_in("grace")
    edit = client.patch(url, json={"title": "Grace's now"})
    assert (edit.status_code, edit.json()) == (403, {"error": "You cannot edit this resource."})
    delete = client.delete(url)
    assert (delete.status_code, delete.json()) == (
        403,
        {"error": "You cannot delete this resource."},
    )
    sign_in("pending")
    assert client.patch(url, json={"title": "Pending's now"}).status_code == 403
    assert client.delete(url).status_code == 403

    sign_in("owner")
    edited = client.patch(url, json={"subject": "History"}).json()
    assert (edited["title"], edited["subject"]) == ("Essay plans", "History")
    assert client.delete(url).status_code == 204
    missing = client.delete(url)
    assert (missing.status_code, missing.json()) == (404, {"error": "Resource not found"})
    assert client.patch(url, json={"title": "Too late"}).status_code == 404


def test_a_tutor_deletes_their_own(client: TestClient, adas_draft: dict[str, Any]) -> None:
    assert client.delete(f"{URL}/{adas_draft['id']}").status_code == 204
    assert client.get("/api/workspace/articles").json() == []
    bad_id = client.delete(f"{URL}/0")
    assert (bad_id.status_code, bad_id.json()) == (400, {"error": "Invalid resource."})


def test_signed_out_is_401_whatever_is_sent(client: TestClient) -> None:
    assert client.get(URL).status_code == 401
    assert client.post(URL, json={}).status_code == 401
    assert client.patch(f"{URL}/1", json={"title": None}).status_code == 401
    assert client.delete(f"{URL}/not-a-number").status_code == 401
