"""Ports resources.integration.test.ts."""

from collections.abc import Callable
from datetime import date
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.models import Resource, ResourceStatus, TutorProfileStatus

URL = "/api/resources"


@pytest.fixture(autouse=True)
def resources(session: Session, make_tutor: Callable[..., int]) -> None:
    ada = make_tutor("ada", name="Ada Lovelace")
    hidden = make_tutor("hidden", profile_status=TutorProfileStatus.DRAFT)

    def add(slug: str, subject: str, tutor_id: int = ada, **changes: Any) -> None:
        columns: dict[str, Any] = {
            "slug": slug,
            "tutor_id": tutor_id,
            "title": f"About {slug}",
            "subject": subject,
            "level": "GCSE",
            "type": "Study guide",
            "read_minutes": 9,
            "excerpt": "An excerpt.",
            "body": "A short body.",
            "sections": [{"id": "one", "heading": "Start", "body": "Here."}],
            "published_at": date(2026, 1, 1),
            "tint": "#123456",
        }
        session.add(Resource(**(columns | changes)))
        session.flush()  # one at a time, so the ids are in this order

    add("history", "History")
    add("biology", "Biology")
    add("physics", "Physics")
    add("chemistry", "Chemistry")
    add("poetry", "English", excerpt="Find the turn in a poem.")
    add("draft", "History", status=ResourceStatus.DRAFT)
    add("hidden-tutor", "History", tutor_id=hidden)
    session.commit()


def slugs(client: TestClient, **query: str) -> list[str]:
    return [item["slug"] for item in client.get(URL, params=query).json()["items"]]


def test_the_list_has_only_published_resources_by_published_tutors(client: TestClient) -> None:
    page = client.get(URL).json()
    assert [item["slug"] for item in page["items"]] == [
        "history",
        "biology",
        "physics",
        "chemistry",
        "poetry",
    ]
    assert (page["total"], page["hasMore"]) == (5, False)


def test_a_listed_resource_is_a_summary(client: TestClient) -> None:
    item = client.get(URL).json()["items"][0]
    del item["id"]
    assert item == {
        "slug": "history",
        "title": "About history",
        "tutorSlug": "ada-lovelace",
        "tutorName": "Ada Lovelace",
        "tutorTint": "#8EA8CE",
        "subject": "History",
        "level": "GCSE",
        "type": "Guide",
        "readMinutes": 1,
        "excerpt": "An excerpt.",
        "publishedAt": "2026-01-01",
        "tint": "#8EA8CE",
    }


def test_search_matches_the_title_excerpt_or_tutor(client: TestClient) -> None:
    assert slugs(client, query="about PHYSICS") == ["physics"]
    assert slugs(client, query="turn in a poem") == ["poetry"]
    assert len(slugs(client, query="LOVELACE")) == 5
    assert client.get(URL, params={"query": "no such thing"}).json() == {
        "items": [],
        "page": 1,
        "pageSize": 9,
        "total": 0,
        "hasMore": False,
    }


def test_science_covers_the_three_sciences(client: TestClient) -> None:
    assert slugs(client, subject="History") == ["history"]
    assert slugs(client, subject="Science") == ["biology", "physics", "chemistry"]


def test_paging(client: TestClient) -> None:
    first = client.get(URL, params={"pageSize": 2}).json()
    assert [item["slug"] for item in first["items"]] == ["history", "biology"]
    assert (first["total"], first["hasMore"]) == (5, True)
    last = client.get(URL, params={"pageSize": 2, "page": 3}).json()
    assert [item["slug"] for item in last["items"]] == ["poetry"]
    assert (last["page"], last["hasMore"]) == (3, False)


@pytest.mark.parametrize("query", ["page=0", "page=x", "page=99999999999999999999", "pageSize=25"])
def test_a_page_that_makes_no_sense_is_400(client: TestClient, query: str) -> None:
    response = client.get(f"{URL}?{query}")
    assert response.status_code == 400
    assert response.json() == {"error": "Give `page` as 1 or more, and `pageSize` from 1 to 24."}


def test_a_resource_opens_with_its_text_and_three_others(client: TestClient) -> None:
    resource = client.get(f"{URL}/history").json()
    assert resource["body"] == "A short body."
    assert resource["sections"] == [{"id": "one", "heading": "Start", "body": "Here."}]
    assert [item["slug"] for item in resource["related"]] == ["biology", "physics", "chemistry"]
    assert "status" not in resource


@pytest.mark.parametrize("slug", ["draft", "hidden-tutor", "missing"])
def test_a_resource_that_is_not_public_does_not_open(client: TestClient, slug: str) -> None:
    response = client.get(f"{URL}/{slug}")
    assert (response.status_code, response.json()) == (404, {"error": "Resource not found"})
