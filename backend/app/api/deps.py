"""What routes ask for in their arguments. Mirrors src/api/deps.ts.

A dependency is a function FastAPI runs before the route, passing its result in.
`Annotated[X, Depends(f)]` names one, so a route only writes `session: SessionDep`.
A dependency can ask for other dependencies in the same way.

The Workspace ones form a chain, and a request is refused at the first it fails:

    ClerkUserId      someone is signed in                     else 401
    CurrentAccount   they have an account, made if needed     else 403
    ApprovedAccount  the Owner has approved it                else 403
    OwnTutorId       it has a Tutor profile                   else 403

    OwnerAccount     follows CurrentAccount: they are the Owner, else 403

A route names the last one it needs, and gets the ones before it too.
"""

from collections.abc import Generator
from typing import Annotated

from fastapi import Depends, HTTPException, Path, Request
from sqlmodel import Session

from app.core.clerk import ClerkUser, fetch_clerk_user, signed_in_user_id
from app.core.db import MAX_INTEGER, get_engine
from app.crud.workspace_accounts import find_or_create_account
from app.models import Tutor, WorkspaceAccount, WorkspaceRole


def get_session() -> Generator[Session]:
    """A database session that closes when the request ends."""
    with Session(get_engine()) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]

# The `{id}` in an address.
PathId = Annotated[int, Path(ge=1, le=MAX_INTEGER)]


def get_clerk_user_id(request: Request) -> str:
    user_id = signed_in_user_id(request)
    if user_id is None:
        raise HTTPException(401, "Authentication required")
    return user_id


ClerkUserId = Annotated[str, Depends(get_clerk_user_id)]


def get_clerk_user(user_id: ClerkUserId) -> ClerkUser:
    """A call to Clerk on every Workspace request, as in TypeScript (#106)."""
    return fetch_clerk_user(user_id)


def get_current_account(
    user: Annotated[ClerkUser, Depends(get_clerk_user)], session: SessionDep
) -> WorkspaceAccount:
    """Lets a pending account through, so it can load the Workspace and see that
    it is waiting. Most routes want one of the stricter dependencies below."""
    account = find_or_create_account(session, user)
    if account is None:
        raise HTTPException(403, "Workspace access requires a verified email address.")
    return account


CurrentAccount = Annotated[WorkspaceAccount, Depends(get_current_account)]


def get_approved_account(account: CurrentAccount) -> WorkspaceAccount:
    if account.role == WorkspaceRole.PENDING:
        raise HTTPException(403, "Your workspace account is awaiting approval.")
    return account


ApprovedAccount = Annotated[WorkspaceAccount, Depends(get_approved_account)]


def get_own_tutor_id(account: ApprovedAccount) -> int:
    """The id a route filters by, so it can only reach the signed-in Tutor's rows."""
    if account.tutor_id is None:
        raise HTTPException(403, "A tutor profile must be assigned first.")
    return account.tutor_id


OwnTutorId = Annotated[int, Depends(get_own_tutor_id)]


def get_owner_account(account: CurrentAccount) -> WorkspaceAccount:
    if account.role != WorkspaceRole.OWNER:
        raise HTTPException(403, "Owner access required.")
    return account


OwnerAccount = Annotated[WorkspaceAccount, Depends(get_owner_account)]


def can_edit(account: WorkspaceAccount, tutor_id: int) -> bool:
    """Whether an approved account may edit something of this Tutor's. Not a
    dependency: the route has to load the thing to know whose it is."""
    return account.role == WorkspaceRole.OWNER or account.tutor_id == tutor_id


def get_tutor_or_404(session: Session, tutor_id: int) -> Tutor:
    tutor = session.get(Tutor, tutor_id)
    if tutor is None:
        raise HTTPException(404, "Tutor profile not found.")
    return tutor
