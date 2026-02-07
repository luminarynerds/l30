"""Cache warming service for reducing cold-start latency.

This service pre-populates critical caches on application startup
and periodically refreshes them to ensure optimal performance.

Key caches warmed:
1. Redis connection - establishes connection pool
2. Database connection pool - pre-warms connections
3. Popular catalog items - frequently accessed items
4. System settings - configuration that rarely changes
5. Recommendation hot data - popular ebook recommendations

Usage:
    from app.services.cache_warming_service import warm_caches, get_cache_status

    # On startup
    await warm_caches()

    # Check status
    status = await get_cache_status()
"""

import asyncio
import logging
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.database import AsyncSessionLocal, engine

logger = logging.getLogger(__name__)
settings = get_settings()


@dataclass
class CacheWarmingResult:
    """Result of a cache warming operation."""
    cache_name: str
    success: bool
    items_cached: int = 0
    duration_ms: float = 0.0
    error: Optional[str] = None


@dataclass
class CacheWarmingStatus:
    """Overall cache warming status."""
    warmed_at: Optional[datetime] = None
    is_warm: bool = False
    results: List[CacheWarmingResult] = field(default_factory=list)
    total_duration_ms: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "warmed_at": self.warmed_at.isoformat() if self.warmed_at else None,
            "is_warm": self.is_warm,
            "total_duration_ms": round(self.total_duration_ms, 2),
            "caches": [
                {
                    "name": r.cache_name,
                    "success": r.success,
                    "items_cached": r.items_cached,
                    "duration_ms": round(r.duration_ms, 2),
                    "error": r.error,
                }
                for r in self.results
            ],
        }


# Global status tracking
_warming_status = CacheWarmingStatus()


