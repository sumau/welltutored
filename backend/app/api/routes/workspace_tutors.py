"""Managing Tutor profiles, for the Owner only. Mirrors src/api/routes/workspace-tutors.ts."""

from fastapi import APIRouter, HTTPException

from app.api.deps import OwnerAccount, PathId, SessionDep, get_tutor_or_404
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_workspace_tutor
from app.api.schemas import TutorStubInput, WorkspaceTutor
from app.crud.services import find_tutor_intake, find_tutor_intakes
from app.crud.tutors import (
    create_tutor,
    delete_tutor,
    list_tutors,
    new_draft_tutor,
    set_profile_status,
)
from app.domain.services import Intake, uk_today
from app.models import TutorProfileStatus

router = APIRouter()


def change_status(session: SessionDep, tutor_id: int, status: TutorProfileStatus) -> WorkspaceTutor:
    tutor = set_profile_status(session, get_tutor_or_404(session, tutor_id), status)
    return to_workspace_tutor(tutor, find_tutor_intake(session, tutor_id, uk_today()))


@router.get("/workspace/tutors")
def list_workspace_tutors(_owner: OwnerAccount, session: SessionDep) -> list[WorkspaceTutor]:
    """Live profiles, whatever their status. Unpublished edits aren't shown."""
    tutors = list_tutors(session)
    intakes = find_tutor_intakes(session, tutors, uk_today())
    return [to_workspace_tutor(tutor, intakes[tutor.id]) for tutor in tutors]


@router.post("/workspace/tutors", status_code=201)
@invalid_request_says("Please check the tutor profile fields.")
def create_workspace_tutor(
    body: TutorStubInput, _owner: OwnerAccount, session: SessionDep
) -> WorkspaceTutor:
    """A blank draft."""
    draft = new_draft_tutor(session, body.name)
    if draft is None:
        raise HTTPException(409, "All approved profile accents are already assigned.")
    # Full, because a new Tutor has no Services yet.
    return to_workspace_tutor(create_tutor(session, draft), Intake.FULL)


@router.post("/workspace/tutors/{id}")
@invalid_request_says("Invalid tutor profile.")
def archive_workspace_tutor(
    id: PathId, _owner: OwnerAccount, session: SessionDep
) -> WorkspaceTutor:
    return change_status(session, id, TutorProfileStatus.ARCHIVED)


@router.put("/workspace/tutors/{id}")
@invalid_request_says("Invalid tutor profile.")
def restore_workspace_tutor(
    id: PathId, _owner: OwnerAccount, session: SessionDep
) -> WorkspaceTutor:
    """As a draft, for the Tutor to publish again."""
    return change_status(session, id, TutorProfileStatus.DRAFT)


@router.delete("/workspace/tutors/{id}", status_code=204)
@invalid_request_says("Invalid tutor profile.")
def delete_workspace_tutor(id: PathId, _owner: OwnerAccount, session: SessionDep) -> None:
    delete_tutor(session, get_tutor_or_404(session, id))
