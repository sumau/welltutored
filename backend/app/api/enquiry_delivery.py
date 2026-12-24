"""Delivers an Enquiry to its Tutor. Mirrors deliverEnquiry in src/api/routes/enquiries.ts.

Nothing is emailed: an Enquiry is delivered once it is marked so in the database,
and the Tutor reads it in the Workspace.
"""

import logging

from sqlmodel import Session

from app.crud.enquiries import set_delivery_status
from app.domain.enquiries import DeliveryStatus

logger = logging.getLogger(__name__)


def deliver_enquiry(session: Session, enquiry_id: int) -> DeliveryStatus:
    """Never raises: the Enquiry is already saved, so a failure here isn't the sender's."""
    for status in (DeliveryStatus.DELIVERED, DeliveryStatus.FAILED):
        try:
            set_delivery_status(session, enquiry_id, status)
            return status
        except Exception:
            session.rollback()
            logger.exception("Could not mark enquiry %s as %s", enquiry_id, status)
    return DeliveryStatus.PENDING
