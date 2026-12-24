import json
import logging
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_session
from app.core.logs import JsonFormatter
from app.main import app


class JsonLines(logging.Handler):
    """Keeps each line as it would be written, so tests can read its fields."""

    def __init__(self) -> None:
        super().__init__()
        self.setFormatter(JsonFormatter())
        self.lines: list[dict[str, object]] = []

    def emit(self, record: logging.LogRecord) -> None:
        self.lines.append(json.loads(self.format(record)))


@pytest.fixture
def json_lines(caplog: pytest.LogCaptureFixture) -> Generator[list[dict[str, object]]]:
    handler, app_logger = JsonLines(), logging.getLogger("app")
    caplog.set_level(logging.INFO, logger="app")
    app_logger.addHandler(handler)
    yield handler.lines
    app_logger.removeHandler(handler)


def test_a_request_is_logged_without_its_query(
    client: TestClient, json_lines: list[dict[str, object]]
) -> None:
    client.get("/api/subjects?email=ada@example.test")

    [line] = json_lines
    assert (line["level"], line["method"], line["path"], line["status"]) == (
        "info",
        "GET",
        "/api/subjects",
        200,
    )
    assert "ada@example.test" not in json.dumps(line)


def test_every_line_for_a_request_has_its_id(
    client: TestClient, json_lines: list[dict[str, object]]
) -> None:
    def fail() -> None:
        raise RuntimeError("The database is down")

    app.dependency_overrides[get_session] = fail
    client.get("/api/tutors")
    client.get("/api/subjects")

    error, failed, next_request = json_lines
    assert "The database is down" in str(error["error"])
    assert failed["status"] == 500
    assert error["requestId"] == failed["requestId"]
    assert next_request["requestId"] not in (None, failed["requestId"])
