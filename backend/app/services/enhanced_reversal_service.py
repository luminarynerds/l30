# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Enhanced Reversal Service

Thin facade that delegates to the unified reversal service.
Maintains backward compatibility for all existing imports.

Original functionality:
- Hold operations (cancel/reverse)
- Renewal operations
- Fine payments and waivers
- Patron status changes
- System settings
"""

from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.user import User
from ..models.version_history import EntityType
from .unified_reversal_service import (
    UnifiedReversalService,
    ReversalResult,
    UNDO_HOLD_WINDOW_MINUTES,
    UNDO_RENEWAL_WINDOW_DAYS,
    UNDO_FINE_PAYMENT_WINDOW_DAYS,
)

__all__ = [
    "EnhancedReversalService",
    "ReversalResult",
    "UNDO_HOLD_WINDOW_MINUTES",
    "UNDO_RENEWAL_WINDOW_DAYS",
    "UNDO_FINE_PAYMENT_WINDOW_DAYS",
]


class EnhancedReversalService:
    """
    Facade for enhanced reversal operations.

    Delegates to UnifiedReversalService while maintaining the original API.
    """

    def __init__(self, db: AsyncSession):
        self._service = UnifiedReversalService(db)
        self.db = db

    async def undo_hold_placement(
        self,
        hold_id: int,
        performer: User,
        reason: str = "User requested cancellation",
    ) -> ReversalResult:
        """Undo a hold placement within 30 minutes."""
        return await self._service.undo_hold_placement(hold_id, performer, reason)

    async def undo_renewal(
        self,
        checkout_id: int,
        performer: User,
        reason: str = "Patron requested undo",
    ) -> ReversalResult:
        """Undo a renewal, reducing renewal count and extending due date."""
        return await self._service.undo_renewal(checkout_id, performer, reason)

    async def undo_fine_payment(
        self,
        fine_id: int,
        performer: User,
        reason: str = "Payment reversal requested",
    ) -> ReversalResult:
        """Reverse a fine payment within 7 days."""
        return await self._service.undo_fine_payment(fine_id, performer, reason)

    async def undo_patron_suspension(
        self,
        user_id: int,
        performer: User,
        reason: str = "Suspension reversed",
    ) -> ReversalResult:
        """Reverse a patron suspension/block."""
        return await self._service.undo_patron_suspension(user_id, performer, reason)

    async def soft_delete_recovery(
        self,
        entity_type: EntityType,
        entity_id: int,
        performer: User,
        reason: str = "Recovery requested",
    ) -> ReversalResult:
        """Recover a soft-deleted entity."""
        return await self._service.soft_delete_recovery(entity_type, entity_id, performer, reason)
