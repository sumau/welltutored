"""The schema as Drizzle's push left it.

Production already has these tables, so there it is stamped, never run (ADR-0005).
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tutors",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column(
            "profile_status",
            sa.Enum("draft", "published", "archived", name="tutor_profile_status"),
            server_default="published",
            nullable=False,
        ),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("first_name", sa.Text(), server_default="", nullable=False),
        sa.Column("last_name", sa.Text(), server_default="", nullable=False),
        sa.Column("initials", sa.Text(), nullable=False),
        sa.Column(
            "subjects",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("profile_summary", sa.Text(), server_default="", nullable=False),
        sa.Column("university", sa.Text(), nullable=False),
        sa.Column("qualification", sa.Text(), nullable=False),
        sa.Column("experience", sa.Text(), server_default="", nullable=False),
        sa.Column("education", sa.Text(), server_default="", nullable=False),
        sa.Column("teaching_intro", sa.Text(), server_default="", nullable=False),
        sa.Column(
            "teaching_points",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("availability", sa.Text(), server_default="", nullable=False),
        sa.Column("tint", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("tutors_pkey")),
        sa.UniqueConstraint("slug", name=op.f("tutors_slug_unique")),
    )
    op.create_index("tutors_tint_unique", "tutors", ["tint"], unique=True)
    op.create_table(
        "enquiries",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tutor_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("email", sa.Text(), nullable=False),
        sa.Column("student_name", sa.Text(), nullable=False),
        sa.Column("student_age", sa.Text(), nullable=False),
        sa.Column("subject_level", sa.Text(), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("delivery_status", sa.Text(), server_default="pending", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["tutor_id"],
            ["tutors.id"],
            name=op.f("enquiries_tutor_id_tutors_id_fk"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("enquiries_pkey")),
    )
    op.create_table(
        "resources",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("tutor_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("subject", sa.Text(), nullable=False),
        sa.Column("level", sa.Text(), nullable=False),
        sa.Column("type", sa.Text(), nullable=False),
        sa.Column("read_minutes", sa.Integer(), nullable=False),
        sa.Column("excerpt", sa.Text(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column(
            "sections",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("published_at", sa.Date(), nullable=False),
        sa.Column("tint", sa.Text(), nullable=False),
        sa.Column(
            "status",
            sa.Enum("draft", "published", name="resource_status"),
            server_default="published",
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["tutor_id"],
            ["tutors.id"],
            name=op.f("resources_tutor_id_tutors_id_fk"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("resources_pkey")),
        sa.UniqueConstraint("slug", name=op.f("resources_slug_unique")),
    )
    op.create_table(
        "services",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tutor_id", sa.Integer(), nullable=False),
        sa.Column(
            "way",
            sa.Enum(
                "one-to-one",
                "pair",
                "group",
                "walking-talking-mock",
                "workshop",
                "revision-course",
                name="way_to_learn",
            ),
            nullable=False,
        ),
        sa.Column("title", sa.Text(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("subject", sa.Text(), nullable=True),
        sa.Column("level", sa.Text(), nullable=True),
        sa.Column("price_pence", sa.Integer(), nullable=True),
        sa.Column(
            "price_unit", sa.Enum("per-lesson", "total", name="service_price_unit"), nullable=True
        ),
        sa.Column("minutes", sa.Integer(), nullable=True),
        sa.Column(
            "intake",
            sa.Enum("accepting", "limited", "full", name="tutor_intake"),
            server_default="accepting",
            nullable=False,
        ),
        sa.Column("max_students", sa.Integer(), nullable=True),
        sa.Column("starts_at", sa.Date(), nullable=True),
        sa.Column("ends_at", sa.Date(), nullable=True),
        sa.Column("meetings", sa.Integer(), nullable=True),
        sa.Column("schedule", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("char_length(note) <= 140", name="services_note_length"),
        sa.CheckConstraint(
            "ends_at is null or (starts_at is not null and ends_at >= starts_at)",
            name="services_end_needs_start",
        ),
        sa.CheckConstraint("max_students >= 1", name="services_max_students_positive"),
        sa.CheckConstraint("meetings >= 1", name="services_meetings_positive"),
        sa.CheckConstraint("minutes >= 1", name="services_minutes_positive"),
        sa.CheckConstraint("price_pence >= 0", name="services_price_not_negative"),
        sa.CheckConstraint(
            "price_unit is null or price_pence is not null", name="services_price_unit_needs_price"
        ),
        sa.ForeignKeyConstraint(
            ["tutor_id"],
            ["tutors.id"],
            name=op.f("services_tutor_id_tutors_id_fk"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("services_pkey")),
    )
    op.create_index("services_tutor_id_idx", "services", ["tutor_id"], unique=False)
    op.create_table(
        "tutor_profile_drafts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("tutor_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("first_name", sa.Text(), nullable=False),
        sa.Column("last_name", sa.Text(), nullable=False),
        sa.Column("initials", sa.Text(), nullable=False),
        sa.Column(
            "subjects",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("profile_summary", sa.Text(), server_default="", nullable=False),
        sa.Column("university", sa.Text(), nullable=False),
        sa.Column("qualification", sa.Text(), nullable=False),
        sa.Column("experience", sa.Text(), server_default="", nullable=False),
        sa.Column("education", sa.Text(), server_default="", nullable=False),
        sa.Column("teaching_intro", sa.Text(), server_default="", nullable=False),
        sa.Column(
            "teaching_points",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("availability", sa.Text(), server_default="", nullable=False),
        sa.Column("tint", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["tutor_id"],
            ["tutors.id"],
            name=op.f("tutor_profile_drafts_tutor_id_tutors_id_fk"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("tutor_profile_drafts_pkey")),
    )
    op.create_index(
        "tutor_profile_drafts_tutor_unique", "tutor_profile_drafts", ["tutor_id"], unique=True
    )
    op.create_table(
        "workspace_accounts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("clerk_user_id", sa.Text(), nullable=False),
        sa.Column("email", sa.Text(), nullable=False),
        sa.Column("display_name", sa.Text(), nullable=False),
        sa.Column(
            "role",
            sa.Enum("owner", "tutor", "pending", name="workspace_account_role"),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("tutor_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["tutor_id"],
            ["tutors.id"],
            name=op.f("workspace_accounts_tutor_id_tutors_id_fk"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("workspace_accounts_pkey")),
        sa.UniqueConstraint("clerk_user_id", name=op.f("workspace_accounts_clerk_user_id_unique")),
        sa.UniqueConstraint("tutor_id", name=op.f("workspace_accounts_tutor_id_unique")),
    )


def downgrade() -> None:
    raise NotImplementedError("Undoing the baseline would drop every table.")
