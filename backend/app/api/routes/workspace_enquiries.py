"""The Enquiries an account may see. Mirrors the Workspace routes in src/api/routes/enquiries.ts."""

from fastapi import APIRouter, HTTPException

from app.api.deps import ApprovedAccount, PathId, SessionDep
from app.api.enquiry_delivery import deliver_enquiry
from app.api.invalid_request import invalid_request_says
from app.api.presenters import to_workspace_enquiry
from app.api.schemas import WorkspaceEnquiry
from app.crud.enquiries import find_enquiry_for, list_enquiries_for
from app.domain.enquiries import DeliveryStatus

router = APIRouter()


@router.get("/workspace/enquiries")
def list_workspace_enquiries(
    account: ApprovedAccount, session: SessionDep
) -> list[WorkspaceEnquiry]:
    return [
        to_workspace_enquiry(enquiry, tutor)
        for enquiry, tutor in list_enquiries_for(session, account)
    ]


@router.post("/workspace/enquiries/{id}/retry")
@invalid_request_says("Invalid enquiry.")
def retry_workspace_enquiry(
    id: PathId, account: ApprovedAccount, session: SessionDep
) -> WorkspaceEnquiry:
    row = find_enquiry_for(session, account, id)
    if row is None:
        raise HTTPException(404, "Enquiry not found.")
    if deliver_enquiry(session, id) != DeliveryStatus.DELIVERED:
        raise HTTPException(503, "Delivery is still unavailable. Please try again later.")
    return to_workspace_enquiry(*row)
