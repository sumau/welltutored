"""Ports health-check.test.ts."""

import time

import pytest
from fastapi.testclient import TestClient

from app.api.routes import health

URL = "/api/healthz"


def test_ok_when_the_database_answers(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(health, "ping_database", lambda: None)
    response = client.get(URL)
    assert (response.status_code, response.json()) == (200, {"status": "ok"})


def test_503_when_the_query_fails(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    def refuse() -> None:
        raise ConnectionError

    monkeypatch.setattr(health, "ping_database", refuse)
    response = client.get(URL)
    assert (response.status_code, response.json()) == (503, {"status": "unavailable"})


def test_503_without_waiting_for_a_slow_database(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(health, "ping_database", lambda: time.sleep(1))
    monkeypatch.setattr(health, "DATABASE_TIMEOUT_SECONDS", 0.05)
    started = time.monotonic()
    assert client.get(URL).status_code == 503
    assert time.monotonic() - started < 0.8
