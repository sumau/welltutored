"""The database connection."""

from functools import lru_cache

from sqlalchemy import Engine, NullPool, text
from sqlmodel import create_engine

from app.core.config import get_settings

# The largest number an `integer` column holds. A larger one in a query is an
# error in Postgres, so a request that sends one is refused first.
MAX_INTEGER = 2**31 - 1

# Above the time Neon takes to wake up. Without a limit, psycopg waits over two minutes.
CONNECT_TIMEOUT_SECONDS = 3


def make_engine(database_url: str) -> Engine:
    # "postgresql+psycopg" is how SQLAlchemy is told to use the psycopg 3 driver.
    _, separator, rest = database_url.partition("://")
    # NullPool opens a connection when one is needed and closes it afterwards. Kept
    # open, connections die while Fly suspends the machine, and the first requests
    # after it wakes hang on them (#291).
    # hide_parameters keeps the values being saved, such as an Enquiry's, out of the
    # logs when a query fails.
    return create_engine(
        f"postgresql+psycopg{separator}{rest}",
        poolclass=NullPool,
        connect_args={"connect_timeout": CONNECT_TIMEOUT_SECONDS},
        hide_parameters=True,
    )


@lru_cache
def get_engine() -> Engine:
    return make_engine(get_settings().database_url)


def ping_database() -> None:
    """Raises if the database can't answer a query."""
    with get_engine().connect() as connection:
        connection.execute(text("SELECT 1"))
