"""Redis caching utilities for search and other operations."""
import json
import hashlib
import logging
import ssl
from typing import Optional, Any
from datetime import datetime

import redis.asyncio as redis

from .config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

redis_client: Optional[redis.Redis] = None

# Cache metrics tracking
_cache_hits: int = 0
_cache_misses: int = 0
_cache_hits_by_prefix: dict[str, int] = {}
_cache_misses_by_prefix: dict[str, int] = {}


def _get_redis_ssl_context() -> Optional[ssl.SSLContext]:
    """Create SSL context for Redis connection if SSL is enabled.

    Returns:
        ssl.SSLContext if SSL is enabled, None otherwise
    """
    if not settings.redis_ssl:
        return None

    context = ssl.create_default_context()

    # Configure certificate verification
    if settings.redis_ssl_cert_reqs == "required":
        context.check_hostname = True
        context.verify_mode = ssl.CERT_REQUIRED
    elif settings.redis_ssl_cert_reqs == "optional":
        context.check_hostname = False
        context.verify_mode = ssl.CERT_OPTIONAL
    else:
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE

    # Load CA certificates if specified
    if settings.redis_ssl_ca_certs:
        context.load_verify_locations(settings.redis_ssl_ca_certs)

    return context


async def get_redis() -> redis.Redis:
    """Get or create async Redis connection.

    Returns:
        redis.Redis: Async Redis client instance

    Note:
        When REDIS_SSL=true, connections are encrypted using TLS.
        Configure REDIS_SSL_CERT_REQS and REDIS_SSL_CA_CERTS for
        certificate verification settings.
    """
    global redis_client
    if redis_client is None:
        ssl_context = _get_redis_ssl_context()
        redis_client = redis.from_url(
            settings.redis_url,
            decode_responses=True,
            ssl=ssl_context,
        )
    return redis_client


def make_cache_key(prefix: str, **kwargs) -> str:
    """Generate a cache key from prefix and parameters.

    Args:
        prefix: Cache key prefix (e.g., "catalog:search")
        **kwargs: Parameters to include in the key hash

    Returns:
        str: Cache key in format "prefix:hash"
    """
    # Filter out None values to ensure consistent keys
    filtered_kwargs = {k: v for k, v in kwargs.items() if v is not None}
    param_str = json.dumps(filtered_kwargs, sort_keys=True)
    param_hash = hashlib.md5(param_str.encode()).hexdigest()[:12]
    return f"{prefix}:{param_hash}"


def _extract_prefix(key: str) -> str:
    """Extract the prefix from a cache key for metrics tracking.

    Args:
        key: Full cache key (e.g., "catalog:search:abc123")

    Returns:
        str: The prefix portion (e.g., "catalog:search" or "catalog")
    """
    parts = key.split(":")
    if len(parts) >= 2:
        # Return first two parts as the prefix (e.g., "catalog:search")
        return f"{parts[0]}:{parts[1]}"
    return parts[0]


def _record_cache_hit(key: str) -> None:
    """Record a cache hit for metrics."""
    global _cache_hits, _cache_hits_by_prefix
    _cache_hits += 1
    prefix = _extract_prefix(key)
    _cache_hits_by_prefix[prefix] = _cache_hits_by_prefix.get(prefix, 0) + 1


def _record_cache_miss(key: str) -> None:
    """Record a cache miss for metrics."""
    global _cache_misses, _cache_misses_by_prefix
    _cache_misses += 1
    prefix = _extract_prefix(key)
    _cache_misses_by_prefix[prefix] = _cache_misses_by_prefix.get(prefix, 0) + 1


