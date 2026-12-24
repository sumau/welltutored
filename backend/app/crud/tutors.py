"""Database queries about Tutors. Mirrors src/crud/tutors.ts."""

from itertools import count

from sqlmodel import Session, select

from app.domain.tutors import APPROVED_ACCENTS, initials, normalise_accent, slug_base
from app.models import Tutor, TutorProfileStatus


def new_draft_tutor(session: Session, name: str) -> Tutor | None:
    """A blank draft profile with a free accent and a unique slug, not yet saved.
    None if every approved accent is taken."""
    tutors = session.exec(select(Tutor)).all()

    used_accents = {normalise_accent(tutor.tint) for tutor in tutors}
    accent = next((accent for accent in APPROVED_ACCENTS if accent not in used_accents), None)
    if accent is None:
        return None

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
