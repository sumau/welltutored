"""What routes ask for in their arguments. Mirrors src/api/deps.ts.

A dependency is a function FastAPI runs before the route, passing its result in.
`Annotated[X, Depends(f)]` names one, so a route only writes `session: SessionDep`.
A dependency can ask for other dependencies in the same way.
"""

from collections.abc import Generator
from typing import Annotated

from clerk_backend_api.security import authenticate_request
from clerk_backend_api.security.types import AuthenticateRequestOptions
from fastapi import Depends, HTTPException, Request
from sqlmodel import Session, select

from app.core.config import get_settings
from app.core.db import get_engine
from app.models import WorkspaceAccount, WorkspaceRole


def get_session() -> Generator[Session]:
    """A database session that closes when the request ends."""
    with Session(get_engine()) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]


def get_clerk_user_id(request: Request) -> str:
    """The signed-in Clerk user's id, or 401."""
    state = authenticate_request(
        request,
        AuthenticateRequestOptions(
            secret_key=get_settings().clerk_secret_key,
            # The default also accepts API keys and machine tokens.
            accepts_token=["session_token"],
        ),
    )
    user_id = state.payload.get("sub") if state.is_signed_in and state.payload else None
    if not isinstance(user_id, str):
        raise HTTPException(401, "Authentication required")
    return user_id


ClerkUserId = Annotated[str, Depends(get_clerk_user_id)]


def get_own_tutor_id(user_id: ClerkUserId, session: SessionDep) -> int:
    """The signed-in account's tutor id, or 403."""
    account = session.exec(
        select(WorkspaceAccount).where(WorkspaceAccount.clerk_user_id == user_id)
    ).first()
    if account is None:
        raise HTTPException(403, "No workspace account for this user.")
    if account.role == WorkspaceRole.PENDING:
        raise HTTPException(403, "Your workspace account is awaiting approval.")
    if account.tutor_id is None:
        raise HTTPException(403, "A tutor profile must be assigned first.")
    return account.tutor_id


OwnTutorId = Annotated[int, Depends(get_own_tutor_id)]
