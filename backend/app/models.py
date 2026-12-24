"""The database tables. Mirrors src/models/.

Each class is one table, and each attribute one column. Changing a class doesn't
change the database: that takes a migration, in migrations/versions/.

A default is often given twice. `default` is what Python fills in, and
`server_default` is what Postgres fills in for a row inserted any other way.
"""

from datetime import date, datetime
from enum import StrEnum
from typing import Any, TypedDict

from sqlalchemy import CheckConstraint, Column, DateTime, Enum, Index, Text, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import AutoString, Field, SQLModel

from app.domain.services import Intake, PriceUnit, WayToLearn

# How a constraint is named when it isn't given a name. These are the names
# Drizzle gave them, so the tables match the ones already in production.
SQLModel.metadata.naming_convention = {
    "pk": "%(table_name)s_pkey",
    "uq": "%(table_name)s_%(column_0_name)s_unique",
    "fk": "%(table_name)s_%(column_0_name)s_%(referred_table_name)s_%(referred_column_0_name)s_fk",
}

EMPTY_TEXT = {"server_default": ""}


def pg_enum(values: type[StrEnum], name: str) -> Enum:
    """The Postgres enum type `name`. SQLAlchemy would otherwise store each
    member's Python name ("OWNER") rather than its value ("owner")."""
    return Enum(values, name=name, values_callable=lambda e: [member.value for member in e])


# These build a new Column on each call, because two tables can't share one.


def json_list() -> Any:
    """A list stored as JSON, empty by default. To change one, assign a new list:
    SQLAlchemy doesn't notice an append."""
    return Field(
        default_factory=list,
        sa_column=Column(JSONB, server_default=text("'[]'::jsonb"), nullable=False),
    )


def created_at_field() -> Any:
    """Set by the database when the row is inserted."""
    return Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False),
    )


def updated_at_field() -> Any:
    """Like created_at, and set again on every update made through SQLAlchemy."""
    return Field(
        default=None,
        sa_column=Column(
            DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
        ),
    )


class TutorProfileStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"
    ARCHIVED = "archived"


class ResourceStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"


class WorkspaceRole(StrEnum):
    OWNER = "owner"
    TUTOR = "tutor"
    PENDING = "pending"


class TeachingPoint(TypedDict):
    title: str
    body: str


class ResourceSection(TypedDict):
    id: str
    heading: str
    body: str


class Tutor(SQLModel, table=True):
    """A Tutor's live profile. Their Intake is worked out from their Services, not stored."""

    __tablename__ = "tutors"
    __table_args__ = (Index("tutors_tint_unique", "tint", unique=True),)

    id: int | None = Field(default=None, primary_key=True)  # None until the database assigns it
    slug: str = Field(unique=True)
    profile_status: TutorProfileStatus = Field(
        default=TutorProfileStatus.PUBLISHED,
        sa_column=Column(
            pg_enum(TutorProfileStatus, "tutor_profile_status"),
            server_default=TutorProfileStatus.PUBLISHED.value,
            nullable=False,
        ),
    )
    name: str
    first_name: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    last_name: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    initials: str
    subjects: list[str] = json_list()  # main subject first
    profile_summary: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    university: str
    qualification: str
    experience: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    education: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    teaching_intro: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    teaching_points: list[TeachingPoint] = json_list()
    availability: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    tint: str
    sort_order: int = Field(default=0, sa_column_kwargs={"server_default": "0"})
    created_at: datetime | None = created_at_field()
    updated_at: datetime | None = updated_at_field()


class TutorProfileDraft(SQLModel, table=True):
    """A Tutor's unpublished profile edits, at most one per Tutor."""

    __tablename__ = "tutor_profile_drafts"
    __table_args__ = (Index("tutor_profile_drafts_tutor_unique", "tutor_id", unique=True),)

    id: int | None = Field(default=None, primary_key=True)
    tutor_id: int = Field(foreign_key="tutors.id", ondelete="CASCADE")
    name: str
    first_name: str
    last_name: str
    initials: str
    subjects: list[str] = json_list()
    profile_summary: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    university: str
    qualification: str
    experience: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    education: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    teaching_intro: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    teaching_points: list[TeachingPoint] = json_list()
    availability: str = Field(default="", sa_column_kwargs=EMPTY_TEXT)
    tint: str
    created_at: datetime | None = created_at_field()
    updated_at: datetime | None = updated_at_field()


