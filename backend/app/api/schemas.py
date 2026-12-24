"""The shapes the API sends. Kept apart from the tables in models.py, so a
private column can't reach a response by accident."""

from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.domain.resources import ResourceType
from app.domain.services import Intake, PriceUnit, WayToLearn


class ApiModel(BaseModel):
    """Base for every response: `price_pence` here is `pricePence` in the JSON.

    `from_attributes` lets `model_validate` read a table row as well as a dict.
    """

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class HealthStatus(ApiModel):
    status: Literal["ok", "unavailable"]


class PublicService(ApiModel):
    id: int
    way: WayToLearn
    title: str | None
    note: str | None
    description: str | None
    subject: str | None  # None means all its Tutor's subjects
    level: str | None
    price_pence: int | None  # 0 is free; None asks about price
    price_unit: PriceUnit | None
    minutes: int | None
    intake: Intake
    max_students: int | None
    starts_at: date | None
    ends_at: date | None
    meetings: int | None
    schedule: str | None


class ListedService(PublicService):
    """A Service on What's on, with the Tutor who offers it."""

    subjects: list[str]  # its own subject, or all its Tutor's when it has none
    tutor_name: str
    tutor_slug: str
    tutor_tint: str
    tutor_intake: Intake


class TutorLink(ApiModel):
    name: str
    slug: str
    tint: str


class WayToLearnInfo(ApiModel):
    way: WayToLearn
    label: str
    plural: str
    short: str
    description: str
    tutors: list[TutorLink]


class PublicResource(ApiModel):
    """A Resource in a list, without its text."""

    id: int
    slug: str
    title: str
    tutor_slug: str
    tutor_name: str
    tutor_tint: str
    subject: str
    level: str
    type: ResourceType
    read_minutes: int
    excerpt: str
    published_at: date
    tint: str


class ResourcePage(ApiModel):
    items: list[PublicResource]
    page: int
    page_size: int
    total: int
    has_more: bool


class PublicResourceSection(ApiModel):
    id: str
    heading: str
    body: str


class PublicResourceDetail(PublicResource):
    body: str
    sections: list[PublicResourceSection]
    related: list[PublicResource]


class PublicTeachingPoint(ApiModel):
    title: Annotated[str, Field(min_length=2)]
    body: Annotated[str, Field(min_length=10)]


class PublicTutor(ApiModel):
    """Everything a visitor may know about a Tutor. A column of the tutors table
    that isn't named here, such as profile_status, is never sent."""

    id: int
    slug: str
    name: str
    first_name: str
    last_name: str
    initials: str
    subjects: list[str]  # main subject first
    profile_summary: Annotated[str, Field(max_length=200)]
    university: str
    qualification: str
    experience: Annotated[str, Field(max_length=4000)]
    education: Annotated[str, Field(max_length=4000)]
    teaching_intro: str
    teaching_points: Annotated[list[PublicTeachingPoint], Field(max_length=3)]
    availability: Annotated[str, Field(max_length=120)]
    intake: Intake
    tint: str
    resources: list[PublicResource]


class PublicTutorProfile(PublicTutor):
    services: list[PublicService]  # current
    past_services: list[PublicService]
