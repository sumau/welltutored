"""Database queries about Enquiries. Mirrors src/crud/enquiries.ts.

Private: every read takes the account asking, and leaves out what it may not see.
"""

from collections.abc import Sequence

from sqlalchemy import ColumnElement, false, true
from sqlmodel import Session, col, select

from app.domain.enquiries import DeliveryStatus
from app.models import Enquiry, Tutor, WorkspaceAccount, WorkspaceRole


def visible_to(account: WorkspaceAccount) -> ColumnElement[bool]:
    """The Owner sees every Enquiry, a Tutor their own, anyone else none."""
    if account.role == WorkspaceRole.OWNER:
        return true()
    if account.tutor_id is None:
        return false()
    return col(Enquiry.tutor_id) == account.tutor_id


def list_enquiries_for(
    session: Session, account: WorkspaceAccount
) -> Sequence[tuple[Enquiry, Tutor]]:
    """Oldest first."""
    return session.exec(
        select(Enquiry, Tutor)
        .join(Tutor)
        .where(visible_to(account))
        .order_by(col(Enquiry.created_at), col(Enquiry.id))
    ).all()


def find_enquiry_for(
    session: Session, account: WorkspaceAccount, enquiry_id: int
) -> tuple[Enquiry, Tutor] | None:
    return session.exec(
        select(Enquiry, Tutor).join(Tutor).where(visible_to(account), Enquiry.id == enquiry_id)
    ).first()


def create_enquiry(session: Session, enquiry: Enquiry) -> Enquiry:
    session.add(enquiry)
    session.commit()
    session.refresh(enquiry)
    return enquiry


def set_delivery_status(session: Session, enquiry_id: int, status: DeliveryStatus) -> None:
    enquiry = session.get_one(Enquiry, enquiry_id)  # raises if it no longer exists
    enquiry.delivery_status = status.value
    session.commit()
