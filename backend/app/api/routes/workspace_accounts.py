"""Managing accounts, for the Owner only. Mirrors src/api/routes/workspace-accounts.ts."""

from fastapi import APIRouter, HTTPException

from app.api.deps import OwnerAccount, PathId, SessionDep
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_account_details
from app.api.schemas import WorkspaceAccountDetails, WorkspaceAccountUpdate
from app.crud.workspace_accounts import (
    delete_account,
    is_tutor_assigned_elsewhere,
    list_accounts,
    update_account,
)
from app.models import Tutor, WorkspaceAccount, WorkspaceRole

router = APIRouter()


def get_account(session: SessionDep, account_id: int) -> WorkspaceAccount:
    account = session.get(WorkspaceAccount, account_id)
    if account is None:
        raise HTTPException(404, "Workspace account not found.")
    return account


@router.get("/workspace/accounts")
def list_workspace_accounts(
    _owner: OwnerAccount, session: SessionDep
) -> list[WorkspaceAccountDetails]:
    return [to_account_details(account, tutor) for account, tutor in list_accounts(session)]


@router.patch("/workspace/accounts/{id}")
@invalid_request_says("Please check the account assignment.")
def update_workspace_account(
    id: PathId, body: WorkspaceAccountUpdate, _owner: OwnerAccount, session: SessionDep
) -> WorkspaceAccountDetails:
    """Approve, assign or revoke an account. Leaving `tutorId` out unassigns its Tutor."""
    account = get_account(session, id)
    # Nobody can become the Owner, or stop being it.
    if account.role == WorkspaceRole.OWNER and body.role != WorkspaceRole.OWNER:
        raise HTTPException(400, "The owner account must remain an owner.")
    if account.role != WorkspaceRole.OWNER and body.role == WorkspaceRole.OWNER:
        raise HTTPException(400, "Only the existing owner account can have the owner role.")

    tutor = None
    if body.tutor_id is not None:
        if body.role == WorkspaceRole.PENDING:
            raise HTTPException(400, "Pending accounts cannot have a tutor profile.")
        tutor = session.get(Tutor, body.tutor_id)
        if tutor is None:
            raise HTTPException(400, "Tutor profile not found.")
        if is_tutor_assigned_elsewhere(session, body.tutor_id, id):
            raise HTTPException(400, "That tutor profile is already assigned to another account.")

    update_account(session, account, body.role, body.tutor_id)
    return to_account_details(account, tutor)


@router.delete("/workspace/accounts/{id}", status_code=204)
@invalid_request_says("Invalid Workspace account.")
def delete_workspace_account(id: PathId, _owner: OwnerAccount, session: SessionDep) -> None:
    account = get_account(session, id)
    if account.role == WorkspaceRole.OWNER:
        raise HTTPException(400, "The owner account cannot be deleted.")
    delete_account(session, account)
