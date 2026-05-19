# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Fine Reversal Service

Thin facade that delegates to the unified reversal service.
Maintains backward compatibility for all existing imports.

Original functionality:
- Undo fine waiver
- Revert fine payment
- Audit trail of all reversals
"""

from decimal import Decimal
from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.user import User
from .unified_reversal_service import (
    UnifiedReversalService,
    ReversalResult as _UnifiedReversalResult,
)

# Backward-compatible alias
FineReversalResult = _UnifiedReversalResult

__all__ = [
    "FineReversalResult",
    "undo_fine_waiver",
    "reverse_fine_payment",
]


async def undo_fine_waiver(
    fine_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Staff correction - waiver undone",
) -> _UnifiedReversalResult:
    """
    Undo a fine waiver, restoring the fine to unpaid status.

    Delegates to UnifiedReversalService.undo_fine_waiver.
    """
    service = UnifiedReversalService(db)
    return await service.undo_fine_waiver(fine_id, performer, reason)


async def reverse_fine_payment(
    fine_id: int,
    amount_to_refund: Decimal,
    performer: User,
    db: AsyncSession,
    reason: str = "Payment error",
) -> _UnifiedReversalResult:
    """
    Reverse (refund) a fine payment, reducing amount_paid.

    Delegates to UnifiedReversalService.reverse_fine_payment.
    """
    service = UnifiedReversalService(db)
    return await service.reverse_fine_payment(fine_id, amount_to_refund, performer, reason)
