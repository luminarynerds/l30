"""
Trending Service for Indie Ebooks

Calculates trending scores based on recent borrowing activity and ratings.
Uses Redis caching with stampede protection to avoid expensive recalculations.
"""
import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, List

from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    IndieEbook, IndieEbookBorrow, EbookSubmissionStatus, BorrowStatus
)
from ..core.cache import DEFAULT_LOCK_TIMEOUT, DEFAULT_LOCK_RETRY_DELAY, DEFAULT_LOCK_MAX_RETRIES
from ..core.cache_strategies import CacheTTL
from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Try to import Redis
try:
    import redis.asyncio as aioredis
    import redis.exceptions as redis_exc
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    logger.warning("Redis not available - trending cache will be disabled")

# Cache configuration
TRENDING_CACHE_KEY_PREFIX = "indie_trending"
TRENDING_CACHE_TTL = CacheTTL.WARM  # 15 minutes (closest tier, reduced from 1 hour for fresher data)


class TrendingService:
    """
    Service for calculating and caching trending indie ebooks.

    Trending score formula:
    (borrows_last_7_days × 3) + (borrows_last_30_days × 1) + (average_rating × 2)

    This weighs recent activity heavily while also considering ratings.
    """

    def __init__(self):
        self._redis_client: Optional[aioredis.Redis] = None
        # Cache metrics
        self._cache_hits = 0
        self._cache_misses = 0
        # Lock configuration for stampede protection
        self._lock_timeout = DEFAULT_LOCK_TIMEOUT
        self._lock_retry_delay = DEFAULT_LOCK_RETRY_DELAY
        self._lock_max_retries = DEFAULT_LOCK_MAX_RETRIES

    def get_cache_metrics(self) -> dict:
        """Get cache hit/miss metrics."""
        total = self._cache_hits + self._cache_misses
        hit_rate = (self._cache_hits / total * 100) if total > 0 else 0.0
        return {
            "cache_hits": self._cache_hits,
            "cache_misses": self._cache_misses,
            "total_requests": total,
            "hit_rate_percent": round(hit_rate, 2)
        }

    def reset_cache_metrics(self) -> None:
        """Reset cache metrics counters."""
        self._cache_hits = 0
        self._cache_misses = 0
        logger.info("Trending cache metrics reset")

    async def _get_redis_client(self) -> Optional[aioredis.Redis]:
        """Get or create async Redis client."""
        if not REDIS_AVAILABLE:
            return None

        if self._redis_client is None:
            try:
                import redis.exceptions as redis_exc

                self._redis_client = await aioredis.from_url(
                    settings.redis_url,
                    decode_responses=True
                )
                await self._redis_client.ping()
                logger.info("Connected to Redis for trending cache")
            except (redis_exc.RedisError, OSError) as e:
                logger.warning(
                    f"Failed to connect to Redis: {e}",
                    extra={"error_type": type(e).__name__},
                )
                self._redis_client = None

        return self._redis_client

    async def get_trending_books(
        self,
        db: AsyncSession,
        limit: int = 20,
        genre: Optional[str] = None,
        period: str = "7d",
        use_cache: bool = True
    ) -> List[dict]:
        """
        Get trending books with optional filtering.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating the cache simultaneously (thundering herd problem).

        Args:
            db: Database session
            limit: Number of results to return
            genre: Optional genre filter
            period: Time period for trending (7d, 30d, 90d)
            use_cache: Whether to use cache (default True)

        Returns:
            List of trending book dictionaries with score and metadata
        """
        if use_cache:
            cached = await self._get_from_cache(genre, period, limit)
            if cached is not None:
                logger.debug(f"Returning cached trending results for genre={genre}, period={period}")
                return cached

        # Stampede protection: use distributed lock when populating cache
        redis_client = await self._get_redis_client()
        # Build cache key: genre:period:limit format
        genre_part = genre or "all"
        cache_key = f"{TRENDING_CACHE_KEY_PREFIX}:{genre_part}:{period}:{limit}"
        lock_key = f"{cache_key}:lock"
        lock_acquired = False

        if redis_client and use_cache:
            try:
                lock_acquired = await redis_client.set(
                    lock_key, "1", nx=True, ex=self._lock_timeout
                )

                if not lock_acquired:
                    logger.debug(f"Lock not acquired for trending {genre}/{period}, waiting for cache population")
                    for _ in range(self._lock_max_retries):
                        await asyncio.sleep(self._lock_retry_delay)
                        cached = await self._get_from_cache(genre, period, limit)
                        if cached is not None:
                            return cached

                    logger.warning(f"Cache still empty after waiting for trending {genre}/{period}, calculating")
            except (redis_exc.RedisError, OSError, json.JSONDecodeError) as e:
                logger.warning(
                    f"Failed to acquire lock for trending: {e}",
                    extra={"error_type": type(e).__name__, "genre": genre, "period": period},
                )

        try:
            logger.info(f"Calculating trending scores for genre={genre}, period={period}, limit={limit}")
            trending_books = await self._calculate_trending(db, limit, genre, period)

            if use_cache:
                await self._save_to_cache(trending_books, genre, period, limit)

            return trending_books
        finally:
            if lock_acquired and redis_client:
                try:
                    await redis_client.delete(lock_key)
                except (redis_exc.RedisError, OSError) as e:
                    logger.warning(
                        f"Failed to release lock for trending: {e}",
                        extra={"error_type": type(e).__name__},
                    )

    async def _calculate_trending(
        self,
        db: AsyncSession,
        limit: int,
        genre: Optional[str],
        period: str
    ) -> List[dict]:
        """
        Calculate trending scores from scratch.

        This performs complex queries to count recent borrows and combine with ratings.
        """
        now = datetime.now(timezone.utc)

        if period == "90d":
            days_7 = now - timedelta(days=7)
            days_30 = now - timedelta(days=30)
        elif period == "30d":
            days_7 = now - timedelta(days=7)
            days_30 = now - timedelta(days=30)
        else:  # 7d default
            days_7 = now - timedelta(days=7)
            days_30 = now - timedelta(days=30)

        base_query = (
            select(IndieEbook)
            .where(
                and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
        )

        if genre:
            base_query = base_query.where(IndieEbook.genre == genre)

        result = await db.execute(base_query)
        ebooks = result.scalars().all()

        trending_data = []

        for ebook in ebooks:
            borrows_7d_query = (
                select(func.count(IndieEbookBorrow.id))
                .where(
                    and_(
                        IndieEbookBorrow.ebook_id == ebook.id,
                        IndieEbookBorrow.borrowed_at >= days_7
                    )
                )
            )
            borrows_7d_result = await db.execute(borrows_7d_query)
            borrows_7d = borrows_7d_result.scalar() or 0

            borrows_30d_query = (
                select(func.count(IndieEbookBorrow.id))
                .where(
                    and_(
                        IndieEbookBorrow.ebook_id == ebook.id,
                        IndieEbookBorrow.borrowed_at >= days_30
                    )
                )
            )
            borrows_30d_result = await db.execute(borrows_30d_query)
            borrows_30d = borrows_30d_result.scalar() or 0

            rating_component = (ebook.average_rating or 0) * 2
            trending_score = (borrows_7d * 3) + (borrows_30d * 1) + rating_component

            if trending_score > 0:
                trending_data.append({
                    "ebook_id": ebook.id,
                    "title": ebook.title,
                    "author_id": ebook.author_id,
                    "genre": ebook.genre,
                    "cover_url": ebook.cover_url,
                    "average_rating": ebook.average_rating,
                    "total_borrows": ebook.total_borrows,
                    "available_copies": ebook.available_copies,
                    "trending_score": round(trending_score, 2),
                    "borrows_7d": borrows_7d,
                    "borrows_30d": borrows_30d,
                    "calculated_at": now.isoformat()
                })

        trending_data.sort(key=lambda x: x["trending_score"], reverse=True)
        return trending_data[:limit]

    async def update_ebook_trending_score(
        self,
        db: AsyncSession,
        ebook_id: int
    ) -> Optional[float]:
        """
        Update the cached trending score for a specific ebook.

        This can be called when an ebook is borrowed or returned to keep
        the cached score fresh without recalculating all books.

        Args:
            db: Database session
            ebook_id: ID of the ebook to update

        Returns:
            The calculated trending score or None if ebook not found
        """
        result = await db.execute(
            select(IndieEbook).where(IndieEbook.id == ebook_id)
        )
        ebook = result.scalar_one_or_none()

        if not ebook:
            return None

        now = datetime.now(timezone.utc)
        days_7 = now - timedelta(days=7)
        days_30 = now - timedelta(days=30)

        borrows_7d_query = (
            select(func.count(IndieEbookBorrow.id))
            .where(
                and_(
                    IndieEbookBorrow.ebook_id == ebook.id,
                    IndieEbookBorrow.borrowed_at >= days_7
                )
            )
        )
        borrows_7d_result = await db.execute(borrows_7d_query)
        borrows_7d = borrows_7d_result.scalar() or 0

        borrows_30d_query = (
            select(func.count(IndieEbookBorrow.id))
            .where(
                and_(
                    IndieEbookBorrow.ebook_id == ebook.id,
                    IndieEbookBorrow.borrowed_at >= days_30
                )
            )
        )
        borrows_30d_result = await db.execute(borrows_30d_query)
        borrows_30d = borrows_30d_result.scalar() or 0

        rating_component = (ebook.average_rating or 0) * 2
        trending_score = (borrows_7d * 3) + (borrows_30d * 1) + rating_component

        ebook.trending_score = trending_score
        ebook.trending_score_updated_at = now

        await db.commit()

        logger.debug(f"Updated trending score for ebook {ebook_id}: {trending_score}")

        return trending_score

    async def bulk_update_trending_scores(
        self,
        db: AsyncSession,
        batch_size: int = 100
    ) -> int:
        """
        Background job to update trending scores for all active ebooks.

        This should be run periodically (e.g., hourly or daily) to keep
        the trending_score field in the database up to date.

        Args:
            db: Database session
            batch_size: Number of ebooks to process at once

        Returns:
            Number of ebooks updated
        """
        logger.info("Starting bulk trending score update")

        query = (
            select(IndieEbook)
            .where(
                and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
        )

        result = await db.execute(query)
        ebooks = result.scalars().all()

        updated_count = 0

        for ebook in ebooks:
            await self.update_ebook_trending_score(db, ebook.id)
            updated_count += 1

        await self._invalidate_all_caches()

        logger.info(f"Bulk trending update complete: {updated_count} ebooks updated")

        return updated_count

    async def _get_from_cache(
        self,
        genre: Optional[str],
        period: str,
        limit: int
    ) -> Optional[List[dict]]:
        """Get trending results from Redis cache."""
        redis_client = await self._get_redis_client()
        if not redis_client:
            # Track miss when Redis is not available
            self._cache_misses += 1
            logger.debug(f"Cache MISS (Redis unavailable) for trending genre={genre}, period={period}")
            return None

        try:
            # Build cache key: genre:period:limit format
            genre_part = genre or "all"
            cache_key = f"{TRENDING_CACHE_KEY_PREFIX}:{genre_part}:{period}:{limit}"
            cached_data = await redis_client.get(cache_key)

            if cached_data:
                # Track cache hit
                self._cache_hits += 1
                logger.debug(f"Cache HIT for trending genre={genre}, period={period}")
                try:
                    return json.loads(cached_data)
                except json.JSONDecodeError as e:
                    logger.warning(f"Corrupt cache data for trending, ignoring: {e}")
                    return None

            # Track cache miss
            self._cache_misses += 1
            logger.debug(f"Cache MISS for trending genre={genre}, period={period}")
            return None
        except (redis_exc.RedisError, json.JSONDecodeError, OSError) as e:
            logger.warning(
                f"Failed to get from cache: {e}",
                extra={"error_type": type(e).__name__, "genre": genre, "period": period},
            )
            self._cache_misses += 1
            return None

    async def _save_to_cache(
        self,
        data: List[dict],
        genre: Optional[str],
        period: str,
        limit: int
    ):
        """Save trending results to Redis cache."""
        redis_client = await self._get_redis_client()
        if not redis_client:
            return

        try:
            # Build cache key: genre:period:limit format
            genre_part = genre or "all"
            cache_key = f"{TRENDING_CACHE_KEY_PREFIX}:{genre_part}:{period}:{limit}"
            await redis_client.setex(
                cache_key,
                TRENDING_CACHE_TTL,
                json.dumps(data)
            )
            logger.debug(f"Saved trending results to cache: {cache_key}")
        except (redis_exc.RedisError, TypeError, ValueError, OSError) as e:
            logger.warning(
                f"Failed to save to cache: {e}",
                extra={"error_type": type(e).__name__},
            )

    async def _invalidate_all_caches(self):
        """Invalidate all trending caches."""
        redis_client = await self._get_redis_client()
        if not redis_client:
            return

        try:
            # Delete all keys matching our prefix
            pattern = f"{TRENDING_CACHE_KEY_PREFIX}:*"
            cursor = 0

            while True:
                cursor, keys = await redis_client.scan(
                    cursor=cursor,
                    match=pattern,
                    count=100
                )

                if keys:
                    await redis_client.delete(*keys)

                if cursor == 0:
                    break

            logger.info("Invalidated all trending caches")
        except (redis_exc.RedisError, OSError) as e:
            logger.warning(
                f"Failed to invalidate caches: {e}",
                extra={"error_type": type(e).__name__},
            )


# Singleton instance
_trending_service: Optional[TrendingService] = None


def get_trending_service() -> TrendingService:
    """Get the singleton trending service instance."""
    global _trending_service
    if _trending_service is None:
        _trending_service = TrendingService()
    return _trending_service
