"""Who is signed in. Mirrors src/api/routes/workspace-session.ts."""

from fastapi import APIRouter

from app.api.deps import CurrentAccount, SessionDep
from app.api.presenters import saved_id, to_workspace_tutor
from app.api.schemas import WorkspaceSession, WorkspaceTutor
from app.crud.services import find_tutor_intake
from app.crud.tutors import available_accents, find_editable_tutor
from app.domain.services import uk_today
from app.domain.tutors import slug_base
from app.models import Tutor

router = APIRouter()


@router.get("/workspace/me")
def get_workspace_session(account: CurrentAccount, session: SessionDep) -> WorkspaceSession:
    """Open to a pending account, so it can see that it is waiting."""
    tutor: WorkspaceTutor | None = None
    if account.tutor_id is not None:
        live = session.get_one(Tutor, account.tutor_id)
        tutor = to_workspace_tutor(
            find_editable_tutor(session, live),
            find_tutor_intake(session, account.tutor_id, uk_today()),
            slug=slug_base(live.name),
        )
    return WorkspaceSession(
        id=saved_id(account),
        role=account.role,
        email=account.email,
        display_name=account.display_name,
        available_tutor_accents=available_accents(session, account.tutor_id),
        tutor=tutor,
    )