class Resource(SQLModel, table=True):
    __tablename__ = "resources"

    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(unique=True)
    tutor_id: int = Field(foreign_key="tutors.id", ondelete="CASCADE")
    title: str
    subject: str
    level: str
    type: str
    read_minutes: int
    excerpt: str
    body: str
    sections: list[ResourceSection] = json_list()
    published_at: date
    tint: str
    status: ResourceStatus = Field(
        default=ResourceStatus.PUBLISHED,
        sa_column=Column(
            pg_enum(ResourceStatus, "resource_status"),
            server_default=ResourceStatus.PUBLISHED.value,
            nullable=False,
        ),
    )
    created_at: datetime | None = created_at_field()
    updated_at: datetime | None = updated_at_field()


class Enquiry(SQLModel, table=True):
    """Private: only the Owner and the Tutor it names may see it."""

    __tablename__ = "enquiries"

    id: int | None = Field(default=None, primary_key=True)
    # RESTRICT: a Tutor with enquiries can't be deleted.
    tutor_id: int = Field(foreign_key="tutors.id", ondelete="RESTRICT")
    name: str
    email: str
    student_name: str
    student_age: str
    subject_level: str
    message: str
    delivery_status: str = Field(default="pending", sa_column_kwargs={"server_default": "pending"})
    created_at: datetime | None = created_at_field()


class WorkspaceAccount(SQLModel, table=True):
    __tablename__ = "workspace_accounts"

    id: int | None = Field(default=None, primary_key=True)
    clerk_user_id: str = Field(unique=True)
    email: str
    display_name: str
    role: WorkspaceRole = Field(
        default=WorkspaceRole.PENDING,
        sa_column=Column(
            pg_enum(WorkspaceRole, "workspace_account_role"),
            server_default=WorkspaceRole.PENDING.value,
            nullable=False,
        ),
    )
    # SET NULL: deleting a Tutor keeps the account, with no Tutor assigned.
    tutor_id: int | None = Field(
        default=None, unique=True, foreign_key="tutors.id", ondelete="SET NULL"
    )
    created_at: datetime | None = created_at_field()
    updated_at: datetime | None = updated_at_field()


class Service(SQLModel, table=True):
    """One offer by a Tutor. It is dated if and only if it has a start: a start
    alone is a one-off, a start and an end a run. Both are UK calendar days."""

    __tablename__ = "services"
    # Alembic doesn't notice a changed CHECK, so change its migration by hand.
    __table_args__ = (
        Index("services_tutor_id_idx", "tutor_id"),
        CheckConstraint("char_length(note) <= 140", name="services_note_length"),
        CheckConstraint(
            "price_unit is null or price_pence is not null", name="services_price_unit_needs_price"
        ),
        CheckConstraint("price_pence >= 0", name="services_price_not_negative"),
        CheckConstraint("minutes >= 1", name="services_minutes_positive"),
        CheckConstraint("max_students >= 1", name="services_max_students_positive"),
        CheckConstraint("meetings >= 1", name="services_meetings_positive"),
        CheckConstraint(
            "ends_at is null or (starts_at is not null and ends_at >= starts_at)",
            name="services_end_needs_start",
        ),
    )

    id: int | None = Field(default=None, primary_key=True)
    tutor_id: int = Field(foreign_key="tutors.id", ondelete="CASCADE")
    way: WayToLearn = Field(sa_column=Column(pg_enum(WayToLearn, "way_to_learn"), nullable=False))
    title: str | None = None
    note: str | None = None
    description: str | None = None
    subject: str | None = None  # None means all its Tutor's subjects
    level: str | None = None
    price_pence: int | None = None  # 0 is free; None asks about price
    price_unit: PriceUnit | None = Field(
        default=None, sa_column=Column(pg_enum(PriceUnit, "service_price_unit"))
    )
    minutes: int | None = None
    intake: Intake = Field(
        default=Intake.ACCEPTING,
        sa_column=Column(
            pg_enum(Intake, "tutor_intake"), server_default=Intake.ACCEPTING.value, nullable=False
        ),
    )
    max_students: int | None = None
    starts_at: date | None = None
    ends_at: date | None = None
    meetings: int | None = None
    schedule: str | None = None
    created_at: datetime | None = created_at_field()
    updated_at: datetime | None = updated_at_field()


# SQLModel makes every `str` a VARCHAR. The database uses TEXT throughout.
for table in SQLModel.metadata.tables.values():
    for column in table.columns:
        if isinstance(column.type, AutoString):
            column.type = Text()
