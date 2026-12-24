"""A visitor's Enquiry to a Tutor. Mirrors POST /enquiries in src/api/routes/enquiries.ts."""

import logging

from fastapi import APIRouter, HTTPException

from app.api.deps import SessionDep
from app.api.enquiry_delivery import deliver_enquiry
from app.api.invalid_request import invalid_request_says
from app.api.presenters import saved_id
from app.api.schemas import EnquiryInput, EnquiryReceipt
from app.crud.enquiries import create_enquiry
from app.crud.services import find_tutor_intake
from app.crud.tutors import find_published_tutor
from app.domain.enquiries import DeliveryStatus, can_receive_enquiries
from app.domain.services import uk_today
from app.models import Enquiry

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/enquiries", status_code=201, operation_id="createEnquiry")
@invalid_request_says("Please check the enquiry details.")
def send_enquiry(body: EnquiryInput, session: SessionDep) -> EnquiryReceipt:
    tutor = find_published_tutor(session, body.tutor_slug)
    if tutor is None or not can_receive_enquiries(
        find_tutor_intake(session, saved_id(tutor), uk_today())
    ):
        raise HTTPException(400, "Please select an available tutor.")

    # Read before saving, so nothing after it needs the database to answer.
    tutor_id, tutor_name = saved_id(tutor), tutor.name
    enquiry = create_enquiry(
        session, Enquiry(tutor_id=tutor_id, **body.model_dump(exclude={"tutor_slug"}))
    )
    assert enquiry.created_at is not None  # set by the database
    receipt = EnquiryReceipt(
        id=saved_id(enquiry),
        tutor_name=tutor_name,
        received_at=enquiry.created_at,
        delivery_status=DeliveryStatus.PENDING,
        # The same whatever the delivery status: it is saved, and the Tutor will see it.
        message=f"Enquiry sent to {tutor_name}.",
    )
    receipt.delivery_status = deliver_enquiry(session, receipt.id)
    logger.info("Enquiry %s to tutor %s: %s", receipt.id, tutor_id, receipt.delivery_status)
    return receipt
