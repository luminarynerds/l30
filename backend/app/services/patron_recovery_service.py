"""
Patron Recovery Service

Provides functionality for graceful error recovery in patron account operations:
- Restore soft-deleted patron (deactivated account)
- Restore from merged patron data
- Audit trail of all restorations
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.user import User, PatronStatus
from ..models.patron_merge_audit import PatronMergeAudit
from ..core.exceptions import (
    ResourceNotFoundError,
    BusinessLogicError,
)
from ..core.error_codes import ErrorCode

logger = logging.getLogger(__name__)


class PatronRecoveryResult:
    """Result of a patron recovery operation."""

    def __init__(
        self,
        success: bool,
        message: str,
        patron_id: Optional[int] = None,
        audit_log_id: Optional[int] = None,
        recovered_data: Optional[Dict[str, Any]] = None,
        warnings: Optional[List[str]] = None,
    ):
        self.success = success
        self.message = message
        self.patron_id = patron_id
        self.audit_log_id = audit_log_id
        self.recovered_data = recovered_data or {}
        self.warnings = warnings or []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "message": self.message,
            "patron_id": self.patron_id,
            "audit_log_id": self.audit_log_id,
            "recovered_data": self.recovered_data,
            "warnings": self.warnings,
        }


async def restore_deactivated_patron(
    patron_id: int,
    performer: User,
    db: AsyncSession,
) -> PatronRecoveryResult:
    """
    Restore a deactivated patron account.

    This allows recovery from accidental deactivation of a patron account.
    The patron is restored to ACTIVE status and is_active is set to True.

    Args:
        patron_id: ID of patron to restore
        performer: User performing the restoration (staff/admin)
        db: Database session

    Returns:
        PatronRecoveryResult with success/failure details
    """
    # Lock and fetch the patron
    result = await db.execute(
        select(User)
        .where(User.id == patron_id)
        .with_for_update()
    )
    patron = result.scalar_one_or_none()

    if not patron:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} not found",
        )

    # Store original state for audit trail
    old_is_active = patron.is_active
    old_patron_status = patron.patron_status

    # Check if already active
    if patron.is_active and patron.patron_status == PatronStatus.ACTIVE:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} is already active",
            warnings=["No restoration needed - patron account is already active"],
            patron_id=patron_id,
        )

    # Restore the patron
    patron.is_active = True
    patron.patron_status = PatronStatus.ACTIVE

    # Create audit log entry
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
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Restored deactivated patron {patron_id} ({patron.email}) by staff {performer.id}"
    )

    return PatronRecoveryResult(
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
    patron_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Block removal - error recovery",
) -> PatronRecoveryResult:
    """
    Unblock an administratively blocked patron.

    This allows recovery from accidental blocking of a patron account.
    The patron is restored to ACTIVE status.

    Args:
        patron_id: ID of patron to unblock
        performer: User performing the unblock (staff/admin)
        db: Database session
        reason: Reason for unblocking

    Returns:
        PatronRecoveryResult with success/failure details
    """
    # Lock and fetch the patron
    result = await db.execute(
        select(User)
        .where(User.id == patron_id)
        .with_for_update()
    )
    patron = result.scalar_one_or_none()

    if not patron:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} not found",
        )

    # Store original state for audit trail
    old_patron_status = patron.patron_status
    old_block_reason = patron.block_reason
    old_blocked_at = patron.blocked_at
    old_blocked_by_id = patron.blocked_by_id

    # Check if actually blocked
    if patron.patron_status != PatronStatus.BLOCKED:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} is not blocked (status: {patron.patron_status})",
            warnings=["Patron is not blocked - no unblock needed"],
            patron_id=patron_id,
        )

    # Unblock the patron
    patron.patron_status = PatronStatus.ACTIVE
    patron.block_reason = None
    patron.blocked_at = None
    patron.blocked_by_id = None

    # Create audit log entry
    audit_log = AuditLog(
        admin_id=performer.id,
        target_user_id=patron_id,
        action=AuditAction.REVERT_UNLOCK_USER,  # Use similar action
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
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Unblocked patron {patron_id} ({patron.email}) by staff {performer.id}"
    )

    return PatronRecoveryResult(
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
    patron_id: int,
    performer: User,
    db: AsyncSession,
    reason: str = "Suspension removal - error recovery",
) -> PatronRecoveryResult:
    """
    Unsuspend a temporarily suspended patron.

    This allows recovery from accidental suspension of a patron account.
    The patron is restored to ACTIVE status.

    Args:
        patron_id: ID of patron to unsuspend
        performer: User performing the unsuspension (staff/admin)
        db: Database session
        reason: Reason for unsuspension

    Returns:
        PatronRecoveryResult with success/failure details
    """
    # Lock and fetch the patron
    result = await db.execute(
        select(User)
        .where(User.id == patron_id)
        .with_for_update()
    )
    patron = result.scalar_one_or_none()

    if not patron:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} not found",
        )

    # Store original state for audit trail
    old_patron_status = patron.patron_status
    old_suspension_reason = patron.suspension_reason
    old_suspended_at = patron.suspended_at
    old_suspended_until = patron.suspended_until
    old_suspended_by_id = patron.suspended_by_id

    # Check if actually suspended
    if patron.patron_status != PatronStatus.SUSPENDED:
        return PatronRecoveryResult(
            success=False,
            message=f"Patron {patron_id} is not suspended (status: {patron.patron_status})",
            warnings=["Patron is not suspended - no unsuspension needed"],
            patron_id=patron_id,
        )

    # Unsuspend the patron
    patron.patron_status = PatronStatus.ACTIVE
    patron.suspension_reason = None
    patron.suspended_at = None
    patron.suspended_until = None
    patron.suspended_by_id = None

    # Create audit log entry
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
    db.add(audit_log)

    await db.flush()

    logger.info(
        f"Unsuspended patron {patron_id} ({patron.email}) by staff {performer.id}"
    )

    return PatronRecoveryResult(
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
    db: AsyncSession,
    limit: int = 50,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    """
    List patrons that can be recovered (deactivated, suspended, blocked, or merged).

    Args:
        db: Database session
        limit: Maximum number of results
        offset: Offset for pagination

    Returns:
        List of patron information
    """
    # Find inactive or restricted patrons
    result = await db.execute(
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
