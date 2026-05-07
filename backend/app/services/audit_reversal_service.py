# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Audit Reversal Service

Thin facade that delegates to the unified reversal service.
Maintains backward compatibility for all existing imports.

Original functionality:
- Checks if an action is reversible
- Performs the reversal using data stored in audit log details
- Creates new audit log entries for reversal actions
"""

from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from .unified_reversal_service import (
    UnifiedReversalService,
    ReversalResult,
    CanRevertResult,
    NON_REVERSIBLE_ACTIONS,
    REVERSIBLE_ACTIONS,
    ACTION_TO_REVERT_ACTION,
)

# Re-export constants for backward compatibility
__all__ = [
    "AuditReversalService",
    "ReversalResult",
    "CanRevertResult",
    "NON_REVERSIBLE_ACTIONS",
    "REVERSIBLE_ACTIONS",
    "ACTION_TO_REVERT_ACTION",
]


class AuditReversalService:
    """
    Facade for audit trail reversal operations.

    Delegates to UnifiedReversalService while maintaining the original API.
    """

    def __init__(self, db: AsyncSession):
        self._service = UnifiedReversalService(db)
        self.db = db

    async def get_audit_log(self, audit_log_id: int):
        """Fetch an audit log entry by ID."""
        return await self._service.get_audit_log(audit_log_id)

    async def check_can_revert(self, audit_log_id: int) -> CanRevertResult:
        """Check if a specific audit log entry can be reverted."""
        return await self._service.check_can_revert(audit_log_id)

    async def revert(
        self,
        audit_log_id: int,
        admin_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ReversalResult:
        """Perform the reversal of an audit log entry."""
        return await self._service.revert(
            audit_log_id=audit_log_id,
            admin_id=admin_id,
            ip_address=ip_address,
            user_agent=user_agent,
        )
