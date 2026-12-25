"""Published Resources. Mirrors the resource routes in src/api/routes/content.ts."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from pydantic.json_schema import SkipJsonSchema

from app.api.deps import SessionDep
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_public_resource
from app.api.schemas import PublicResourceDetail, PublicResourceSection, ResourcePage
from app.core.db import MAX_INTEGER
from app.crud.resources import (
    find_published_resource,
    list_published_resources,
    search_published_resources,
)

router = APIRouter()


@router.get("/resources")
@invalid_request_says("Give `page` as 1 or more, and `pageSize` from 1 to 24.")
def list_resources(
    session: SessionDep,
    # SkipJsonSchema: a web address can't hold a null, so the contract shouldn't offer one.
    subject: str | SkipJsonSchema[None] = None,
    query: str | SkipJsonSchema[None] = None,
    page: Annotated[int, Query(ge=1, le=MAX_INTEGER)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=24)] = 9,
) -> ResourcePage:
    rows, total = search_published_resources(session, subject, query, page, page_size)
    return ResourcePage(
        items=[to_public_resource(resource, tutor) for resource, tutor in rows],
        page=page,
        page_size=page_size,
        total=total,
        has_more=page * page_size < total,
    )


@router.get("/resources/{slug}")
def get_resource(slug: str, session: SessionDep) -> PublicResourceDetail:
    row = find_published_resource(session, slug)
    if row is None:
        raise HTTPException(404, "Resource not found")

    resource, tutor = row
    by_same_tutor = list_published_resources(session, resource.tutor_id)
    related = [other for other, _ in by_same_tutor if other.id != resource.id][:3]
    return PublicResourceDetail(
        **to_public_resource(resource, tutor).model_dump(),
        body=resource.body,
        sections=[PublicResourceSection.model_validate(section) for section in resource.sections],
        related=[to_public_resource(other, tutor) for other in related],
    )
