"""Published Tutors. Mirrors the tutor routes in src/api/routes/content.ts."""

from fastapi import APIRouter, HTTPException

from app.api.deps import SessionDep
from app.api.presenters import saved_id, to_public_service, to_public_tutor
from app.api.public_cache import PublicCache
from app.api.schemas import PublicTutor, PublicTutorProfile
from app.crud.resources import list_published_resources
from app.crud.services import find_tutor_intakes, list_current_tutor_services, list_past_services
from app.crud.tutors import find_published_tutor, list_published_tutors
from app.domain.services import PAST_SERVICES_SHOWN, in_service_order, tutor_intake, uk_today

router = APIRouter()


@router.get("/tutors", dependencies=[PublicCache])
def list_tutors(session: SessionDep) -> list[PublicTutor]:
    tutors = list_published_tutors(session)
    resources = list_published_resources(session)
    intakes = find_tutor_intakes(session, tutors, uk_today())
    return [
        to_public_tutor(
            tutor, intakes[tutor.id], [row for row in resources if row[0].tutor_id == tutor.id]
        )
        for tutor in tutors
    ]


@router.get("/tutors/{slug}", dependencies=[PublicCache])
def get_tutor(slug: str, session: SessionDep) -> PublicTutorProfile:
    tutor = find_published_tutor(session, slug)
    if tutor is None:
        raise HTTPException(404, "Tutor not found")

    today = uk_today()
    tutor_id = saved_id(tutor)
    services = list_current_tutor_services(session, tutor_id, today)
    past_services = list_past_services(session, today, PAST_SERVICES_SHOWN, tutor_id)
    public_tutor = to_public_tutor(
        tutor, tutor_intake(services, today), list_published_resources(session, tutor_id)
    )
    return PublicTutorProfile(
        **public_tutor.model_dump(),
        services=[to_public_service(service) for service in in_service_order(services)],
        past_services=[to_public_service(service) for service, _ in past_services],
    )
