"""
Circulation Reversal Service

Provides functionality for graceful error recovery in circulation operations:
- Undo accidental checkout within 5 minutes
- Reverse mistaken return
- Revert item status changes
- Audit trail of all reversals
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.circulation import Checkout, CheckoutStatus
from ..models.catalog import CatalogItem, ItemStatus
from ..models.user import User
from ..core.exceptions import (
    ResourceNotFoundError,
    BusinessLogicError,
    ConflictError,
)
from ..core.error_codes import ErrorCode

logger = logging.getLogger(__name__)

# 5 minutes - window for undoing accidental checkout
UNDO_CHECKOUT_WINDOW_MINUTES = 5

# Item status history tracking (in-memory for this session, ideally in DB)
# In production, consider storing in ItemStatusHistory table
ITEM_STATUS_HISTORY_LIMIT = 10


class CirculationReversalResult:
    """Result of a circulation reversal operation."""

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


async def undo_checkout(
    checkout_id: int,
    performer: User,
    db: AsyncSession,
) -> CirculationReversalResult:
    """
    Undo an accidental checkout within 5 minutes.

    Requirements:
    - Checkout must have occurred within 5 minutes
    - Item must still be in checked_out status
    - No return can have been processed yet
    - Creates audit trail entry

    Args:
        checkout_id: ID of checkout to undo
        performer: User performing the undo (staff/admin)
        db: Database session

    Returns:
        CirculationReversalResult with success/failure details
    """
    # Fetch the checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        return CirculationReversalResult(
            success=False,
            message=f"Checkout {checkout_id} not found",
        )

    # Check if already returned
    if checkout.status != CheckoutStatus.active:
        return CirculationReversalResult(
            success=False,
            message=f"Cannot undo checkout with status '{checkout.status}'. Only active checkouts can be undone.",
            warnings=["Checkout has already been returned or processed"],
        )

    # Check if within 5-minute window
    now = datetime.now(timezone.utc)
    time_since_checkout = now - checkout.checked_out_at
    if time_since_checkout > timedelta(minutes=UNDO_CHECKOUT_WINDOW_MINUTES):
        return CirculationReversalResult(
            success=False,
            message=f"Cannot undo checkout - {time_since_checkout.total_seconds() / 60:.1f} minutes have passed. Undo window is {UNDO_CHECKOUT_WINDOW_MINUTES} minutes.",
            warnings=[
                "Checkout is outside the undo window",
            ],
        )

    # Lock and fetch the item
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    if not item:
        return CirculationReversalResult(
            success=False,
            message="Item not found for this checkout",
            warnings=["Item may have been deleted"],
        )

    # Store original state for audit trail
    old_checkout_status = checkout.status
    old_item_status = item.status

    # Perform the undo
    checkout.status = CheckoutStatus.returned
    checkout.returned_at = now
    item.status = ItemStatus.available

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        target_user_id=checkout.user_id,
        action=AuditAction.CIRCULATION_UNDO_CHECKOUT,
        details={
            "checkout_id": checkout_id,
            "item_id": checkout.item_id,
            "item_barcode": item.barcode if hasattr(item, "barcode") else None,
            "patron_id": checkout.user_id,
            "old_checkout_status": old_checkout_status,
            "new_checkout_status": CheckoutStatus.returned,
            "old_item_status": old_item_status,
            "new_item_status": ItemStatus.available,
            "time_since_checkout_minutes": time_since_checkout.total_seconds() / 60,
            "reason": "User error - accidental checkout",
        },
        ip_address=None,  # Would be passed in from request context
        user_agent=None,
    )
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Undo checkout {checkout_id} for patron {checkout.user_id} by staff {performer.id}"
    )

    return CirculationReversalResult(
        success=True,
        message=f"Successfully undid checkout {checkout_id}. Item {item.barcode if hasattr(item, 'barcode') else item_id} has been returned.",
        audit_log_id=audit_log.id,
        reverted_changes={
            "checkout_status": old_checkout_status,
            "item_status": old_item_status,
        },
    )


async def reverse_return(
    checkout_id: int,
    performer: User,
    db: AsyncSession,
) -> CirculationReversalResult:
    """
    Reverse a mistaken return, restoring checkout to active status.

    Requirements:
    - Checkout must be in returned status
    - Item must be available or on hold
    - No other checkout can exist for this item
    - Creates audit trail entry

    Args:
        checkout_id: ID of checkout to reverse return
        performer: User performing the reversal (staff/admin)
        db: Database session

    Returns:
        CirculationReversalResult with success/failure details
    """
    # Fetch the checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        return CirculationReversalResult(
            success=False,
            message=f"Checkout {checkout_id} not found",
        )

    # Check if it's actually returned
    if checkout.status != CheckoutStatus.returned:
        return CirculationReversalResult(
            success=False,
            message=f"Cannot reverse return - checkout status is '{checkout.status}', not returned.",
            warnings=["Only returned checkouts can be reversed"],
        )

    # Lock and fetch the item
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    if not item:
        return CirculationReversalResult(
            success=False,
            message="Item not found for this checkout",
            warnings=["Item may have been deleted"],
        )

    # Check if item is in state that allows reversal
    if item.status not in [ItemStatus.available, ItemStatus.on_hold]:
        return CirculationReversalResult(
            success=False,
            message=f"Cannot reverse return - item status is '{item.status}'. Item must be available or on hold.",
            warnings=[
                "Item may have been checked out, lost, or damaged",
            ],
        )

    # Store original state for audit trail
    old_checkout_status = checkout.status
    old_returned_at = checkout.returned_at
    old_item_status = item.status

    # Perform the reversal
    checkout.status = CheckoutStatus.active
    checkout.returned_at = None
    item.status = ItemStatus.checked_out

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        target_user_id=checkout.user_id,
        action=AuditAction.CIRCULATION_REVERSE_RETURN,
        details={
            "checkout_id": checkout_id,
            "item_id": checkout.item_id,
            "item_barcode": item.barcode if hasattr(item, "barcode") else None,
            "patron_id": checkout.user_id,
            "old_checkout_status": old_checkout_status,
            "new_checkout_status": CheckoutStatus.active,
            "old_item_status": old_item_status,
            "new_item_status": ItemStatus.checked_out,
            "old_returned_at": old_returned_at.isoformat() if old_returned_at else None,
            "reason": "User error - mistaken return",
        },
        ip_address=None,
        user_agent=None,
    )
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Reverse return for checkout {checkout_id} for patron {checkout.user_id} by staff {performer.id}"
    )

    return CirculationReversalResult(
        success=True,
        message=f"Successfully reversed return for checkout {checkout_id}. Item is now active for patron.",
        audit_log_id=audit_log.id,
        reverted_changes={
            "checkout_status": old_checkout_status,
            "item_status": old_item_status,
            "returned_at": old_returned_at,
        },
    )


async def revert_item_status_change(
    item_id: int,
    previous_status: ItemStatus,
    performer: User,
    db: AsyncSession,
    reason: str = "Staff correction",
) -> CirculationReversalResult:
    """
    Revert an item status change to its previous state.

    This is useful for correcting mistakes like incorrectly marking an item as
    lost, damaged, or withdrawn.

    Args:
        item_id: ID of item to revert
        previous_status: Previous status to restore
        performer: User performing the reversion (staff/admin)
        db: Database session
        reason: Reason for reverting the status change

    Returns:
        CirculationReversalResult with success/failure details
    """
    # Lock and fetch the item
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == item_id)
        .with_for_update()
    )
    item = result.scalar_one_or_none()

    if not item:
        return CirculationReversalResult(
            success=False,
            message=f"Item {item_id} not found",
        )

    # Store original state for audit trail
    old_status = item.status

    # Perform the reversion
    item.status = previous_status

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        action=AuditAction.CIRCULATION_REVERT_ITEM_STATUS,
        details={
            "item_id": item_id,
            "item_barcode": item.barcode if hasattr(item, "barcode") else None,
            "old_status": old_status,
            "new_status": previous_status,
            "reason": reason,
        },
        ip_address=None,
        user_agent=None,
    )
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Revert item {item_id} status from {old_status} to {previous_status} by staff {performer.id}"
    )

    return CirculationReversalResult(
        success=True,
        message=f"Successfully reverted item status from '{old_status}' to '{previous_status}'.",
        audit_log_id=audit_log.id,
        reverted_changes={
            "item_status": old_status,
        },
    )
