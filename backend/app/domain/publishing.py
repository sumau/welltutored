"""What must be filled in before something is published. A draft needs none of it.

Mirrors src/domain/workspace-validation.ts.
"""

from collections.abc import Mapping, Sequence
from typing import Protocol

from app.domain.subjects import tutor_subjects_problem
from app.domain.tutors import APPROVED_ACCENTS, is_complete_teaching_point


class ResourceLike(Protocol):
    """Anything with these attributes, so the rules don't depend on the table."""

    title: str
    subject: str
    level: str
    excerpt: str
    body: str

    @property
    def sections(self) -> Sequence[Mapping[str, object]]: ...


class ProfileLike(Protocol):
    first_name: str
    last_name: str
    initials: str
    subjects: list[str]
    profile_summary: str
    university: str
    qualification: str
    experience: str
    education: str
    teaching_intro: str
    availability: str
    tint: str

    @property
    def teaching_points(self) -> Sequence[Mapping[str, object]]: ...


def length(text: object) -> int:
    """Its length without the spaces around it."""
    return len(str(text).strip())


def is_publishable_resource(resource: ResourceLike) -> bool:
    return (
        length(resource.title) >= 3
        and length(resource.subject) >= 1
        and length(resource.level) >= 1
        and length(resource.excerpt) >= 10
        and length(resource.body) >= 20
        and all(
            length(section["id"]) >= 1
            and length(section["heading"]) >= 2
            and length(section["body"]) >= 10
            for section in resource.sections
        )
    )


def is_publishable_profile(profile: ProfileLike) -> bool:
    return (
        length(profile.first_name) >= 1
        and length(profile.last_name) >= 1
        and 1 <= length(profile.initials) <= 4
        and len(profile.subjects) >= 1
        and tutor_subjects_problem(profile.subjects) is None
        and length(profile.profile_summary) <= 200
        and length(profile.university) >= 2
        and length(profile.qualification) >= 2
        and 20 <= length(profile.teaching_intro) <= 200
        and len(profile.teaching_points) <= 3
        # Each is either left blank or complete.
        and all(
            length(point["title"]) + length(point["body"]) == 0
            or is_complete_teaching_point(str(point["title"]), str(point["body"]))
            for point in profile.teaching_points
        )
        and length(profile.experience) <= 4000
        and length(profile.education) <= 4000
        and length(profile.availability) <= 120
        and profile.tint in APPROVED_ACCENTS
    )
