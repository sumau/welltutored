"""The built frontend, served beside the API by the real app."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.web_client import serve_web_client
from app.main import app

PAGE = "<title>Well Tutored</title>"


@pytest.fixture
def site(client: TestClient, tmp_path: Path) -> Generator[TestClient]:
    (tmp_path / "index.html").write_text(PAGE)
    (tmp_path / "robots.txt").write_text("User-agent: *")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "index-abc123.js").write_text("run()")
    without_pages = app.router.default
    serve_web_client(app, str(tmp_path))
    yield client
    app.router.default = without_pages


@pytest.mark.parametrize("path", ["/", "/enquire", "/tutors/ada", "/tutors/ada/", "/index.html"])
@pytest.mark.parametrize("accept", ["text/html", "*/*"])
def test_every_page_address_gets_the_page(site: TestClient, path: str, accept: str) -> None:
    response = site.get(path, headers={"accept": accept})
    assert response.status_code == 200
    assert response.text == PAGE
    assert response.headers["content-type"].startswith("text/html")
    assert response.headers["cache-control"] == "no-cache"


def test_an_unchanged_page_is_not_sent_again(site: TestClient) -> None:
    etag = site.get("/").headers["etag"]
    response = site.get("/enquire", headers={"if-none-match": etag})
    assert response.status_code == 304
    assert response.headers["cache-control"] == "no-cache"


def test_a_page_answers_head(site: TestClient) -> None:
    response = site.head("/enquire")
    assert response.status_code == 200
    assert response.text == ""


def test_a_file_at_the_root_is_served(site: TestClient) -> None:
    assert site.get("/robots.txt").text == "User-agent: *"


def test_an_asset_is_cached_for_good(site: TestClient) -> None:
    response = site.get("/assets/index-abc123.js")
    assert response.text == "run()"
    assert response.headers["content-type"].startswith("text/javascript")
    assert response.headers["cache-control"] == "public, max-age=31536000, immutable"


@pytest.mark.parametrize("path", ["/assets/index-old.js", "/api", "/api/nothing"])
def test_a_missing_asset_or_api_address_is_not_a_page(site: TestClient, path: str) -> None:
    response = site.get(path, headers={"accept": "text/html"})
    assert response.status_code == 404
    assert response.json() == {"error": "Not found."}


def test_the_api_answers_as_it_does_without_the_pages(site: TestClient) -> None:
    assert site.get("/api/subjects").headers["content-type"] == "application/json"
    assert site.get("/api/subjects/", follow_redirects=False).status_code == 307
    assert site.delete("/api/tutors").json() == {"error": "Not found."}
    assert site.post("/enquire").status_code == 404


def test_files_outside_the_build_are_not_served(site: TestClient, tmp_path: Path) -> None:
    secret = tmp_path.parent / "secret.txt"
    secret.write_text("hunter2")
    assert site.get("/%2e%2e/secret.txt").text == PAGE


def test_a_folder_with_no_build_stops_the_server(tmp_path: Path) -> None:
    with pytest.raises(RuntimeError, match="has no index.html"):
        serve_web_client(app, str(tmp_path))
