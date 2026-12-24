"""Turns table rows into what visitors see. Mirrors src/api/presenters/.

Each field is named, here and in schemas.py, so a private column can't reach the
site by accident.
"""

from collections.abc import Iterable

from app.api.schemas import (
    ListedService,
    PublicResource,
    PublicService,
    PublicTeachingPoint,
    PublicTutor,
    TutorLink,
)
from app.domain.resources import normalise_resource_type
from app.domain.services import Intake
from app.domain.text import read_minutes, truncate_at_word
from app.domain.tutors import (
    is_complete_teaching_point,
    normalise_accent,
    slug_base,
    split_name,
)
from app.models import Resource, Service, Tutor


def saved_id(row: Resource | Tutor) -> int:
    """The id of a row read from the database, which always has one."""
    assert row.id is not None
    return row.id


def to_public_tutor(
    tutor: Tutor, intake: Intake, resources: Iterable[tuple[Resource, Tutor]]
) -> PublicTutor:
    first_name, last_name = split_name(tutor.name, tutor.first_name, tutor.last_name)
    return PublicTutor(
        id=saved_id(tutor),
        slug=slug_base(tutor.name),
        name=" ".join(part for part in (first_name, last_name) if part),
        first_name=first_name,
        last_name=last_name,
        initials=tutor.initials,
        subjects=tutor.subjects,
        profile_summary=tutor.profile_summary,
        university=tutor.university,
        qualification=tutor.qualification,
        experience=tutor.experience,
        education=tutor.education,
        teaching_intro=truncate_at_word(tutor.teaching_intro, 200),
        teaching_points=[
            PublicTeachingPoint(title=point["title"], body=point["body"])
            for point in tutor.teaching_points
            if is_complete_teaching_point(point["title"], point["body"])
        ],
        availability=tutor.availability,
        intake=intake,
        tint=normalise_accent(tutor.tint),
        resources=[to_public_resource(resource, author) for resource, author in resources],
    )


def to_tutor_link(tutor: Tutor) -> TutorLink:
    return TutorLink(name=tutor.name, slug=slug_base(tutor.name), tint=normalise_accent(tutor.tint))


def to_public_resource(resource: Resource, tutor: Tutor) -> PublicResource:
    author = to_tutor_link(tutor)
    section_texts = [
        text for section in resource.sections for text in (section["heading"], section["body"])
    ]
    return PublicResource(
        id=saved_id(resource),
        slug=resource.slug,
        title=resource.title,
        tutor_slug=author.slug,
        tutor_name=author.name,
        tutor_tint=author.tint,
        subject=resource.subject,
        level=resource.level,
        type=normalise_resource_type(resource.type),
        read_minutes=read_minutes(resource.body, *section_texts),
        excerpt=resource.excerpt,
        published_at=resource.published_at,
        tint=author.tint,
    )


def to_public_service(service: Service) -> PublicService:
    """Copies the columns PublicService names, and leaves the rest."""
    return PublicService.model_validate(service)


def to_listed_service(service: Service, tutor: Tutor, tutor_intake: Intake) -> ListedService:
    author = to_tutor_link(tutor)
    return ListedService(
        **to_public_service(service).model_dump(),
        subjects=[service.subject] if service.subject else tutor.subjects,
        tutor_name=author.name,
        tutor_slug=author.slug,
        tutor_tint=author.tint,
        tutor_intake=tutor_intake,
    )
