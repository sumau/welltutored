"""Rules about Enquiries. Mirrors src/domain/enquiries.ts."""

from enum import StrEnum

from app.domain.services import Intake


class DeliveryStatus(StrEnum):
    PENDING = "pending"
    DELIVERED = "delivered"
    FAILED = "failed"


def can_receive_enquiries(intake: Intake) -> bool:
    return intake != Intake.FULL
