"""What's on, and the ways to learn. Mirrors src/api/routes/services.ts."""

from enum import StrEnum

from fastapi import APIRouter

from app.api.deps import SessionDep
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_listed_service, to_tutor_link
from app.api.public_cache import PublicCache
from app.api.schemas import ListedService, WayToLearnInfo
from app.crud.services import (
    find_tutor_intakes,
    list_current_services,
    list_past_services,
    list_upcoming_services,
)
from app.domain.services import PAST_SERVICES_SHOWN, WayToLearn, uk_today
from app.domain.ways_to_learn import WAYS_TO_LEARN
from app.models import Tutor

router = APIRouter()


class ServicesWhen(StrEnum):
    UPCOMING = "upcoming"
    PAST = "past"


@router.get("/services", dependencies=[PublicCache])
@invalid_request_says("Give `when` as upcoming or past.")
def list_services(when: ServicesWhen, session: SessionDep) -> list[ListedService]:
    today = uk_today()
    if when == ServicesWhen.UPCOMING:
        rows = list_upcoming_services(session, today)
    else:
        rows = list_past_services(session, today, PAST_SERVICES_SHOWN)
    intakes = find_tutor_intakes(session, [tutor for _, tutor in rows], today)
    return [to_listed_service(service, tutor, intakes[tutor.id]) for service, tutor in rows]


@router.get("/ways-to-learn", dependencies=[PublicCache])
def list_ways_to_learn(session: SessionDep) -> list[WayToLearnInfo]:
    rows = list_current_services(session, uk_today())

    def tutors_offering(way: WayToLearn) -> list[Tutor]:
        # Keyed by id, so a Tutor with two Services of one way is listed once.
        return list({tutor.id: tutor for service, tutor in rows if service.way == way}.values())

    return [
        WayToLearnInfo(
            way=way,
            label=WAYS_TO_LEARN[way].label,
            plural=WAYS_TO_LEARN[way].plural,
            short=WAYS_TO_LEARN[way].short,
            description=WAYS_TO_LEARN[way].description,
            tutors=[to_tutor_link(tutor) for tutor in tutors_offering(way)],
        )
        for way in WayToLearn
    ]
