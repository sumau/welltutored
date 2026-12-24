"""The migrations, the models and the schema Drizzle builds all describe the same database."""

from collections.abc import Generator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, text

from app.core.db import make_engine

ALEMBIC = Config(toml_file=Path(__file__).parents[1] / "pyproject.toml")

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


@pytest.fixture
def migrated(engine: Engine, monkeypatch: pytest.MonkeyPatch) -> Generator[Engine]:
    """A new, empty database with every migration applied, dropped after the test."""
    url = engine.url.set(database="welltutored_test_migrations")
    # Postgres can't create or drop a database inside a transaction.
    server = engine.execution_options(isolation_level="AUTOCOMMIT")
    drop = text(f'drop database if exists "{url.database}" with (force)')
    with server.connect() as connection:
        connection.execute(drop)
        connection.execute(text(f'create database "{url.database}"'))
    database_url = url.set(drivername="postgres").render_as_string(hide_password=False)
    monkeypatch.setenv("DATABASE_URL", database_url)
    command.upgrade(ALEMBIC, "head")
    migrated = make_engine(database_url)
    yield migrated
    migrated.dispose()
    with server.connect() as connection:
        connection.execute(drop)


def test_the_models_need_no_new_migration(migrated: Engine) -> None:
    command.check(ALEMBIC)  # raises if autogenerate finds a difference


# Until the switch (#249), when Drizzle and this test go. `check` above misses
# changes to a CHECK constraint, and this doesn't.
def test_the_migrations_build_the_schema_drizzle_does(migrated: Engine, engine: Engine) -> None:
    drizzle = describe(engine)
    assert len(drizzle["constraints"]) > 20  # so two empty databases can't pass
    assert describe(migrated) == drizzle
