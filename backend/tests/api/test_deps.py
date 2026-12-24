"""Who gets through each dependency, using one tiny route for each."""

from collections.abc import Callable, Generator

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.api.deps import (
    ApprovedAccount,
    CurrentAccount,
    OwnerAccount,
    OwnTutorId,
    can_edit,
    get_clerk_user,
)
from app.core.clerk import ClerkUser
from app.crud.workspace_accounts import find_by_clerk_id
from app.main import app
from app.models import WorkspaceAccount, WorkspaceRole

type MakeAccount = Callable[..., WorkspaceAccount]
type SignIn = Callable[[str], None]

OK = (200, None)
NO_SESSION = (401, "Authentication required")
UNVERIFIED = (403, "Workspace access requires a verified email address.")
PENDING = (403, "Your workspace account is awaiting approval.")
NO_TUTOR = (403, "A tutor profile must be assigned first.")
NOT_OWNER = (403, "Owner access required.")


@pytest.fixture(autouse=True)
def tiny_routes() -> Generator[None]:
    """Adds the routes to the real app, for its error shape, and takes them away again."""
    before = list(app.router.routes)

    @app.get("/account")
    def account(account: CurrentAccount) -> None: ...

    @app.get("/approved")
    def approved(account: ApprovedAccount) -> None: ...

    @app.get("/own-tutor")
    def own_tutor(tutor_id: OwnTutorId) -> None: ...

    @app.get("/owner")
    def owner(account: OwnerAccount) -> None: ...

    yield
    app.router.routes[:] = before


def get(client: TestClient, path: str) -> tuple[int, str | None]:
    """The status and the error, if there is one."""
    response = client.get(path)
    return response.status_code, (response.json() or {}).get("error")


@pytest.mark.parametrize("path", ["/account", "/approved", "/own-tutor", "/owner"])
def test_no_session_is_refused_everywhere(client: TestClient, path: str) -> None:
    assert get(client, path) == NO_SESSION


@pytest.mark.parametrize(
    "headers",
    [
        {"cookie": "__session=nonsense"},
        {"authorization": "Bearer ak_an_api_key"},
        {"authorization": "Bearer mt_a_machine_token"},
    ],
)
def test_anything_but_a_valid_session_is_401(client: TestClient, headers: dict[str, str]) -> None:
    assert client.get("/account", headers=headers).status_code == 401


@pytest.mark.parametrize(
    ("role", "has_tutor", "expected"),
    [
        (
            WorkspaceRole.PENDING,
            False,
            {"/account": OK, "/approved": PENDING, "/own-tutor": PENDING, "/owner": NOT_OWNER},
        ),
        (
            WorkspaceRole.TUTOR,
            True,
            {"/account": OK, "/approved": OK, "/own-tutor": OK, "/owner": NOT_OWNER},
        ),
        (
            WorkspaceRole.OWNER,
            False,
            {"/account": OK, "/approved": OK, "/own-tutor": NO_TUTOR, "/owner": OK},
        ),
        (
            WorkspaceRole.OWNER,
            True,
            {"/account": OK, "/approved": OK, "/own-tutor": OK, "/owner": OK},
        ),
    ],
)
def test_what_each_role_gets_through(
    client: TestClient,
    sign_in: SignIn,
    make_account: MakeAccount,
    make_tutor: Callable[[str], int],
    role: WorkspaceRole,
    has_tutor: bool,
    expected: dict[str, tuple[int, str | None]],
) -> None:
    make_account("ada", role, make_tutor("ada") if has_tutor else None)
    sign_in("ada")
    assert {path: get(client, path) for path in expected} == expected


def test_a_stranger_starts_as_pending(
    client: TestClient, session: Session, sign_in: SignIn
) -> None:
    sign_in("stranger")
    assert get(client, "/approved") == PENDING
    account = find_by_clerk_id(session, "stranger")
    assert account is not None and account.role is WorkspaceRole.PENDING


def test_a_new_user_with_no_verified_email_is_403(client: TestClient) -> None:
    user = ClerkUser(id="ada", name="Ada", verified_email=None)
    app.dependency_overrides[get_clerk_user] = lambda: user
    assert get(client, "/account") == UNVERIFIED


def test_only_the_owner_can_edit_another_tutors_things() -> None:
    def account(role: WorkspaceRole, tutor_id: int | None) -> WorkspaceAccount:
        return WorkspaceAccount(
            clerk_user_id="x", email="x", display_name="x", role=role, tutor_id=tutor_id
        )

    assert can_edit(account(WorkspaceRole.TUTOR, 1), 1)
    assert not can_edit(account(WorkspaceRole.TUTOR, 1), 2)
    assert not can_edit(account(WorkspaceRole.TUTOR, None), 2)
    assert can_edit(account(WorkspaceRole.OWNER, None), 2)


def test_an_unknown_path_has_the_frontends_error_shape(client: TestClient) -> None:
    response = client.get("/api/nothing-here")
    assert response.status_code == 404
    assert response.json() == {"error": "Not found."}
