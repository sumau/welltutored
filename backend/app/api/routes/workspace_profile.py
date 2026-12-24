"""The signed-in Tutor's own profile. Mirrors src/api/routes/workspace-profile.ts.

Saving as a draft leaves the live profile alone. Publishing replaces it, and drops
the draft.
"""

from fastapi import APIRouter, HTTPException
from sqlalchemy.exc import IntegrityError

from app.api.deps import OwnTutorId, SessionDep, get_tutor_or_404
from app.api.invalid_request import invalid_request_says
from app.api.presenters import saved_id, to_workspace_tutor
from app.api.schemas import TutorProfileUpdate, WorkspaceTutor
from app.crud.resources import list_tutor_published_resources
from app.crud.services import find_tutor_intake
from app.crud.tutors import (
    available_accents,
    delete_draft,
    find_editable_tutor,
    publish_tutor_profile,
    save_tutor_draft,
)
from app.domain.publishing import is_publishable_profile
from app.domain.services import uk_today
from app.domain.subjects import tutor_subjects_problem
from app.domain.text import truncate_at_word
from app.domain.tutors import normalise_accent, slug_base, split_name
from app.models import Tutor, TutorProfileStatus

router = APIRouter()

ACCENT_TAKEN = "That profile accent is already in use by another tutor."


def edited_profile(editable: Tutor, body: TutorProfileUpdate) -> Tutor:
    """`editable`, a copy, with the request's changes. Fields left out stay as they are."""
    changes = body.sent()
    changes.pop("status", None)
    # `name` is from before first and last names were separate, and only fills in a
    # blank one.
    editable.first_name, editable.last_name = split_name(
        changes.pop("name", editable.name), editable.first_name, editable.last_name
    )
    editable.tint = normalise_accent(editable.tint)
    for column, value in changes.items():
        setattr(editable, column, value)
    names = (editable.first_name, editable.last_name)
    editable.name = " ".join(name for name in names if name) or editable.name
    for column in ("experience", "education", "availability"):
        setattr(editable, column, getattr(editable, column).strip())
    return editable


def show_profile(session: SessionDep, tutor: Tutor) -> WorkspaceTutor:
    tutor_id = saved_id(tutor)
    return to_workspace_tutor(
        find_editable_tutor(session, tutor),
        find_tutor_intake(session, tutor_id, uk_today()),
        list_tutor_published_resources(session, tutor_id),
        # A draft can change the name, but the live profile keeps its address.
        slug=slug_base(tutor.name),
    )


@router.patch("/workspace/profile")
@invalid_request_says("Please check the profile fields.")
def update_workspace_profile(
    body: TutorProfileUpdate, tutor_id: OwnTutorId, session: SessionDep
) -> WorkspaceTutor:
    """With no `status`, a profile with a draft stays a draft, and a live one changes live."""
    sent = body.sent()
    if problem := tutor_subjects_problem(sent.get("subjects", [])):
        raise HTTPException(400, problem)
    tutor = get_tutor_or_404(session, tutor_id)
    if tutor.profile_status == TutorProfileStatus.ARCHIVED:
        raise HTTPException(409, "Restore the tutor profile before editing it.")
    if "tint" in sent and sent["tint"] not in available_accents(session, tutor_id):
        raise HTTPException(409, ACCENT_TAKEN)

    editable = find_editable_tutor(session, tutor)
    status = sent.get("status", editable.profile_status)
    edited = edited_profile(editable, body)
    publishing = status == TutorProfileStatus.PUBLISHED
    if publishing and not is_publishable_profile(edited):
        raise HTTPException(400, "Complete the profile before publishing it.")
    edited.teaching_intro = truncate_at_word(edited.teaching_intro, 200)

    if publishing:
        try:
            publish_tutor_profile(session, tutor, edited)
        except IntegrityError:
            # Someone else took the accent since it was checked above.
            session.rollback()
            raise HTTPException(409, ACCENT_TAKEN) from None
    else:
        save_tutor_draft(session, tutor, edited)
    return show_profile(session, tutor)


@router.delete("/workspace/profile/draft")
def discard_workspace_profile_draft(tutor_id: OwnTutorId, session: SessionDep) -> WorkspaceTutor:
    """Back to the live profile."""
    tutor = get_tutor_or_404(session, tutor_id)
    if tutor.profile_status != TutorProfileStatus.PUBLISHED:
        raise HTTPException(409, "There is no published profile to restore.")
    delete_draft(session, tutor)
    return show_profile(session, tutor)
