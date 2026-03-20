"""
Discovery Feed API.
Personalized "For You" feed and "Happening Now" live activity hub.
Uses /indie/discovery-feed prefix to avoid conflict with existing /indie/discovery.
"""
import json
import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..auth import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/discovery-feed", tags=["indie-discovery-feed"])

HAPPENING_NOW_CACHE_KEY = "indie:happening_now"
HAPPENING_NOW_TTL = 60  # seconds


@router.get("/for-you")
async def get_for_you_feed(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Personalized feed. Auth optional:
    - Authenticated patron with follows: personalized content
    - Anonymous / new patron: falls back to staff-curated content
    """
    from ....services.discovery_feed_service import DiscoveryFeedService

    patron_id = current_user.id if current_user else None
    return await DiscoveryFeedService.get_personalized_feed(db, patron_id, page, limit)


@router.get("/happening-now")
async def happening_now(
    db: AsyncSession = Depends(get_db),
):
    """
    Aggregated live activity for the Happening Now section.
    Cached in Redis for 60s if available; falls back to direct query.
    """
    # Try Redis cache
    try:
        from ....core.cache import get_redis
        redis = await get_redis()
        if redis:
            cached = await redis.get(HAPPENING_NOW_CACHE_KEY)
            if cached:
                return json.loads(cached)
    except Exception:
        logger.debug("Redis unavailable for happening-now cache, querying directly")

    from ....services.discovery_feed_service import DiscoveryFeedService
    data = await DiscoveryFeedService.get_happening_now(db)

    # Cache result
    try:
        from ....core.cache import get_redis
        redis = await get_redis()
        if redis:
            await redis.setex(HAPPENING_NOW_CACHE_KEY, HAPPENING_NOW_TTL, json.dumps(data, default=str))
    except Exception:
        logger.debug("Failed to cache happening-now data in Redis")

    return data
