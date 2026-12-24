"""The signed-in Tutor's own Services."""

from collections.abc import Callable
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.domain.services import WayToLearn, uk_today
from app.models import Service, WorkspaceAccount, WorkspaceRole

URL = "/api/workspace/services"


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.get(URL).status_code == 401


def test_a_tutor_sees_only_her_own_services_with_ended_ones_marked(
    client: TestClient,
    session: Session,
    sign_in: Callable[[str], None],
    make_tutor: Callable[[str], int],
    make_account: Callable[..., WorkspaceAccount],
) -> None:
    ada, grace = make_tutor("ada"), make_tutor("grace")
    make_account("ada", WorkspaceRole.TUTOR, ada)
    yesterday = uk_today() - timedelta(days=1)
    session.add(
        Service(tutor_id=ada, way=WayToLearn.WORKSHOP, title="Workshop", starts_at=yesterday)
    )
    session.add(Service(tutor_id=ada, way=WayToLearn.PAIR, title="Pair"))
    session.add(Service(tutor_id=grace, way=WayToLearn.PAIR, title="Someone else's"))
    session.commit()
    sign_in("ada")

    response = client.get(URL)

    assert response.status_code == 200
    assert [(service["title"], service["ended"]) for service in response.json()] == [
        ("Pair", False),
        ("Workshop", True),
    ]
