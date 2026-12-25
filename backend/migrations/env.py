"""Alembic runs this file for every command, to learn which database and which tables."""

import os

from alembic import context
from sqlmodel import SQLModel

import app.models  # noqa: F401  # defines the tables on SQLModel.metadata
from app.core.db import make_engine

# From the environment only. The app's settings fall back to the local database,
# and a migration must never land somewhere nobody named.
database_url = os.environ.get("DATABASE_URL")
if not database_url:
    raise SystemExit("Set DATABASE_URL to the database to migrate.")

engine = make_engine(database_url)
print(f"Database: {engine.url.host}/{engine.url.database}")

with engine.connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=SQLModel.metadata,
        compare_server_default=True,
    )
    # One transaction, so a migration that fails partway leaves nothing behind.
    with context.begin_transaction():
        context.run_migrations()
