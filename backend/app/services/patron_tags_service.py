"""Service layer for patron tag management operations."""

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading_status import ReadingStatus


class PatronTagsService:
    """Business logic for patron tag management across shelf entries."""

    @staticmethod
    async def get_all_tags(db: AsyncSession, user_id: int) -> list[str]:
        """Get all unique tags across user's shelf entries."""
        result = await db.execute(
            select(ReadingStatus.personal_tags)
            .where(ReadingStatus.user_id == user_id)
        )
        all_tags: set[str] = set()
        for (tags,) in result:
            if tags:
                all_tags.update(tags)
        return sorted(all_tags)

    @staticmethod
    async def rename_tag(
        db: AsyncSession, user_id: int, old_name: str, new_name: str
    ) -> int:
        """Rename a tag across all entries. Returns count updated."""
        result = await db.execute(
            select(ReadingStatus)
            .where(ReadingStatus.user_id == user_id)
        )
        entries = list(result.scalars().all())
        count = 0
        for entry in entries:
            tags = list(entry.personal_tags or [])
            if old_name in tags:
                tags = [new_name if t == old_name else t for t in tags]
                entry.personal_tags = tags
                count += 1
        if count > 0:
            await db.commit()
        return count

    @staticmethod
    async def delete_tag(db: AsyncSession, user_id: int, tag_name: str) -> int:
        """Remove a tag from all entries. Returns count updated."""
        result = await db.execute(
            select(ReadingStatus)
            .where(ReadingStatus.user_id == user_id)
        )
        entries = list(result.scalars().all())
        count = 0
        for entry in entries:
            tags = list(entry.personal_tags or [])
            if tag_name in tags:
                tags = [t for t in tags if t != tag_name]
                entry.personal_tags = tags
                count += 1
        if count > 0:
            await db.commit()
        return count
