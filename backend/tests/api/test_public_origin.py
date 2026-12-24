"""Ports public-origin.test.ts."""

import pytest
from fastapi.testclient import TestClient

from app.api.public_origin import get_public_origin
from app.core.config import get_settings
from app.main import app

SITE = "https://app.example"  # trusted in conftest.py


@pytest.fixture
def public_origin(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(get_settings(), "public_origin", SITE)


def test_nothing_redirects_when_it_is_unset(client: TestClient) -> None:
    response = client.get("/api/subjects", headers={"host": "anything.example"})
    assert response.status_code == 200


@pytest.mark.parametrize(
    ("value", "problem"),
    [
        (f"{SITE}/home", "must be a bare origin"),
        ("https://other.example", "is not listed in TRUSTED_ORIGINS"),
    ],
)
def test_an_unusable_value_stops_the_server_starting(
    monkeypatch: pytest.MonkeyPatch, value: str, problem: str
) -> None:
    monkeypatch.setattr(get_settings(), "public_origin", value)
    monkeypatch.setattr("app.main.configure_logging", lambda: None)
    with pytest.raises(ValueError, match=problem), TestClient(app):
        pass  # `with` is what makes TestClient start the app


@pytest.mark.usefixtures("public_origin")
@pytest.mark.parametrize("host", ["app.example", "App.example", "app.example:443"])
def test_the_public_origin_is_served(client: TestClient, host: str) -> None:
    assert get_public_origin() == SITE
    assert client.get("/api/subjects", headers={"host": host}).status_code == 200


@pytest.mark.usefixtures("public_origin")
@pytest.mark.parametrize(
    "host", ["www.app.example", "app.example.com", "app.fly.dev", "app.example:8080", ""]
)
@pytest.mark.parametrize("path", ["/", "/tutors/ada%20b?ref=home&x=%2F"])
def test_other_hostnames_go_to_the_same_page(client: TestClient, host: str, path: str) -> None:
    response = client.get(path, headers={"host": host}, follow_redirects=False)
    assert response.status_code == 301
    assert response.headers["location"] == f"{SITE}{path}"


@pytest.mark.usefixtures("public_origin")
def test_a_change_is_redirected_before_its_origin_is_checked(client: TestClient) -> None:
    headers = {"host": "app.fly.dev", "origin": "https://app.fly.dev"}
    response = client.post("/api/enquiries", headers=headers, follow_redirects=False)
    assert response.status_code == 301


@pytest.mark.usefixtures("public_origin")
def test_the_health_check_is_never_redirected(client: TestClient) -> None:
    response = client.get(
        "/api/healthz", headers={"host": "172.19.0.2:8080"}, follow_redirects=False
    )
    assert response.status_code in (200, 503)
