"""Ports request-origin.test.ts."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

from app.api.deps import ClerkUserId
from app.api.request_origin import is_trusted_origin, normalise_origin
from app.api.routes import workspace
from app.core.config import get_settings
from app.main import app

TRUSTED = "https://app.example"  # set in conftest.py
EVIL = "https://evil.example"


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("HTTPS://Example.test/", "https://example.test"),
        ("https://example.test:443", "https://example.test"),
        ("http://localhost:5173", "http://localhost:5173"),
        ("example.test", "https://example.test"),
        ("https://example.test/path", None),
        ("https://user:password@example.test", None),
        ("ftp://example.test", None),
        ("https://[broken", None),
        ("null", None),
        ("", None),
    ],
)
def test_normalises_only_origin_shaped_values(value: str, expected: str | None) -> None:
    assert normalise_origin(value) == expected


def test_configured_origins_replace_the_local_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(get_settings(), "trusted_origins", "https://a.example, null")
    monkeypatch.setattr(get_settings(), "cors_origins", "https://b.example")

    assert is_trusted_origin("https://a.example")
    assert is_trusted_origin("https://b.example")
    assert not is_trusted_origin("http://localhost:5173")
    assert not is_trusted_origin("null")


@pytest.fixture(autouse=True)
def tiny_route() -> Generator[None]:
    """Adds a signed-in route to the real Workspace router, and takes it away again."""
    app_routes, workspace_routes = list(app.router.routes), list(workspace.router.routes)

    @workspace.router.api_route("/tiny", methods=["GET", "POST"])
    def tiny(user_id: ClerkUserId) -> None: ...

    app.include_router(workspace.router)
    yield
    app.router.routes[:] = app_routes
    workspace.router.routes[:] = workspace_routes


@pytest.mark.parametrize(
    "headers",
    [
        {"origin": EVIL},
        {"origin": "null"},
        {"origin": f"{TRUSTED}.evil.example"},
        {"referer": f"{EVIL}/page"},
        {"referer": "nonsense"},
        {"origin": TRUSTED, "referer": f"{EVIL}/page"},
        {"origin": TRUSTED, "sec-fetch-site": "cross-site"},
    ],
)
def test_a_change_from_another_site_is_403(client: TestClient, headers: dict[str, str]) -> None:
    response = client.post("/tiny", headers=headers)
    assert response.status_code == 403
    assert response.json() == {"error": "Access denied."}


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"origin": TRUSTED},
        {"origin": TRUSTED, "referer": f"{TRUSTED}/page", "sec-fetch-site": "same-origin"},
    ],
)
def test_other_changes_go_on_to_the_sign_in_check(
    client: TestClient, headers: dict[str, str]
) -> None:
    assert client.post("/tiny", headers=headers).status_code == 401


def test_reading_is_not_a_change(client: TestClient) -> None:
    # No `origin`: with one, TrustedOriginsOnly refuses it first.
    assert client.get("/tiny", headers={"referer": f"{EVIL}/page"}).status_code == 401
