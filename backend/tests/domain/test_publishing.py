"""Ports workspace-validation.test.ts."""

from typing import Any

import pytest

from app.domain.publishing import is_publishable_profile, is_publishable_resource
from app.models import Resource, Tutor

RESOURCE: dict[str, Any] = {
    "title": "How to plan an English essay",
    "subject": "English",
    "level": "A-level",
    "excerpt": "A practical guide to building a clear essay plan.",
    "body": "Start by identifying the question, then choose the evidence.",
    "sections": [
        {"id": "question", "heading": "The question", "body": "Underline the key terms first."}
    ],
}
POINT = {"title": "Start with why", "body": "Begin with the idea that interests you."}
PROFILE: dict[str, Any] = {
    "first_name": "Maya",
    "last_name": "Shah",
    "initials": "MS",
    "subjects": ["English"],
    "profile_summary": "Makes complex ideas feel manageable.",
    "university": "University of Cambridge",
    "qualification": "BA English",
    "teaching_intro": "Sessions are built around conversation and careful questions.",
    "teaching_points": [POINT, POINT, POINT],
    "experience": "Maths teacher, Example School",
    "education": "BA Mathematics",
    "availability": "Weekday evenings after 4pm",
    "tint": "#D98F7F",
}


@pytest.mark.parametrize(
    ("changes", "expected"),
    [
        ({}, True),
        ({"sections": []}, True),
        ({"body": "Too short"}, False),
        ({"subject": " "}, False),
        ({"sections": [{"id": "a", "heading": "Heading", "body": "Short"}]}, False),
    ],
)
def test_a_resource_must_be_complete(changes: dict[str, Any], expected: bool) -> None:
    assert is_publishable_resource(Resource(**(RESOURCE | changes))) is expected


@pytest.mark.parametrize(
    ("changes", "expected"),
    [
        ({}, True),
        ({"teaching_points": []}, True),
        ({"teaching_points": [POINT, {"title": " ", "body": ""}]}, True),
        ({"teaching_points": [{"title": "Clarity", "body": ""}]}, False),
        ({"teaching_points": [POINT] * 4}, False),
        ({"subjects": ["Science", "Biology", "Arabic"]}, True),
        ({"subjects": []}, False),
        ({"subjects": ["Science", "Biology", "Arabic", "Maths"]}, False),
        ({"subjects": ["Maths", "Maths"]}, False),
        ({"subjects": ["English Literature"]}, False),
        ({"experience": "", "education": "", "availability": ""}, True),
        ({"experience": "a" * 4001}, False),
        ({"education": "a" * 4001}, False),
        ({"availability": "a" * 121}, False),
        ({"last_name": ""}, False),
        ({"tint": "#123456"}, False),
    ],
)
def test_a_profile_must_be_complete(changes: dict[str, Any], expected: bool) -> None:
    assert is_publishable_profile(Tutor(**(PROFILE | changes))) is expected
