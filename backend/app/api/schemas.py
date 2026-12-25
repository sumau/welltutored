"""The shapes the API sends and accepts. Kept apart from the tables in models.py,
so a private column can't reach a response, or be set by a request, by accident."""

from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, StringConstraints
from pydantic.alias_generators import to_camel

from app.core.db import MAX_INTEGER
from app.domain.enquiries import DeliveryStatus
from app.domain.resources import ResourceType
from app.domain.services import NOTE_MAX_LENGTH, Intake, PriceUnit, WayToLearn
from app.domain.tutors import TutorAccent
from app.models import (
    ResourceSection,
    ResourceStatus,
    TeachingPoint,
    TutorProfileStatus,
    WorkspaceRole,
)


class ApiModel(BaseModel):
    """Base for every shape: `price_pence` here is `pricePence` in the JSON.

    `from_attributes` lets `model_validate` read a table row as well as a dict.
    """

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class Error(ApiModel):
    """The body of every error, whatever its status."""

    error: str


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


class TutorFields(ApiModel):
    """What PublicTutor and WorkspaceTutor share. A field added here is public."""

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
    availability: Annotated[str, Field(max_length=120)]
    intake: Intake
    tint: str
    resources: list[PublicResource]


class PublicTutor(TutorFields):
    """Everything a visitor may know about a Tutor. A column of the tutors table
    that isn't named here or in TutorFields, such as profile_status, is never sent."""

    teaching_points: Annotated[list[PublicTeachingPoint], Field(max_length=3)]


class PublicTutorProfile(PublicTutor):
    services: list[PublicService]  # current
    past_services: list[PublicService]


# What the Workspace shows. Only signed-in people see these.


class WorkspaceEnquiry(ApiModel):
    id: int
    tutor_id: int
    tutor_name: str
    name: str
    email: str
    student_name: str
    student_age: str
    subject_level: str
    message: str
    delivery_status: DeliveryStatus
    created_at: datetime


class WorkspaceService(PublicService):
    ended: bool


class WorkspaceResource(ApiModel):
    """A Resource as its editor shows it, drafts included."""

    id: int
    slug: str
    tutor_id: int
    tutor_name: str
    title: str
    subject: str
    level: str
    type: ResourceType
    read_minutes: int
    excerpt: str
    body: str
    sections: list[ResourceSection]
    published_at: date
    tint: str
    status: ResourceStatus


class WorkspaceTutor(TutorFields):
    """A Tutor as the Workspace edits them."""

    tint: TutorAccent
    teaching_points: list[TeachingPoint]  # as written, so a draft's can be half-finished
    profile_status: TutorProfileStatus


class WorkspaceSession(ApiModel):
    """Who is signed in, and the profile they edit if they have one."""

    id: int
    role: WorkspaceRole
    email: str
    display_name: str
    available_tutor_accents: list[TutorAccent]
    tutor: WorkspaceTutor | None


class WorkspaceAccountDetails(ApiModel):
    """An account, with the Tutor profile assigned to it."""

    id: int
    role: WorkspaceRole
    email: str
    display_name: str
    tutor_id: int | None
    tutor_name: str | None
    tutor_profile_status: TutorProfileStatus | None


# What requests send. Anything not named here is ignored.


class EnquiryInput(ApiModel):
    name: Annotated[str, Field(min_length=2)]
    email: Annotated[str, Field(min_length=3, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    tutor_slug: Annotated[str, Field(min_length=1)]
    student_name: Annotated[str, Field(min_length=1)]
    student_age: Annotated[str, Field(min_length=1)]
    subject_level: Annotated[str, Field(min_length=1)]
    message: Annotated[str, Field(min_length=10)]


class EnquiryReceipt(ApiModel):
    id: int
    tutor_name: str
    received_at: datetime
    delivery_status: DeliveryStatus
    message: str


def may_be_left_out() -> Any:
    """For a field that a request may leave out but not send as null. `| None = None`
    would allow both. Its value means nothing when left out: read `sent()` instead."""
    return Field(default_factory=lambda: None)


class Changes(ApiModel):
    """Base for a request where leaving a field out differs from sending it empty."""

    def sent(self) -> dict[str, Any]:
        """Only the fields the request had, by their column names."""
        return self.model_dump(exclude_unset=True)


type ResourceTitle = Annotated[str, Field(min_length=3)]


class WorkspaceResourceInput(Changes):
    title: ResourceTitle
    subject: str = may_be_left_out()
    level: str = may_be_left_out()
    type: ResourceType = may_be_left_out()
    excerpt: str = may_be_left_out()
    body: str = may_be_left_out()
    sections: list[ResourceSection] = may_be_left_out()


class WorkspaceResourceUpdate(WorkspaceResourceInput):
    title: ResourceTitle = may_be_left_out()
    status: ResourceStatus = may_be_left_out()


# Strict, because "60" and true would otherwise be accepted as numbers.
type AtLeastOne = Annotated[StrictInt, Field(ge=1, le=MAX_INTEGER)]
type NotNegative = Annotated[StrictInt, Field(ge=0, le=MAX_INTEGER)]
# Only the shape is checked here. The route says when it isn't a real day.
type ServiceDay = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]


class WorkspaceServiceInput(Changes):
    """Null clears a field, as blank text does."""

    way: WayToLearn
    title: str | None = None
    note: Annotated[str, Field(max_length=NOTE_MAX_LENGTH)] | None = None
    description: str | None = None
    subject: str | None = None
    level: str | None = None
    price_pence: NotNegative | None = None
    price_unit: PriceUnit | None = None
    minutes: AtLeastOne | None = None
    intake: Intake = may_be_left_out()
    max_students: AtLeastOne | None = None
    starts_at: ServiceDay | None = None
    ends_at: ServiceDay | None = None
    meetings: AtLeastOne | None = None
    schedule: str | None = None


class WorkspaceServiceUpdate(WorkspaceServiceInput):
    way: WayToLearn = may_be_left_out()


class TutorProfileUpdate(Changes):
    name: str = may_be_left_out()
    first_name: str = may_be_left_out()
    last_name: str = may_be_left_out()
    initials: Annotated[str, Field(max_length=4)] = may_be_left_out()
    subjects: Annotated[list[str], Field(max_length=3)] = may_be_left_out()
    profile_summary: Annotated[str, Field(max_length=200)] = may_be_left_out()
    university: str = may_be_left_out()
    qualification: str = may_be_left_out()
    experience: Annotated[str, Field(max_length=4000)] = may_be_left_out()
    education: Annotated[str, Field(max_length=4000)] = may_be_left_out()
    teaching_intro: Annotated[str, Field(max_length=200)] = may_be_left_out()
    teaching_points: Annotated[list[TeachingPoint], Field(max_length=3)] = may_be_left_out()
    availability: Annotated[str, Field(max_length=120)] = may_be_left_out()
    tint: TutorAccent = may_be_left_out()
    status: Literal["draft", "published"] = may_be_left_out()


class TutorStubInput(ApiModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2)]


class WorkspaceAccountUpdate(ApiModel):
    role: WorkspaceRole
    tutor_id: AtLeastOne | None = None
