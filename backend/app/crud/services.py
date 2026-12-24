"""Database queries about Services. Mirrors src/crud/services.ts.

`today` is always the UK calendar day. The public queries join the Tutor, and
leave out any Tutor who isn't published.
"""

from collections.abc import Sequence
from datetime import date
from typing import Any

from sqlalchemy import ColumnElement, func
from sqlmodel import Session, col, or_, select

from app.domain.services import Intake, tutor_intake
from app.models import Service, Tutor, TutorProfileStatus

# A dated Service's last day. Null when undated, so no comparison with it matches.
LAST_DAY = func.coalesce(col(Service.ends_at), col(Service.starts_at))

IS_PUBLIC = col(Tutor.profile_status) == TutorProfileStatus.PUBLISHED


def is_current(today: date) -> ColumnElement[bool]:
    """Undated, or not yet ended."""
    return or_(col(Service.starts_at).is_(None), LAST_DAY >= today)


def list_upcoming_services(session: Session, today: date) -> Sequence[tuple[Service, Tutor]]:
    """Dated Services that haven't ended, soonest start first."""
    return session.exec(
        select(Service, Tutor)
        .join(Tutor)
        .where(IS_PUBLIC, LAST_DAY >= today)
        .order_by(col(Service.starts_at), col(Service.id))
    ).all()


def list_past_services(
    session: Session, today: date, limit: int, tutor_id: int | None = None
) -> Sequence[tuple[Service, Tutor]]:
    """The most recently ended Services, latest first; one Tutor's when given."""
    query = select(Service, Tutor).join(Tutor).where(IS_PUBLIC, LAST_DAY < today)
    if tutor_id is not None:
        query = query.where(Service.tutor_id == tutor_id)
    return session.exec(query.order_by(LAST_DAY.desc(), col(Service.id).desc()).limit(limit)).all()


def list_current_services(session: Session, today: date) -> Sequence[tuple[Service, Tutor]]:
    """Every current Service, in the site's order of Tutors."""
    return session.exec(
        select(Service, Tutor)
        .join(Tutor)
        .where(IS_PUBLIC, is_current(today))
        .order_by(col(Tutor.sort_order), col(Tutor.id))
    ).all()


def list_current_tutor_services(session: Session, tutor_id: int, today: date) -> Sequence[Service]:
    """One Tutor's current Services, in no set order."""
    return session.exec(
        select(Service).where(Service.tutor_id == tutor_id, is_current(today))
    ).all()


def list_tutor_services(session: Session, tutor_id: int) -> Sequence[Service]:
    """Every one of a Tutor's Services, past included, in no set order."""
    return session.exec(select(Service).where(Service.tutor_id == tutor_id)).all()


def find_tutor_intakes(
    session: Session, tutors: Sequence[Tutor], today: date
) -> dict[int | None, Intake]:
    """Each Tutor's Intake by their id, in one query."""
    ids = {tutor.id for tutor in tutors}
    services = session.exec(select(Service).where(col(Service.tutor_id).in_(ids))).all()
    return {
        id: tutor_intake((service for service in services if service.tutor_id == id), today)
        for id in ids
    }


def find_tutor_intake(session: Session, tutor_id: int, today: date) -> Intake:
    return tutor_intake(list_tutor_services(session, tutor_id), today)


def find_tutor_service(session: Session, tutor_id: int, service_id: int) -> Service | None:
    """None for another Tutor's Service, as for one that doesn't exist."""
    return session.exec(
        select(Service).where(Service.id == service_id, Service.tutor_id == tutor_id)
    ).first()


def create_service(session: Session, service: Service) -> Service:
    session.add(service)
    session.commit()
    session.refresh(service)
    return service


def update_service(session: Session, service: Service, changes: dict[str, Any]) -> Service:
    """`changes` is new values by column name."""
    service.sqlmodel_update(changes)
    session.commit()
    session.refresh(service)
    return service


def delete_service(session: Session, service: Service) -> None:
    session.delete(service)
    session.commit()
