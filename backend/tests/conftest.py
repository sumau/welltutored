"""Fixtures: a test gets one by naming it as an argument. Pytest finds this file itself."""

import os
from collections.abc import Callable, Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text
from sqlmodel import Session

from app.api.deps import get_clerk_user_id, get_session
from app.core.config import get_settings
from app.core.db import make_engine
from app.main import app

# The suite needs no real Clerk key. Set here so it neither fails without one, as
# in CI, nor uses the one in .env.
os.environ["CLERK_SECRET_KEY"] = "sk_test_placeholder"


@pytest.fixture(scope="session")
def engine() -> Engine:
    # Never DATABASE_URL, so a test can't change application data.
    url = os.environ.get(
        "TEST_DATABASE_URL", "postgres://postgres:postgres@localhost:5432/welltutored_test"
    )
    assert url != get_settings().database_url, "The test database must be a separate one"
    return make_engine(url)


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
    """`sign_in("some-id")` makes later requests come from that Clerk user."""

    def sign_in_as(clerk_user_id: str) -> None:
        app.dependency_overrides[get_clerk_user_id] = lambda: clerk_user_id

    return sign_in_as


@pytest.fixture
def make_tutor(session: Session) -> Callable[[str], int]:
    """`make_tutor("ada")` adds a Tutor and returns its id. Plain SQL, as there is
    no Tutor class yet."""

    def make(slug: str) -> int:
        tutor_id = session.connection().scalar(
            text(
                "insert into tutors (slug, name, initials, university, qualification, tint)"
                " values (:slug, :slug, 'ST', 'Bristol', 'BA History', :slug) returning id"
            ),
            {"slug": slug},
        )
        assert isinstance(tutor_id, int)
        return tutor_id

    return make
