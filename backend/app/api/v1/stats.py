"""Stats API - Lightweight aggregate statistics for public widgets."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.cache import get_cached_with_lock
from ...core.cache_strategies import CacheKeyBuilder, CacheTTL
from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.user import User, UserRole, PatronStatus

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/community-pulse")
async def get_community_pulse() -> dict:
    """Return aggregate live stats for the Community Pulse homepage widget.

    Currently returns static stub data. Will be wired to real database
    queries in a future iteration.
    """
    return {
        "checkouts_today": 47,
        "active_browsers": 12,
        "popular_item": {
            "id": 1,
            "title": "The Thursday Murder Club",
            "author": "Richard Osman",
            "holds": 8,
        },
        "reading_challenge": {"current": 2847, "goal": 5000},
        "next_event": {
            "id": 5,
            "title": "Story Time Saturday",
            "start_time": "2026-03-07T10:00:00",
            "location": "Children's Wing",
        },
    }


@router.get("/library-numbers")
async def get_library_numbers(db: AsyncSession = Depends(get_db)) -> dict:
    """Return high-level library stats for the About page 'By the Numbers' section.

    Queries live counts from the database so the About page stays current.
    Cached for 4 hours since these numbers change slowly.
    """

    async def _fetch():
        total_items = await db.scalar(
            select(func.count()).select_from(CatalogItem)
        ) or 0

        total_cardholders = await db.scalar(
            select(func.count()).select_from(User).where(
                User.role == UserRole.PATRON,
                User.is_active.is_(True),
                User.patron_status == PatronStatus.ACTIVE,
            )
        ) or 0

        return {
            "total_items": total_items,
            "total_cardholders": total_cardholders,
        }

    result = await get_cached_with_lock(
        f"{CacheKeyBuilder.PREFIX}:stats:library-numbers", _fetch, ttl_seconds=CacheTTL.EXTENDED
    )
    return result
