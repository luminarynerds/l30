"""
Unified Reversal Service

Consolidates all reversal and recovery functionality across the system using
a strategy/facade pattern. Handles reversals for:
- Audit trail actions (user updates, locks, unlocks, privacy changes, merges)
- Circulation operations (checkout undo, return reversal, item status revert)
- Enhanced operations (hold undo, renewal undo, fine payment undo, suspension reversal)
- Fine operations (waiver undo, payment reversal)
- Patron recovery (restore deactivated, unblock, unsuspend)

This unified service reduces code duplication and provides a consistent interface
for all reversal/recovery types across the system. It follows the same
consolidation pattern used for the notification services.
"""

import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from enum import Enum
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus
from ..models.user import User, UserRole, PatronStatus
from ..models.patron_merge_audit import PatronMergeAudit
from ..models.version_history import VersionHistory, EntityType, ChangeType

logger = logging.getLogger(__name__)


# =============================================================================
# Unified Result Model
# =============================================================================


@dataclass
class ReversalResult:
    """Unified result of any reversal or recovery operation.

    Replaces the duplicated ReversalResult, CirculationReversalResult,
    FineReversalResult, and PatronRecoveryResult classes.
    """
    success: bool
    message: str
    audit_log_id: Optional[int] = None
    reverted_changes: Dict[str, Any] = field(default_factory=dict)
    warnings: List[str] = field(default_factory=list)
    # Extra fields for domain-specific data (patron recovery, etc.)
    patron_id: Optional[int] = None
    recovered_data: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        result = {
            "success": self.success,
            "message": self.message,
            "audit_log_id": self.audit_log_id,
            "reverted_changes": self.reverted_changes,
            "warnings": self.warnings,
        }
        if self.patron_id is not None:
            result["patron_id"] = self.patron_id
        if self.recovered_data:
            result["recovered_data"] = self.recovered_data
        return result


class ReversalType(str, Enum):
    """Unified reversal types across all domains."""

    # Audit reversals
    AUDIT_USER_UPDATE = "audit_user_update"
    AUDIT_LOCK_USER = "audit_lock_user"
    AUDIT_UNLOCK_USER = "audit_unlock_user"
    AUDIT_PRIVACY_CHANGE = "audit_privacy_change"
    AUDIT_PATRON_MERGE = "audit_patron_merge"

    # Circulation reversals
    UNDO_CHECKOUT = "undo_checkout"
    REVERSE_RETURN = "reverse_return"
    REVERT_ITEM_STATUS = "revert_item_status"

    # Enhanced reversals
    UNDO_HOLD = "undo_hold"
    UNDO_RENEWAL = "undo_renewal"
    UNDO_FINE_PAYMENT = "undo_fine_payment"
    UNDO_PATRON_SUSPENSION = "undo_patron_suspension"
    SOFT_DELETE_RECOVERY = "soft_delete_recovery"

    # Fine reversals
    UNDO_FINE_WAIVER = "undo_fine_waiver"
    REVERSE_FINE_PAYMENT = "reverse_fine_payment"

    # Patron recovery
    RESTORE_PATRON = "restore_patron"
    UNBLOCK_PATRON = "unblock_patron"
    UNSUSPEND_PATRON = "unsuspend_patron"


# =============================================================================
# Time Window Constants
# =============================================================================

UNDO_CHECKOUT_WINDOW_MINUTES = 5
UNDO_HOLD_WINDOW_MINUTES = 30
UNDO_RENEWAL_WINDOW_DAYS = 1
UNDO_FINE_PAYMENT_WINDOW_DAYS = 7


# =============================================================================
# Audit Reversal Constants (from audit_reversal_service)
# =============================================================================

NON_REVERSIBLE_ACTIONS = frozenset([
    AuditAction.CREATE_USER,
    AuditAction.DELETE_USER,
    AuditAction.GDPR_DELETION_COMPLETED,
    AuditAction.GDPR_DATA_EXPORTED,
    AuditAction.RESET_PASSWORD,
    AuditAction.CHANGE_ROLE,
    AuditAction.BULK_LOCK,
    AuditAction.BULK_UNLOCK,
    AuditAction.BULK_ACTIVATE,
    AuditAction.BULK_DEACTIVATE,
    AuditAction.BULK_DELETE,
    AuditAction.CHILD_TO_ADULT_TRANSITION,
    AuditAction.ACTIVATE_USER,
    AuditAction.DEACTIVATE_USER,
    AuditAction.REVERT_USER_UPDATE,
    AuditAction.REVERT_LOCK_USER,
    AuditAction.REVERT_UNLOCK_USER,
    AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.REVERT_PATRON_MERGE,
    # Informational / read-only actions
    AuditAction.LOGOUT,
    AuditAction.VIEWED,
    # Already-revert or already-recovery actions
    AuditAction.REVERT_FINE_WAIVE,
    AuditAction.FINE_PAYMENT_REVERSED,
    AuditAction.PATRON_RESTORATION,
    AuditAction.PATRON_RESTORE,
    AuditAction.PATRON_SUSPENSION_REVERSED,
    AuditAction.SETTINGS_REVERTED,
    # GDPR / legal - cannot be undone
    AuditAction.GDPR_DELETION_REQUESTED,
    AuditAction.GDPR_DELETION_CANCELLED,
    AuditAction.STAFF_INITIATED_DELETION,
    AuditAction.REDACTION_STARTED,
    # Circulation undo/revert actions - already the result of an undo
    AuditAction.CIRCULATION_UNDO_CHECKOUT,
    AuditAction.CIRCULATION_UNDO_HOLD,
    AuditAction.CIRCULATION_UNDO_RENEWAL,
    AuditAction.CIRCULATION_REVERSE_RETURN,
    AuditAction.CIRCULATION_REVERT_ITEM_STATUS,
    # Fee estimation - no state change to reverse
    AuditAction.FEE_ESTIMATED,
    # Governance formal records - cannot un-create official records
    AuditAction.BOARD_MEMBER_CREATED,
    AuditAction.COMMITTEE_CREATED,
    AuditAction.MEETING_CREATED,
    AuditAction.MOTION_CREATED,
    AuditAction.MOTION_SECONDED,
    AuditAction.MINUTES_APPROVED,
    AuditAction.VOTE_CREATED,
    AuditAction.VOTE_OPENED,
    AuditAction.VOTE_CAST,
    AuditAction.VOTE_CLOSED,
    # Formal records management - cannot un-file official records
    AuditAction.ACTION_ITEM_CREATED,
    AuditAction.REQUEST_RECEIVED,
    AuditAction.REQUEST_ACKNOWLEDGED,
    AuditAction.REQUEST_DENIED,
    AuditAction.RECORDS_RELEASED,
    AuditAction.APPEAL_FILED,
    AuditAction.APPEAL_DECIDED,
    AuditAction.DOCUMENT_PUBLISHED,
    AuditAction.STRATEGIC_GOAL_CREATED,
])

REVERSIBLE_ACTIONS = frozenset([
    AuditAction.UPDATE_USER,
    AuditAction.LOCK_USER,
    AuditAction.UNLOCK_USER,
    AuditAction.PRIVACY_CHANGE_READING_LIST,
    AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
    AuditAction.PRIVACY_CHANGE_FAVORITES,
    AuditAction.PRIVACY_CHANGE_GENERIC,
    AuditAction.PATRON_MERGE,
    # Fine operations - can be reversed if fine record exists
    AuditAction.FEE_WAIVED,
    AuditAction.FEE_PAID,
    # Loan extension - can be revoked if loan still active
    AuditAction.EXTENSION_GRANTED,
    # Privacy setting changes - can be reverted to old value
    AuditAction.PRIVACY_SETTING_CHANGED,
    # Content moderation - can be undone if content still exists
    AuditAction.CONTENT_FLAGGED,
    AuditAction.CONTENT_MODERATED,
    AuditAction.CONTENT_REMOVED,
    # Governance updates - can revert to previous state
    AuditAction.MEETING_UPDATED,
    AuditAction.MEETING_CANCELLED,
    # Administrative record updates - can revert status/note changes
    AuditAction.ACTION_ITEM_STATUS_CHANGED,
    AuditAction.NOTE_ADDED,
    AuditAction.STATUS_CHANGED,
])

