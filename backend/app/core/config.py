"""Every setting the API reads from its environment. Mirrors src/core/config.ts."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).parents[3]


class Settings(BaseSettings):
    # Each field is filled from the environment variable of the same name, or
    # from the repo's .env, which also holds settings for the frontend.
    model_config = SettingsConfigDict(env_file=REPO_ROOT / ".env", extra="ignore")

    # Compose's db service. TODO before the switch (#249): no default in
    # production, where a missing DATABASE_URL should stop the app.
    database_url: str = "postgres://postgres:postgres@localhost:5432/welltutored"
    clerk_secret_key: str
    # The sites that may send changes, separated by commas or spaces. The default
    # is the local site and FastAPI's docs page. TODO before the switch (#249): no
    # default in production, as for database_url.
    trusted_origins: str = "http://localhost:5173 http://127.0.0.1:5173 http://localhost:8000"
    cors_origins: str = ""  # added to trusted_origins
    # The one address the site is known by. Unset, nothing redirects to it.
    public_origin: str = ""
    log_level: str = "info"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # the environment supplies the key
