"""Fixtures: a test gets one by naming it as an argument. Pytest finds this file itself."""

import os
from collections.abc import Callable, Generator
from typing import Any

import pytest
from alembic import command
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlmodel import Session

from app.api.deps import get_clerk_user, get_session
from app.core.clerk import ClerkUser
from app.main import app
from app.models import Tutor, WorkspaceAccount, WorkspaceRole
from tests.database import ALEMBIC, empty_database

# The suite needs no real Clerk key. Set here so it neither fails without one, as
# in CI, nor uses the one in .env.
os.environ["CLERK_SECRET_KEY"] = "sk_test_placeholder"
os.environ["TRUSTED_ORIGINS"] = "https://app.example"
os.environ["CORS_ORIGINS"] = ""
os.environ["PUBLIC_ORIGIN"] = ""


@pytest.fixture(scope="session")
def database_url() -> str:
    return os.environ.get(
        "TEST_DATABASE_URL", "postgres://postgres:postgres@localhost:5432/welltutored_test"
    )


@pytest.fixture(scope="session")
def engine(database_url: str) -> Generator[Engine]:
    """The test database, with every migration applied."""
    with empty_database(database_url) as engine:
        with pytest.MonkeyPatch.context() as environment:
            environment.setenv("DATABASE_URL", database_url)
            command.upgrade(ALEMBIC, "head")
        yield engine


@pytest.fixture
def session(engine: Engine) -> Generator[Session]:
    """A database session whose changes, commits included, are undone after the test."""
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()


@pytest.fixture
def client(session: Session) -> Generator[TestClient]:
    """Calls the API without a server. The route sees the test's own session."""
    app.dependency_overrides[get_session] = lambda: session
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def sign_in(client: TestClient) -> Callable[[str], None]:
    """`sign_in("ada")` makes later requests come from that Clerk user, whose
    verified email is ada@example.test. Clerk itself isn't called."""

    def sign_in_as(name: str) -> None:
        user = ClerkUser(id=name, name=name.title(), verified_email=f"{name}@example.test")
        app.dependency_overrides[get_clerk_user] = lambda: user

    return sign_in_as


@pytest.fixture
def make_account(session: Session) -> Callable[..., WorkspaceAccount]:
    """`make_account("ada", WorkspaceRole.TUTOR, tutor_id)` adds the account that
    `sign_in("ada")` signs in to."""

    def make(name: str, role: WorkspaceRole, tutor_id: int | None = None) -> WorkspaceAccount:
        account = WorkspaceAccount(
            clerk_user_id=name,
            email=f"{name}@example.test",
            display_name=name.title(),
            role=role,
            tutor_id=tutor_id,
        )
        session.add(account)
        session.commit()
        return account

    return make


@pytest.fixture
def make_tutor(session: Session) -> Callable[..., int]:
    """`make_tutor("ada")` adds a published Tutor and returns its id. Name any
    column to change it: `make_tutor("ada", availability="Weekends")`."""

    def make(slug: str, **changes: Any) -> int:
        columns: dict[str, Any] = {
            "slug": slug,
            "name": slug,
            "initials": "ST",
            "university": "Bristol",
            "qualification": "BA History",
            "tint": slug,  # must differ between Tutors
        }
        tutor = Tutor(**(columns | changes))
        session.add(tutor)
        session.commit()
        assert tutor.id is not None
        return tutor.id

    return make
