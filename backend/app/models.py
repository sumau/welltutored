"""The database tables. Mirrors src/models/.

The tables already exist: Drizzle made them, and these classes only describe
them. So a class has to match its table, and nothing here changes the schema.
"""

from datetime import datetime
from enum import StrEnum

from sqlalchemy import Column, DateTime, Enum, func
from sqlmodel import Field, SQLModel


def pg_enum(values: type[StrEnum], name: str) -> Enum:
    """The Postgres enum type `name`. SQLAlchemy would otherwise store each
    member's Python name ("OWNER") rather than its value ("owner")."""
    return Enum(values, name=name, values_callable=lambda e: [member.value for member in e])


class WorkspaceRole(StrEnum):
    OWNER = "owner"
    TUTOR = "tutor"
    PENDING = "pending"


class WorkspaceAccount(SQLModel, table=True):
    __tablename__ = "workspace_accounts"

    id: int | None = Field(default=None, primary_key=True)  # None until the database assigns it
    clerk_user_id: str = Field(unique=True)
    email: str
    display_name: str
    role: WorkspaceRole = Field(
        default=WorkspaceRole.PENDING,
        sa_column=Column(pg_enum(WorkspaceRole, "workspace_account_role"), nullable=False),
    )
    # A foreign key to tutors.id in the database; there is no Tutor class yet to point at.
    tutor_id: int | None = Field(default=None, unique=True)
    created_at: datetime | None = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False),
    )
    updated_at: datetime | None = Field(
        default=None,
        sa_column=Column(
            DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
        ),
    )
