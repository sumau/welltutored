"""Ports resource-types.test.ts."""

import pytest

from app.domain.resources import ResourceType, normalise_resource_type


def test_every_current_type_stays_as_it_is() -> None:
    for resource_type in ResourceType:
        assert normalise_resource_type(resource_type) == resource_type


@pytest.mark.parametrize(
    ("stored", "shown"),
    [
        ("Resource", "Study note"),
        ("Study guide", "Guide"),
        ("Essay guide", "Guide"),
        ("Exam note", "Revision notes"),
        ("Problem-solving note", "Study note"),
    ],
)
def test_an_older_label_becomes_a_current_type(stored: str, shown: str) -> None:
    assert normalise_resource_type(stored) == shown


def test_an_unknown_label_is_refused() -> None:
    with pytest.raises(ValueError, match="Unsupported resource type: Newsletter"):
        normalise_resource_type("Newsletter")
