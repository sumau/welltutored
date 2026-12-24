"""Database queries about Services. Mirrors src/crud/services.ts."""

from collections.abc import Sequence

from sqlmodel import Session, select

from app.models import Service


def list_tutor_services(session: Session, tutor_id: int) -> Sequence[Service]:
    """Every one of a Tutor's Services, past included, in no set order."""
    return session.exec(select(Service).where(Service.tutor_id == tutor_id)).all()
