"""Database queries about Tutors. Mirrors src/crud/tutors.ts."""

from collections.abc import Sequence
from itertools import count

from sqlalchemy import delete, func
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session, col, select

from app.domain.tutors import (
    APPROVED_ACCENTS,
    TutorAccent,
    initials,
    normalise_accent,
    slug_base,
)
from app.models import Tutor, TutorProfileDraft, TutorProfileStatus

# What a Tutor edits, held both in their live profile and in their draft.
PROFILE_COLUMNS = TutorProfileDraft.model_fields.keys() - {
    "id",
    "tutor_id",
    "created_at",
    "updated_at",
}


def list_published_tutors(session: Session) -> Sequence[Tutor]:
    """In the site's order."""
    return session.exec(
        select(Tutor)
        .where(Tutor.profile_status == TutorProfileStatus.PUBLISHED)
        .order_by(col(Tutor.sort_order))
    ).all()


def find_published_tutor(session: Session, slug: str) -> Tutor | None:
    """The published Tutor at this address. The stored slug wins, then the one made
    from their name, which is the one the site links to."""
    tutors = list_published_tutors(session)
    by_stored_slug = (tutor for tutor in tutors if tutor.slug == slug)
    by_name = (tutor for tutor in tutors if slug_base(tutor.name) == slug)
    return next(by_stored_slug, None) or next(by_name, None)


def list_tutors(session: Session) -> Sequence[Tutor]:
    """Every Tutor, whatever their status, in the site's order."""
    return session.exec(select(Tutor).order_by(col(Tutor.sort_order))).all()


def available_accents(session: Session, tutor_id: int | None) -> list[TutorAccent]:
    """The approved accents that no other Tutor has. This Tutor's own is included."""
    used_by_others = {
        normalise_accent(tutor.tint) for tutor in list_tutors(session) if tutor.id != tutor_id
    }
    return [accent for accent in APPROVED_ACCENTS if accent not in used_by_others]


def create_tutor(session: Session, tutor: Tutor) -> Tutor:
    session.add(tutor)
    session.commit()
    session.refresh(tutor)
    return tutor


def set_profile_status(session: Session, tutor: Tutor, status: TutorProfileStatus) -> Tutor:
    tutor.profile_status = status
    session.commit()
    session.refresh(tutor)
    return tutor


def delete_tutor(session: Session, tutor: Tutor) -> None:
    """Takes their Resources, Services and draft too. The database refuses to delete
    a Tutor with Enquiries."""
    session.delete(tutor)
    session.commit()


def find_editable_tutor(session: Session, tutor: Tutor) -> Tutor:
    """The Tutor as they edit themselves: their draft, if any, over their live profile.

    Always a copy that the session doesn't know about, so changing it saves nothing."""
    session.refresh(tutor)
    editable = Tutor(**tutor.model_dump())
    draft = session.exec(
        select(TutorProfileDraft).where(TutorProfileDraft.tutor_id == tutor.id)
    ).first()
    if draft:
        for column in PROFILE_COLUMNS:
            setattr(editable, column, getattr(draft, column))
        if tutor.profile_status != TutorProfileStatus.ARCHIVED:
            editable.profile_status = TutorProfileStatus.DRAFT
    return editable


def save_tutor_draft(session: Session, tutor: Tutor, edited: Tutor) -> None:
    """Keep the edited profile as the Tutor's draft. Their live profile stays as it is."""
    profile = {column: getattr(edited, column) for column in PROFILE_COLUMNS}
    session.execute(
        insert(TutorProfileDraft)
        .values(tutor_id=tutor.id, **profile)
        .on_conflict_do_update(
            index_elements=["tutor_id"], set_={**profile, "updated_at": func.now()}
        )
    )
    session.commit()


def publish_tutor_profile(session: Session, tutor: Tutor, edited: Tutor) -> None:
    """Make the edited profile live and drop the draft, together."""
    for column in PROFILE_COLUMNS:
        setattr(tutor, column, getattr(edited, column))
    tutor.profile_status = TutorProfileStatus.PUBLISHED
    delete_draft(session, tutor)


def delete_draft(session: Session, tutor: Tutor) -> None:
    session.execute(delete(TutorProfileDraft).where(col(TutorProfileDraft.tutor_id) == tutor.id))
    session.commit()


def new_draft_tutor(session: Session, name: str) -> Tutor | None:
    """A blank draft profile with a free accent and a unique slug, not yet saved.
    None if every approved accent is taken."""
    accent = next(iter(available_accents(session, None)), None)
    if accent is None:
        return None
    tutors = list_tutors(session)

    # ada-lovelace, then ada-lovelace-2, ada-lovelace-3...
    base = slug_base(name)
    used_slugs = {slug for tutor in tutors for slug in (tutor.slug, slug_base(tutor.name))}
    candidates = (base if number == 1 else f"{base}-{number}" for number in count(1))
    slug = next(slug for slug in candidates if slug not in used_slugs)

    first_name, *other_names = name.split()
    return Tutor(
        slug=slug,
        profile_status=TutorProfileStatus.DRAFT,
        name=" ".join([first_name, *other_names]),
        first_name=first_name,
        last_name=" ".join(other_names),
        initials=initials(name),
        university="",
        qualification="",
        tint=accent,
        sort_order=len(tutors),  # last
    )
