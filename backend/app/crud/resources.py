"""Database queries about Resources. Mirrors src/crud/resources.ts.

The ones named "published" are public: both the Resource and its Tutor must be
published. The rest are for the Workspace, and the route checks who may use them.
"""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func
from sqlmodel import Session, col, or_, select

from app.models import Resource, ResourceStatus, Tutor, TutorProfileStatus

SCIENCES = ("Biology", "Physics", "Chemistry")

IS_PUBLIC = (
    col(Resource.status) == ResourceStatus.PUBLISHED,
    col(Tutor.profile_status) == TutorProfileStatus.PUBLISHED,
)


def list_published_resources(
    session: Session, tutor_id: int | None = None
) -> Sequence[tuple[Resource, Tutor]]:
    """Every public Resource, oldest first; one Tutor's when given."""
    query = select(Resource, Tutor).join(Tutor).where(*IS_PUBLIC)
    if tutor_id is not None:
        query = query.where(Resource.tutor_id == tutor_id)
    return session.exec(query.order_by(col(Resource.id))).all()


def search_published_resources(
    session: Session, subject: str | None, text: str | None, page: int, page_size: int
) -> tuple[Sequence[tuple[Resource, Tutor]], int]:
    """One page of the public Resources that match, and how many match in all."""
    filters = [*IS_PUBLIC]
    if subject:
        subjects = SCIENCES if subject == "Science" else (subject,)
        filters.append(col(Resource.subject).in_(subjects))
    if text:
        pattern = f"%{text}%"
        filters.append(
            or_(
                col(Resource.title).ilike(pattern),
                col(Resource.excerpt).ilike(pattern),
                col(Tutor.name).ilike(pattern),
            )
        )

    rows = session.exec(
        select(Resource, Tutor)
        .join(Tutor)
        .where(*filters)
        .order_by(col(Resource.id))
        .limit(page_size)
        .offset((page - 1) * page_size)
    ).all()
    total = session.exec(
        select(func.count()).select_from(Resource).join(Tutor).where(*filters)
    ).one()
    return rows, total


def find_published_resource(session: Session, slug: str) -> tuple[Resource, Tutor] | None:
    return session.exec(
        select(Resource, Tutor).join(Tutor).where(*IS_PUBLIC, Resource.slug == slug)
    ).first()


def list_resources(
    session: Session, tutor_id: int | None = None
) -> Sequence[tuple[Resource, Tutor]]:
    """Every Resource, drafts included; one Tutor's when given."""
    query = select(Resource, Tutor).join(Tutor)
    if tutor_id is not None:
        query = query.where(Resource.tutor_id == tutor_id)
    return session.exec(query.order_by(col(Resource.id))).all()


def list_tutor_published_resources(
    session: Session, tutor_id: int
) -> Sequence[tuple[Resource, Tutor]]:
    """Like list_published_resources, but whatever the Tutor's own status, because
    they still see their Resources while their profile is a draft."""
    return [
        (resource, tutor)
        for resource, tutor in list_resources(session, tutor_id)
        if resource.status == ResourceStatus.PUBLISHED
    ]


def find_resource(session: Session, resource_id: int) -> tuple[Resource, Tutor] | None:
    return session.exec(
        select(Resource, Tutor).join(Tutor).where(Resource.id == resource_id)
    ).first()


def create_resource(session: Session, resource: Resource) -> Resource:
    session.add(resource)
    session.commit()
    session.refresh(resource)
    return resource


def update_resource(session: Session, resource: Resource, changes: dict[str, Any]) -> Resource:
    """`changes` is new values by column name."""
    resource.sqlmodel_update(changes)
    session.commit()
    session.refresh(resource)
    return resource


def delete_resource(session: Session, resource: Resource) -> None:
    session.delete(resource)
    session.commit()
