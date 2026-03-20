"""
Recommendation Service for Indie Ebooks

Implements collaborative filtering ("readers also borrowed") recommendations
with genre-based fallback for new books.

Algorithm:
1. Find users who borrowed the target ebook
2. Find other ebooks those users borrowed
3. Score by: (borrow_count × 2) + (avg_rating × 1)
4. Return top N recommendations

Caching:
- Uses Redis for production with 1-hour TTL
- Cache key format: indie:recommendations:{ebook_id}:{limit}
- Falls back to in-memory cache if Redis unavailable
"""
import asyncio
import json
import logging
from collections import OrderedDict
from typing import Optional
from datetime import datetime, timezone, timedelta

from sqlalchemy import select, func, and_, or_, distinct
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.indie_author import (
    IndieEbook, IndieEbookBorrow, IndieAuthor,
    EbookSubmissionStatus, BorrowStatus
)
from ..core.cache import DEFAULT_LOCK_TIMEOUT, DEFAULT_LOCK_RETRY_DELAY, DEFAULT_LOCK_MAX_RETRIES
from ..core.cache_strategies import CacheTTL
from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Try to import Redis
try:
    import redis.asyncio as aioredis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    logger.warning("Redis not available - recommendation cache will use in-memory fallback")

# Cache configuration
RECOMMENDATION_CACHE_KEY_PREFIX = "indie:recommendations"
PERSONALIZED_CACHE_KEY_PREFIX = "indie:recommendations:user"
RECOMMENDATION_CACHE_TTL = 3600  # 1 hour in seconds


class RecommendationResult:
    """Single recommendation result"""
    def __init__(
        self,
        ebook_id: int,
        title: str,
        author_id: int,
        author_pen_name: str,
        score: float,
        borrow_count: int,
        avg_rating: Optional[float],
        genre: Optional[str],
        cover_url: Optional[str],
        available_copies: int,
        total_copies: int,
        content_rating: str
    ):
        self.ebook_id = ebook_id
        self.title = title
        self.author_id = author_id
        self.author_pen_name = author_pen_name
        self.score = score
        self.borrow_count = borrow_count
        self.avg_rating = avg_rating
        self.genre = genre
        self.cover_url = cover_url
        self.available_copies = available_copies
        self.total_copies = total_copies
        self.content_rating = content_rating


