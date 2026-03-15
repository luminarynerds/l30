"""
Redis caching utilities for dashboard metrics.
Handles cache key generation, TTL-based invalidation, and cache-aside pattern.
"""
import json
import logging
from typing import Any, Callable, Optional, TypeVar, List
import redis.asyncio as redis
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

# Redis connection (initialized at startup)
redis_client: Optional[redis.Redis] = None

T = TypeVar("T")

# Cache key namespace
CACHE_NAMESPACE = "dashboard"


def make_cache_key(key: str) -> str:
    """Generate namespaced cache key."""
    return f"{CACHE_NAMESPACE}:{key}"


async def init_redis(url: str = "redis://localhost:6379"):
    """Initialize Redis connection."""
    global redis_client
    try:
        redis_client = await redis.from_url(url, decode_responses=True)
        logger.info("Redis connection initialized")
    except Exception as e:
        logger.warning("Redis initialization failed: %s. Cache disabled.", e)
        redis_client = None


async def close_redis():
    """Close Redis connection."""
    global redis_client
    if redis_client:
        await redis_client.close()
        redis_client = None


async def get_cached_or_compute(
    cache_key: str,
    ttl: int,
    compute_fn: Callable[[], T],
) -> T:
    """Cache-aside pattern: try cache first, compute and cache if miss."""
    if not redis_client:
        # Redis unavailable, compute directly
        return await compute_fn()

    try:
        # Try to get from cache
        cached = await redis_client.get(cache_key)
        if cached:
            logger.debug("Cache hit: %s", cache_key)
            # Note: In production, would deserialize based on type
            return json.loads(cached)  # type: ignore

    except Exception as e:
        logger.warning("Cache get failed for %s: %s", cache_key, e)

    # Cache miss or error - compute
    try:
        result = await compute_fn()

        # Store in cache with TTL
        try:
            serialized = json.dumps(result, default=str)
            await redis_client.setex(cache_key, ttl, serialized)
            logger.debug("Cached: %s (TTL: %ss)", cache_key, ttl)
        except Exception as e:
            logger.warning("Cache set failed for %s: %s", cache_key, e)

        return result
    except Exception as e:
        logger.error("Compute function failed for %s: %s", cache_key, e)
        raise


async def invalidate_dashboard_cache(patterns: List[str]) -> None:
    """Invalidate cache entries matching patterns (supports wildcards)."""
    if not redis_client:
        return

    try:
        for pattern in patterns:
            full_pattern = make_cache_key(pattern)
            keys = await redis_client.keys(full_pattern)
            if keys:
                await redis_client.delete(*keys)
                logger.info("Invalidated cache pattern: %s (%s keys)", full_pattern, len(keys))
    except Exception as e:
        logger.warning("Cache invalidation failed: %s", e)


async def invalidate_on_checkout(checkout_id: int) -> None:
    """Invalidate relevant cache on checkout creation."""
    await invalidate_dashboard_cache([
        "metrics:complete",
        "circulation:*",
        "popular:*",
        "velocity:*",
        "health:*",
        "alerts:*",
    ])


async def invalidate_on_return(checkout_id: int) -> None:
    """Invalidate relevant cache on item return."""
    await invalidate_dashboard_cache([
        "metrics:complete",
        "circulation:*",
        "overdue:*",
        "popular:*",
        "velocity:*",
        "health:*",
    ])


async def invalidate_on_hold_event(hold_id: int) -> None:
    """Invalidate relevant cache on hold event."""
    await invalidate_dashboard_cache([
        "metrics:complete",
        "holds:*",
        "alerts:*",
        "popular:*",
    ])


async def invalidate_on_fine_event(fine_id: int) -> None:
    """Invalidate relevant cache on fine event."""
    await invalidate_dashboard_cache([
        "metrics:complete",
        "overdue:*",
        "alerts:*",
    ])


async def clear_all_dashboard_cache() -> None:
    """Clear all dashboard cache."""
    if not redis_client:
        return

    try:
        pattern = make_cache_key("*")
        keys = await redis_client.keys(pattern)
        if keys:
            await redis_client.delete(*keys)
            logger.info("Cleared all dashboard cache (%s keys)", len(keys))
    except Exception as e:
        logger.warning("Failed to clear cache: %s", e)


async def get_cache_stats() -> dict:
    """Get cache statistics."""
    if not redis_client:
        return {"status": "unavailable"}

    try:
        pattern = make_cache_key("*")
        keys = await redis_client.keys(pattern)
        total_size = 0
        for key in keys:
            size = await redis_client.memory_usage(key)
            total_size += size or 0

        return {
            "status": "active",
            "total_keys": len(keys),
            "estimated_size_bytes": total_size,
        }
    except Exception as e:
        logger.warning("Failed to get cache stats: %s", e)
        return {"status": "error", "error": str(e)}
