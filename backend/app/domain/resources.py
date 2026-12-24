"""Rules about Resources. Mirrors src/domain/resource-types.ts."""

from enum import StrEnum


class ResourceType(StrEnum):
    STUDY_NOTE = "Study note"
    GUIDE = "Guide"
    ESSAY = "Essay"
    REVISION_NOTES = "Revision notes"


# Every label a stored Resource may have, older ones included, in lower case.
STORED_TYPES = {
    "resource": ResourceType.STUDY_NOTE,
    "study note": ResourceType.STUDY_NOTE,
    "problem-solving note": ResourceType.STUDY_NOTE,
    "exam note": ResourceType.REVISION_NOTES,
    "revision note": ResourceType.REVISION_NOTES,
    "revision notes": ResourceType.REVISION_NOTES,
    "study guide": ResourceType.GUIDE,
    "guide": ResourceType.GUIDE,
    "essay guide": ResourceType.GUIDE,
    "essay": ResourceType.ESSAY,
}


def normalise_resource_type(value: str) -> ResourceType:
    """The current type that a stored label is shown as."""
    resource_type = STORED_TYPES.get(value.strip().lower())
    if resource_type is None:
        raise ValueError(f"Unsupported resource type: {value}")
    return resource_type