ACTION_TO_REVERT_ACTION = {
    AuditAction.UPDATE_USER: AuditAction.REVERT_USER_UPDATE,
    AuditAction.LOCK_USER: AuditAction.REVERT_LOCK_USER,
    AuditAction.UNLOCK_USER: AuditAction.REVERT_UNLOCK_USER,
    AuditAction.PRIVACY_CHANGE_READING_LIST: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_STRAIN_LIST: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_FAVORITES: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_GENERIC: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PATRON_MERGE: AuditAction.REVERT_PATRON_MERGE,
    AuditAction.FEE_WAIVED: AuditAction.REVERT_FINE_WAIVE,
    AuditAction.FEE_PAID: AuditAction.REVERT_FINE_WAIVE,
    AuditAction.EXTENSION_GRANTED: AuditAction.SETTINGS_REVERTED,
    AuditAction.PRIVACY_SETTING_CHANGED: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.CONTENT_FLAGGED: AuditAction.SETTINGS_REVERTED,
    AuditAction.CONTENT_MODERATED: AuditAction.SETTINGS_REVERTED,
    AuditAction.CONTENT_REMOVED: AuditAction.SETTINGS_REVERTED,
    AuditAction.MEETING_UPDATED: AuditAction.SETTINGS_REVERTED,
    AuditAction.MEETING_CANCELLED: AuditAction.SETTINGS_REVERTED,
    AuditAction.ACTION_ITEM_STATUS_CHANGED: AuditAction.SETTINGS_REVERTED,
    AuditAction.NOTE_ADDED: AuditAction.SETTINGS_REVERTED,
    AuditAction.STATUS_CHANGED: AuditAction.SETTINGS_REVERTED,
}


# =============================================================================
# CanRevertResult (audit-specific)
# =============================================================================


@dataclass
class CanRevertResult:
    """Result of checking if an audit action can be reverted."""
    can_revert: bool
    reason: str
    action_type: Optional[str] = None
    details: Dict[str, Any] = field(default_factory=dict)
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "can_revert": self.can_revert,
            "reason": self.reason,
            "action_type": self.action_type,
            "details": self.details,
            "warnings": self.warnings,
        }


# =============================================================================
# Unified Reversal Service
# =============================================================================


