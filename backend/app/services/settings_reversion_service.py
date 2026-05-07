# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Settings Reversion Service

Provides functionality for:
- Reverting system settings changes
- Tracking setting change history
- Point-in-time restoration
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditLog, AuditAction
from ..models.user import User
from ..models.version_history import VersionHistory, EntityType, ChangeType

logger = logging.getLogger(__name__)


class SettingsReversalResult:
    """Result of settings reversal operation."""

    def __init__(
        self,
        success: bool,
        message: str,
        audit_log_id: Optional[int] = None,
        reverted_settings: Optional[Dict[str, Any]] = None,
        warnings: Optional[List[str]] = None,
    ):
        self.success = success
        self.message = message
        self.audit_log_id = audit_log_id
        self.reverted_settings = reverted_settings or {}
        self.warnings = warnings or []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "message": self.message,
            "audit_log_id": self.audit_log_id,
            "reverted_settings": self.reverted_settings,
            "warnings": self.warnings,
        }


class SettingsReversalService:
    """Service for reverting system settings changes."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def record_setting_change(
        self,
        setting_key: str,
        old_value: Any,
        new_value: Any,
        changed_by_user_id: Optional[int] = None,
        change_reason: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> VersionHistory:
        """
        Record a system settings change.

        Args:
            setting_key: Key of the setting (e.g., "circulation.undo_window_minutes")
            old_value: Previous value
            new_value: New value
            changed_by_user_id: User who changed it
            change_reason: Why it was changed
            ip_address: IP address
            user_agent: User agent string

        Returns:
            VersionHistory record
        """
        # Record in version history
        history = VersionHistory(
            entity_type=EntityType.SETTINGS,
            entity_id=hash(setting_key) % (2**31),  # Use hash of key as ID
            change_type=ChangeType.UPDATE,
            version_number=1,  # Would need to increment based on existing
            changed_by_user_id=changed_by_user_id,
            entity_state={
                "setting_key": setting_key,
                "value": new_value,
            },
            changes={
                setting_key: {
                    "old": old_value,
                    "new": new_value,
                }
            },
            change_reason=change_reason,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(history)
        await self.db.flush()

        logger.info(
            f"Recorded setting change: {setting_key} "
            f"from {old_value} to {new_value}"
        )

        return history

    async def revert_setting(
        self,
        setting_key: str,
        performer: User,
        reason: str = "Settings reversion",
    ) -> SettingsReversalResult:
        """
        Revert a system setting to its previous value.

        Args:
            setting_key: Key of the setting to revert
            performer: User performing reversion
            reason: Reason for reversion

        Returns:
            SettingsReversalResult
        """
        # Get the most recent change for this setting
        setting_hash = hash(setting_key) % (2**31)
        result = await self.db.execute(
            select(VersionHistory)
            .where(
                and_(
                    VersionHistory.entity_type == EntityType.SETTINGS,
                    VersionHistory.entity_id == setting_hash,
                    VersionHistory.change_type == ChangeType.UPDATE,
                )
            )
            .order_by(VersionHistory.version_number.desc())
            .limit(2)  # Get current and previous
        )
        records = result.scalars().all()

        if len(records) < 2:
            return SettingsReversalResult(
                success=False,
                message=f"Setting '{setting_key}' has no previous value to revert to",
            )

        current = records[0]
        previous = records[1]

        old_value = current.entity_state.get("value") if current.entity_state else None
        new_value = previous.entity_state.get("value") if previous.entity_state else None

        # Record the reversion
        reversion = VersionHistory(
            entity_type=EntityType.SETTINGS,
            entity_id=setting_hash,
            change_type=ChangeType.UPDATE,
            version_number=current.version_number + 1,
            changed_by_user_id=performer.id,
            entity_state={
                "setting_key": setting_key,
                "value": new_value,
            },
            changes={
                setting_key: {
                    "old": old_value,
                    "new": new_value,
                }
            },
            change_reason=reason,
        )
        self.db.add(reversion)

        # Create audit log
        audit_log = AuditLog(
            admin_id=performer.id,
            action=AuditAction.SETTINGS_REVERTED,
            details={
                "setting_key": setting_key,
                "old_value": old_value,
                "new_value": new_value,
                "reason": reason,
            },
        )
        self.db.add(audit_log)

        await self.db.flush()

        logger.info(
            f"Reverted setting {setting_key} from {old_value} to {new_value}"
        )

        return SettingsReversalResult(
            success=True,
            message=f"Successfully reverted setting '{setting_key}'",
            audit_log_id=audit_log.id,
            reverted_settings={
                setting_key: {
                    "reverted_from": old_value,
                    "reverted_to": new_value,
                }
            },
        )

    async def get_setting_history(
        self,
        setting_key: str,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[List[Dict[str, Any]], int]:
        """
        Get change history for a specific setting.

        Args:
            setting_key: Key of setting
            limit: Maximum records to return
            offset: Pagination offset

        Returns:
            Tuple of (history records, total count)
        """
        setting_hash = hash(setting_key) % (2**31)

        result = await self.db.execute(
            select(VersionHistory)
            .where(
                and_(
                    VersionHistory.entity_type == EntityType.SETTINGS,
                    VersionHistory.entity_id == setting_hash,
                )
            )
            .order_by(VersionHistory.version_number.desc())
            .limit(limit)
            .offset(offset)
        )
        records = result.scalars().all()

        return [r.to_dict() for r in records], len(records)

    async def batch_revert_settings(
        self,
        settings: Dict[str, Any],
        performer: User,
        reason: str = "Batch settings reversion",
    ) -> SettingsReversalResult:
        """
        Revert multiple settings at once.

        Args:
            settings: Dict of {setting_key: new_value}
            performer: User performing reversion
            reason: Reason for reversion

        Returns:
            SettingsReversalResult
        """
        reverted_count = 0
        reverted_settings = {}
        warnings = []

        for setting_key in settings:
            result = await self.revert_setting(setting_key, performer, reason)
            if result.success:
                reverted_count += 1
                reverted_settings.update(result.reverted_settings)
            else:
                warnings.append(f"{setting_key}: {result.message}")

        if reverted_count == 0:
            return SettingsReversalResult(
                success=False,
                message="No settings could be reverted",
                warnings=warnings,
            )

        return SettingsReversalResult(
            success=True,
            message=f"Successfully reverted {reverted_count} setting(s)",
            reverted_settings=reverted_settings,
            warnings=warnings,
        )
