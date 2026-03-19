"""Service layer for reading activity feed operations."""

import json
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading_activity import ReadingActivity


class ReadingActivityService:
    """Business logic for reading activity feed."""

    @staticmethod
    async def log_activity(
        db: AsyncSession,
        user_id: int,
        activity_type: str,
        summary: str,
        catalog_item_id: Optional[int] = None,
        metadata: Optional[dict] = None,
    ) -> ReadingActivity:
        entry = ReadingActivity(
            user_id=user_id,
            catalog_item_id=catalog_item_id,
            activity_type=activity_type,
            summary=summary,
            metadata_json=json.dumps(metadata) if metadata else None,
        )
        db.add(entry)
        await db.flush()
        return entry

    @staticmethod
    async def get_recent(
        db: AsyncSession,
        user_id: int,
        limit: int = 5,
        offset: int = 0,
    ) -> tuple[list[ReadingActivity], int]:
        # Get total count
        count_result = await db.execute(
            select(func.count(ReadingActivity.id))
            .where(ReadingActivity.user_id == user_id)
        )
        total = count_result.scalar() or 0

        # Get paginated results
        result = await db.execute(
            select(ReadingActivity)
            .where(ReadingActivity.user_id == user_id)
            .order_by(ReadingActivity.occurred_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all()), total