class RecommendationService:
    """Service for generating ebook recommendations with Redis caching"""

    def __init__(self):
        # Redis client for caching
        self._redis_client: Optional[aioredis.Redis] = None
        # In-memory fallback cache
        self._cache: "OrderedDict[str, tuple[tuple[list[RecommendationResult], str], datetime]]" = OrderedDict()
        self._cache_ttl = CacheTTL.LONG  # 1 hour
        self._cache_max_entries = 1000
        # Cache metrics
        self._cache_hits = 0
        self._cache_misses = 0
        # Lock timeout for thundering herd protection
        self._lock_timeout = DEFAULT_LOCK_TIMEOUT
        self._lock_retry_delay = DEFAULT_LOCK_RETRY_DELAY
        self._lock_max_retries = DEFAULT_LOCK_MAX_RETRIES

    async def _get_redis_client(self) -> Optional[aioredis.Redis]:
        """Get or create async Redis client."""
        if not REDIS_AVAILABLE:
            return None

        if self._redis_client is None:
            try:
                self._redis_client = await aioredis.from_url(
                    settings.redis_url,
                    decode_responses=True
                )
                await self._redis_client.ping()
                logger.info("Connected to Redis for recommendation cache")
            except Exception as e:
                logger.warning(f"Failed to connect to Redis: {e}")
                self._redis_client = None

        return self._redis_client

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
        logger.info("Recommendation cache metrics reset")

    async def get_recommendations_for_ebook(
        self,
        ebook_id: int,
        db: AsyncSession,
        limit: int = 5,
        use_cache: bool = True
    ) -> tuple[list[RecommendationResult], str]:
        """
        Get recommendations for a specific ebook.

        Returns: (recommendations_list, recommendation_type)
        recommendation_type: "collaborative", "genre_fallback", or "hybrid"

        Uses thundering herd protection via distributed locks to prevent
        multiple concurrent requests from recalculating the same data.
        """
        # Check cache first (Redis or in-memory)
        if use_cache:
            cached = await self._get_from_cache(ebook_id, limit)
            if cached is not None:
                return cached

        # Thundering herd protection: use distributed lock when populating cache
        redis_client = await self._get_redis_client()
        cache_key = f"{RECOMMENDATION_CACHE_KEY_PREFIX}:{ebook_id}:{limit}"
        lock_key = f"{cache_key}:lock"
        lock_acquired = False

        if redis_client and use_cache:
            try:
                # Try to acquire a distributed lock
                lock_acquired = await redis_client.set(
                    lock_key, "1", nx=True, ex=self._lock_timeout
                )

                if not lock_acquired:
                    # Another process is calculating; wait and retry from cache
                    logger.debug(f"Lock not acquired for ebook {ebook_id}, waiting for cache population")
                    for _ in range(self._lock_max_retries):
                        await asyncio.sleep(self._lock_retry_delay)
                        cached = await self._get_from_cache(ebook_id, limit)
                        if cached is not None:
                            return cached
                    # If still no cache after retries, proceed to calculate anyway
                    logger.warning(f"Cache still empty after waiting for ebook {ebook_id}, calculating")
            except Exception as e:
                logger.warning(f"Failed to acquire lock: {e}")

        try:
            # Get the target ebook
            result = await db.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(
                    IndieEbook.id == ebook_id,
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
                )
            )
            target_ebook = result.scalar_one_or_none()

            if not target_ebook:
                logger.warning(f"Ebook {ebook_id} not found or not approved")
                return [], "none"

            # Try collaborative filtering first
            recommendations = await self._get_collaborative_recommendations(
                target_ebook, db, limit
            )

            recommendation_type = "collaborative"

            # Fallback to genre-based if insufficient collaborative recommendations
            if len(recommendations) < limit:
                logger.info(
                    f"Collaborative filtering returned {len(recommendations)} recommendations "
                    f"for ebook {ebook_id}, using genre fallback"
                )
                genre_recs = await self._get_genre_based_recommendations(
                    target_ebook, db, limit - len(recommendations)
                )
                recommendations.extend(genre_recs)
                recommendation_type = "genre_fallback" if len(recommendations) == len(genre_recs) else "hybrid"

            # Cache results
            if use_cache:
                await self._save_to_cache(ebook_id, limit, recommendations, recommendation_type)

            return recommendations, recommendation_type
        finally:
            # Release the lock if we acquired it
            if lock_acquired and redis_client:
                try:
                    await redis_client.delete(lock_key)
                except Exception as e:
                    logger.warning(f"Failed to release lock: {e}")

    async def _get_collaborative_recommendations(
        self,
        target_ebook: IndieEbook,
        db: AsyncSession,
        limit: int
    ) -> list[RecommendationResult]:
        """
        Get collaborative filtering recommendations.

        Algorithm:
        1. Find users who borrowed the target ebook
        2. Find other ebooks those users borrowed
        3. Score: (borrow_count × 2) + (avg_rating × 1)
        4. Exclude the original ebook
        5. Return top N
        """
        # Step 1: Find users who borrowed this ebook
        users_who_borrowed_query = (
            select(distinct(IndieEbookBorrow.user_id))
            .where(IndieEbookBorrow.ebook_id == target_ebook.id)
        )

        # Step 2 & 3: Find other ebooks borrowed by these users and aggregate
        # Using a subquery for better performance
        collaborative_query = (
            select(
                IndieEbook.id.label('ebook_id'),
                IndieEbook.title,
                IndieEbook.author_id,
                IndieEbook.genre,
                IndieEbook.cover_url,
                IndieEbook.current_borrows,
                IndieEbook.total_copies,
                IndieEbook.content_rating,
                IndieEbook.average_rating,
                IndieAuthor.pen_name.label('author_pen_name'),
                func.count(IndieEbookBorrow.id).label('shared_borrow_count')
            )
            .select_from(IndieEbookBorrow)
            .join(IndieEbook, IndieEbookBorrow.ebook_id == IndieEbook.id)
            .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
            .where(
                and_(
                    IndieEbookBorrow.user_id.in_(users_who_borrowed_query),
                    IndieEbookBorrow.ebook_id != target_ebook.id,  # Exclude original
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
            .group_by(
                IndieEbook.id,
                IndieEbook.title,
                IndieEbook.author_id,
                IndieEbook.genre,
                IndieEbook.cover_url,
                IndieEbook.current_borrows,
                IndieEbook.total_copies,
                IndieEbook.content_rating,
                IndieEbook.average_rating,
                IndieAuthor.pen_name
            )
        )

        result = await db.execute(collaborative_query)
        candidate_books = result.all()

        # Calculate scores and build recommendation objects
        recommendations = []
        for book in candidate_books:
            # Score: (shared_borrow_count × 2) + (avg_rating × 1)
            borrow_score = book.shared_borrow_count * 2.0
            rating_score = (book.average_rating or 0) * 1.0
            total_score = borrow_score + rating_score

            available_copies = max(0, book.total_copies - book.current_borrows)

            rec = RecommendationResult(
                ebook_id=book.ebook_id,
                title=book.title,
                author_id=book.author_id,
                author_pen_name=book.author_pen_name,
                score=total_score,
                borrow_count=book.shared_borrow_count,
                avg_rating=book.average_rating,
                genre=book.genre,
                cover_url=book.cover_url,
                available_copies=available_copies,
                total_copies=book.total_copies,
                content_rating=book.content_rating
            )
            recommendations.append(rec)

        # Sort by score descending
        recommendations.sort(key=lambda x: x.score, reverse=True)

        # Return top N
        return recommendations[:limit]

    async def _get_genre_based_recommendations(
        self,
        target_ebook: IndieEbook,
        db: AsyncSession,
        limit: int
    ) -> list[RecommendationResult]:
        """
        Get genre-based fallback recommendations.

        Used when collaborative filtering has insufficient data.
        Recommends popular books from the same genre.
        """
        if not target_ebook.genre:
            # If no genre, return most popular books overall
            genre_filter = True
        else:
            genre_filter = IndieEbook.genre == target_ebook.genre

        # Find popular books in the same genre
        genre_query = (
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                and_(
                    IndieEbook.id != target_ebook.id,  # Exclude original
                    genre_filter,
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
            .order_by(
                # Prioritize by total borrows and average rating
                (IndieEbook.total_borrows * 2 +
                 func.coalesce(IndieEbook.average_rating, 0)).desc()
            )
            .limit(limit)
        )

        result = await db.execute(genre_query)
        genre_books = result.scalars().all()

        # Build recommendation objects
        recommendations = []
        for book in genre_books:
            # Score: (total_borrows × 2) + (avg_rating × 1)
            borrow_score = book.total_borrows * 2.0
            rating_score = (book.average_rating or 0) * 1.0
            total_score = borrow_score + rating_score

            available_copies = max(0, book.total_copies - book.current_borrows)

            rec = RecommendationResult(
                ebook_id=book.id,
                title=book.title,
                author_id=book.author_id,
                author_pen_name=book.author.pen_name,
                score=total_score,
                borrow_count=book.total_borrows,  # Using total borrows for genre-based
                avg_rating=book.average_rating,
                genre=book.genre,
                cover_url=book.cover_url,
                available_copies=available_copies,
                total_copies=book.total_copies,
                content_rating=book.content_rating
            )
            recommendations.append(rec)

        return recommendations

    async def get_personalized_recommendations(
        self,
        user_id: int,
        db: AsyncSession,
        limit: int = 10,
        exclude_borrowed: bool = True
    ) -> list[RecommendationResult]:
        """
        Get personalized recommendations for a user based on their borrow history.

        Algorithm:
        1. Find all ebooks the user has borrowed
        2. For each borrowed ebook, find similar books (collaborative filtering)
        3. Aggregate and score all candidate books
        4. Filter out already borrowed books (optional)
        5. Return top N
        """
        # Step 1: Find user's borrow history
        user_borrows_query = (
            select(IndieEbookBorrow.ebook_id, IndieEbookBorrow.rating)
            .where(IndieEbookBorrow.user_id == user_id)
            .distinct()
        )

        result = await db.execute(user_borrows_query)
        user_borrowed_books = result.all()

        if not user_borrowed_books:
            # User has no history, return popular books
            return await self._get_popular_recommendations(db, limit)

        borrowed_ebook_ids = [book.ebook_id for book in user_borrowed_books]

        # Step 2: Find users with similar tastes (users who borrowed same books)
        similar_users_query = (
            select(distinct(IndieEbookBorrow.user_id))
            .where(
                and_(
                    IndieEbookBorrow.ebook_id.in_(borrowed_ebook_ids),
                    IndieEbookBorrow.user_id != user_id
                )
            )
        )

        # Step 3: Find books borrowed by similar users
        recommendations_query = (
            select(
                IndieEbook.id.label('ebook_id'),
                IndieEbook.title,
                IndieEbook.author_id,
                IndieEbook.genre,
                IndieEbook.cover_url,
                IndieEbook.current_borrows,
                IndieEbook.total_copies,
                IndieEbook.content_rating,
                IndieEbook.average_rating,
                IndieAuthor.pen_name.label('author_pen_name'),
                func.count(IndieEbookBorrow.id).label('recommendation_strength')
            )
            .select_from(IndieEbookBorrow)
            .join(IndieEbook, IndieEbookBorrow.ebook_id == IndieEbook.id)
            .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
            .where(
                and_(
                    IndieEbookBorrow.user_id.in_(similar_users_query),
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
            .group_by(
                IndieEbook.id,
                IndieEbook.title,
                IndieEbook.author_id,
                IndieEbook.genre,
                IndieEbook.cover_url,
                IndieEbook.current_borrows,
                IndieEbook.total_copies,
                IndieEbook.content_rating,
                IndieEbook.average_rating,
                IndieAuthor.pen_name
            )
        )

        # Optionally exclude already borrowed books
        if exclude_borrowed:
            recommendations_query = recommendations_query.where(
                IndieEbook.id.not_in(borrowed_ebook_ids)
            )

        result = await db.execute(recommendations_query)
        candidate_books = result.all()

        # Build and score recommendations
        recommendations = []
        for book in candidate_books:
            # Score: (recommendation_strength × 2) + (avg_rating × 1)
            strength_score = book.recommendation_strength * 2.0
            rating_score = (book.average_rating or 0) * 1.0
            total_score = strength_score + rating_score

            available_copies = max(0, book.total_copies - book.current_borrows)

            rec = RecommendationResult(
                ebook_id=book.ebook_id,
                title=book.title,
                author_id=book.author_id,
                author_pen_name=book.author_pen_name,
                score=total_score,
                borrow_count=book.recommendation_strength,
                avg_rating=book.average_rating,
                genre=book.genre,
                cover_url=book.cover_url,
                available_copies=available_copies,
                total_copies=book.total_copies,
                content_rating=book.content_rating
            )
            recommendations.append(rec)

        # Sort by score
        recommendations.sort(key=lambda x: x.score, reverse=True)

        return recommendations[:limit]

    async def _get_popular_recommendations(
        self,
        db: AsyncSession,
        limit: int
    ) -> list[RecommendationResult]:
        """
        Get most popular ebooks overall.
        Used as fallback when no personalized data is available.
        """
        popular_query = (
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True
                )
            )
            .order_by(
                (IndieEbook.total_borrows * 2 +
                 func.coalesce(IndieEbook.average_rating, 0)).desc()
            )
            .limit(limit)
        )

        result = await db.execute(popular_query)
        popular_books = result.scalars().all()

        recommendations = []
        for book in popular_books:
            borrow_score = book.total_borrows * 2.0
            rating_score = (book.average_rating or 0) * 1.0
            total_score = borrow_score + rating_score

            available_copies = max(0, book.total_copies - book.current_borrows)

            rec = RecommendationResult(
                ebook_id=book.id,
                title=book.title,
                author_id=book.author_id,
                author_pen_name=book.author.pen_name,
                score=total_score,
                borrow_count=book.total_borrows,
                avg_rating=book.average_rating,
                genre=book.genre,
                cover_url=book.cover_url,
                available_copies=available_copies,
                total_copies=book.total_copies,
                content_rating=book.content_rating
            )
            recommendations.append(rec)

        return recommendations

    async def _get_from_cache(
        self,
        ebook_id: int,
        limit: int
    ) -> Optional[tuple[list[RecommendationResult], str]]:
        """Get recommendations from Redis cache or in-memory fallback."""
        redis_client = await self._get_redis_client()

        if redis_client:
            # Try Redis first
            try:
                cache_key = f"{RECOMMENDATION_CACHE_KEY_PREFIX}:{ebook_id}:{limit}"
                cached_data = await redis_client.get(cache_key)

                if cached_data:
                    try:
                        data = json.loads(cached_data)
                    except json.JSONDecodeError as e:
                        logger.warning(f"Corrupt cache data for recommendations, ignoring: {e}")
                        return None
                    # Reconstruct RecommendationResult objects
                    recommendations = [
                        RecommendationResult(
                            ebook_id=rec["ebook_id"],
                            title=rec["title"],
                            author_id=rec["author_id"],
                            author_pen_name=rec["author_pen_name"],
                            score=rec["score"],
                            borrow_count=rec["borrow_count"],
                            avg_rating=rec["avg_rating"],
                            genre=rec["genre"],
                            cover_url=rec["cover_url"],
                            available_copies=rec["available_copies"],
                            total_copies=rec["total_copies"],
                            content_rating=rec["content_rating"]
                        )
                        for rec in data["recommendations"]
                    ]
                    # Track cache hit
                    self._cache_hits += 1
                    logger.debug(f"Cache HIT (Redis) for ebook {ebook_id} recommendations")
                    return recommendations, data["recommendation_type"]
            except Exception as e:
                logger.warning(f"Failed to get from Redis cache: {e}")

        # Fallback to in-memory cache (#6: track when Redis is unavailable)
        try:
            from ..core.metrics import increment, set_gauge
            set_gauge("recommendation_cache_backend", 0, {"type": "memory"})
            increment("recommendation_cache_fallback_total")
            set_gauge("recommendation_cache_size", len(self._cache))
        except Exception:
            logger.debug("Failed to emit recommendation cache fallback metrics")
            pass
        cache_key = f"ebook_rec_{ebook_id}_{limit}"
        if cache_key in self._cache:
            cached_data, cached_time = self._cache[cache_key]
            if (datetime.now(timezone.utc) - cached_time).total_seconds() < self._cache_ttl:
                self._cache.move_to_end(cache_key)
                # Track cache hit (in-memory)
                self._cache_hits += 1
                logger.debug(f"Cache HIT (in-memory) for ebook {ebook_id} recommendations")
                return cached_data
            del self._cache[cache_key]

        # Track cache miss
        self._cache_misses += 1
        logger.debug(f"Cache MISS for ebook {ebook_id} recommendations")
        return None

    async def _save_to_cache(
        self,
        ebook_id: int,
        limit: int,
        recommendations: list[RecommendationResult],
        recommendation_type: str
    ):
        """Save recommendations to Redis cache and in-memory fallback."""
        # Convert RecommendationResult objects to dict for JSON serialization
        recs_data = [
            {
                "ebook_id": rec.ebook_id,
                "title": rec.title,
                "author_id": rec.author_id,
                "author_pen_name": rec.author_pen_name,
                "score": rec.score,
                "borrow_count": rec.borrow_count,
                "avg_rating": rec.avg_rating,
                "genre": rec.genre,
                "cover_url": rec.cover_url,
                "available_copies": rec.available_copies,
                "total_copies": rec.total_copies,
                "content_rating": rec.content_rating
            }
            for rec in recommendations
        ]

        cache_data = {
            "recommendations": recs_data,
            "recommendation_type": recommendation_type
        }

        redis_client = await self._get_redis_client()

        if redis_client:
            # Save to Redis
            try:
                cache_key = f"{RECOMMENDATION_CACHE_KEY_PREFIX}:{ebook_id}:{limit}"
                await redis_client.setex(
                    cache_key,
                    RECOMMENDATION_CACHE_TTL,
                    json.dumps(cache_data)
                )
                logger.debug(f"Saved recommendations to Redis: {cache_key}")
            except Exception as e:
                logger.warning(f"Failed to save to Redis cache: {e}")

        # Also save to in-memory cache as fallback
        cache_key = f"ebook_rec_{ebook_id}_{limit}"
        self._cache[cache_key] = (
            (recommendations, recommendation_type),
            datetime.now(timezone.utc)
        )
        self._cache.move_to_end(cache_key)
        self._prune_in_memory_cache()

    def _prune_in_memory_cache(self) -> None:
        """Remove expired entries and enforce a max size for in-memory cache."""
        now = datetime.now(timezone.utc)
        expired_keys = [
            key
            for key, (_, cached_time) in self._cache.items()
            if (now - cached_time).total_seconds() >= self._cache_ttl
        ]
        for key in expired_keys:
            del self._cache[key]

        while len(self._cache) > self._cache_max_entries:
            self._cache.popitem(last=False)

    async def clear_cache(self, ebook_id: Optional[int] = None):
        """Clear recommendation cache for a specific ebook or all ebooks."""
        redis_client = await self._get_redis_client()

        if redis_client:
            try:
                if ebook_id:
                    # Delete all cache entries for this ebook
                    pattern = f"{RECOMMENDATION_CACHE_KEY_PREFIX}:{ebook_id}:*"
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
                    logger.debug(f"Cleared Redis cache for ebook {ebook_id}")
                else:
                    # Clear all recommendation caches
                    pattern = f"{RECOMMENDATION_CACHE_KEY_PREFIX}:*"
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
                    logger.info("Cleared all Redis recommendation caches")
            except Exception as e:
                logger.warning(f"Failed to clear Redis cache: {e}")

        # Also clear in-memory cache
        if ebook_id:
            keys_to_delete = [k for k in self._cache.keys() if f"ebook_rec_{ebook_id}_" in k]
            for key in keys_to_delete:
                del self._cache[key]
            logger.debug(f"Cleared in-memory cache for ebook {ebook_id}")
        else:
            self._cache.clear()
            logger.debug("Cleared all in-memory recommendation cache")


# Singleton instance
_recommendation_service = RecommendationService()


def get_recommendation_service() -> RecommendationService:
    """Get the recommendation service singleton."""
    return _recommendation_service
