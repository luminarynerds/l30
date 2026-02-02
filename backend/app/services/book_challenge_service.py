"""Service layer for book challenges and intellectual freedom resources."""

import logging
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.book_challenge import (
    BookChallenge, BookChallengeNote, IntellectualFreedomResource,
    ChallengeStatus, ChallengeOutcome
)
from ..models.user import User

logger = logging.getLogger(__name__)


class BookChallengeService:
    """Service for managing book challenges."""

    @staticmethod
    async def create_challenge(
        db: AsyncSession,
        challenge_data: dict[str, Any],
    ) -> BookChallenge:
        """Create a new book challenge."""
        challenge = BookChallenge(**challenge_data)
        db.add(challenge)
        await db.commit()
        await db.refresh(challenge)
        logger.info(f"Created book challenge {challenge.id} for '{challenge.title}'")
        return challenge

    @staticmethod
    async def get_challenge(
        db: AsyncSession,
        challenge_id: int,
        include_notes: bool = False
    ) -> BookChallenge | None:
        """Get a book challenge by ID."""
        query = select(BookChallenge).where(BookChallenge.id == challenge_id)
        if include_notes:
            query = query.options(selectinload(BookChallenge.notes))
        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_challenges(
        db: AsyncSession,
        status: str | None = None,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[BookChallenge], int]:
        """List book challenges with optional filtering."""
        query = select(BookChallenge)
        count_query = select(func.count(BookChallenge.id))

        if status:
            query = query.where(BookChallenge.status == status)
            count_query = count_query.where(BookChallenge.status == status)

        # Get total count
        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        # Apply pagination and ordering
        query = query.order_by(BookChallenge.date_received.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        challenges = list(result.scalars().all())

        return challenges, total

    @staticmethod
    async def list_public_challenges(
        db: AsyncSession,
        limit: int = 50
    ) -> list[BookChallenge]:
        """List public book challenges for the intellectual freedom page."""
        query = (
            select(BookChallenge)
            .where(BookChallenge.is_public == True)
            .order_by(BookChallenge.date_resolved.desc().nullslast())
            .limit(limit)
        )
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def update_challenge(
        db: AsyncSession,
        challenge_id: int,
        update_data: dict[str, Any],
        resolved_by: User | None = None
    ) -> BookChallenge | None:
        """Update a book challenge."""
        challenge = await BookChallengeService.get_challenge(db, challenge_id)
        if not challenge:
            return None

        for key, value in update_data.items():
            if hasattr(challenge, key) and value is not None:
                setattr(challenge, key, value)

        # If resolving, set resolved_by and date
        if update_data.get("outcome") and update_data["outcome"] != ChallengeOutcome.PENDING.value:
            if resolved_by:
                challenge.resolved_by_id = resolved_by.id
            if not challenge.date_resolved:
                challenge.date_resolved = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(challenge)
        logger.info(f"Updated book challenge {challenge_id}")
        return challenge

    @staticmethod
    async def add_note(
        db: AsyncSession,
        challenge_id: int,
        note: str,
        is_internal: bool = True,
        created_by: User | None = None
    ) -> BookChallengeNote:
        """Add a note to a book challenge."""
        note_obj = BookChallengeNote(
            challenge_id=challenge_id,
            note=note,
            is_internal=is_internal,
            created_by_id=created_by.id if created_by else None
        )
        db.add(note_obj)
        await db.commit()
        await db.refresh(note_obj)
        logger.info(f"Added note to challenge {challenge_id}")
        return note_obj

    @staticmethod
    async def get_statistics(db: AsyncSession) -> dict[str, Any]:
        """Get statistics about book challenges."""
        # Total challenges
        total_result = await db.execute(select(func.count(BookChallenge.id)))
        total = total_result.scalar() or 0

        # Pending challenges
        pending_result = await db.execute(
            select(func.count(BookChallenge.id))
            .where(BookChallenge.outcome == ChallengeOutcome.PENDING)
        )
        pending = pending_result.scalar() or 0

        # Resolved this year
        current_year = datetime.now(timezone.utc).year
        year_start = datetime(current_year, 1, 1, tzinfo=timezone.utc)
        resolved_result = await db.execute(
            select(func.count(BookChallenge.id))
            .where(BookChallenge.date_resolved >= year_start)
        )
        resolved_this_year = resolved_result.scalar() or 0

        # Outcomes breakdown
        outcomes_result = await db.execute(
            select(BookChallenge.outcome, func.count(BookChallenge.id))
            .group_by(BookChallenge.outcome)
        )
        outcomes = {str(row[0].value if row[0] else "UNKNOWN"): row[1] for row in outcomes_result.all()}

        # Reasons breakdown
        reasons_result = await db.execute(
            select(BookChallenge.primary_reason, func.count(BookChallenge.id))
            .group_by(BookChallenge.primary_reason)
        )
        reasons = {str(row[0].value if row[0] else "UNKNOWN"): row[1] for row in reasons_result.all()}

        return {
            "total_challenges": total,
            "pending_challenges": pending,
            "resolved_this_year": resolved_this_year,
            "outcomes": outcomes,
            "reasons": reasons,
        }


class IntellectualFreedomService:
    """Service for managing intellectual freedom resources."""

    @staticmethod
    async def create_resource(
        db: AsyncSession,
        resource_data: dict[str, Any]
    ) -> IntellectualFreedomResource:
        """Create a new intellectual freedom resource."""
        resource = IntellectualFreedomResource(**resource_data)
        db.add(resource)
        await db.commit()
        await db.refresh(resource)
        return resource

    @staticmethod
    async def get_resource(
        db: AsyncSession,
        resource_id: int
    ) -> IntellectualFreedomResource | None:
        """Get a resource by ID."""
        result = await db.execute(
            select(IntellectualFreedomResource)
            .where(IntellectualFreedomResource.id == resource_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_resources(
        db: AsyncSession,
        active_only: bool = True,
        resource_type: str | None = None
    ) -> list[IntellectualFreedomResource]:
        """List intellectual freedom resources."""
        query = select(IntellectualFreedomResource)

        if active_only:
            query = query.where(IntellectualFreedomResource.is_active == True)

        if resource_type:
            query = query.where(IntellectualFreedomResource.resource_type == resource_type)

        query = query.order_by(IntellectualFreedomResource.display_order)

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def update_resource(
        db: AsyncSession,
        resource_id: int,
        update_data: dict[str, Any]
    ) -> IntellectualFreedomResource | None:
        """Update a resource."""
        resource = await IntellectualFreedomService.get_resource(db, resource_id)
        if not resource:
            return None

        for key, value in update_data.items():
            if hasattr(resource, key) and value is not None:
                setattr(resource, key, value)

        await db.commit()
        await db.refresh(resource)
        return resource

    @staticmethod
    async def delete_resource(db: AsyncSession, resource_id: int) -> bool:
        """Delete a resource."""
        resource = await IntellectualFreedomService.get_resource(db, resource_id)
        if not resource:
            return False

        await db.delete(resource)
        await db.commit()
        return True
