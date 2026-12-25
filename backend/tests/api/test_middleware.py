"""The rules for every request, tried on real routes."""

import logging
from collections.abc import Generator, Iterator

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_session
from app.api.middleware import MAX_BODY_BYTES
from app.main import app

TRUSTED = "https://app.example"  # set in conftest.py
EVIL = "https://evil.example"
JSON = {"content-type": "application/json"}
TOO_LARGE = {"error": "Request body is too large."}


@pytest.mark.parametrize("origin", [EVIL, "null", f"{TRUSTED}.evil.example"])
@pytest.mark.parametrize(
    ("method", "path"),
    [("POST", "/api/enquiries"), ("GET", "/api/subjects"), ("OPTIONS", "/api/enquiries")],
)
def test_another_site_is_refused(client: TestClient, method: str, path: str, origin: str) -> None:
    headers = {"origin": origin, "access-control-request-method": "POST"}
    response = client.request(method, path, headers=headers)
    assert response.status_code == 403
    assert response.json() == {"error": "Access denied."}
    assert "access-control-allow-origin" not in response.headers


def test_our_own_site_may_read_the_answer(client: TestClient) -> None:
    response = client.get("/api/subjects", headers={"origin": TRUSTED})
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == TRUSTED
    assert response.headers["access-control-allow-credentials"] == "true"
    assert response.headers["vary"] == "Origin"


def test_our_own_site_may_ask_before_a_change(client: TestClient) -> None:
    headers = {
        "origin": TRUSTED,
        "access-control-request-method": "PATCH",
        "access-control-request-headers": "content-type",
    }
    response = client.options("/api/workspace/profile", headers=headers)
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == TRUSTED
    assert "PATCH" in response.headers["access-control-allow-methods"]
    assert response.headers["access-control-allow-headers"] == "content-type"


def test_a_body_over_the_limit_is_413(client: TestClient) -> None:
    response = client.post("/api/enquiries", content=b" " * (MAX_BODY_BYTES + 1), headers=JSON)
    assert response.status_code == 413
    assert response.json() == TOO_LARGE


def test_a_body_at_the_limit_is_read(client: TestClient) -> None:
    body = b"{}".ljust(MAX_BODY_BYTES)
    response = client.post("/api/enquiries", content=body, headers=JSON)
    assert response.json() == {"error": "Please check the enquiry details."}


def test_a_body_sent_in_pieces_is_counted(client: TestClient) -> None:
    def pieces() -> Iterator[bytes]:
        for _ in range(3):
            yield b" " * (MAX_BODY_BYTES // 2)

    response = client.post("/api/enquiries", content=pieces(), headers=JSON)
    assert response.status_code == 413
    assert response.json() == TOO_LARGE


def test_broken_json_is_400(client: TestClient) -> None:
    response = client.post("/api/enquiries", content="{broken", headers=JSON)
    assert response.status_code == 400
    assert response.json() == {"error": "Invalid request."}


def test_a_method_with_no_route_is_404(client: TestClient) -> None:
    response = client.delete("/api/tutors")
    assert response.status_code == 404
    assert response.json() == {"error": "Not found."}


@pytest.fixture
def broken_database(client: TestClient) -> Generator[None]:
    def fail() -> None:
        raise RuntimeError("password=hunter2")

    app.dependency_overrides[get_session] = fail
    yield


@pytest.mark.usefixtures("broken_database")
def test_an_unexpected_error_is_logged_but_not_shown(
    client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    response = client.get("/api/tutors", headers={"origin": TRUSTED})
    assert response.status_code == 500
    assert response.json() == {"error": "Internal server error."}
    assert response.headers["access-control-allow-origin"] == TRUSTED

    [record] = [record for record in caplog.records if record.levelno == logging.ERROR]
    assert record.getMessage() == "Unexpected error in GET /api/tutors"
    assert record.exc_info is not None
