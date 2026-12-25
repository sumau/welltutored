from collections.abc import Callable

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, col, func, select

from app import seed
from app.core.config import Settings
from app.models import Resource, Service, Tutor
from app.seed import add_sample_content, sample_tutors


def row_counts(session: Session) -> list[int]:
    return [
        session.exec(select(func.count()).select_from(table)).one()
        for table in (Tutor, Resource, Service)
    ]


def test_the_public_site_shows_every_sample_tutor_and_each_intake(
    session: Session, client: TestClient
) -> None:
    add_sample_content(session)

    intakes = {tutor["slug"]: tutor["intake"] for tutor in client.get("/api/tutors").json()}

    assert {tutor.slug: intakes.get(tutor.slug) for tutor in sample_tutors()} == {
        "maya-shah": "accepting",
        "sophie-williams": "limited",
        "amina-patel": "accepting",  # from her weekly group
        "clara-montgomery-abernethy": "limited",
        "nora-lewis": "full",
    }


def test_running_it_again_adds_nothing_and_keeps_changes(session: Session) -> None:
    add_sample_content(session)
    before = row_counts(session)
    maya = session.exec(select(Tutor).where(Tutor.slug == "maya-shah")).one()
    maya.availability = "Changed by hand"
    session.commit()

    add_sample_content(session)

    assert row_counts(session) == before
    session.refresh(maya)
    assert maya.availability == "Changed by hand"


def test_it_puts_back_only_what_is_missing(
    session: Session, make_tutor: Callable[..., int]
) -> None:
    own_tutor = make_tutor("ada")
    add_sample_content(session)
    before = row_counts(session)
    session.delete(
        session.exec(select(Resource).where(col(Resource.slug) == "kinder-way-to-revise")).one()
    )
    session.commit()

    add_sample_content(session)

    assert row_counts(session) == before
    assert session.exec(select(Service).where(Service.tutor_id == own_tutor)).all() == []


def test_it_refuses_where_there_is_a_public_origin(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(clerk_secret_key="sk_test", public_origin="https://site.example")
    monkeypatch.setattr(seed, "get_settings", lambda: settings)
    monkeypatch.setattr(seed, "get_engine", lambda: pytest.fail("It opened the database"))

    with pytest.raises(SystemExit, match="Nothing was added"):
        seed.main()
