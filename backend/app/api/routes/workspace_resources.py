"""Editing Resources. Mirrors src/api/routes/workspace-resources.ts.

A Tutor may change their own, and the Owner anyone's. Each route that changes one
loads it first, to know whose it is, then asks `can_edit`.

/workspace/articles is the old address of the same routes, left out of the contract.
"""

import secrets
from datetime import UTC, date, datetime
from typing import Any

from fastapi import APIRouter, HTTPException

from app.api.deps import ApprovedAccount, OwnTutorId, PathId, SessionDep, can_edit
from app.api.invalid_request import invalid_request_says
from app.api.presenters import resource_read_minutes, to_workspace_resource
from app.api.schemas import WorkspaceResource, WorkspaceResourceInput, WorkspaceResourceUpdate
from app.crud.resources import (
    create_resource,
    delete_resource,
    find_resource,
    list_resources,
    update_resource,
)
from app.domain.publishing import is_publishable_resource
from app.domain.resources import ResourceType
from app.domain.text import word_slug
from app.domain.tutors import normalise_accent
from app.models import Resource, ResourceStatus, Tutor, WorkspaceAccount, WorkspaceRole

router = APIRouter()


def utc_today() -> date:
    return datetime.now(UTC).date()


def new_resource_slug(title: str) -> str:
    """The title, and six random characters so that two can share a title."""
    return f"{word_slug(title) or 'resource'}-{secrets.token_hex(3)}"


def get_editable_resource(
    session: SessionDep, account: WorkspaceAccount, resource_id: int, refusal: str
) -> tuple[Resource, Tutor]:
    row = find_resource(session, resource_id)
    if row is None:
        raise HTTPException(404, "Resource not found")
    if not can_edit(account, row[0].tutor_id):
        raise HTTPException(403, refusal)
    return row


@router.get("/workspace/articles", include_in_schema=False)
@router.get("/workspace/resources")
def list_workspace_resources(
    account: ApprovedAccount, session: SessionDep
) -> list[WorkspaceResource]:
    """The account's Tutor's, or everyone's for an Owner with no Tutor profile."""
    if account.tutor_id is None and account.role != WorkspaceRole.OWNER:
        return []
    return [
        to_workspace_resource(resource, tutor)
        for resource, tutor in list_resources(session, account.tutor_id)
    ]


@router.post("/workspace/articles", status_code=201, include_in_schema=False)
@router.post("/workspace/resources", status_code=201)
@invalid_request_says("Please check the resource fields.")
def create_workspace_resource(
    body: WorkspaceResourceInput, tutor_id: OwnTutorId, session: SessionDep
) -> WorkspaceResource:
    """A draft, which needs only a title."""
    tutor = session.get_one(Tutor, tutor_id)
    blank: dict[str, Any] = {
        "subject": "",
        "level": "",
        "type": ResourceType.STUDY_NOTE,
        "excerpt": "",
        "body": "",
        "sections": [],
    }
    fields = blank | body.sent()
    resource = Resource(
        **fields,
        slug=new_resource_slug(body.title),
        tutor_id=tutor_id,
        read_minutes=resource_read_minutes(fields["body"], fields["sections"]),
        tint=normalise_accent(tutor.tint),
        published_at=utc_today(),
        status=ResourceStatus.DRAFT,
    )
    return to_workspace_resource(create_resource(session, resource), tutor)


@router.patch("/workspace/articles/{id}", include_in_schema=False)
@router.patch("/workspace/resources/{id}")
@invalid_request_says("Please check the resource fields.")
def update_workspace_resource(
    id: PathId, body: WorkspaceResourceUpdate, account: ApprovedAccount, session: SessionDep
) -> WorkspaceResource:
    """Fields left out stay as they are."""
    resource, tutor = get_editable_resource(session, account, id, "You cannot edit this resource.")
    changes = body.sent()
    # A copy, so that a refused change can't be saved.
    edited = Resource(**(resource.model_dump() | changes))
    changes["read_minutes"] = resource_read_minutes(edited.body, edited.sections)
    changes["tint"] = normalise_accent(tutor.tint)
    if changes.get("status") == ResourceStatus.PUBLISHED:
        if not is_publishable_resource(edited):
            raise HTTPException(400, "Complete the resource before publishing it.")
        changes["published_at"] = utc_today()
    return to_workspace_resource(update_resource(session, resource, changes), tutor)


@router.delete("/workspace/articles/{id}", status_code=204, include_in_schema=False)
@router.delete("/workspace/resources/{id}", status_code=204)
@invalid_request_says("Invalid resource.")
def delete_workspace_resource(id: PathId, account: ApprovedAccount, session: SessionDep) -> None:
    resource, _ = get_editable_resource(session, account, id, "You cannot delete this resource.")
    delete_resource(session, resource)
