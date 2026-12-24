"""The signed-in Tutor's own Services. Mirrors src/api/routes/workspace-services.ts.

Theirs alone: the Owner can't change another Tutor's here, so each query filters by
the account's own Tutor. A change goes live straight away while they are published.
"""

from datetime import date
from typing import Any

from fastapi import APIRouter, HTTPException

from app.api.deps import OwnTutorId, PathId, SessionDep
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_workspace_service
from app.api.schemas import WorkspaceService, WorkspaceServiceInput, WorkspaceServiceUpdate
from app.crud.services import (
    create_service,
    delete_service,
    find_tutor_service,
    list_tutor_services,
    update_service,
)
from app.domain.services import in_service_order, service_dates_problem, uk_today
from app.domain.subjects import SUBJECTS
from app.models import Service

router = APIRouter()

TEXT_FIELDS = ("title", "note", "description", "subject", "level", "schedule")
DATE_FIELDS = ("starts_at", "ends_at")


def get_own_service(session: SessionDep, tutor_id: int, service_id: int) -> Service:
    service = find_tutor_service(session, tutor_id, service_id)
    if service is None:
        raise HTTPException(404, "Service not found")
    return service


def service_changes(body: WorkspaceServiceInput, current: Service | None = None) -> dict[str, Any]:
    """The columns to set. 400 if the Service wouldn't make sense with them, counting
    what `current` already has."""
    changes = body.sent()
    for field in TEXT_FIELDS:
        if field in changes:
            changes[field] = (changes[field] or "").strip() or None
    if changes.get("subject") and changes["subject"] not in SUBJECTS:
        raise HTTPException(400, "Choose a subject from the list.")
    for field in DATE_FIELDS:
        if changes.get(field):
            try:
                changes[field] = date.fromisoformat(changes[field])
            except ValueError:
                raise HTTPException(400, "Please check the dates.") from None

    after = (current.model_dump() if current else {}) | changes
    if problem := service_dates_problem(after.get("starts_at"), after.get("ends_at")):
        raise HTTPException(400, problem)
    if after.get("price_unit") and after.get("price_pence") is None:
        raise HTTPException(400, "Give a price before saying what it covers.")
    # Meetings and a schedule only mean something on set dates.
    if after.get("starts_at") is None:
        changes |= {"meetings": None, "schedule": None}
    return changes


@router.get("/workspace/services")
def list_workspace_services(tutor_id: OwnTutorId, session: SessionDep) -> list[WorkspaceService]:
    today = uk_today()
    services = in_service_order(list_tutor_services(session, tutor_id))
    return [to_workspace_service(service, today) for service in services]


@router.post("/workspace/services", status_code=201)
@invalid_request_says("Please check the service fields.")
def create_workspace_service(
    body: WorkspaceServiceInput, tutor_id: OwnTutorId, session: SessionDep
) -> WorkspaceService:
    service = create_service(session, Service(**service_changes(body), tutor_id=tutor_id))
    return to_workspace_service(service, uk_today())


@router.patch("/workspace/services/{id}")
@invalid_request_says("Please check the service fields.")
def update_workspace_service(
    id: PathId, body: WorkspaceServiceUpdate, tutor_id: OwnTutorId, session: SessionDep
) -> WorkspaceService:
    """Fields left out stay as they are; null clears one."""
    current = get_own_service(session, tutor_id, id)
    service = update_service(session, current, service_changes(body, current))
    return to_workspace_service(service, uk_today())


@router.delete("/workspace/services/{id}", status_code=204)
@invalid_request_says("Invalid service.")
def delete_workspace_service(id: PathId, tutor_id: OwnTutorId, session: SessionDep) -> None:
    delete_service(session, get_own_service(session, tutor_id, id))