def get_cache_metrics() -> dict:
    """Get cache hit/miss metrics for monitoring.

    Returns:
        dict: Cache metrics including hits, misses, hit rate, and breakdown by prefix
    """
    total = _cache_hits + _cache_misses
    hit_rate = (_cache_hits / total * 100) if total > 0 else 0.0

    # Build per-prefix metrics
    prefixes = set(_cache_hits_by_prefix.keys()) | set(_cache_misses_by_prefix.keys())
    by_prefix = {}
    for prefix in prefixes:
        hits = _cache_hits_by_prefix.get(prefix, 0)
        misses = _cache_misses_by_prefix.get(prefix, 0)
        prefix_total = hits + misses
        prefix_hit_rate = (hits / prefix_total * 100) if prefix_total > 0 else 0.0
        by_prefix[prefix] = {
            "hits": hits,
            "misses": misses,
            "total": prefix_total,
            "hit_rate_percent": round(prefix_hit_rate, 2)
        }

    return {
        "cache_hits": _cache_hits,
        "cache_misses": _cache_misses,
        "total_requests": total,
        "hit_rate_percent": round(hit_rate, 2),
        "ttl_seconds": 300,  # Default TTL
        "by_prefix": by_prefix
    }


def reset_cache_metrics() -> None:
    """Reset all cache metrics counters."""
    global _cache_hits, _cache_misses, _cache_hits_by_prefix, _cache_misses_by_prefix
    _cache_hits = 0
    _cache_misses = 0
    _cache_hits_by_prefix = {}
    _cache_misses_by_prefix = {}
    logger.info("Cache metrics reset")


def _json_serializer(obj: Any) -> Any:
    """Custom JSON serializer for objects not serializable by default json code."""
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Object of type {type(obj).__name__} is not JSON serializable")


async def get_cached(key: str) -> Optional[Any]:
    """Get value from cache.

    Args:
        key: Cache key to retrieve

    Returns:
        Cached value if found, None otherwise
    """
    try:
        client = await get_redis()
        value = await client.get(key)
        if value:
            _record_cache_hit(key)
            logger.debug(f"Cache HIT for key {key}")
            return json.loads(value)
        _record_cache_miss(key)
        logger.debug(f"Cache MISS for key {key}")
        return None
    except Exception as e:
        logger.warning(f"Cache get error for key {key}: {str(e)}")
        _record_cache_miss(key)
        return None


async def set_cached(key: str, value: Any, ttl_seconds: int = 300) -> None:
    """Set value in cache with TTL.

    Args:
        key: Cache key
        value: Value to cache (must be JSON serializable)
        ttl_seconds: Time-to-live in seconds (default: 300 = 5 minutes)
    """
    try:
        client = await get_redis()
        serialized = json.dumps(value, default=_json_serializer)
        await client.setex(key, ttl_seconds, serialized)
    except Exception as e:
        logger.warning(f"Cache set error for key {key}: {str(e)}")


async def invalidate_cache(pattern: str) -> int:
    """Invalidate cache keys matching pattern.

    Args:
        pattern: Redis key pattern (e.g., "catalog:search:*")

    Returns:
        Number of keys deleted
    """
    try:
        client = await get_redis()
        keys = []
        # Use SCAN to find keys matching pattern (safer than KEYS for large datasets)
        async for key in client.scan_iter(match=pattern, count=100):
            keys.append(key)

        if keys:
            deleted = await client.delete(*keys)
            logger.info(f"Invalidated {deleted} cache keys matching pattern: {pattern}")
            return deleted
        return 0
    except Exception as e:
        logger.warning(f"Cache invalidation error for pattern {pattern}: {str(e)}")
        return 0


async def invalidate_catalog_cache() -> int:
    """Invalidate all catalog-related cache entries.

    This should be called when catalog items are created, updated, or deleted.

    Returns:
        Number of keys deleted
    """
    return await invalidate_cache("catalog:*")


async def warm_caches() -> dict:
    """
    Pre-warm all critical caches to reduce cold-start latency.

    This function should be called during application startup to ensure
    caches are populated before the first user request.

    Returns:
        dict: Cache warming status with details about each cache
    """
    from ..services.cache_warming_service import warm_caches as _warm_caches

    status = await _warm_caches()
    return status.to_dict()


async def get_cache_health() -> dict:
    """
    Get the current cache health status.

    Returns:
        dict: Cache health information including warming status
    """
    from ..services.cache_warming_service import get_cache_status

    status = await get_cache_status()

    # Also get Redis connection status
    redis_healthy = False
    try:
        client = await get_redis()
        await client.ping()
        redis_healthy = True
    except Exception:
        pass

    return {
        "redis_connected": redis_healthy,
        "warming_status": status.to_dict(),
    }
