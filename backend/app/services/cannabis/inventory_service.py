"""
Cannabis Inventory and Personal Tracking Service.

This service handles personal strain lists, journal entries, consumption logs,
tolerance preferences, and strain list management.
"""

import logging
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...models.cannabis_strain import (
    ConsumptionLog,
    PatronStrainList,
    PatronStrainListItem,
    PatronTolerancePreferences,
    StrainJournalEntry,
)

logger = logging.getLogger(__name__)


class InventoryService:
    """Service for cannabis personal tracking and inventory management."""

    # =========================================================================
    # JOURNAL AND PERSONAL TRACKING
    # =========================================================================

    @staticmethod
    async def create_journal_entry(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StrainJournalEntry:
        """Create a personal journal entry."""
        entry = StrainJournalEntry(user_id=user_id, **data)
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def get_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
    ) -> Optional[StrainJournalEntry]:
        """Get a single journal entry for a user (author check).

        Only the author can retrieve their journal entries.
        """
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_user_journal_entries(
        db: AsyncSession,
        user_id: int,
        strain_id: Optional[int] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainJournalEntry], int]:
        """Get journal entries for a user."""
        query = select(StrainJournalEntry).where(
            StrainJournalEntry.user_id == user_id
        )

        if strain_id:
            query = query.where(StrainJournalEntry.strain_id == strain_id)
        if start_date:
            query = query.where(StrainJournalEntry.consumption_date >= start_date)
        if end_date:
            query = query.where(StrainJournalEntry.consumption_date <= end_date)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StrainJournalEntry.consumption_date.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def update_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> Optional[StrainJournalEntry]:
        """Update a journal entry."""
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return None

        for key, value in data.items():
            if hasattr(entry, key) and value is not None:
                setattr(entry, key, value)

        entry.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def delete_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
    ) -> bool:
        """Delete a journal entry."""
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return False

        await db.delete(entry)
        await db.commit()
        return True

    @staticmethod
    async def log_consumption(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> ConsumptionLog:
        """Quick consumption log."""
        log = ConsumptionLog(user_id=user_id, **data)
        db.add(log)
        await db.commit()
        await db.refresh(log)
        return log

    @staticmethod
    async def get_consumption_logs(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 50,
    ) -> Tuple[List[ConsumptionLog], int]:
        """Get consumption logs for a user."""
        query = select(ConsumptionLog).where(ConsumptionLog.user_id == user_id)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(ConsumptionLog.consumed_at.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def delete_all_consumption_logs(
        db: AsyncSession,
        user_id: int,
    ) -> int:
        """Delete all consumption logs for a user (privacy feature)."""
        result = await db.execute(
            select(func.count(ConsumptionLog.id)).where(
                ConsumptionLog.user_id == user_id
            )
        )
        count = result.scalar()

        await db.execute(
            ConsumptionLog.__table__.delete().where(
                ConsumptionLog.user_id == user_id
            )
        )
        await db.commit()

        logger.info(f"Deleted {count} consumption logs for user {user_id}")
        return count

    # =========================================================================
    # STRAIN LISTS
    # =========================================================================

    @staticmethod
    async def create_strain_list(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> PatronStrainList:
        """Create a new strain list."""
        strain_list = PatronStrainList(user_id=user_id, **data)
        db.add(strain_list)
        await db.commit()
        await db.refresh(strain_list)
        return strain_list

    @staticmethod
    async def update_strain_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        data: Dict[str, Any],
        privacy_audit_logger: Optional[Any] = None,
    ) -> Optional[PatronStrainList]:
        """
        Update a strain list.

        Args:
            db: Database session
            list_id: ID of the list to update
            user_id: ID of the user (must be list owner)
            data: Dictionary with fields to update (name, description, is_public)
            privacy_audit_logger: Optional privacy audit logger instance

        Returns:
            PatronStrainList: Updated list, or None if not found

        Raises:
            HTTPException: If user is not the list owner
        """
        from fastapi import HTTPException, status

        strain_list = await InventoryService.get_strain_list(db, list_id, user_id)
        if not strain_list:
            return None

        # Check ownership
        if strain_list.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this list",
            )

        # Track old privacy value for audit logging
        old_is_public = strain_list.is_public

        # Update fields
        for key, value in data.items():
            if hasattr(strain_list, key):
                setattr(strain_list, key, value)

        # Log privacy changes to audit trail
        if "is_public" in data and data["is_public"] != old_is_public and privacy_audit_logger:
            await privacy_audit_logger.log_strain_list_privacy_change(
                db=db,
                user_id=user_id,
                list_id=list_id,
                old_is_public=old_is_public,
                new_is_public=data.get("is_public", old_is_public),
            )

        await db.commit()
        await db.refresh(strain_list)
        return strain_list

    @staticmethod
    async def get_user_strain_lists(
        db: AsyncSession,
        user_id: int,
    ) -> List[PatronStrainList]:
        """Get all strain lists for a user."""
        result = await db.execute(
            select(PatronStrainList)
            .where(PatronStrainList.user_id == user_id)
            .options(selectinload(PatronStrainList.items))
            .order_by(PatronStrainList.created_at.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def get_strain_list(
        db: AsyncSession,
        list_id: int,
        user_id: Optional[int] = None,
    ) -> Optional[PatronStrainList]:
        """Get a strain list by ID."""
        query = select(PatronStrainList).where(PatronStrainList.id == list_id)

        # If user specified, check ownership or public
        if user_id:
            query = query.where(
                or_(
                    PatronStrainList.user_id == user_id,
                    PatronStrainList.is_public == True,
                )
            )

        query = query.options(
            selectinload(PatronStrainList.items).selectinload(PatronStrainListItem.strain)
        )

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def add_strain_to_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
        notes: Optional[str] = None,
    ) -> Optional[PatronStrainListItem]:
        """Add a strain to a list."""
        # Verify ownership
        result = await db.execute(
            select(PatronStrainList).where(
                and_(
                    PatronStrainList.id == list_id,
                    PatronStrainList.user_id == user_id,
                )
            )
        )
        if not result.scalar_one_or_none():
            return None

        # Check if already in list
        existing = await db.execute(
            select(PatronStrainListItem).where(
                and_(
                    PatronStrainListItem.list_id == list_id,
                    PatronStrainListItem.strain_id == strain_id,
                )
            )
        )
        if existing.scalar_one_or_none():
            return None

        item = PatronStrainListItem(
            list_id=list_id,
            strain_id=strain_id,
            notes=notes,
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def remove_strain_from_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
    ) -> bool:
        """Remove a strain from a list."""
        # Verify ownership
        result = await db.execute(
            select(PatronStrainList).where(
                and_(
                    PatronStrainList.id == list_id,
                    PatronStrainList.user_id == user_id,
                )
            )
        )
        if not result.scalar_one_or_none():
            return False

        result = await db.execute(
            select(PatronStrainListItem).where(
                and_(
                    PatronStrainListItem.list_id == list_id,
                    PatronStrainListItem.strain_id == strain_id,
                )
            )
        )
        item = result.scalar_one_or_none()

        if not item:
            return False

        await db.delete(item)
        await db.commit()
        return True

    # =========================================================================
    # TOLERANCE AND PREFERENCES
    # =========================================================================

    @staticmethod
    async def update_tolerance_preferences(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> PatronTolerancePreferences:
        """Update user's tolerance and preferences."""
        result = await db.execute(
            select(PatronTolerancePreferences).where(
                PatronTolerancePreferences.user_id == user_id
            )
        )
        prefs = result.scalar_one_or_none()

        if not prefs:
            prefs = PatronTolerancePreferences(user_id=user_id)
            db.add(prefs)

        for key, value in data.items():
            if hasattr(prefs, key) and value is not None:
                setattr(prefs, key, value)

        prefs.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(prefs)
        return prefs

    @staticmethod
    async def get_tolerance_preferences(
        db: AsyncSession,
        user_id: int,
    ) -> Optional[PatronTolerancePreferences]:
        """Get user's tolerance and preferences."""
        result = await db.execute(
            select(PatronTolerancePreferences).where(
                PatronTolerancePreferences.user_id == user_id
            )
        )
        return result.scalar_one_or_none()
