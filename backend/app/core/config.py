"""Every setting the API reads from its environment. Mirrors src/core/config.ts."""

from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Each field is filled from the environment variable of the same name.
    database_url: str
    clerk_secret_key: str


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # the environment supplies the fields
