"""The signed-in Tutor's own Services. Mirrors src/api/routes/workspace-services.ts."""

from fastapi import APIRouter

from app.api.deps import OwnTutorId, SessionDep
from app.api.schemas import PublicService
from app.crud.services import list_tutor_services
from app.domain.services import has_ended, in_service_order, uk_today

router = APIRouter()


class WorkspaceService(PublicService):
    ended: bool


@router.get("/workspace/services")
def list_workspace_services(tutor_id: OwnTutorId, session: SessionDep) -> list[WorkspaceService]:
    today = uk_today()
    services = in_service_order(list_tutor_services(session, tutor_id))
    return [
        WorkspaceService.model_validate(
            {**service.model_dump(), "ended": has_ended(service.starts_at, service.ends_at, today)}
        )
        for service in services
    ]
