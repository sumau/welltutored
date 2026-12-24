"""Database queries about Resources. Mirrors src/crud/resources.ts.

Each one here is public: both the Resource and its Tutor must be published.
"""

from collections.abc import Sequence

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
