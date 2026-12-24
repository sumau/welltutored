"""Turns table rows into what the API sends. Mirrors src/api/presenters/.

Each field is named, here and in schemas.py, so a private column can't reach the
site by accident.
"""

from collections.abc import Iterable
from datetime import date

from app.api.schemas import (
    ListedService,
    PublicResource,
    PublicService,
    PublicTeachingPoint,
    PublicTutor,
    TutorLink,
    WorkspaceAccountDetails,
    WorkspaceEnquiry,
    WorkspaceResource,
    WorkspaceService,
    WorkspaceTutor,
)
from app.domain.enquiries import DeliveryStatus
from app.domain.resources import normalise_resource_type
from app.domain.services import Intake, has_ended
from app.domain.text import read_minutes, truncate_at_word
from app.domain.tutors import (
    is_complete_teaching_point,
    normalise_accent,
    slug_base,
    split_name,
)
from app.models import Enquiry, Resource, ResourceSection, Service, Tutor, WorkspaceAccount


def saved_id(row: Enquiry | Resource | Tutor | WorkspaceAccount) -> int:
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


def resource_read_minutes(body: str, sections: Iterable[ResourceSection]) -> int:
    section_texts = (text for section in sections for text in (section["heading"], section["body"]))
    return read_minutes(body, *section_texts)


def to_public_resource(resource: Resource, tutor: Tutor) -> PublicResource:
    author = to_tutor_link(tutor)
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
        read_minutes=resource_read_minutes(resource.body, resource.sections),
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


# What the Workspace shows.


def to_workspace_tutor(
    tutor: Tutor,
    intake: Intake,
    resources: Iterable[tuple[Resource, Tutor]] = (),
    slug: str | None = None,
) -> WorkspaceTutor:
    """Pass `slug` when the name may be a draft's, because the live one makes the address."""
    public = to_public_tutor(tutor, intake, resources)
    return WorkspaceTutor(
        **public.model_dump(exclude={"slug", "teaching_points"}),
        slug=slug or public.slug,
        teaching_points=tutor.teaching_points,
        profile_status=tutor.profile_status,
    )


def to_workspace_service(service: Service, today: date) -> WorkspaceService:
    return WorkspaceService(
        **to_public_service(service).model_dump(),
        ended=has_ended(service.starts_at, service.ends_at, today),
    )


def to_workspace_resource(resource: Resource, tutor: Tutor) -> WorkspaceResource:
    return WorkspaceResource(
        id=saved_id(resource),
        slug=resource.slug,
        tutor_id=resource.tutor_id,
        tutor_name=tutor.name,
        title=resource.title,
        subject=resource.subject,
        level=resource.level,
        type=normalise_resource_type(resource.type),
        read_minutes=resource_read_minutes(resource.body, resource.sections),
        excerpt=resource.excerpt,
        body=resource.body,
        sections=resource.sections,
        published_at=resource.published_at,
        tint=normalise_accent(tutor.tint),
        status=resource.status,
    )


def to_workspace_enquiry(enquiry: Enquiry, tutor: Tutor) -> WorkspaceEnquiry:
    assert enquiry.created_at is not None  # set by the database
    stored_status = enquiry.delivery_status  # any text, as far as the database knows
    return WorkspaceEnquiry(
        id=saved_id(enquiry),
        tutor_id=enquiry.tutor_id,
        tutor_name=tutor.name,
        name=enquiry.name,
        email=enquiry.email,
        student_name=enquiry.student_name,
        student_age=enquiry.student_age,
        subject_level=enquiry.subject_level,
        message=enquiry.message,
        delivery_status=(
            DeliveryStatus(stored_status)
            if stored_status in DeliveryStatus
            else DeliveryStatus.PENDING
        ),
        created_at=enquiry.created_at,
    )


def to_account_details(account: WorkspaceAccount, tutor: Tutor | None) -> WorkspaceAccountDetails:
    return WorkspaceAccountDetails(
        id=saved_id(account),
        role=account.role,
        email=account.email,
        display_name=account.display_name,
        tutor_id=account.tutor_id,
        tutor_name=tutor.name if tutor else None,
        tutor_profile_status=tutor.profile_status if tutor else None,
    )
