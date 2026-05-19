# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Patron Recovery Service

Thin facade that delegates to the unified reversal service.
Maintains backward compatibility for all existing imports.

Original functionality:
- Restore soft-deleted patron (deactivated account)
- Unblock patron
- Unsuspend patron
- List recoverable patrons
- Audit trail of all restorations
"""

from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from ..models.user import User
from .unified_reversal_service import (
    UnifiedReversalService,
    ReversalResult as _UnifiedReversalResult,
)

# Backward-compatible alias
PatronRecoveryResult = _UnifiedReversalResult

__all__ = [
    "PatronRecoveryResult",
    "restore_deactivated_patron",
    "unblock_patron",
    "unsuspend_patron",
    "list_recoverable_patrons",
]


async def restore_deactivated_patron(
    patron_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Account restoration - error recovery",
) -> _UnifiedReversalResult:
    """
    Restore a deactivated patron account.

    Delegates to UnifiedReversalService.restore_deactivated_patron.
    """
    service = UnifiedReversalService(db)
    return await service.restore_deactivated_patron(patron_id, performer, reason)


async def unblock_patron(
    patron_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Block removal - error recovery",
) -> _UnifiedReversalResult:
    """
    Unblock an administratively blocked patron.

    Delegates to UnifiedReversalService.unblock_patron.
    """
    service = UnifiedReversalService(db)
    return await service.unblock_patron(patron_id, performer, reason)


async def unsuspend_patron(
    patron_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Suspension removal - error recovery",
) -> _UnifiedReversalResult:
    """
    Unsuspend a temporarily suspended patron.

    Delegates to UnifiedReversalService.unsuspend_patron.
    """
    service = UnifiedReversalService(db)
    return await service.unsuspend_patron(patron_id, performer, reason)


async def list_recoverable_patrons(
    db: AsyncSession,
    limit: int = 50,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    """
    List patrons that can be recovered (deactivated, suspended, blocked, or merged).

    Delegates to UnifiedReversalService.list_recoverable_patrons.
    """
    service = UnifiedReversalService(db)
    return await service.list_recoverable_patrons(limit, offset)
