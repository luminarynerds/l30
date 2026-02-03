"""Redis caching utilities for search and other operations."""
import asyncio
import json
import hashlib
import logging
import ssl
from typing import Optional, Any, Callable, TypeVar
from datetime import datetime

import redis.asyncio as redis

from .config import get_settings

T = TypeVar('T')

logger = logging.getLogger(__name__)
settings = get_settings()

redis_client: Optional[redis.Redis] = None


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
            return json.loads(value)
        return None
    except Exception as e:
        logger.warning(f"Cache get error for key {key}: {str(e)}")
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


# =============================================================================
# Cache Stampede Protection
# =============================================================================

# Default lock configuration
DEFAULT_LOCK_TIMEOUT = 30  # seconds
DEFAULT_LOCK_RETRY_DELAY = 0.1  # seconds
DEFAULT_LOCK_MAX_RETRIES = 50


async def get_cached_with_lock(
    key: str,
    fetch_func: Callable[[], Any],
    ttl_seconds: int = 300,
    lock_timeout: int = DEFAULT_LOCK_TIMEOUT,
    lock_retry_delay: float = DEFAULT_LOCK_RETRY_DELAY,
    lock_max_retries: int = DEFAULT_LOCK_MAX_RETRIES,
) -> Optional[Any]:
    """Get value from cache with stampede protection.

    Uses a distributed lock to prevent multiple concurrent requests from
    regenerating the same cached data simultaneously (thundering herd problem).

    Args:
        key: Cache key to retrieve/store
        fetch_func: Async function to call to generate data on cache miss
        ttl_seconds: Time-to-live in seconds (default: 300 = 5 minutes)
        lock_timeout: Lock expiration in seconds (default: 30)
        lock_retry_delay: Delay between retries in seconds (default: 0.1)
        lock_max_retries: Maximum number of retries while waiting (default: 50)

    Returns:
        Cached or freshly generated value, or None on error
    """
    # Try to get from cache first
    cached = await get_cached(key)
    if cached is not None:
        return cached

    # Cache miss - try to acquire lock for regeneration
    client = await get_redis()
    lock_key = f"{key}:lock"
    lock_acquired = False

    try:
        # Try to acquire distributed lock (atomic SET NX with expiration)
        lock_acquired = await client.set(
            lock_key, "1", nx=True, ex=lock_timeout
        )

        if not lock_acquired:
            # Another process is generating the cache; wait and retry from cache
            logger.debug(f"Lock not acquired for {key}, waiting for cache population")
            for _ in range(lock_max_retries):
                await asyncio.sleep(lock_retry_delay)
                cached = await get_cached(key)
                if cached is not None:
                    return cached

            # Still no cache after waiting - generate anyway to avoid failure
            logger.warning(f"Cache still empty after waiting for {key}, generating data")

        # Generate the data
        data = await fetch_func()

        # Save to cache
        await set_cached(key, data, ttl_seconds)

        return data

    except Exception as e:
        logger.warning(f"Error in get_cached_with_lock for {key}: {str(e)}")
        # On error, try to generate data without caching
        try:
            return await fetch_func()
        except Exception as fetch_error:
            logger.error(f"Failed to fetch data for {key}: {str(fetch_error)}")
            return None

    finally:
        # Release the lock if we acquired it
        if lock_acquired:
            try:
                await client.delete(lock_key)
            except Exception as e:
                logger.warning(f"Failed to release lock for {key}: {str(e)}")
