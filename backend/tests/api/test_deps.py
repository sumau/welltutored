"""The parts of the trial that were set up in advance: sign-in, database and models."""

from collections.abc import Callable, Generator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.api.deps import ClerkUserId
from app.core.config import get_settings
from app.models import WorkspaceAccount, WorkspaceRole


@pytest.fixture
def whoami(monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient]:
    """A tiny app with one signed-in route, using the real Clerk check."""
    monkeypatch.setenv("CLERK_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setenv("DATABASE_URL", "postgres://unused")
    get_settings.cache_clear()
    whoami_app = FastAPI()

    @whoami_app.get("/whoami")
    def route(user_id: ClerkUserId) -> str:
        return user_id

    yield TestClient(whoami_app)
    get_settings.cache_clear()


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"cookie": "__session=nonsense"},
        {"authorization": "Bearer ak_an_api_key"},
        {"authorization": "Bearer mt_a_machine_token"},
    ],
)
def test_a_request_without_a_clerk_session_is_401(
    whoami: TestClient, headers: dict[str, str]
) -> None:
    assert whoami.get("/whoami", headers=headers).status_code == 401


def test_an_unknown_path_has_the_frontends_error_shape(client: TestClient) -> None:
    response = client.get("/api/nothing-here")
    assert response.status_code == 404
    assert response.json() == {"error": "Not Found"}


def test_an_account_round_trips(session: Session, make_tutor: Callable[[str], int]) -> None:
    tutor_id = make_tutor("trial-tutor")
    session.add(
        WorkspaceAccount(
            clerk_user_id="trial-user",
            email="trial@example.test",
            display_name="Trial",
            role=WorkspaceRole.TUTOR,
            tutor_id=tutor_id,
        )
    )
    session.commit()
    session.expire_all()  # forget the Python copy, so the next line reads the database

    account = session.exec(
        select(WorkspaceAccount).where(WorkspaceAccount.clerk_user_id == "trial-user")
    ).one()
    assert account.role is WorkspaceRole.TUTOR
    assert account.tutor_id == tutor_id
    assert account.created_at is not None
