"""The migrations and the models describe the same database."""

import shutil
from pathlib import Path

import pytest
from alembic import command
from alembic.script import ScriptDirectory
from sqlalchemy import Engine, text
from sqlmodel import SQLModel

from tests.database import ALEMBIC, alembic_config, empty_database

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


@pytest.mark.parametrize("autogenerate", [True, False])
def test_a_new_migration_is_numbered_after_the_last(
    autogenerate: bool,
    engine: Engine,
    database_url: str,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    monkeypatch.setenv("DATABASE_URL", database_url)
    # A copy, because this writes a migration.
    backend = Path(__file__).parents[1]
    shutil.copy(backend / "pyproject.toml", tmp_path)
    shutil.copytree(backend / "migrations", tmp_path / "migrations")
    config = alembic_config(tmp_path)
    last = ScriptDirectory.from_config(config).get_current_head()
    assert last

    command.revision(config, message="next one", autogenerate=autogenerate)

    script = ScriptDirectory.from_config(config).get_revision("head")
    assert script.revision == f"{int(last) + 1:04}"
    assert script.down_revision == last
    assert Path(script.path).name == f"{script.revision}_next_one.py"