async def _warm_redis_connection() -> CacheWarmingResult:
    """Establish Redis connection to avoid cold-start latency on first request."""
    start = time.perf_counter()
    try:
        from ..core.cache import get_redis

        client = await get_redis()
        # Verify connection is working
        await client.ping()

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Redis connection warmed in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="redis_connection",
            success=True,
            items_cached=1,
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Redis warming failed: {e}")
        return CacheWarmingResult(
            cache_name="redis_connection",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_database_pool() -> CacheWarmingResult:
    """Pre-warm database connection pool by establishing initial connections."""
    start = time.perf_counter()
    try:
        if engine is None:
            return CacheWarmingResult(
                cache_name="database_pool",
                success=False,
                error="Engine not initialized",
            )

        # Execute a simple query to establish connections
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))

        # Get pool status
        pool = engine.pool
        pool_size = pool.size()

        duration = (time.perf_counter() - start) * 1000
        logger.info(
            f"Database pool warmed in {duration:.2f}ms "
            f"(size: {pool_size}, checked_in: {pool.checkedin()})"
        )
        return CacheWarmingResult(
            cache_name="database_pool",
            success=True,
            items_cached=pool_size,
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Database pool warming failed: {e}")
        return CacheWarmingResult(
            cache_name="database_pool",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_popular_catalog_items() -> CacheWarmingResult:
    """Cache frequently accessed catalog items."""
    start = time.perf_counter()
    try:
        from ..core.cache import set_cached
        from ..models.catalog import CatalogItem

        async with AsyncSessionLocal() as session:
            # Get top 50 most borrowed items (likely to be requested)
            stmt = (
                select(CatalogItem)
                .where(CatalogItem.total_checkouts > 0)
                .order_by(CatalogItem.total_checkouts.desc())
                .limit(50)
            )
            result = await session.execute(stmt)
            items = result.scalars().all()

            # Cache each item
            for item in items:
                cache_key = f"catalog:item:{item.id}"
                await set_cached(
                    cache_key,
                    {
                        "id": item.id,
                        "title": item.title,
                        "author": item.author,
                        "isbn": item.isbn,
                        "status": item.status.value if item.status else None,
                        "total_checkouts": item.total_checkouts,
                    },
                    ttl_seconds=3600,  # 1 hour
                )

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Cached {len(items)} popular catalog items in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="popular_catalog_items",
            success=True,
            items_cached=len(items),
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Catalog items warming failed: {e}")
        return CacheWarmingResult(
            cache_name="popular_catalog_items",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_system_settings() -> CacheWarmingResult:
    """Cache system settings that rarely change."""
    start = time.perf_counter()
    try:
        from ..core.cache import set_cached
        from ..models.multi_branch import SystemSettings

        async with AsyncSessionLocal() as session:
            # Get active system settings
            stmt = select(SystemSettings).where(SystemSettings.is_active == True)
            result = await session.execute(stmt)
            system_settings = result.scalars().all()

            # Cache settings
            for setting in system_settings:
                cache_key = f"system:settings:{setting.id}"
                await set_cached(
                    cache_key,
                    {
                        "id": setting.id,
                        "library_name": setting.library_name,
                        "checkout_period_days": setting.checkout_period_days,
                        "max_renewals": setting.max_renewals,
                        "hold_expiry_days": setting.hold_expiry_days,
                    },
                    ttl_seconds=7200,  # 2 hours - settings change rarely
                )

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Cached {len(system_settings)} system settings in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="system_settings",
            success=True,
            items_cached=len(system_settings),
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"System settings warming failed: {e}")
        return CacheWarmingResult(
            cache_name="system_settings",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_recommendation_service() -> CacheWarmingResult:
    """Pre-warm the recommendation service cache with popular ebooks."""
    start = time.perf_counter()
    try:
        from ..services.recommendation_service import get_recommendation_service
        from ..models.indie_author import IndieEbook, EbookSubmissionStatus

        service = get_recommendation_service()

        async with AsyncSessionLocal() as session:
            # Get top 10 most borrowed approved ebooks
            stmt = (
                select(IndieEbook.id)
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.approved,
                    IndieEbook.total_borrows > 0,
                )
                .order_by(IndieEbook.total_borrows.desc())
                .limit(10)
            )
            result = await session.execute(stmt)
            top_ebook_ids = [row[0] for row in result.all()]

            # Pre-warm recommendations for top ebooks using asyncio.gather
            # for parallel execution instead of sequential loop
            import asyncio

            async def _warm_single(eid: int) -> bool:
                try:
                    await service.get_recommendations_for_ebook(
                        ebook_id=eid,
                        db=session,
                        limit=5,
                        use_cache=True,
                    )
                    return True
                except Exception as inner_e:
                    logger.debug(f"Could not warm recommendations for ebook {eid}: {inner_e}")
                    return False

            results = await asyncio.gather(
                *[_warm_single(eid) for eid in top_ebook_ids],
                return_exceptions=True,
            )
            warmed_count = sum(1 for r in results if r is True)

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Warmed recommendations for {warmed_count} ebooks in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="recommendations",
            success=True,
            items_cached=warmed_count,
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Recommendation warming failed: {e}")
        return CacheWarmingResult(
            cache_name="recommendations",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_branding_config() -> CacheWarmingResult:
    """Pre-warm branding configuration cache."""
    start = time.perf_counter()
    try:
        from ..core.branding import get_branding

        # This triggers the lru_cache if not already cached
        branding = get_branding()

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Branding config warmed in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="branding_config",
            success=True,
            items_cached=1,
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Branding config warming failed: {e}")
        return CacheWarmingResult(
            cache_name="branding_config",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_popular_authors() -> CacheWarmingResult:
    """Cache frequently accessed authors and their popular works."""
    start = time.perf_counter()
    try:
        from ..core.cache import set_cached
        from ..models.catalog import CatalogItem

        async with AsyncSessionLocal() as session:
            # Get top 20 most frequently borrowed authors
            stmt = (
                select(CatalogItem.author, func.count(CatalogItem.id).label("count"))
                .where(CatalogItem.author.isnot(None))
                .group_by(CatalogItem.author)
                .order_by(func.count(CatalogItem.id).desc())
                .limit(20)
            )
            result = await session.execute(stmt)
            authors = result.all()

            # Cache author summary data
            for author, count in authors:
                if author:
                    cache_key = f"author:{author}"
                    await set_cached(
                        cache_key,
                        {
                            "name": author,
                            "item_count": count,
                        },
                        ttl_seconds=3600,  # 1 hour
                    )

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Cached {len(authors)} popular authors in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="popular_authors",
            success=True,
            items_cached=len(authors),
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Popular authors warming failed: {e}")
        return CacheWarmingResult(
            cache_name="popular_authors",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def _warm_catalog_search_suggestions() -> CacheWarmingResult:
    """Cache frequently searched terms and popular search results."""
    start = time.perf_counter()
    try:
        from ..core.cache import set_cached
        from ..models.catalog import CatalogItem

        async with AsyncSessionLocal() as session:
            # Get top 50 most borrowed items (common search results)
            stmt = (
                select(CatalogItem)
                .where(CatalogItem.total_checkouts > 0)
                .order_by(CatalogItem.total_checkouts.desc())
                .limit(50)
            )
            result = await session.execute(stmt)
            items = result.scalars().all()

            # Cache search suggestions for popular terms
            popular_terms = {}
            for item in items:
                if item.title:
                    term = item.title[:3].lower()  # First 3 chars as search prefix
                    if term not in popular_terms:
                        popular_terms[term] = []
                    if len(popular_terms[term]) < 5:
                        popular_terms[term].append({
                            "id": item.id,
                            "title": item.title,
                            "author": item.author,
                        })

            # Cache search suggestions
            for term, suggestions in popular_terms.items():
                cache_key = f"search:suggestions:{term}"
                await set_cached(
                    cache_key,
                    suggestions,
                    ttl_seconds=1800,  # 30 minutes
                )

        duration = (time.perf_counter() - start) * 1000
        logger.info(f"Cached {len(popular_terms)} search suggestion groups in {duration:.2f}ms")
        return CacheWarmingResult(
            cache_name="search_suggestions",
            success=True,
            items_cached=len(popular_terms),
            duration_ms=duration,
        )
    except Exception as e:
        duration = (time.perf_counter() - start) * 1000
        logger.warning(f"Search suggestions warming failed: {e}")
        return CacheWarmingResult(
            cache_name="search_suggestions",
            success=False,
            duration_ms=duration,
            error=str(e),
        )


async def warm_caches(
    include_recommendations: bool = True,
    include_catalog: bool = True,
) -> CacheWarmingStatus:
    """
    Warm all critical caches on application startup.

    This function should be called during application startup to reduce
    cold-start latency for the first requests.

    Args:
        include_recommendations: Whether to warm recommendation caches (can be slow)
        include_catalog: Whether to warm catalog item caches

    Returns:
        CacheWarmingStatus with details about each cache warmed
    """
    global _warming_status

    logger.info("Starting cache warming...")
    overall_start = time.perf_counter()
    results: List[CacheWarmingResult] = []

    # Core infrastructure - always warm these
    results.append(await _warm_redis_connection())
    results.append(await _warm_database_pool())

    # Configuration caches
    results.append(await _warm_system_settings())
    results.append(await _warm_branding_config())

    # Optional caches based on flags
    if include_catalog:
        results.append(await _warm_popular_catalog_items())
        results.append(await _warm_popular_authors())
        results.append(await _warm_catalog_search_suggestions())

    if include_recommendations:
        results.append(await _warm_recommendation_service())

    total_duration = (time.perf_counter() - overall_start) * 1000

    _warming_status = CacheWarmingStatus(
        warmed_at=datetime.now(timezone.utc),
        is_warm=all(r.success for r in results if r.cache_name in ["redis_connection", "database_pool"]),
        results=results,
        total_duration_ms=total_duration,
    )

    success_count = sum(1 for r in results if r.success)
    total_items = sum(r.items_cached for r in results)

    logger.info(
        f"Cache warming completed in {total_duration:.2f}ms. "
        f"Success: {success_count}/{len(results)} caches, "
        f"{total_items} items cached."
    )

    return _warming_status


async def get_cache_status() -> CacheWarmingStatus:
    """Get the current cache warming status."""
    return _warming_status


async def refresh_caches() -> CacheWarmingStatus:
    """
    Refresh all caches. Called periodically by scheduler.

    This is less aggressive than initial warming - it updates
    caches that might have gone stale.
    """
    logger.info("Refreshing caches...")
    return await warm_caches(
        include_recommendations=True,
        include_catalog=True,
    )


def is_cache_warm() -> bool:
    """Check if caches have been warmed successfully."""
    return _warming_status.is_warm
