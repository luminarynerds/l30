# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Version History Service

Provides functionality for:
- Recording version history for all entities
- Managing soft deletes
- Point-in-time restoration
- Change tracking and analysis
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.version_history import VersionHistory, EntityType, ChangeType
from ..models.audit_log import AuditLog, AuditAction
from ..models.user import User
from ..services.settings_reversion_service import SettingsReversalService, SettingsReversalResult

logger = logging.getLogger(__name__)


class VersionHistoryService:
    """Service for managing version history and soft deletes."""

    def __init__(self, db: AsyncSession):
        self.db = db

    USER_RESTORABLE_FIELDS = {
        "first_name",
        "last_name",
        "phone",
        "address",
        "address_line1",
        "address_line2",
        "city",
        "state",
        "zip_code",
        "country",
        "language_preference",
        "accessibility_needs",
        "notice_preference",
        "preferred_contact_method",
        "patron_status",
        "is_active",
        "track_reading_history",
        "discreet_receipts",
        "allow_staff_access_to_history",
        "notification_frequency",
    }

    async def record_change(
        self,
        entity_type: EntityType,
        entity_id: int,
        change_type: ChangeType,
        entity_state: Optional[Dict[str, Any]] = None,
        changes: Optional[Dict[str, Any]] = None,
        changed_by_user_id: Optional[int] = None,
        change_reason: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> VersionHistory:
        """
        Record a change to an entity in version history.

        Args:
            entity_type: Type of entity being changed
            entity_id: ID of entity being changed
            change_type: Type of change (CREATE, UPDATE, DELETE, etc.)
            entity_state: Complete state of entity after change
            changes: Field-level changes {field: {old: ..., new: ...}}
            changed_by_user_id: User who made the change
            change_reason: Why the change was made
            ip_address: IP address of request
            user_agent: User agent string

        Returns:
            VersionHistory record
        """
        # Get current version number
        version_result = await self.db.execute(
            select(func.max(VersionHistory.version_number)).where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id
                )
            )
        )
        max_version = version_result.scalar() or 0
        new_version = max_version + 1

        history = VersionHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            change_type=change_type,
            version_number=new_version,
            changed_by_user_id=changed_by_user_id,
            entity_state=entity_state,
            changes=changes,
            change_reason=change_reason,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(history)
        await self.db.flush()

        logger.info(
            f"Recorded {entity_type.value} {entity_id} version {new_version} "
            f"({change_type.value})"
        )

        return history

    async def record_soft_delete(
        self,
        entity_type: EntityType,
        entity_id: int,
        entity_state: Optional[Dict[str, Any]] = None,
        deleted_by_user_id: Optional[int] = None,
        deletion_reason: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> VersionHistory:
        """Record a soft delete in version history."""
        # Get current version number
        version_result = await self.db.execute(
            select(func.max(VersionHistory.version_number)).where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id
                )
            )
        )
        max_version = version_result.scalar() or 0
        new_version = max_version + 1

        history = VersionHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            change_type=ChangeType.DELETE,
            version_number=new_version,
            changed_by_user_id=deleted_by_user_id,
            entity_state=entity_state,
            is_deleted=True,
            deleted_at=datetime.now(timezone.utc),
            deleted_by_user_id=deleted_by_user_id,
            deletion_reason=deletion_reason,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(history)
        await self.db.flush()

        logger.info(
            f"Recorded soft delete: {entity_type.value} {entity_id} "
            f"(reason: {deletion_reason})"
        )

        return history

    async def record_restore(
        self,
        entity_type: EntityType,
        entity_id: int,
        entity_state: Optional[Dict[str, Any]] = None,
        restored_by_user_id: Optional[int] = None,
        restore_reason: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> VersionHistory:
        """Record restoration of a soft-deleted entity."""
        version_result = await self.db.execute(
            select(func.max(VersionHistory.version_number)).where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id
                )
            )
        )
        max_version = version_result.scalar() or 0
        new_version = max_version + 1

        history = VersionHistory(
            entity_type=entity_type,
            entity_id=entity_id,
            change_type=ChangeType.RESTORE,
            version_number=new_version,
            changed_by_user_id=restored_by_user_id,
            entity_state=entity_state,
            change_reason=restore_reason,
            ip_address=ip_address,
            user_agent=user_agent[:500] if user_agent else None,
        )
        self.db.add(history)
        await self.db.flush()

        logger.info(
            f"Recorded restore: {entity_type.value} {entity_id}"
        )

        return history

    async def get_entity_history(
        self,
        entity_type: EntityType,
        entity_id: int,
        limit: int = 100,
        offset: int = 0,
    ) -> tuple[List[VersionHistory], int]:
        """
        Get complete version history for an entity.

        Args:
            entity_type: Type of entity
            entity_id: ID of entity
            limit: Maximum number of records to return
            offset: Pagination offset

        Returns:
            Tuple of (history records, total count)
        """
        # Get total count
        count_result = await self.db.execute(
            select(func.count(VersionHistory.id)).where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id
                )
            )
        )
        total = count_result.scalar() or 0

        # Get records
        result = await self.db.execute(
            select(VersionHistory)
            .where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id
                )
            )
            .order_by(VersionHistory.version_number.desc())
            .limit(limit)
            .offset(offset)
        )
        records = result.scalars().all()

        return records, total

    async def get_deleted_entities(
        self,
        entity_type: Optional[EntityType] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> tuple[List[Dict[str, Any]], int]:
        """
        Get all soft-deleted entities.

        Args:
            entity_type: Filter by entity type (optional)
            limit: Maximum records to return
            offset: Pagination offset

        Returns:
            Tuple of (deleted entities, total count)
        """
        query = select(VersionHistory).where(
            and_(
                VersionHistory.change_type == ChangeType.DELETE,
                VersionHistory.is_deleted == True
            )
        )

        if entity_type:
            query = query.where(VersionHistory.entity_type == entity_type)

        # Get total count
        count_result = await self.db.execute(
            select(func.count(VersionHistory.id)).where(
                and_(
                    VersionHistory.change_type == ChangeType.DELETE,
                    VersionHistory.is_deleted == True
                ) + ((VersionHistory.entity_type == entity_type,) if entity_type else ())
            )
        )
        total = count_result.scalar() or 0

        # Get records
        result = await self.db.execute(
            query
            .order_by(VersionHistory.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        records = result.scalars().all()

        return [r.to_dict() for r in records], total

    async def get_entity_at_version(
        self,
        entity_type: EntityType,
        entity_id: int,
        version_number: int,
    ) -> Optional[Dict[str, Any]]:
        """
        Get the state of an entity at a specific version.

        Args:
            entity_type: Type of entity
            entity_id: ID of entity
            version_number: Version to retrieve

        Returns:
            Entity state at that version
        """
        result = await self.db.execute(
            select(VersionHistory).where(
                and_(
                    VersionHistory.entity_type == entity_type,
                    VersionHistory.entity_id == entity_id,
                    VersionHistory.version_number == version_number
                )
            )
        )
        history = result.scalar_one_or_none()

        if not history:
            return None

        return history.entity_state

    async def get_recent_changes(
        self,
        hours: int = 24,
        limit: int = 100,
        entity_type: Optional[EntityType] = None,
        user_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Get recent changes across all entities.

        Args:
            hours: How many hours back to look
            limit: Maximum records to return
            entity_type: Filter by entity type (optional)
            user_id: Filter by user who made change (optional)

        Returns:
            List of recent changes
        """
        from sqlalchemy import desc
        from datetime import timedelta

        cutoff_time = datetime.now(timezone.utc) - timedelta(hours=hours)

        query = select(VersionHistory).where(
            VersionHistory.created_at >= cutoff_time
        )

        if entity_type:
            query = query.where(VersionHistory.entity_type == entity_type)

        if user_id:
            query = query.where(VersionHistory.changed_by_user_id == user_id)

        result = await self.db.execute(
            query
            .order_by(desc(VersionHistory.created_at))
            .limit(limit)
        )
        records = result.scalars().all()

        return [r.to_dict() for r in records]

    async def get_changes_for_user(
        self,
        target_user_id: int,
        limit: int = 100,
        offset: int = 0,
    ) -> tuple[List[Dict[str, Any]], int]:
        """
        Get all changes that affected a specific user.

        Args:
            target_user_id: User to get changes for
            limit: Maximum records
            offset: Pagination offset

        Returns:
            Tuple of (changes, total count)
        """
        # This requires finding version histories where the entity was the user
        # or where the user was affected (patron_id in details, etc.)
        query = select(VersionHistory).where(
            VersionHistory.entity_type == EntityType.USER
        )

        # For non-user entities, we would need to check the changes JSON
        # This is simplified - in production, might use PostgreSQL JSON operators

        count_result = await self.db.execute(
            select(func.count(VersionHistory.id)).where(
                VersionHistory.entity_type == EntityType.USER
            )
        )
        total = count_result.scalar() or 0

        result = await self.db.execute(
            query
            .order_by(VersionHistory.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        records = result.scalars().all()

        return [r.to_dict() for r in records], total

    async def restore_user_to_version(
        self,
        user_id: int,
        version_number: int,
        restored_by_user: User,
        reason: str = "Restore patron profile to previous known-good state",
    ) -> Dict[str, Any]:
        """Restore a patron/user record to a prior version snapshot."""
        snapshot = await self.get_entity_at_version(EntityType.USER, user_id, version_number)
        if not snapshot:
            return {
                "success": False,
                "message": f"Version {version_number} not found for user {user_id}",
                "restored_fields": {},
            }

        user_result = await self.db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if not user:
            return {
                "success": False,
                "message": f"User {user_id} not found",
                "restored_fields": {},
            }

        restored_fields: Dict[str, Dict[str, Any]] = {}
        for field_name in self.USER_RESTORABLE_FIELDS:
            if field_name not in snapshot or not hasattr(user, field_name):
                continue

            old_value = getattr(user, field_name)
            new_value = snapshot[field_name]
            if old_value != new_value:
                setattr(user, field_name, new_value)
                restored_fields[field_name] = {"old": old_value, "new": new_value}

        if not restored_fields:
            return {
                "success": True,
                "message": "No patron fields needed restoration",
                "restored_fields": {},
            }

        await self.record_change(
            entity_type=EntityType.USER,
            entity_id=user_id,
            change_type=ChangeType.RESTORE,
            entity_state=snapshot,
            changes=restored_fields,
            changed_by_user_id=restored_by_user.id,
            change_reason=reason,
        )

        self.db.add(
            AuditLog(
                admin_id=restored_by_user.id,
                target_user_id=user_id,
                action=AuditAction.PATRON_RESTORATION,
                details={
                    "version_number": version_number,
                    "restored_fields": restored_fields,
                    "reason": reason,
                },
            )
        )

        await self.db.flush()
        return {
            "success": True,
            "message": f"Restored patron data for user {user_id} from version {version_number}",
            "restored_fields": restored_fields,
        }

    async def revert_setting_to_previous(
        self,
        setting_key: str,
        performer: User,
        reason: str = "Recover from accidental settings change",
    ) -> SettingsReversalResult:
        """Revert a system setting through the dedicated settings service."""
        service = SettingsReversalService(self.db)
        return await service.revert_setting(setting_key, performer, reason)
