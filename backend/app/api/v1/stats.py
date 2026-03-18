"""Stats API - Lightweight aggregate statistics for public widgets."""

from datetime import datetime, time, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.cache import get_cached_with_lock
from ...core.cache_strategies import CacheKeyBuilder, CacheTTL
from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, Hold, HoldStatus
from ...models.event import Event
from ...models.user import User, UserRole, PatronStatus

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/community-pulse")
async def get_community_pulse(db: AsyncSession = Depends(get_db)) -> dict:
    """Return aggregate live stats for the Community Pulse homepage widget."""
    now = datetime.now(timezone.utc)
    today_start = datetime.combine(now.date(), time.min, tzinfo=timezone.utc)

    # Checkouts created today
    checkouts_today = await db.scalar(
        select(func.count()).select_from(Checkout).where(
            Checkout.checked_out_at >= today_start,
        )
    ) or 0

    # Most-held item right now
    popular_row = (
        await db.execute(
            select(
                CatalogItem.id,
                CatalogItem.title,
                CatalogItem.author,
                func.count(Hold.id).label("hold_count"),
            )
            .join(Hold, Hold.item_id == CatalogItem.id)
            .where(Hold.status == HoldStatus.pending)
            .group_by(CatalogItem.id)
            .order_by(func.count(Hold.id).desc())
            .limit(1)
        )
    ).first()

    popular_item = None
    if popular_row:
        popular_item = {
            "id": popular_row.id,
            "title": popular_row.title,
            "author": popular_row.author,
            "holds": popular_row.hold_count,
        }

    # Next upcoming published event
    next_event_row = (
        await db.execute(
            select(Event.id, Event.title, Event.start_time, Event.location)
            .where(and_(Event.start_time >= now, Event.is_published.is_(True)))
            .order_by(Event.start_time.asc())
            .limit(1)
        )
    ).first()

    next_event = None
    if next_event_row:
        next_event = {
            "id": next_event_row.id,
            "title": next_event_row.title,
            "start_time": next_event_row.start_time.isoformat() if next_event_row.start_time else None,
            "location": next_event_row.location,
        }

    return {
        "checkouts_today": checkouts_today,
        "active_browsers": 0,
        "popular_item": popular_item or {"id": 0, "title": "No holds yet", "author": "", "holds": 0},
        "reading_challenge": {"current": 0, "goal": 5000},
        "next_event": next_event,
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
