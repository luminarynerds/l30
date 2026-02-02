"""
Audit Reversal Service

Provides functionality for reversing audit trail actions where possible.
Not all actions can be reversed (e.g., CREATE_USER, GDPR_DELETION_COMPLETED).

This service:
- Checks if an action is reversible
- Performs the reversal using data stored in audit log details
- Creates new audit log entries for reversal actions
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.user import User, UserRole

logger = logging.getLogger(__name__)


# Actions that can never be reversed
NON_REVERSIBLE_ACTIONS = frozenset([
    AuditAction.CREATE_USER,  # Can't un-create a user
    AuditAction.DELETE_USER,  # Data may be gone
    AuditAction.GDPR_DELETION_COMPLETED,  # Data is permanently deleted
    AuditAction.GDPR_DATA_EXPORTED,  # Export action cannot be undone
    AuditAction.RESET_PASSWORD,  # Password has changed, cannot restore
    AuditAction.CHANGE_ROLE,  # Role changes need separate handling
    AuditAction.BULK_LOCK,  # Bulk actions are complex to reverse
    AuditAction.BULK_UNLOCK,
    AuditAction.BULK_ACTIVATE,
    AuditAction.BULK_DEACTIVATE,
    AuditAction.BULK_DELETE,
    AuditAction.CHILD_TO_ADULT_TRANSITION,  # Age-based, cannot reverse
    AuditAction.ACTIVATE_USER,  # Simple toggle, handled differently
    AuditAction.DEACTIVATE_USER,
    # Already-reverted actions cannot be reverted again
    AuditAction.REVERT_USER_UPDATE,
    AuditAction.REVERT_LOCK_USER,
    AuditAction.REVERT_UNLOCK_USER,
    AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.REVERT_PATRON_MERGE,
])

# Actions that CAN be reversed
REVERSIBLE_ACTIONS = frozenset([
    AuditAction.UPDATE_USER,
    AuditAction.LOCK_USER,
    AuditAction.UNLOCK_USER,
    AuditAction.PRIVACY_CHANGE_READING_LIST,
    AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
    AuditAction.PRIVACY_CHANGE_FAVORITES,
    AuditAction.PRIVACY_CHANGE_GENERIC,
    AuditAction.PATRON_MERGE,  # Complex but possible in some cases
])

# Mapping from original action to reversal action
ACTION_TO_REVERT_ACTION = {
    AuditAction.UPDATE_USER: AuditAction.REVERT_USER_UPDATE,
    AuditAction.LOCK_USER: AuditAction.REVERT_LOCK_USER,
    AuditAction.UNLOCK_USER: AuditAction.REVERT_UNLOCK_USER,
    AuditAction.PRIVACY_CHANGE_READING_LIST: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_STRAIN_LIST: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_FAVORITES: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PRIVACY_CHANGE_GENERIC: AuditAction.REVERT_PRIVACY_CHANGE,
    AuditAction.PATRON_MERGE: AuditAction.REVERT_PATRON_MERGE,
}


class ReversalResult:
    """Result of a reversal operation."""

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


class CanRevertResult:
    """Result of checking if an action can be reverted."""

    def __init__(
        self,
        can_revert: bool,
        reason: str,
        action_type: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        warnings: Optional[List[str]] = None,
    ):
        self.can_revert = can_revert
        self.reason = reason
        self.action_type = action_type
        self.details = details or {}
        self.warnings = warnings or []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "can_revert": self.can_revert,
            "reason": self.reason,
            "action_type": self.action_type,
            "details": self.details,
            "warnings": self.warnings,
        }


class AuditReversalService:
    """Service for reversing audit trail actions."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_audit_log(self, audit_log_id: int) -> Optional[AuditLog]:
        """Fetch an audit log entry by ID."""
        result = await self.db.execute(
            select(AuditLog).where(AuditLog.id == audit_log_id)
        )
        return result.scalar_one_or_none()

    async def check_can_revert(self, audit_log_id: int) -> CanRevertResult:
        """
        Check if a specific audit log entry can be reverted.

        Args:
            audit_log_id: ID of the audit log entry to check

        Returns:
            CanRevertResult with details about reversibility
        """
        audit_log = await self.get_audit_log(audit_log_id)

        if not audit_log:
            return CanRevertResult(
                can_revert=False,
                reason="Audit log entry not found",
            )

        action = audit_log.action

        # Check if action is in the non-reversible list
        if action in NON_REVERSIBLE_ACTIONS:
            return CanRevertResult(
                can_revert=False,
                reason=f"Action type '{action.value}' cannot be reversed",
                action_type=action.value,
            )

        # Check if action is in the reversible list
        if action not in REVERSIBLE_ACTIONS:
            return CanRevertResult(
                can_revert=False,
                reason=f"Action type '{action.value}' is not supported for reversal",
                action_type=action.value,
            )

        # Perform action-specific checks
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

        return CanRevertResult(
            can_revert=False,
            reason="Reversal not implemented for this action type",
            action_type=action.value,
        )

    async def _check_can_revert_user_update(self, audit_log: AuditLog) -> CanRevertResult:
        """Check if a user update can be reverted."""
        warnings = []

        # Check if target user still exists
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

        # Check if details contain the old values
        details = audit_log.details or {}
        changes = details.get("changes", {})

        if not changes:
            return CanRevertResult(
                can_revert=False,
                reason="No change details stored in audit log - cannot determine what to revert",
                action_type=audit_log.action.value,
            )

        # Check if we have old values for each change
        revertable_fields = []
        for field, change in changes.items():
            if isinstance(change, dict) and "old" in change:
                revertable_fields.append(field)
            else:
                warnings.append(f"Field '{field}' missing old value - will be skipped")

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
        """Check if a lock user action can be reverted (i.e., unlock the user)."""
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

        # Check if user is currently locked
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
        """Check if an unlock user action can be reverted (i.e., re-lock the user)."""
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

        # Check if user is currently unlocked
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
        """Check if a patron merge can be reverted - this is complex."""
        details = audit_log.details or {}
        warnings = [
            "Patron merge reversal is a complex operation",
            "Some data may not be fully reversible (e.g., merged transaction history)",
            "Manual review is recommended after reversal",
        ]

        # Check for required merge data
        source_user_id = details.get("source_user_id")
        target_user_id = details.get("target_user_id")

        if not source_user_id or not target_user_id:
            return CanRevertResult(
                can_revert=False,
                reason="Merge details (source/target user IDs) not stored in audit log",
                action_type=audit_log.action.value,
            )

        # Check if we have the pre-merge state stored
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

    async def _get_user(self, user_id: int) -> Optional[User]:
        """Fetch a user by ID."""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        return result.scalar_one_or_none()

    async def revert(
        self,
        audit_log_id: int,
        admin_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ReversalResult:
        """
        Perform the reversal of an audit log entry.

        Args:
            audit_log_id: ID of the audit log entry to revert
            admin_id: ID of the admin performing the reversal
            ip_address: IP address of the request
            user_agent: User agent string

        Returns:
            ReversalResult with details about the reversal
        """
        # First check if we can revert
        can_revert_result = await self.check_can_revert(audit_log_id)
        if not can_revert_result.can_revert:
            return ReversalResult(
                success=False,
                message=can_revert_result.reason,
                warnings=can_revert_result.warnings,
            )

        audit_log = await self.get_audit_log(audit_log_id)
        if not audit_log:
            return ReversalResult(
                success=False,
                message="Audit log entry not found",
            )

        action = audit_log.action

        # Perform the appropriate reversal
        if action == AuditAction.UPDATE_USER:
            return await self._revert_user_update(
                audit_log, admin_id, ip_address, user_agent
            )
        elif action == AuditAction.LOCK_USER:
            return await self._revert_lock_user(
                audit_log, admin_id, ip_address, user_agent
            )
        elif action == AuditAction.UNLOCK_USER:
            return await self._revert_unlock_user(
                audit_log, admin_id, ip_address, user_agent
            )
        elif action in [
            AuditAction.PRIVACY_CHANGE_READING_LIST,
            AuditAction.PRIVACY_CHANGE_STRAIN_LIST,
            AuditAction.PRIVACY_CHANGE_FAVORITES,
            AuditAction.PRIVACY_CHANGE_GENERIC,
        ]:
            return await self._revert_privacy_change(
                audit_log, admin_id, ip_address, user_agent
            )
        elif action == AuditAction.PATRON_MERGE:
            return await self._revert_patron_merge(
                audit_log, admin_id, ip_address, user_agent
            )

        return ReversalResult(
            success=False,
            message="Reversal not implemented for this action type",
        )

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

        # Apply old values
        for field, change in changes.items():
            if not isinstance(change, dict) or "old" not in change:
                warnings.append(f"Skipped field '{field}' - no old value stored")
                continue

            old_value = change["old"]
            current_value = getattr(user, field, None)

            # Handle enum fields
            if field == "role" and old_value:
                try:
                    old_value = UserRole(old_value)
                except ValueError:
                    warnings.append(f"Invalid role value '{old_value}' - skipped")
                    continue

            # Convert current value for comparison
            current_for_compare = current_value.value if hasattr(current_value, "value") else current_value

            # Set the old value back
            setattr(user, field, old_value)
            reverted_changes[field] = {
                "reverted_from": current_for_compare,
                "reverted_to": old_value.value if hasattr(old_value, "value") else old_value,
            }

        if not reverted_changes:
            return ReversalResult(
                success=False,
                message="No fields could be reverted",
                warnings=warnings,
            )

        # Create reversal audit log entry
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

        # Store current lock state before reverting
        old_locked_until = user.locked_until

        # Unlock the user
        user.locked_until = None
        user.failed_login_attempts = 0

        # Create reversal audit log entry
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

        # Re-lock the user (indefinitely, like the original lock action)
        new_locked_until = datetime.now(timezone.utc) + timedelta(days=36500)
        user.locked_until = new_locked_until

        # Create reversal audit log entry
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

        # Convert old_privacy string to boolean
        is_public = old_privacy == "public"

        # Handle different resource types
        reverted = False
        warnings = []

        if resource_type == "reading_list":
            reverted = await self._revert_reading_list_privacy(resource_id, is_public)
        elif resource_type == "strain_list":
            reverted = await self._revert_strain_list_privacy(resource_id, is_public)
        elif resource_type == "favorites":
            # Favorites privacy is typically per-user, handled differently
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

        # Create reversal audit log entry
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
        # Import the strain list model if it exists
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
        """
        Revert a patron merge - this is a complex operation.

        Note: Full reversal may not always be possible. This implementation
        attempts to restore what can be restored and documents what cannot.
        """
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

        # Check if source user still exists (may have been marked inactive)
        source_user = await self._get_user(source_user_id)
        target_user = await self._get_user(target_user_id)

        if not target_user:
            return ReversalResult(
                success=False,
                message="Target user from merge no longer exists",
            )

        reverted_items = {}

        # If we have pre-merge state, try to restore the source user
        if pre_merge_state and source_user:
            source_state = pre_merge_state.get("source_user", {})
            for field, value in source_state.items():
                if hasattr(source_user, field):
                    try:
                        setattr(source_user, field, value)
                        reverted_items[f"source_{field}"] = value
                    except Exception as e:
                        warnings.append(f"Could not restore source user field '{field}': {e}")

            # Reactivate source user if it was deactivated
            if not source_user.is_active:
                source_user.is_active = True
                reverted_items["source_is_active"] = True
        elif not source_user:
            warnings.append("Source user no longer exists - cannot restore source account")

        # Create reversal audit log entry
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
