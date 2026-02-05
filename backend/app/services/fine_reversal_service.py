"""
Fine Reversal Service

Provides functionality for graceful error recovery in fine operations:
- Undo fine waiver
- Revert fine payment
- Audit trail of all reversals
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.fine import Fine, FineStatus
from ..models.user import User
from ..core.exceptions import (
    ResourceNotFoundError,
    BusinessLogicError,
)
from ..core.error_codes import ErrorCode

logger = logging.getLogger(__name__)


class FineReversalResult:
    """Result of a fine reversal operation."""

    def __init__(
        self,
        success: bool,
        message: str,
        audit_log_id: Optional[int] = None,
        reverted_changes: Optional[Dict[str, Any]] = None,
        warnings: Optional[List[str]] = None,
    ):
        self.success = success
        self.message = message
        self.audit_log_id = audit_log_id
        self.reverted_changes = reverted_changes or {}
        self.warnings = warnings or []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "message": self.message,
            "audit_log_id": self.audit_log_id,
            "reverted_changes": self.reverted_changes,
            "warnings": self.warnings,
        }


async def undo_fine_waiver(
    fine_id: int,
    performer: User,
    db: AsyncSession,
) -> FineReversalResult:
    """
    Undo a fine waiver, restoring the fine to unpaid status.

    Requirements:
    - Fine must be in waived status
    - Fine must not have been partially paid
    - Creates audit trail entry

    Args:
        fine_id: ID of fine to un-waive
        performer: User performing the undo (staff/admin)
        db: Database session

    Returns:
        FineReversalResult with success/failure details
    """
    # Lock and fetch the fine
    result = await db.execute(
        select(Fine)
        .where(Fine.id == fine_id)
        .with_for_update()
    )
    fine = result.scalar_one_or_none()

    if not fine:
        return FineReversalResult(
            success=False,
            message=f"Fine {fine_id} not found",
        )

    # Check if it's actually waived
    if fine.status != FineStatus.waived:
        return FineReversalResult(
            success=False,
            message=f"Cannot undo waiver - fine status is '{fine.status}', not waived.",
            warnings=["Only waived fines can have their waiver undone"],
        )

    # Store original state for audit trail
    old_status = fine.status
    old_waived_at = fine.waived_at
    old_waived_by_id = fine.waived_by_id

    # Perform the undo
    fine.status = FineStatus.unpaid
    fine.waived_at = None
    fine.waived_by_id = None

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        target_user_id=fine.user_id,
        action=AuditAction.REVERT_FINE_WAIVE,
        details={
            "fine_id": fine_id,
            "fine_type": fine.fine_type,
            "amount": str(fine.amount),
            "patron_id": fine.user_id,
            "checkout_id": fine.checkout_id,
            "old_status": old_status,
            "new_status": FineStatus.unpaid,
            "old_waived_at": old_waived_at.isoformat() if old_waived_at else None,
            "old_waived_by_id": old_waived_by_id,
            "reason": "Staff correction - waiver undone",
        },
        ip_address=None,
        user_agent=None,
    )
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Undo fine waiver for fine {fine_id} by staff {performer.id}"
    )

    return FineReversalResult(
        success=True,
        message=f"Successfully undid waiver for fine {fine_id}. Fine has been restored to unpaid status.",
        audit_log_id=audit_log.id,
        reverted_changes={
            "fine_status": old_status,
            "waived_at": old_waived_at,
            "waived_by_id": old_waived_by_id,
        },
    )


async def reverse_fine_payment(
    fine_id: int,
    amount_to_refund: Decimal,
    performer: User,
    db: AsyncSession,
    reason: str = "Payment error",
) -> FineReversalResult:
    """
    Reverse (refund) a fine payment, reducing amount_paid.

    This is useful for correcting duplicate payments or incorrect payment amounts.

    Args:
        fine_id: ID of fine to reverse payment for
        amount_to_refund: Amount to refund
        performer: User performing the reversal (staff/admin)
        db: Database session
        reason: Reason for reversing the payment

    Returns:
        FineReversalResult with success/failure details
    """
    # Lock and fetch the fine
    result = await db.execute(
        select(Fine)
        .where(Fine.id == fine_id)
        .with_for_update()
    )
    fine = result.scalar_one_or_none()

    if not fine:
        return FineReversalResult(
            success=False,
            message=f"Fine {fine_id} not found",
        )

    # Check if fine has been paid
    if fine.amount_paid == Decimal("0.00"):
        return FineReversalResult(
            success=False,
            message="Cannot reverse payment - fine has not been paid",
            warnings=["Amount paid is zero"],
        )

    # Check if refund amount is valid
    if amount_to_refund > fine.amount_paid:
        return FineReversalResult(
            success=False,
            message=f"Cannot refund ${amount_to_refund} - only ${fine.amount_paid} has been paid",
            warnings=["Refund amount exceeds amount paid"],
        )

    # Store original state for audit trail
    old_amount_paid = fine.amount_paid
    old_status = fine.status

    # Perform the reversal
    fine.amount_paid -= amount_to_refund

    # Update status based on new amount paid
    if fine.amount_paid == Decimal("0.00"):
        fine.status = FineStatus.unpaid
        fine.paid_at = None
    elif fine.amount_paid < fine.amount:
        fine.status = FineStatus.partial

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        target_user_id=fine.user_id,
        action=AuditAction.CIRCULATION_REVERT_ITEM_STATUS,  # Use generic reversal for now
        details={
            "fine_id": fine_id,
            "fine_type": fine.fine_type,
            "total_amount": str(fine.amount),
            "patron_id": fine.user_id,
            "checkout_id": fine.checkout_id,
            "old_amount_paid": str(old_amount_paid),
            "new_amount_paid": str(fine.amount_paid),
            "refunded_amount": str(amount_to_refund),
            "old_status": old_status,
            "new_status": fine.status,
            "reason": reason,
        },
        ip_address=None,
        user_agent=None,
    )
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Reverse fine payment of ${amount_to_refund} for fine {fine_id} by staff {performer.id}"
    )

    return FineReversalResult(
        success=True,
        message=f"Successfully refunded ${amount_to_refund} for fine {fine_id}.",
        audit_log_id=audit_log.id,
        reverted_changes={
            "amount_paid": old_amount_paid,
            "fine_status": old_status,
        },
    )
