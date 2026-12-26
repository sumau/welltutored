"""Creates the databases the tests run against."""

from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path

from alembic.config import Config
from sqlalchemy import Engine, text

from app.core.config import get_settings
from app.core.db import make_engine


def alembic_config(backend: Path) -> Config:
    return Config(toml_file=backend / "pyproject.toml")


ALEMBIC = alembic_config(Path(__file__).parents[1])


@contextmanager
def empty_database(url: str) -> Generator[Engine]:
    """Creates the database that `url` names, replacing any there, and drops it at the end."""
    engine = make_engine(url)
    name = engine.url.database or ""
    # Never DATABASE_URL, so a test can't destroy application data.
    assert url != get_settings().database_url, "The test database must be a separate one"
    assert "_test" in name, f'The tests replace the database "{name}", so its name must say _test'
    drop = text(f'drop database if exists "{name}" with (force)')
    # Postgres can't create or drop a database inside a transaction, or from itself.
    server = make_engine(
        engine.url.set(drivername="postgres", database="postgres").render_as_string(
            hide_password=False
        )
    ).execution_options(isolation_level="AUTOCOMMIT")
    with server.connect() as connection:
        connection.execute(drop)
        connection.execute(text(f'create database "{name}"'))
    yield engine
    engine.dispose()
    with server.connect() as connection:
        connection.execute(drop)
    server.dispose()
