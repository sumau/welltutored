"""The migrations and the models describe the same database."""

import pytest
from alembic import command
from sqlalchemy import Engine, text
from sqlmodel import SQLModel

from tests.database import ALEMBIC, empty_database

# Everything that makes up the schema, one line each. Column order is left out:
# it depends on when each column was added, and nothing relies on it.
DESCRIBE = {
    "columns": """
        select concat_ws(' ', table_name, column_name, udt_name, is_nullable, column_default)
        from information_schema.columns where table_schema = 'public'""",
    "constraints": """
        select concat_ws(' ', conrelid::regclass, conname, pg_get_constraintdef(oid))
        from pg_constraint where connamespace = 'public'::regnamespace""",
    "indexes": "select indexdef from pg_indexes where schemaname = 'public'",
    "enums": """
        select concat_ws(' ', enumtypid::regtype, string_agg(enumlabel, ',' order by enumsortorder))
        from pg_enum group by enumtypid""",
}


def describe(engine: Engine) -> dict[str, list[str]]:
    with engine.connect() as connection:
        return {
            part: sorted(
                line for line in connection.scalars(text(query)) if "alembic_version" not in line
            )
            for part, query in DESCRIBE.items()
        }


def test_the_models_need_no_new_migration(
    engine: Engine, database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATABASE_URL", database_url)
    command.check(ALEMBIC)  # raises if autogenerate finds a difference


# `check` above misses a changed CHECK constraint, and this doesn't.
def test_the_migrations_build_the_schema_the_models_do(engine: Engine, database_url: str) -> None:
    with empty_database(f"{database_url}_models") as from_models:
        SQLModel.metadata.create_all(from_models)
        expected = describe(from_models)
    assert len(expected["constraints"]) > 20  # so two empty databases can't pass
    assert describe(engine) == expected