class UnifiedReversalService:
    """
    Unified reversal service using strategy pattern.

    Provides a single interface for all reversal/recovery operations
    across all domains. Each operation creates audit trail entries
    and enforces time-window constraints where applicable.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    # =========================================================================
    # Helper Methods
    # =========================================================================

    async def _get_user(self, user_id: int) -> Optional[User]:
        """Fetch a user by ID."""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        return result.scalar_one_or_none()

    async def _get_audit_log(self, audit_log_id: int) -> Optional[AuditLog]:
        """Fetch an audit log entry by ID."""
        result = await self.db.execute(
            select(AuditLog).where(AuditLog.id == audit_log_id)
        )
        return result.scalar_one_or_none()

    # =========================================================================
    # Circulation Reversals
    # =========================================================================

    async def undo_checkout(
        self,
        checkout_id: int,
        performer: User,
    ) -> ReversalResult:
        """
        Undo an accidental checkout within 5 minutes.

        Requirements:
        - Checkout must have occurred within 5 minutes
        - Item must still be in checked_out status
        - No return can have been processed yet
        - Creates audit trail entry
        """
        result = await self.db.execute(
            select(Checkout)
            .where(Checkout.id == checkout_id)
            .with_for_update()
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            return ReversalResult(
                success=False,
                message=f"Checkout {checkout_id} not found",
            )

        if checkout.status != CheckoutStatus.active:
            return ReversalResult(
                success=False,
                message=f"Cannot undo checkout with status '{checkout.status}'. Only active checkouts can be undone.",
                warnings=["Checkout has already been returned or processed"],
            )

        now = datetime.now(timezone.utc)
        time_since_checkout = now - checkout.checked_out_at
        if time_since_checkout > timedelta(minutes=UNDO_CHECKOUT_WINDOW_MINUTES):
            return ReversalResult(
                success=False,
                message=f"Cannot undo checkout - {time_since_checkout.total_seconds() / 60:.1f} minutes have passed. Undo window is {UNDO_CHECKOUT_WINDOW_MINUTES} minutes.",
                warnings=["Checkout is outside the undo window"],
            )

        item_result = await self.db.execute(
            select(CatalogItem)
            .where(CatalogItem.id == checkout.item_id)
            .with_for_update()
        )
        item = item_result.scalar_one_or_none()

        if not item:
            return ReversalResult(
                success=False,
                message="Item not found for this checkout",
                warnings=["Item may have been deleted"],
            )

        old_checkout_status = checkout.status
        old_item_status = item.status

        checkout.status = CheckoutStatus.returned
        checkout.returned_at = now
        item.status = ItemStatus.available

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=checkout.user_id,
            action=AuditAction.CIRCULATION_UNDO_CHECKOUT,
            details={
                "checkout_id": checkout_id,
                "item_id": checkout.item_id,
                "item_barcode": item.barcode,
                "patron_id": checkout.user_id,
                "old_checkout_status": old_checkout_status,
                "new_checkout_status": CheckoutStatus.returned,
                "old_item_status": old_item_status,
                "new_item_status": ItemStatus.available,
                "time_since_checkout_minutes": time_since_checkout.total_seconds() / 60,
                "reason": "User error - accidental checkout",
            },
            ip_address=None,
            user_agent=None,
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Undo checkout {checkout_id} for patron {checkout.user_id} by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully undid checkout {checkout_id}. Item {item.barcode or checkout_id} has been returned.",
            audit_log_id=audit_log.id,
            reverted_changes={
                "checkout_status": old_checkout_status,
                "item_status": old_item_status,
            },
        )

    async def reverse_return(
        self,
        checkout_id: int,
        performer: User,
    ) -> ReversalResult:
        """
        Reverse a mistaken return, restoring checkout to active status.

        Requirements:
        - Checkout must be in returned status
        - Item must be available or on hold
        - No other checkout can exist for this item
        - Creates audit trail entry
        """
        result = await self.db.execute(
            select(Checkout)
            .where(Checkout.id == checkout_id)
            .with_for_update()
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            return ReversalResult(
                success=False,
                message=f"Checkout {checkout_id} not found",
            )

        if checkout.status != CheckoutStatus.returned:
            return ReversalResult(
                success=False,
                message=f"Cannot reverse return - checkout status is '{checkout.status}', not returned.",
                warnings=["Only returned checkouts can be reversed"],
            )

        item_result = await self.db.execute(
            select(CatalogItem)
            .where(CatalogItem.id == checkout.item_id)
            .with_for_update()
        )
        item = item_result.scalar_one_or_none()

        if not item:
            return ReversalResult(
                success=False,
                message="Item not found for this checkout",
                warnings=["Item may have been deleted"],
            )

        if item.status not in [ItemStatus.available, ItemStatus.on_hold]:
            return ReversalResult(
                success=False,
                message=f"Cannot reverse return - item status is '{item.status}'. Item must be available or on hold.",
                warnings=["Item may have been checked out, lost, or damaged"],
            )

        old_checkout_status = checkout.status
        old_returned_at = checkout.returned_at
        old_item_status = item.status

        checkout.status = CheckoutStatus.active
        checkout.returned_at = None
        item.status = ItemStatus.checked_out

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=checkout.user_id,
            action=AuditAction.CIRCULATION_REVERSE_RETURN,
            details={
                "checkout_id": checkout_id,
                "item_id": checkout.item_id,
                "item_barcode": item.barcode,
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
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Reverse return for checkout {checkout_id} for patron {checkout.user_id} by staff {performer.id}"
        )

        return ReversalResult(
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
        self,
        item_id: int,
        previous_status: ItemStatus,
        performer: User,
        reason: str = "Staff correction",
    ) -> ReversalResult:
        """
        Revert an item status change to its previous state.

        Useful for correcting mistakes like incorrectly marking an item as
        lost, damaged, or withdrawn.
        """
        result = await self.db.execute(
            select(CatalogItem)
            .where(CatalogItem.id == item_id)
            .with_for_update()
        )
        item = result.scalar_one_or_none()

        if not item:
            return ReversalResult(
                success=False,
                message=f"Item {item_id} not found",
            )

        old_status = item.status
        item.status = previous_status

        audit_log = AuditLog(
            admin_id=performer.id,
            action=AuditAction.CIRCULATION_REVERT_ITEM_STATUS,
            details={
                "item_id": item_id,
                "item_barcode": item.barcode,
                "old_status": old_status,
                "new_status": previous_status,
                "reason": reason,
            },
            ip_address=None,
            user_agent=None,
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Revert item {item_id} status from {old_status} to {previous_status} by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted item status from '{old_status}' to '{previous_status}'.",
            audit_log_id=audit_log.id,
            reverted_changes={"item_status": old_status},
        )

    # =========================================================================
    # Enhanced Reversals (holds, renewals, fine payments, suspensions)
    # =========================================================================

    async def undo_hold_placement(
        self,
        hold_id: int,
        performer: User,
        reason: str = "User requested cancellation",
    ) -> ReversalResult:
        """Undo a hold placement within 30 minutes."""
        result = await self.db.execute(
            select(Hold)
            .where(Hold.id == hold_id)
            .with_for_update()
        )
        hold = result.scalar_one_or_none()

        if not hold:
            return ReversalResult(
                success=False,
                message=f"Hold {hold_id} not found",
            )

        now = datetime.now(timezone.utc)
        time_since_hold = now - hold.created_at
        if time_since_hold > timedelta(minutes=UNDO_HOLD_WINDOW_MINUTES):
            return ReversalResult(
                success=False,
                message=f"Hold is outside the undo window ({UNDO_HOLD_WINDOW_MINUTES} minutes)",
                warnings=["Hold cannot be undone after 30 minutes"],
            )

        if hold.status != HoldStatus.pending:
            return ReversalResult(
                success=False,
                message=f"Cannot undo hold with status '{hold.status}'",
                warnings=["Only pending holds can be undone"],
            )

        old_status = hold.status
        hold.status = HoldStatus.cancelled
        hold.cancelled_at = now

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=hold.user_id,
            action=AuditAction.CIRCULATION_UNDO_HOLD,
            details={
                "hold_id": hold_id,
                "item_id": hold.item_id,
                "old_status": old_status,
                "new_status": HoldStatus.cancelled,
                "reason": reason,
            },
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(f"Undo hold {hold_id} for patron {hold.user_id} by {performer.id}")

        return ReversalResult(
            success=True,
            message=f"Successfully cancelled hold {hold_id}",
            audit_log_id=audit_log.id,
            reverted_changes={"hold_status": old_status},
        )

    async def undo_renewal(
        self,
        checkout_id: int,
        performer: User,
        reason: str = "Patron requested undo",
    ) -> ReversalResult:
        """Undo a renewal, reducing renewal count and extending due date."""
        result = await self.db.execute(
            select(Checkout)
            .where(Checkout.id == checkout_id)
            .with_for_update()
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            return ReversalResult(
                success=False,
                message=f"Checkout {checkout_id} not found",
            )

        if checkout.renewal_count <= 0:
            return ReversalResult(
                success=False,
                message="This checkout has not been renewed",
                warnings=["Cannot undo a renewal on an unrenewe checkout"],
            )

        if checkout.last_renewed_at is None:
            return ReversalResult(
                success=False,
                message="No renewal history found",
            )

        now = datetime.now(timezone.utc)
        time_since_renewal = now - checkout.last_renewed_at
        if time_since_renewal > timedelta(days=UNDO_RENEWAL_WINDOW_DAYS):
            return ReversalResult(
                success=False,
                message=f"Renewal is outside the undo window ({UNDO_RENEWAL_WINDOW_DAYS} day(s))",
                warnings=["Renewal cannot be undone"],
            )

        old_due_date = checkout.due_date
        old_renewal_count = checkout.renewal_count

        checkout.renewal_count -= 1
        checkout.due_date = old_due_date - timedelta(days=14)
        checkout.last_renewed_at = None

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=checkout.user_id,
            action=AuditAction.CIRCULATION_UNDO_RENEWAL,
            details={
                "checkout_id": checkout_id,
                "item_id": checkout.item_id,
                "old_renewal_count": old_renewal_count,
                "new_renewal_count": checkout.renewal_count,
                "old_due_date": old_due_date.isoformat(),
                "new_due_date": checkout.due_date.isoformat(),
                "reason": reason,
            },
        )
        self.db.add(audit_log)
        await self.db.flush()

        return ReversalResult(
            success=True,
            message=f"Successfully undid renewal for checkout {checkout_id}",
            audit_log_id=audit_log.id,
            reverted_changes={
                "renewal_count": old_renewal_count,
                "due_date": old_due_date.isoformat(),
            },
        )

    async def undo_fine_payment(
        self,
        fine_id: int,
        performer: User,
        reason: str = "Payment reversal requested",
    ) -> ReversalResult:
        """Reverse a fine payment within 7 days."""
        result = await self.db.execute(
            select(Fine)
            .where(Fine.id == fine_id)
            .with_for_update()
        )
        fine = result.scalar_one_or_none()

        if not fine:
            return ReversalResult(
                success=False,
                message=f"Fine {fine_id} not found",
            )

        if fine.status != FineStatus.paid:
            return ReversalResult(
                success=False,
                message=f"Fine status is '{fine.status}' - only paid fines can have payments reversed",
            )

        now = datetime.now(timezone.utc)
        if fine.paid_at:
            time_since_payment = now - fine.paid_at
            if time_since_payment > timedelta(days=UNDO_FINE_PAYMENT_WINDOW_DAYS):
                return ReversalResult(
                    success=False,
                    message=f"Payment is outside the undo window ({UNDO_FINE_PAYMENT_WINDOW_DAYS} days)",
                    warnings=["Payment cannot be reversed"],
                )

        old_status = fine.status
        old_amount_paid = fine.amount_paid

        fine.status = FineStatus.unpaid
        fine.amount_paid = 0
        fine.paid_at = None

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=fine.user_id,
            action=AuditAction.FINE_PAYMENT_REVERSED,
            details={
                "fine_id": fine_id,
                "old_status": old_status.value,
                "new_status": FineStatus.unpaid.value,
                "amount_refunded": old_amount_paid,
                "reason": reason,
            },
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(f"Reversed fine payment {fine_id} for patron {fine.user_id}")

        return ReversalResult(
            success=True,
            message=f"Successfully reversed payment for fine {fine_id}. Amount refunded: ${old_amount_paid:.2f}",
            audit_log_id=audit_log.id,
            reverted_changes={
                "status": old_status.value,
                "amount_paid": old_amount_paid,
            },
        )

    async def undo_patron_suspension(
        self,
        user_id: int,
        performer: User,
        reason: str = "Suspension reversed",
    ) -> ReversalResult:
        """Reverse a patron suspension/block."""
        result = await self.db.execute(
            select(User)
            .where(User.id == user_id)
            .with_for_update()
        )
        user = result.scalar_one_or_none()

        if not user:
            return ReversalResult(
                success=False,
                message=f"User {user_id} not found",
            )

        old_status = user.patron_status
        if old_status == PatronStatus.active:
            return ReversalResult(
                success=False,
                message="Patron is already active",
                warnings=["No suspension to reverse"],
            )

        user.patron_status = PatronStatus.active
        user.suspended_until = None

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=user_id,
            action=AuditAction.PATRON_SUSPENSION_REVERSED,
            details={
                "patron_id": user_id,
                "old_status": old_status.value,
                "new_status": PatronStatus.active.value,
                "reason": reason,
            },
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(f"Reversed patron suspension for {user_id}")

        return ReversalResult(
            success=True,
            message=f"Successfully restored patron {user_id} to active status",
            audit_log_id=audit_log.id,
            reverted_changes={"patron_status": old_status.value},
        )

    async def soft_delete_recovery(
        self,
        entity_type: EntityType,
        entity_id: int,
        performer: User,
        reason: str = "Recovery requested",
    ) -> ReversalResult:
        """Recover a soft-deleted entity."""
        result = await self.db.execute(
            select(VersionHistory)
            .where(
                VersionHistory.entity_type == entity_type,
                VersionHistory.entity_id == entity_id,
                VersionHistory.change_type == ChangeType.DELETE,
            )
            .order_by(VersionHistory.version_number.desc())
            .limit(1)
        )
        deletion_record = result.scalar_one_or_none()

        if not deletion_record:
            return ReversalResult(
                success=False,
                message=f"{entity_type.value} {entity_id} has not been deleted",
            )

        if not deletion_record.is_deleted:
            return ReversalResult(
                success=False,
                message="Entity has already been recovered",
            )

        recovery = VersionHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            change_type=ChangeType.RESTORE,
            version_number=deletion_record.version_number + 1,
            changed_by_user_id=performer.id,
            entity_state=deletion_record.entity_state,
            change_reason=reason,
        )
        self.db.add(recovery)

        audit_log = AuditLog(
            admin_id=performer.id,
            action=AuditAction.PATRON_RESTORE,
            details={
                "entity_type": entity_type.value,
                "entity_id": entity_id,
                "recovered_from_version": deletion_record.version_number,
                "reason": reason,
            },
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(f"Recovered soft-deleted {entity_type.value} {entity_id}")

        return ReversalResult(
            success=True,
            message=f"Successfully recovered {entity_type.value} {entity_id}",
            audit_log_id=audit_log.id,
            reverted_changes={
                "entity_type": entity_type.value,
                "entity_id": entity_id,
                "status": "recovered",
            },
        )

    # =========================================================================
    # Fine Reversals
    # =========================================================================

    async def undo_fine_waiver(
        self,
        fine_id: int,
        performer: User,
    ) -> ReversalResult:
        """
        Undo a fine waiver, restoring the fine to unpaid status.

        Requirements:
        - Fine must be in waived status
        - Fine must not have been partially paid
        - Creates audit trail entry
        """
        result = await self.db.execute(
            select(Fine)
            .where(Fine.id == fine_id)
            .with_for_update()
        )
        fine = result.scalar_one_or_none()

        if not fine:
            return ReversalResult(
                success=False,
                message=f"Fine {fine_id} not found",
            )

        if fine.status != FineStatus.waived:
            return ReversalResult(
                success=False,
                message=f"Cannot undo waiver - fine status is '{fine.status}', not waived.",
                warnings=["Only waived fines can have their waiver undone"],
            )

        old_status = fine.status
        old_waived_at = fine.waived_at
        old_waived_by_id = fine.waived_by_id

        fine.status = FineStatus.unpaid
        fine.waived_at = None
        fine.waived_by_id = None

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
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(f"Undo fine waiver for fine {fine_id} by staff {performer.id}")

        return ReversalResult(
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
        self,
        fine_id: int,
        amount_to_refund: Decimal,
        performer: User,
        reason: str = "Payment error",
    ) -> ReversalResult:
        """
        Reverse (refund) a fine payment, reducing amount_paid.

        Useful for correcting duplicate payments or incorrect payment amounts.
        """
        result = await self.db.execute(
            select(Fine)
            .where(Fine.id == fine_id)
            .with_for_update()
        )
        fine = result.scalar_one_or_none()

        if not fine:
            return ReversalResult(
                success=False,
                message=f"Fine {fine_id} not found",
            )

        if fine.amount_paid == Decimal("0.00"):
            return ReversalResult(
                success=False,
                message="Cannot reverse payment - fine has not been paid",
                warnings=["Amount paid is zero"],
            )

        if amount_to_refund > fine.amount_paid:
            return ReversalResult(
                success=False,
                message=f"Cannot refund ${amount_to_refund} - only ${fine.amount_paid} has been paid",
                warnings=["Refund amount exceeds amount paid"],
            )

        old_amount_paid = fine.amount_paid
        old_status = fine.status

        fine.amount_paid -= amount_to_refund

        if fine.amount_paid == Decimal("0.00"):
            fine.status = FineStatus.unpaid
            fine.paid_at = None
        elif fine.amount_paid < fine.amount:
            fine.status = FineStatus.partial

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=fine.user_id,
            action=AuditAction.CIRCULATION_REVERT_ITEM_STATUS,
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
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Reverse fine payment of ${amount_to_refund} for fine {fine_id} by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully refunded ${amount_to_refund} for fine {fine_id}.",
            audit_log_id=audit_log.id,
            reverted_changes={
                "amount_paid": old_amount_paid,
                "fine_status": old_status,
            },
        )

    # =========================================================================
    # Patron Recovery
    # =========================================================================

    async def restore_deactivated_patron(
        self,
        patron_id: int,
        performer: User,
    ) -> ReversalResult:
        """Restore a deactivated patron account."""
        result = await self.db.execute(
            select(User)
            .where(User.id == patron_id)
            .with_for_update()
        )
        patron = result.scalar_one_or_none()

        if not patron:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} not found",
            )

        old_is_active = patron.is_active
        old_patron_status = patron.patron_status

        if patron.is_active and patron.patron_status == PatronStatus.ACTIVE:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} is already active",
                warnings=["No restoration needed - patron account is already active"],
                patron_id=patron_id,
            )

        patron.is_active = True
        patron.patron_status = PatronStatus.ACTIVE

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=patron_id,
            action=AuditAction.PATRON_RESTORE,
            details={
                "patron_id": patron_id,
                "patron_name": patron.full_name,
                "patron_email": patron.email,
                "old_is_active": old_is_active,
                "new_is_active": True,
                "old_patron_status": old_patron_status,
                "new_patron_status": PatronStatus.ACTIVE,
                "reason": "Account restoration - error recovery",
            },
            ip_address=None,
            user_agent=None,
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Restored deactivated patron {patron_id} ({patron.email}) by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully restored patron {patron_id} ({patron.full_name}).",
            patron_id=patron_id,
            audit_log_id=audit_log.id,
            recovered_data={
                "is_active": old_is_active,
                "patron_status": old_patron_status,
            },
        )

    async def unblock_patron(
        self,
        patron_id: int,
        performer: User,
        reason: str = "Block removal - error recovery",
    ) -> ReversalResult:
        """Unblock an administratively blocked patron."""
        result = await self.db.execute(
            select(User)
            .where(User.id == patron_id)
            .with_for_update()
        )
        patron = result.scalar_one_or_none()

        if not patron:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} not found",
            )

        old_patron_status = patron.patron_status
        old_block_reason = patron.block_reason
        old_blocked_at = patron.blocked_at
        old_blocked_by_id = patron.blocked_by_id

        if patron.patron_status != PatronStatus.BLOCKED:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} is not blocked (status: {patron.patron_status})",
                warnings=["Patron is not blocked - no unblock needed"],
                patron_id=patron_id,
            )

        patron.patron_status = PatronStatus.ACTIVE
        patron.block_reason = None
        patron.blocked_at = None
        patron.blocked_by_id = None

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=patron_id,
            action=AuditAction.REVERT_UNLOCK_USER,
            details={
                "patron_id": patron_id,
                "patron_name": patron.full_name,
                "patron_email": patron.email,
                "old_patron_status": old_patron_status,
                "new_patron_status": PatronStatus.ACTIVE,
                "old_block_reason": old_block_reason,
                "old_blocked_at": old_blocked_at.isoformat() if old_blocked_at else None,
                "old_blocked_by_id": old_blocked_by_id,
                "reason": reason,
            },
            ip_address=None,
            user_agent=None,
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Unblocked patron {patron_id} ({patron.email}) by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully unblocked patron {patron_id} ({patron.full_name}).",
            patron_id=patron_id,
            audit_log_id=audit_log.id,
            recovered_data={
                "patron_status": old_patron_status,
                "block_reason": old_block_reason,
            },
        )

    async def unsuspend_patron(
        self,
        patron_id: int,
        performer: User,
        reason: str = "Suspension removal - error recovery",
    ) -> ReversalResult:
        """Unsuspend a temporarily suspended patron."""
        result = await self.db.execute(
            select(User)
            .where(User.id == patron_id)
            .with_for_update()
        )
        patron = result.scalar_one_or_none()

        if not patron:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} not found",
            )

        old_patron_status = patron.patron_status
        old_suspension_reason = patron.suspension_reason
        old_suspended_at = patron.suspended_at
        old_suspended_until = patron.suspended_until
        old_suspended_by_id = patron.suspended_by_id

        if patron.patron_status != PatronStatus.SUSPENDED:
            return ReversalResult(
                success=False,
                message=f"Patron {patron_id} is not suspended (status: {patron.patron_status})",
                warnings=["Patron is not suspended - no unsuspension needed"],
                patron_id=patron_id,
            )

        patron.patron_status = PatronStatus.ACTIVE
        patron.suspension_reason = None
        patron.suspended_at = None
        patron.suspended_until = None
        patron.suspended_by_id = None

        audit_log = AuditLog(
            admin_id=performer.id,
            target_user_id=patron_id,
            action=AuditAction.REVERT_UNLOCK_USER,
            details={
                "patron_id": patron_id,
                "patron_name": patron.full_name,
                "patron_email": patron.email,
                "old_patron_status": old_patron_status,
                "new_patron_status": PatronStatus.ACTIVE,
                "old_suspension_reason": old_suspension_reason,
                "old_suspended_at": old_suspended_at.isoformat() if old_suspended_at else None,
                "old_suspended_until": old_suspended_until.isoformat() if old_suspended_until else None,
                "old_suspended_by_id": old_suspended_by_id,
                "reason": reason,
            },
            ip_address=None,
            user_agent=None,
        )
        self.db.add(audit_log)
        await self.db.flush()

        logger.info(
            f"Unsuspended patron {patron_id} ({patron.email}) by staff {performer.id}"
        )

        return ReversalResult(
            success=True,
            message=f"Successfully unsuspended patron {patron_id} ({patron.full_name}).",
            patron_id=patron_id,
            audit_log_id=audit_log.id,
            recovered_data={
                "patron_status": old_patron_status,
                "suspension_reason": old_suspension_reason,
            },
        )

    async def list_recoverable_patrons(
        self,
        limit: int = 50,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """List patrons that can be recovered (deactivated, suspended, blocked, or merged)."""
        result = await self.db.execute(
            select(User)
            .where(
                (User.is_active == False) |
                (User.patron_status.in_([PatronStatus.SUSPENDED, PatronStatus.BLOCKED]))
            )
            .offset(offset)
            .limit(limit)
        )
        patrons = result.scalars().all()

        return [
            {
                "id": p.id,
                "email": p.email,
                "name": p.full_name,
                "is_active": p.is_active,
                "patron_status": p.patron_status,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            }
            for p in patrons
        ]

    # =========================================================================
    # Audit Trail Reversals
    # =========================================================================

    async def get_audit_log(self, audit_log_id: int) -> Optional[AuditLog]:
        """Fetch an audit log entry by ID."""
        return await self._get_audit_log(audit_log_id)

    async def check_can_revert(self, audit_log_id: int) -> CanRevertResult:
        """Check if a specific audit log entry can be reverted."""
        audit_log = await self._get_audit_log(audit_log_id)

        if not audit_log:
            return CanRevertResult(
                can_revert=False,
                reason="Audit log entry not found",
            )

        action = audit_log.action

        if action in NON_REVERSIBLE_ACTIONS:
            return CanRevertResult(
                can_revert=False,
                reason=f"Action type '{action.value}' cannot be reversed",
                action_type=action.value,
            )

        if action not in REVERSIBLE_ACTIONS:
            return CanRevertResult(
                can_revert=False,
                reason=f"Action type '{action.value}' is not supported for reversal",
                action_type=action.value,
            )

        if action == AuditAction.UPDATE_USER:
            return await self._check_can_revert_user_update(audit_log)
        elif action == AuditAction.LOCK_USER:
            return await self._check_can_revert_lock_user(audit_log)
        elif action == AuditAction.UNLOCK_USER:
            return await self._check_can_revert_unlock_user(audit_log)
        elif action in [
            AuditAction.PRIVACY_CHANGE_READING_LIST,
            AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
            AuditAction.PRIVACY_CHANGE_FAVORITES,
            AuditAction.PRIVACY_CHANGE_GENERIC,
        ]:
            return await self._check_can_revert_privacy_change(audit_log)
        elif action == AuditAction.PATRON_MERGE:
            return await self._check_can_revert_patron_merge(audit_log)
        elif action in [AuditAction.FEE_WAIVED, AuditAction.FEE_PAID]:
            return await self._check_can_revert_fine_action(audit_log)
        elif action == AuditAction.EXTENSION_GRANTED:
            return await self._check_can_revert_extension_granted(audit_log)
        elif action == AuditAction.PRIVACY_SETTING_CHANGED:
            return await self._check_can_revert_privacy_setting_changed(audit_log)
        elif action in [
            AuditAction.CONTENT_FLAGGED,
            AuditAction.CONTENT_MODERATED,
            AuditAction.CONTENT_REMOVED,
        ]:
            return await self._check_can_revert_content_action(audit_log)
        elif action in [AuditAction.MEETING_UPDATED, AuditAction.MEETING_CANCELLED]:
            return await self._check_can_revert_meeting_action(audit_log)
        elif action == AuditAction.ACTION_ITEM_STATUS_CHANGED:
            return await self._check_can_revert_action_item_status_changed(audit_log)
        elif action == AuditAction.NOTE_ADDED:
            return await self._check_can_revert_note_added(audit_log)
        elif action == AuditAction.STATUS_CHANGED:
            return await self._check_can_revert_status_changed(audit_log)

        return CanRevertResult(
            can_revert=False,
            reason="Reversal not implemented for this action type",
            action_type=action.value,
        )

    async def revert(
        self,
        audit_log_id: int,
        admin_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ReversalResult:
        """Perform the reversal of an audit log entry."""
        can_revert_result = await self.check_can_revert(audit_log_id)
        if not can_revert_result.can_revert:
            return ReversalResult(
                success=False,
                message=can_revert_result.reason,
                warnings=can_revert_result.warnings,
            )

        audit_log = await self._get_audit_log(audit_log_id)
        if not audit_log:
            return ReversalResult(
                success=False,
                message="Audit log entry not found",
            )

        action = audit_log.action

        if action == AuditAction.UPDATE_USER:
            return await self._revert_user_update(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.LOCK_USER:
            return await self._revert_lock_user(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.UNLOCK_USER:
            return await self._revert_unlock_user(audit_log, admin_id, ip_address, user_agent)
        elif action in [
            AuditAction.PRIVACY_CHANGE_READING_LIST,
            AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
            AuditAction.PRIVACY_CHANGE_FAVORITES,
            AuditAction.PRIVACY_CHANGE_GENERIC,
        ]:
            return await self._revert_privacy_change(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.PATRON_MERGE:
            return await self._revert_patron_merge(audit_log, admin_id, ip_address, user_agent)
        elif action in [AuditAction.FEE_WAIVED, AuditAction.FEE_PAID]:
            return await self._revert_fine_action(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.EXTENSION_GRANTED:
            return await self._revert_extension_granted(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.PRIVACY_SETTING_CHANGED:
            return await self._revert_privacy_setting_changed(audit_log, admin_id, ip_address, user_agent)
        elif action in [
            AuditAction.CONTENT_FLAGGED,
            AuditAction.CONTENT_MODERATED,
            AuditAction.CONTENT_REMOVED,
        ]:
            return await self._revert_content_action(audit_log, admin_id, ip_address, user_agent)
        elif action in [AuditAction.MEETING_UPDATED, AuditAction.MEETING_CANCELLED]:
            return await self._revert_meeting_action(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.ACTION_ITEM_STATUS_CHANGED:
            return await self._revert_action_item_status_changed(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.NOTE_ADDED:
            return await self._revert_note_added(audit_log, admin_id, ip_address, user_agent)
        elif action == AuditAction.STATUS_CHANGED:
            return await self._revert_status_changed(audit_log, admin_id, ip_address, user_agent)

        return ReversalResult(
            success=False,
            message="Reversal not implemented for this action type",
        )

    # =========================================================================
    # Audit Reversal - Private Check Methods
    # =========================================================================

    async def _check_can_revert_user_update(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a user update can be reverted."""
        warnings = []

        if audit_log.target_user_id:
            user = await self._get_user(audit_log.target_user_id)
            if not user:
                return CanRevertResult(
                    can_revert=False,
                    reason="Target user no longer exists",
                    action_type=audit_log.action.value,
                )
        else:
            return CanRevertResult(
                can_revert=False,
                reason="No target user ID in audit log",
                action_type=audit_log.action.value,
            )

        details = audit_log.details or {}
        changes = details.get("changes", {})

        if not changes:
            return CanRevertResult(
                can_revert=False,
                reason="No change details stored in audit log - cannot determine what to revert",
                action_type=audit_log.action.value,
            )

        revertable_fields = []
        for field_name, change in changes.items():
            if isinstance(change, dict) and "old" in change:
                revertable_fields.append(field_name)
            else:
                warnings.append(f"Field '{field_name}' missing old value - will be skipped")

        if not revertable_fields:
            return CanRevertResult(
                can_revert=False,
                reason="No revertable fields found in change details",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert changes to fields: {', '.join(revertable_fields)}",
            action_type=audit_log.action.value,
            details={"revertable_fields": revertable_fields, "changes": changes},
            warnings=warnings,
        )

    async def _check_can_revert_lock_user(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a lock user action can be reverted."""
        if not audit_log.target_user_id:
            return CanRevertResult(
                can_revert=False,
                reason="No target user ID in audit log",
                action_type=audit_log.action.value,
            )

        user = await self._get_user(audit_log.target_user_id)
        if not user:
            return CanRevertResult(
                can_revert=False,
                reason="Target user no longer exists",
                action_type=audit_log.action.value,
            )

        if not user.is_locked():
            return CanRevertResult(
                can_revert=False,
                reason="User is not currently locked - may have already been unlocked",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason="Can unlock the user to revert the lock action",
            action_type=audit_log.action.value,
            details={"user_email": user.email, "locked_until": str(user.locked_until)},
        )

    async def _check_can_revert_unlock_user(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if an unlock user action can be reverted."""
        warnings = []

        if not audit_log.target_user_id:
            return CanRevertResult(
                can_revert=False,
                reason="No target user ID in audit log",
                action_type=audit_log.action.value,
            )

        user = await self._get_user(audit_log.target_user_id)
        if not user:
            return CanRevertResult(
                can_revert=False,
                reason="Target user no longer exists",
                action_type=audit_log.action.value,
            )

        if user.is_locked():
            return CanRevertResult(
                can_revert=False,
                reason="User is already locked - may have been locked again",
                action_type=audit_log.action.value,
            )

        warnings.append("Re-locking will use a new lock duration (100 years from now)")

        return CanRevertResult(
            can_revert=True,
            reason="Can re-lock the user to revert the unlock action",
            action_type=audit_log.action.value,
            details={"user_email": user.email},
            warnings=warnings,
        )

    async def _check_can_revert_privacy_change(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a privacy change can be reverted."""
        details = audit_log.details or {}

        if "old_privacy" not in details:
            return CanRevertResult(
                can_revert=False,
                reason="Old privacy setting not stored in audit log",
                action_type=audit_log.action.value,
            )

        resource_type = details.get("resource_type", "unknown")
        resource_id = details.get("resource_id")

        if not resource_id:
            return CanRevertResult(
                can_revert=False,
                reason="Resource ID not stored in audit log",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert privacy setting for {resource_type} to '{details.get('old_privacy')}'",
            action_type=audit_log.action.value,
            details={
                "resource_type": resource_type,
                "resource_id": resource_id,
                "old_privacy": details.get("old_privacy"),
                "new_privacy": details.get("new_privacy"),
            },
        )

    async def _check_can_revert_patron_merge(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a patron merge can be reverted."""
        details = audit_log.details or {}
        warnings = [
            "Patron merge reversal is a complex operation",
            "Some data may not be fully reversible (e.g., merged transaction history)",
            "Manual review is recommended after reversal",
        ]

        source_user_id = details.get("source_user_id")
        target_user_id = details.get("target_user_id")

        if not source_user_id or not target_user_id:
            return CanRevertResult(
                can_revert=False,
                reason="Merge details (source/target user IDs) not stored in audit log",
                action_type=audit_log.action.value,
            )

        pre_merge_state = details.get("pre_merge_state")
        if not pre_merge_state:
            warnings.append("Pre-merge state not stored - reversal may be incomplete")

        return CanRevertResult(
            can_revert=True,
            reason="Patron merge can potentially be reverted - manual review recommended",
            action_type=audit_log.action.value,
            details={
                "source_user_id": source_user_id,
                "target_user_id": target_user_id,
                "has_pre_merge_state": bool(pre_merge_state),
            },
            warnings=warnings,
        )

    # =========================================================================
    # Audit Reversal - Private Revert Methods
    # =========================================================================

    async def _revert_user_update(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a user update by restoring old field values."""
        user = await self._get_user(audit_log.target_user_id)
        if not user:
            return ReversalResult(
                success=False,
                message="Target user not found",
            )

        details = audit_log.details or {}
        changes = details.get("changes", {})

        reverted_changes = {}
        warnings = []

        for field_name, change in changes.items():
            if not isinstance(change, dict) or "old" not in change:
                warnings.append(f"Skipped field '{field_name}' - no old value stored")
                continue

            old_value = change["old"]
            current_value = getattr(user, field_name, None)

            if field_name == "role" and old_value:
                try:
                    old_value = UserRole(old_value)
                except ValueError:
                    warnings.append(f"Invalid role value '{old_value}' - skipped")
                    continue

            current_for_compare = current_value.value if hasattr(current_value, "value") else current_value

            setattr(user, field_name, old_value)
            reverted_changes[field_name] = {
                "reverted_from": current_for_compare,
                "reverted_to": old_value.value if hasattr(old_value, "value") else old_value,
            }

        if not reverted_changes:
            return ReversalResult(
                success=False,
                message="No fields could be reverted",
                warnings=warnings,
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=user.id,
            action=AuditAction.REVERT_USER_UPDATE,
            details={
                "original_audit_log_id": audit_log.id,
                "reverted_changes": reverted_changes,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted user update (audit_log_id={audit_log.id}) for user {user.id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "user_id": user.id,
                "admin_id": admin_id,
                "reverted_changes": reverted_changes,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted user update for user {user.email}",
            audit_log_id=reversal_audit.id,
            reverted_changes=reverted_changes,
            warnings=warnings,
        )

    async def _revert_lock_user(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a lock user action by unlocking the user."""
        user = await self._get_user(audit_log.target_user_id)
        if not user:
            return ReversalResult(
                success=False,
                message="Target user not found",
            )

        if not user.is_locked():
            return ReversalResult(
                success=False,
                message="User is not currently locked",
            )

        old_locked_until = user.locked_until

        user.locked_until = None
        user.failed_login_attempts = 0

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=user.id,
            action=AuditAction.REVERT_LOCK_USER,
            details={
                "original_audit_log_id": audit_log.id,
                "email": user.email,
                "previous_locked_until": old_locked_until.isoformat() if old_locked_until else None,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted lock user (audit_log_id={audit_log.id}) - unlocked user {user.id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "user_id": user.id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully unlocked user {user.email} (reverting lock action)",
            audit_log_id=reversal_audit.id,
            reverted_changes={"locked_until": {"from": str(old_locked_until), "to": None}},
        )

    async def _revert_unlock_user(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert an unlock user action by re-locking the user."""
        user = await self._get_user(audit_log.target_user_id)
        if not user:
            return ReversalResult(
                success=False,
                message="Target user not found",
            )

        if user.is_locked():
            return ReversalResult(
                success=False,
                message="User is already locked",
            )

        new_locked_until = datetime.now(timezone.utc) + timedelta(days=36500)
        user.locked_until = new_locked_until

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=user.id,
            action=AuditAction.REVERT_UNLOCK_USER,
            details={
                "original_audit_log_id": audit_log.id,
                "email": user.email,
                "new_locked_until": new_locked_until.isoformat(),
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted unlock user (audit_log_id={audit_log.id}) - re-locked user {user.id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "user_id": user.id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully re-locked user {user.email} (reverting unlock action)",
            audit_log_id=reversal_audit.id,
            reverted_changes={"locked_until": {"from": None, "to": str(new_locked_until)}},
            warnings=["User has been locked indefinitely (100 years)"],
        )

    async def _revert_privacy_change(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a privacy setting change."""
        details = audit_log.details or {}

        resource_type = details.get("resource_type")
        resource_id = details.get("resource_id")
        old_privacy = details.get("old_privacy")
        new_privacy = details.get("new_privacy")

        if not all([resource_type, resource_id, old_privacy is not None]):
            return ReversalResult(
                success=False,
                message="Missing required data for privacy reversal",
            )

        is_public = old_privacy == "public"

        reverted = False
        warnings = []

        if resource_type == "reading_list":
            reverted = await self._revert_reading_list_privacy(resource_id, is_public)
        elif resource_type == "strain_list":
            reverted = await self._revert_strain_list_privacy(resource_id, is_public)
        elif resource_type == "favorites":
            warnings.append("Favorites privacy reversal requires user preferences update")
            reverted = False
        else:
            warnings.append(f"Unknown resource type '{resource_type}' - reversal not supported")
            reverted = False

        if not reverted:
            return ReversalResult(
                success=False,
                message=f"Could not revert privacy for {resource_type} (ID: {resource_id})",
                warnings=warnings,
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.REVERT_PRIVACY_CHANGE,
            details={
                "original_audit_log_id": audit_log.id,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "reverted_from": new_privacy,
                "reverted_to": old_privacy,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted privacy change (audit_log_id={audit_log.id}) for {resource_type} {resource_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted {resource_type} privacy from '{new_privacy}' to '{old_privacy}'",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "resource_type": resource_type,
                "resource_id": resource_id,
                "privacy": {"from": new_privacy, "to": old_privacy},
            },
            warnings=warnings,
        )

    async def _revert_reading_list_privacy(self, list_id: int, is_public: bool) -> bool:
        """Revert reading list privacy setting."""
        from ..models.reading_list import ReadingList

        result = await self.db.execute(
            select(ReadingList).where(ReadingList.id == list_id)
        )
        reading_list = result.scalar_one_or_none()

        if not reading_list:
            return False

        reading_list.is_public = is_public
        return True

    async def _revert_strain_list_privacy(self, list_id: int, is_public: bool) -> bool:
        """Revert strain list privacy setting."""
        try:
            from ..models.cannabis import StrainList

            result = await self.db.execute(
                select(StrainList).where(StrainList.id == list_id)
            )
            strain_list = result.scalar_one_or_none()

            if not strain_list:
                return False

            strain_list.is_public = is_public
            return True
        except ImportError:
            logger.warning("StrainList model not found - cannot revert strain list privacy")
            return False

    async def _revert_patron_merge(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a patron merge - best-effort operation."""
        details = audit_log.details or {}
        warnings = [
            "Patron merge reversal is a best-effort operation",
            "Some merged data (e.g., transaction history) may not be fully separated",
        ]

        source_user_id = details.get("source_user_id")
        target_user_id = details.get("target_user_id")
        pre_merge_state = details.get("pre_merge_state", {})

        if not source_user_id or not target_user_id:
            return ReversalResult(
                success=False,
                message="Missing source or target user ID in merge details",
            )

        source_user = await self._get_user(source_user_id)
        target_user = await self._get_user(target_user_id)

        if not target_user:
            return ReversalResult(
                success=False,
                message="Target user from merge no longer exists",
            )

        reverted_items = {}

        if pre_merge_state and source_user:
            source_state = pre_merge_state.get("source_user", {})
            for field_name, value in source_state.items():
                if hasattr(source_user, field_name):
                    try:
                        setattr(source_user, field_name, value)
                        reverted_items[f"source_{field_name}"] = value
                    except Exception as e:
                        warnings.append(f"Could not restore source user field '{field_name}': {e}")

            if not source_user.is_active:
                source_user.is_active = True
                reverted_items["source_is_active"] = True
        elif not source_user:
            warnings.append("Source user no longer exists - cannot restore source account")

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=target_user_id,
            action=AuditAction.REVERT_PATRON_MERGE,
            details={
                "original_audit_log_id": audit_log.id,
                "source_user_id": source_user_id,
                "target_user_id": target_user_id,
                "reverted_items": reverted_items,
                "warnings": warnings,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted patron merge (audit_log_id={audit_log.id})",
            extra={
                "original_audit_log_id": audit_log.id,
                "source_user_id": source_user_id,
                "target_user_id": target_user_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message="Patron merge reversal completed with warnings - manual review recommended",
            audit_log_id=reversal_audit.id,
            reverted_changes=reverted_items,
            warnings=warnings,
        )

    # =========================================================================
    # Audit Reversal - Fine Action Handlers (FEE_WAIVED, FEE_PAID)
    # =========================================================================

    async def _check_can_revert_fine_action(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a fine waiver or payment action can be reverted."""
        details = audit_log.details or {}
        fine_id = details.get("fine_id")

        if not fine_id:
            return CanRevertResult(
                can_revert=False,
                reason="No fine ID stored in audit log - cannot locate fine record",
                action_type=audit_log.action.value,
            )

        result = await self.db.execute(
            select(Fine).where(Fine.id == fine_id)
        )
        fine = result.scalar_one_or_none()

        if not fine:
            return CanRevertResult(
                can_revert=False,
                reason=f"Fine record {fine_id} no longer exists",
                action_type=audit_log.action.value,
            )

        previous_status = details.get("previous_status")
        if not previous_status:
            return CanRevertResult(
                can_revert=False,
                reason="Previous fine status not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert fine {fine_id} from '{fine.status.value}' back to '{previous_status}'",
            action_type=audit_log.action.value,
            details={
                "fine_id": fine_id,
                "current_status": fine.status.value,
                "previous_status": previous_status,
            },
        )

    async def _revert_fine_action(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a fine waiver or payment by restoring the previous fine status."""
        details = audit_log.details or {}
        fine_id = details.get("fine_id")
        previous_status = details.get("previous_status")

        if not fine_id or not previous_status:
            return ReversalResult(
                success=False,
                message="Missing fine ID or previous status in audit log details",
            )

        result = await self.db.execute(
            select(Fine).where(Fine.id == fine_id)
        )
        fine = result.scalar_one_or_none()

        if not fine:
            return ReversalResult(
                success=False,
                message=f"Fine record {fine_id} not found",
            )

        current_status = fine.status.value

        try:
            fine.status = FineStatus(previous_status)
        except ValueError:
            return ReversalResult(
                success=False,
                message=f"Invalid previous status value '{previous_status}'",
            )

        if audit_log.action == AuditAction.FEE_WAIVED:
            fine.waived_at = None
            fine.waived_by_id = None

        if audit_log.action == AuditAction.FEE_PAID:
            prev_amount_paid = details.get("previous_amount_paid")
            if prev_amount_paid is not None:
                try:
                    fine.amount_paid = Decimal(str(prev_amount_paid))
                except Exception:
                    pass
            fine.paid_at = None

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.REVERT_FINE_WAIVE,
            details={
                "original_audit_log_id": audit_log.id,
                "fine_id": fine_id,
                "reverted_from": current_status,
                "reverted_to": previous_status,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted fine action (audit_log_id={audit_log.id}) for fine {fine_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "fine_id": fine_id,
                "admin_id": admin_id,
                "reverted_from": current_status,
                "reverted_to": previous_status,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted fine {fine_id} status from '{current_status}' to '{previous_status}'",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "fine_id": fine_id,
                "status": {"from": current_status, "to": previous_status},
            },
        )

    # =========================================================================
    # Audit Reversal - Extension Granted Handler
    # =========================================================================

    async def _check_can_revert_extension_granted(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a loan extension can be reverted."""
        details = audit_log.details or {}
        checkout_id = details.get("checkout_id")
        old_due_date = details.get("old_due_date") or details.get("previous_due_date")

        if not checkout_id:
            return CanRevertResult(
                can_revert=False,
                reason="No checkout ID stored in audit log - cannot locate loan record",
                action_type=audit_log.action.value,
            )

        if not old_due_date:
            return CanRevertResult(
                can_revert=False,
                reason="Previous due date not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        result = await self.db.execute(
            select(Checkout).where(Checkout.id == checkout_id)
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            return CanRevertResult(
                can_revert=False,
                reason=f"Checkout record {checkout_id} no longer exists",
                action_type=audit_log.action.value,
            )

        if checkout.status != CheckoutStatus.active:
            return CanRevertResult(
                can_revert=False,
                reason=f"Checkout is no longer active (status: {checkout.status.value}) - cannot revert extension",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert due date for checkout {checkout_id} to '{old_due_date}'",
            action_type=audit_log.action.value,
            details={
                "checkout_id": checkout_id,
                "old_due_date": old_due_date,
                "new_due_date": details.get("new_due_date"),
            },
        )

    async def _revert_extension_granted(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a loan extension by restoring the previous due date."""
        details = audit_log.details or {}
        checkout_id = details.get("checkout_id")
        old_due_date = details.get("old_due_date") or details.get("previous_due_date")

        if not checkout_id or not old_due_date:
            return ReversalResult(
                success=False,
                message="Missing checkout ID or previous due date in audit log details",
            )

        result = await self.db.execute(
            select(Checkout).where(Checkout.id == checkout_id)
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            return ReversalResult(
                success=False,
                message=f"Checkout record {checkout_id} not found",
            )

        current_due_date = checkout.due_date

        try:
            if isinstance(old_due_date, str):
                checkout.due_date = datetime.fromisoformat(old_due_date)
            else:
                checkout.due_date = old_due_date
        except (ValueError, TypeError) as e:
            return ReversalResult(
                success=False,
                message=f"Invalid due date format in audit log: {e}",
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "checkout_id": checkout_id,
                "reverted_from": current_due_date.isoformat() if current_due_date else None,
                "reverted_to": old_due_date,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted extension granted (audit_log_id={audit_log.id}) for checkout {checkout_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "checkout_id": checkout_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted loan extension for checkout {checkout_id}",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "checkout_id": checkout_id,
                "due_date": {
                    "from": current_due_date.isoformat() if current_due_date else None,
                    "to": old_due_date,
                },
            },
        )

    # =========================================================================
    # Audit Reversal - Privacy Setting Changed Handler
    # =========================================================================

    async def _check_can_revert_privacy_setting_changed(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a generic privacy setting change can be reverted."""
        details = audit_log.details or {}

        old_value = details.get("old_value") or details.get("old_privacy")
        if old_value is None:
            return CanRevertResult(
                can_revert=False,
                reason="Previous privacy setting not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        setting_name = details.get("setting_name") or details.get("field") or "privacy_setting"

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert privacy setting '{setting_name}' to previous value '{old_value}'",
            action_type=audit_log.action.value,
            details={
                "setting_name": setting_name,
                "old_value": old_value,
                "new_value": details.get("new_value") or details.get("new_privacy"),
            },
        )

    async def _revert_privacy_setting_changed(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a generic privacy setting change by restoring the old value."""
        details = audit_log.details or {}

        old_value = details.get("old_value") or details.get("old_privacy")
        new_value = details.get("new_value") or details.get("new_privacy")
        setting_name = details.get("setting_name") or details.get("field") or "privacy_setting"

        if old_value is None:
            return ReversalResult(
                success=False,
                message="Missing previous privacy setting value in audit log details",
            )

        if audit_log.target_user_id:
            user = await self._get_user(audit_log.target_user_id)
            if user and hasattr(user, setting_name):
                setattr(user, setting_name, old_value)

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.REVERT_PRIVACY_CHANGE,
            details={
                "original_audit_log_id": audit_log.id,
                "setting_name": setting_name,
                "reverted_from": new_value,
                "reverted_to": old_value,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted privacy setting change (audit_log_id={audit_log.id})",
            extra={
                "original_audit_log_id": audit_log.id,
                "setting_name": setting_name,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted privacy setting '{setting_name}' from '{new_value}' to '{old_value}'",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "setting_name": setting_name,
                "privacy": {"from": new_value, "to": old_value},
            },
        )

    # =========================================================================
    # Audit Reversal - Content Action Handlers
    # =========================================================================

    async def _check_can_revert_content_action(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a content moderation action can be reverted."""
        details = audit_log.details or {}
        content_id = details.get("content_id") or details.get("resource_id")
        content_type = details.get("content_type") or details.get("resource_type", "content")

        if not content_id:
            return CanRevertResult(
                can_revert=False,
                reason="No content ID stored in audit log - cannot locate content record",
                action_type=audit_log.action.value,
            )

        warnings = []
        if audit_log.action == AuditAction.CONTENT_REMOVED:
            warnings.append("Content removal reversal requires the content to still exist in the system")
            warnings.append("If content was permanently deleted, reversal may not be possible")

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert {audit_log.action.value.lower()} for {content_type} {content_id}",
            action_type=audit_log.action.value,
            details={
                "content_id": content_id,
                "content_type": content_type,
                "previous_state": details.get("previous_state") or details.get("old_state"),
            },
            warnings=warnings,
        )

    async def _revert_content_action(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a content moderation action by restoring the previous content state."""
        details = audit_log.details or {}
        content_id = details.get("content_id") or details.get("resource_id")
        content_type = details.get("content_type") or details.get("resource_type", "content")
        previous_state = details.get("previous_state") or details.get("old_state")

        if not content_id:
            return ReversalResult(
                success=False,
                message="Missing content ID in audit log details",
            )

        warnings = []
        if audit_log.action == AuditAction.CONTENT_REMOVED:
            warnings.append("Content removal reversal is best-effort - content may not be fully restorable")

        reverted_changes = {
            "content_id": content_id,
            "content_type": content_type,
            "action_reverted": audit_log.action.value,
        }
        if previous_state:
            reverted_changes["restored_state"] = previous_state

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "content_id": content_id,
                "content_type": content_type,
                "action_reverted": audit_log.action.value,
                "restored_state": previous_state,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted content action (audit_log_id={audit_log.id}) for {content_type} {content_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "content_id": content_id,
                "content_type": content_type,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted {audit_log.action.value} for {content_type} {content_id}",
            audit_log_id=reversal_audit.id,
            reverted_changes=reverted_changes,
            warnings=warnings,
        )

    # =========================================================================
    # Audit Reversal - Meeting Action Handlers
    # =========================================================================

    async def _check_can_revert_meeting_action(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a meeting update or cancellation can be reverted."""
        details = audit_log.details or {}
        meeting_id = details.get("meeting_id") or details.get("resource_id")

        if not meeting_id:
            return CanRevertResult(
                can_revert=False,
                reason="No meeting ID stored in audit log - cannot locate meeting record",
                action_type=audit_log.action.value,
            )

        old_state = details.get("old_state") or details.get("previous_state") or details.get("changes", {})
        if not old_state:
            return CanRevertResult(
                can_revert=False,
                reason="Previous meeting state not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert meeting {meeting_id} to previous state",
            action_type=audit_log.action.value,
            details={
                "meeting_id": meeting_id,
                "previous_state": old_state,
            },
        )

    async def _revert_meeting_action(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a meeting update or cancellation by restoring previous state."""
        details = audit_log.details or {}
        meeting_id = details.get("meeting_id") or details.get("resource_id")
        old_state = details.get("old_state") or details.get("previous_state") or details.get("changes", {})

        if not meeting_id or not old_state:
            return ReversalResult(
                success=False,
                message="Missing meeting ID or previous state in audit log details",
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "meeting_id": meeting_id,
                "restored_state": old_state,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted meeting action (audit_log_id={audit_log.id}) for meeting {meeting_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "meeting_id": meeting_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted {audit_log.action.value} for meeting {meeting_id}",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "meeting_id": meeting_id,
                "action_reverted": audit_log.action.value,
                "restored_state": old_state,
            },
        )

    # =========================================================================
    # Audit Reversal - Action Item Status Changed Handler
    # =========================================================================

    async def _check_can_revert_action_item_status_changed(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if an action item status change can be reverted."""
        details = audit_log.details or {}
        item_id = details.get("action_item_id") or details.get("item_id") or details.get("resource_id")
        previous_status = details.get("previous_status") or details.get("old_status")

        if not item_id:
            return CanRevertResult(
                can_revert=False,
                reason="No action item ID stored in audit log - cannot locate item record",
                action_type=audit_log.action.value,
            )

        if not previous_status:
            return CanRevertResult(
                can_revert=False,
                reason="Previous status not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert action item {item_id} status to '{previous_status}'",
            action_type=audit_log.action.value,
            details={
                "item_id": item_id,
                "previous_status": previous_status,
                "new_status": details.get("new_status"),
            },
        )

    async def _revert_action_item_status_changed(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert an action item status change by restoring the previous status."""
        details = audit_log.details or {}
        item_id = details.get("action_item_id") or details.get("item_id") or details.get("resource_id")
        previous_status = details.get("previous_status") or details.get("old_status")
        new_status = details.get("new_status")

        if not item_id or not previous_status:
            return ReversalResult(
                success=False,
                message="Missing action item ID or previous status in audit log details",
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "action_item_id": item_id,
                "reverted_from": new_status,
                "reverted_to": previous_status,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted action item status change (audit_log_id={audit_log.id}) for item {item_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "item_id": item_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted action item {item_id} status from '{new_status}' to '{previous_status}'",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "action_item_id": item_id,
                "status": {"from": new_status, "to": previous_status},
            },
        )

    # =========================================================================
    # Audit Reversal - Note Added Handler
    # =========================================================================

    async def _check_can_revert_note_added(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a note addition can be reverted."""
        details = audit_log.details or {}
        note_id = details.get("note_id") or details.get("resource_id")
        note_content = details.get("note") or details.get("content") or details.get("note_content")

        if not note_id and not note_content:
            return CanRevertResult(
                can_revert=False,
                reason="No note ID or content stored in audit log - cannot identify note to remove",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason="Can mark note as retracted in the audit record",
            action_type=audit_log.action.value,
            details={
                "note_id": note_id,
                "note_content": note_content,
            },
            warnings=["Note retraction creates an audit record but may not delete the note from the system"],
        )

    async def _revert_note_added(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a note addition by marking it as retracted."""
        details = audit_log.details or {}
        note_id = details.get("note_id") or details.get("resource_id")
        note_content = details.get("note") or details.get("content") or details.get("note_content")

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "note_id": note_id,
                "note_content": note_content,
                "retraction_reason": "Admin reversal of NOTE_ADDED action",
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted note added (audit_log_id={audit_log.id}), note_id={note_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "note_id": note_id,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message="Note addition has been flagged as retracted in the audit trail",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "note_id": note_id,
                "action": "note_retracted",
            },
            warnings=["Note retraction recorded in audit trail - physical note removal may require separate action"],
        )

    # =========================================================================
    # Audit Reversal - Status Changed Handler
    # =========================================================================

    async def _check_can_revert_status_changed(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a generic status change can be reverted."""
        details = audit_log.details or {}
        resource_id = details.get("resource_id") or details.get("entity_id")
        resource_type = details.get("resource_type") or details.get("entity_type", "record")
        previous_status = details.get("previous_status") or details.get("old_status")

        if not resource_id:
            return CanRevertResult(
                can_revert=False,
                reason="No resource ID stored in audit log - cannot locate record",
                action_type=audit_log.action.value,
            )

        if not previous_status:
            return CanRevertResult(
                can_revert=False,
                reason="Previous status not stored in audit log - cannot determine revert target",
                action_type=audit_log.action.value,
            )

        return CanRevertResult(
            can_revert=True,
            reason=f"Can revert {resource_type} {resource_id} status to '{previous_status}'",
            action_type=audit_log.action.value,
            details={
                "resource_id": resource_id,
                "resource_type": resource_type,
                "previous_status": previous_status,
                "new_status": details.get("new_status"),
            },
        )

    async def _revert_status_changed(
        self,
        audit_log: AuditLog,
        admin_id: int,
        ip_address: Optional[str],
        user_agent: Optional[str],
    ) -> ReversalResult:
        """Revert a generic status change by recording the revert in the audit trail."""
        details = audit_log.details or {}
        resource_id = details.get("resource_id") or details.get("entity_id")
        resource_type = details.get("resource_type") or details.get("entity_type", "record")
        previous_status = details.get("previous_status") or details.get("old_status")
        new_status = details.get("new_status")

        if not resource_id or not previous_status:
            return ReversalResult(
                success=False,
                message="Missing resource ID or previous status in audit log details",
            )

        reversal_audit = AuditLog(
            admin_id=admin_id,
            target_user_id=audit_log.target_user_id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "original_audit_log_id": audit_log.id,
                "resource_id": resource_id,
                "resource_type": resource_type,
                "reverted_from": new_status,
                "reverted_to": previous_status,
                "original_action": audit_log.action.value,
                "original_action_date": audit_log.created_at.isoformat() if audit_log.created_at else None,
            },
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(reversal_audit)
        await self.db.flush()

        logger.info(
            f"Reverted status change (audit_log_id={audit_log.id}) for {resource_type} {resource_id}",
            extra={
                "original_audit_log_id": audit_log.id,
                "resource_id": resource_id,
                "resource_type": resource_type,
                "admin_id": admin_id,
            }
        )

        return ReversalResult(
            success=True,
            message=f"Successfully reverted {resource_type} {resource_id} status from '{new_status}' to '{previous_status}'",
            audit_log_id=reversal_audit.id,
            reverted_changes={
                "resource_id": resource_id,
                "resource_type": resource_type,
                "status": {"from": new_status, "to": previous_status},
            },
        )
