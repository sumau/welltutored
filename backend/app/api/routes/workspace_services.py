"""The signed-in Tutor's own Services. Mirrors src/api/routes/workspace-services.ts."""

from datetime import date

from fastapi import APIRouter

from app.api.deps import OwnTutorId, SessionDep
from app.api.schemas import ApiModel
from app.crud.services import list_tutor_services
from app.domain.services import (
    Intake,
    PriceUnit,
    WayToLearn,
    has_ended,
    in_service_order,
    uk_today,
)

router = APIRouter()


class WorkspaceService(ApiModel):
    id: int
    way: WayToLearn
    title: str | None
    note: str | None
    description: str | None
    subject: str | None
    level: str | None
    price_pence: int | None
    price_unit: PriceUnit | None
    minutes: int | None
    intake: Intake
    max_students: int | None
    starts_at: date | None
    ends_at: date | None
    meetings: int | None
    schedule: str | None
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
