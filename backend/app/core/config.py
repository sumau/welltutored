"""Every setting the API reads from its environment. Mirrors src/core/config.ts."""

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).parents[3]


class Settings(BaseSettings):
    # Each field is filled from the environment variable of the same name, or
    # from the repo's .env, which also holds settings for the frontend.
    model_config = SettingsConfigDict(env_file=REPO_ROOT / ".env", extra="ignore")

    # The defaults here are for local work. docker/Dockerfile blanks this one and
    # trusted_origins, so that production can't fall back to them. A blank database
    # stops the app from starting.
    database_url: str = Field(
        default="postgres://postgres:postgres@localhost:5432/welltutored", min_length=1
    )
    clerk_secret_key: str
    # The sites that may send changes, separated by commas or spaces. The default
    # is the local site and FastAPI's docs page. Blank refuses every site.
    trusted_origins: str = "http://localhost:5173 http://127.0.0.1:5173 http://localhost:8000"
    cors_origins: str = ""  # added to trusted_origins
    # The one address the site is known by. Unset, nothing redirects to it.
    public_origin: str = ""
    log_level: str = "info"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # the environment supplies the key


def serves_api_docs() -> bool:
    """Only where there is no Public Origin, so not in production. Not one of the
    Settings, because the app asks while it is being created, when there may be no
    Clerk key: the tests and `app.openapi` create it without one."""
    return not os.environ.get("PUBLIC_ORIGIN", "").strip()


def web_client_root() -> str:
    """The folder holding the built frontend, or blank when something else serves it, as
    Vite does locally. Not one of the Settings, for the same reason."""
    return os.environ.get("WEB_CLIENT_ROOT", "").strip()
