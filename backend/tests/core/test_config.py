import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_a_blank_database_url_is_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    # docker/Dockerfile sets it blank, so forgetting it in production ends here.
    monkeypatch.setenv("DATABASE_URL", "")
    with pytest.raises(ValidationError, match="database_url"):
        Settings()  # type: ignore[call-arg]
