# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unified Reversal Service

Orchestrator that delegates to domain-specific reversal strategy classes.
Handles reversals for:
- Audit trail actions (user updates, locks, unlocks, privacy changes, merges)
- Circulation operations (checkout undo, return reversal, item status revert)
- Enhanced operations (hold undo, renewal undo, fine payment undo, suspension reversal)
- Fine operations (waiver undo, payment reversal)
- Patron recovery (restore deactivated, unblock, unsuspend)

This unified service provides a consistent interface for all reversal/recovery
types across the system. Domain-specific logic lives in the strategy classes
within the `reversal` package.
"""

import logging
from decimal import Decimal
from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditLog
from ..models.catalog import ItemStatus
from ..models.user import User
from ..models.version_history import EntityType

# Import everything from the reversal package so that external code that
# does `from .unified_reversal_service import ReversalResult` etc. still works.
from .reversal.base import (
    ReversalResult,
    ReversalType,
    CanRevertResult,
    # Time window constants
    UNDO_CHECKOUT_WINDOW_MINUTES,
    UNDO_HOLD_WINDOW_MINUTES,
    UNDO_RENEWAL_WINDOW_DAYS,
    UNDO_FINE_PAYMENT_WINDOW_DAYS,
    # Audit reversal constants
    NON_REVERSIBLE_ACTIONS,
    REVERSIBLE_ACTIONS,
    ACTION_TO_REVERT_ACTION,
    # Shared helpers
    get_user as _get_user_helper,
    get_audit_log as _get_audit_log_helper,
)

from .reversal.audit_strategy import AuditReversalStrategy
from .reversal.circulation_strategy import CirculationReversalStrategy
from .reversal.enhanced_strategy import EnhancedReversalStrategy
from .reversal.fine_strategy import FineReversalStrategy
from .reversal.patron_strategy import PatronRecoveryStrategy

logger = logging.getLogger(__name__)


class UnifiedReversalService:
    """
    Unified reversal service using strategy pattern.

    Provides a single interface for all reversal/recovery operations
    across all domains. Each operation creates audit trail entries
    and enforces time-window constraints where applicable.

    Delegates to domain-specific strategy classes:
    - AuditReversalStrategy: audit trail reversals
    - CirculationReversalStrategy: checkout/return/item status reversals
    - EnhancedReversalStrategy: hold/renewal/fine payment/suspension reversals
    - FineReversalStrategy: fine waiver/payment reversals
    - PatronRecoveryStrategy: patron restore/unblock/unsuspend
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        # Initialize all strategy instances
        self._audit = AuditReversalStrategy(db)
        self._circulation = CirculationReversalStrategy(db)
        self._enhanced = EnhancedReversalStrategy(db)
        self._fine = FineReversalStrategy(db)
        self._patron = PatronRecoveryStrategy(db)

    # =========================================================================
    # Helper Methods
    # =========================================================================

    async def _get_user(self, user_id: int) -> Optional[User]:
        """Fetch a user by ID."""
        return await _get_user_helper(self.db, user_id)

    async def _get_audit_log(self, audit_log_id: int) -> Optional[AuditLog]:
        """Fetch an audit log entry by ID."""
        return await _get_audit_log_helper(self.db, audit_log_id)

    # =========================================================================
    # Circulation Reversals
    # =========================================================================

    async def undo_checkout(
        self,
        checkout_id: int,
        performer: User,
        reason: str = "User error - accidental checkout",
    ) -> ReversalResult:
        """
        Undo an accidental checkout within 5 minutes.

        Requirements:
        - Checkout must have occurred within 5 minutes
        - Item must still be in checked_out status
        - No return can have been processed yet
        - Creates audit trail entry
        """
        return await self._circulation.undo_checkout(checkout_id, performer, reason)

    async def reverse_return(
        self,
        checkout_id: int,
        performer: User,
        reason: str = "User error - mistaken return",
    ) -> ReversalResult:
        """
        Reverse a mistaken return, restoring checkout to active status.

        Requirements:
        - Checkout must be in returned status
        - Item must be available or on hold
        - No other checkout can exist for this item
        - Creates audit trail entry
        """
        return await self._circulation.reverse_return(checkout_id, performer, reason)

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
        return await self._circulation.revert_item_status_change(
            item_id, previous_status, performer, reason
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
        return await self._enhanced.undo_hold_placement(hold_id, performer, reason)

    async def undo_renewal(
        self,
        checkout_id: int,
        performer: User,
        reason: str = "Patron requested undo",
    ) -> ReversalResult:
        """Undo a renewal, reducing renewal count and extending due date."""
        return await self._enhanced.undo_renewal(checkout_id, performer, reason)

    async def undo_fine_payment(
        self,
        fine_id: int,
        performer: User,
        reason: str = "Payment reversal requested",
    ) -> ReversalResult:
        """Reverse a fine payment within 7 days."""
        return await self._enhanced.undo_fine_payment(fine_id, performer, reason)

    async def undo_patron_suspension(
        self,
        user_id: int,
        performer: User,
        reason: str = "Suspension reversed",
    ) -> ReversalResult:
        """Reverse a patron suspension/block."""
        return await self._enhanced.undo_patron_suspension(user_id, performer, reason)

    async def soft_delete_recovery(
        self,
        entity_type: EntityType,
        entity_id: int,
        performer: User,
        reason: str = "Recovery requested",
    ) -> ReversalResult:
        """Recover a soft-deleted entity."""
        return await self._enhanced.soft_delete_recovery(
            entity_type, entity_id, performer, reason
        )

    # =========================================================================
    # Fine Reversals
    # =========================================================================

    async def undo_fine_waiver(
        self,
        fine_id: int,
        performer: User,
        reason: str = "Staff correction - waiver undone",
    ) -> ReversalResult:
        """
        Undo a fine waiver, restoring the fine to unpaid status.

        Requirements:
        - Fine must be in waived status
        - Fine must not have been partially paid
        - Creates audit trail entry
        """
        return await self._fine.undo_fine_waiver(fine_id, performer, reason)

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
        return await self._fine.reverse_fine_payment(
            fine_id, amount_to_refund, performer, reason
        )

    # =========================================================================
    # Patron Recovery
    # =========================================================================

    async def restore_deactivated_patron(
        self,
        patron_id: int,
        performer: User,
        reason: str = "Account restoration - error recovery",
    ) -> ReversalResult:
        """Restore a deactivated patron account."""
        return await self._patron.restore_deactivated_patron(patron_id, performer, reason)

    async def unblock_patron(
        self,
        patron_id: int,
        performer: User,
        reason: str = "Block removal - error recovery",
    ) -> ReversalResult:
        """Unblock an administratively blocked patron."""
        return await self._patron.unblock_patron(patron_id, performer, reason)

    async def unsuspend_patron(
        self,
        patron_id: int,
        performer: User,
        reason: str = "Suspension removal - error recovery",
    ) -> ReversalResult:
        """Unsuspend a temporarily suspended patron."""
        return await self._patron.unsuspend_patron(patron_id, performer, reason)

    async def list_recoverable_patrons(
        self,
        limit: int = 50,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """List patrons that can be recovered (deactivated, suspended, blocked, or merged)."""
        return await self._patron.list_recoverable_patrons(limit, offset)

    # =========================================================================
    # Audit Trail Reversals
    # =========================================================================

    async def get_audit_log(self, audit_log_id: int) -> Optional[AuditLog]:
        """Fetch an audit log entry by ID."""
        return await self._get_audit_log(audit_log_id)

    async def check_can_revert(self, audit_log_id: int) -> CanRevertResult:
        """Check if a specific audit log entry can be reverted."""
        return await self._audit.check_can_revert(audit_log_id)

    async def revert(
        self,
        audit_log_id: int,
        admin_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ReversalResult:
        """Perform the reversal of an audit log entry."""
        return await self._audit.revert(
            audit_log_id, admin_id, ip_address, user_agent
        )
