"""The database connection. Mirrors src/core/db.ts."""

from functools import lru_cache

from sqlalchemy import Engine, text
from sqlmodel import create_engine

from app.core.config import get_settings

# The largest number an `integer` column holds. A larger one in a query is an
# error in Postgres, so a request that sends one is refused first.
MAX_INTEGER = 2**31 - 1


def make_engine(database_url: str) -> Engine:
    # "postgresql+psycopg" is how SQLAlchemy is told to use the psycopg 3 driver.
    _, separator, rest = database_url.partition("://")
    # pool_pre_ping checks a pooled connection is alive before using it, because
    # Postgres ends idle ones when it restarts.
    # hide_parameters keeps the values being saved, such as an Enquiry's, out of the
    # logs when a query fails.
    return create_engine(
        f"postgresql+psycopg{separator}{rest}", pool_pre_ping=True, hide_parameters=True
    )


@lru_cache
def get_engine() -> Engine:
    return make_engine(get_settings().database_url)


def ping_database() -> None:
    """Raises if the database can't answer a query."""
    with get_engine().connect() as connection:
        connection.execute(text("SELECT 1"))
