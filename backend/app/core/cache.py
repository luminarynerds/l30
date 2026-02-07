"""Redis caching utilities for search and other operations."""
import asyncio
import json
import hashlib
import logging
import ssl
from dataclasses import dataclass
from typing import Optional, Any, Dict, Callable, TypeVar
from datetime import datetime

import redis.asyncio as redis

from .config import get_settings

T = TypeVar('T')

logger = logging.getLogger(__name__)
settings = get_settings()

redis_client: Optional[redis.Redis] = None

# Memory thresholds aligned with monitoring/alerts.yaml
MEMORY_WARNING_THRESHOLD = 0.85  # 85% - triggers warning alert
MEMORY_CRITICAL_THRESHOLD = 0.95  # 95% - triggers critical alert


@dataclass
class RedisMemoryStatus:
    """Redis memory status information."""

    used_memory: int
    max_memory: int
    used_memory_human: str
    evicted_keys: int
    memory_fragmentation_ratio: float
    maxmemory_policy: str

    @property
    def usage_percent(self) -> float:
        """Calculate memory usage percentage."""
        if self.max_memory == 0:
            return 0.0
        return (self.used_memory / self.max_memory) * 100

    @property
    def is_warning(self) -> bool:
        """Check if memory usage is at warning level."""
        if self.max_memory == 0:
            return False
        return (self.used_memory / self.max_memory) >= MEMORY_WARNING_THRESHOLD

    @property
    def is_critical(self) -> bool:
        """Check if memory usage is at critical level."""
        if self.max_memory == 0:
            return False
        return (self.used_memory / self.max_memory) >= MEMORY_CRITICAL_THRESHOLD

    @property
    def available_memory(self) -> int:
        """Calculate available memory in bytes."""
        if self.max_memory == 0:
            return -1  # Unlimited
        return max(0, self.max_memory - self.used_memory)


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
        connection_kwargs = {
            "decode_responses": True,
        }
        # Only add ssl parameter if SSL context is provided
        if ssl_context is not None:
            connection_kwargs["ssl"] = ssl_context
        redis_client = redis.from_url(
            settings.redis_url,
            **connection_kwargs,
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


# =============================================================================
# Redis Memory Status and Monitoring
# =============================================================================

async def get_memory_status() -> Optional[RedisMemoryStatus]:
    """Get Redis memory status information.

    Returns:
        RedisMemoryStatus object with memory metrics, or None if unavailable
    """
    try:
        client = await get_redis()
        info = await client.info("memory")
        stats = await client.info("stats")

        return RedisMemoryStatus(
            used_memory=info.get("used_memory", 0),
            max_memory=info.get("maxmemory", 0),
            used_memory_human=info.get("used_memory_human", "0B"),
            evicted_keys=stats.get("evicted_keys", 0),
            memory_fragmentation_ratio=info.get("mem_fragmentation_ratio", 1.0),
            maxmemory_policy=info.get("maxmemory_policy", "noeviction"),
        )
    except Exception as e:
        logger.warning(f"Failed to get Redis memory status: {str(e)}")
        return None


async def check_memory_pressure() -> Dict[str, Any]:
    """Check Redis memory pressure and return status.

    Returns:
        Dict with memory pressure information:
        - status: "ok", "warning", or "critical"
        - usage_percent: memory usage percentage
        - evicted_keys: number of evicted keys
        - message: human-readable status message
    """
    status = await get_memory_status()

    if status is None:
        return {
            "status": "unknown",
            "usage_percent": None,
            "evicted_keys": None,
            "message": "Unable to retrieve Redis memory status",
        }

    if status.max_memory == 0:
        return {
            "status": "warning",
            "usage_percent": None,
            "evicted_keys": status.evicted_keys,
            "message": "Redis maxmemory not configured (unlimited) - recommend setting limit",
        }

    if status.is_critical:
        return {
            "status": "critical",
            "usage_percent": status.usage_percent,
            "evicted_keys": status.evicted_keys,
            "message": f"Critical: Redis memory at {status.usage_percent:.1f}% ({status.used_memory_human})",
        }

    if status.is_warning:
        return {
            "status": "warning",
            "usage_percent": status.usage_percent,
            "evicted_keys": status.evicted_keys,
            "message": f"Warning: Redis memory at {status.usage_percent:.1f}% ({status.used_memory_human})",
        }

    return {
        "status": "ok",
        "usage_percent": status.usage_percent,
        "evicted_keys": status.evicted_keys,
        "message": f"Redis memory healthy at {status.usage_percent:.1f}% ({status.used_memory_human})",
    }


async def verify_eviction_policy() -> Dict[str, Any]:
    """Verify Redis eviction policy is configured correctly.

    Returns:
        Dict with policy verification results:
        - configured: True if policy is set correctly
        - policy: current maxmemory-policy value
        - expected: expected policy (allkeys-lru)
        - message: human-readable status message
    """
    expected_policy = "allkeys-lru"

    try:
        client = await get_redis()
        config = await client.config_get("maxmemory-policy")
        current_policy = config.get("maxmemory-policy", "noeviction")

        is_correct = current_policy == expected_policy

        if is_correct:
            message = f"Eviction policy correctly set to {current_policy}"
        else:
            message = f"Eviction policy mismatch: got '{current_policy}', expected '{expected_policy}'"

        return {
            "configured": is_correct,
            "policy": current_policy,
            "expected": expected_policy,
            "message": message,
        }
    except Exception as e:
        logger.warning(f"Failed to verify eviction policy: {str(e)}")
        return {
            "configured": False,
            "policy": None,
            "expected": expected_policy,
            "message": f"Unable to verify eviction policy: {str(e)}",
        }


async def get_cache_stats() -> Dict[str, Any]:
    """Get comprehensive cache statistics.

    Returns:
        Dict with cache statistics including hit rate, memory usage, and eviction info
    """
    try:
        client = await get_redis()
        info = await client.info()

        hits = info.get("keyspace_hits", 0)
        misses = info.get("keyspace_misses", 0)
        total = hits + misses
        hit_rate = (hits / total * 100) if total > 0 else 0.0

        return {
            "connected": True,
            "version": info.get("redis_version", "unknown"),
            "uptime_days": info.get("uptime_in_days", 0),
            "connected_clients": info.get("connected_clients", 0),
            "memory": {
                "used": info.get("used_memory_human", "0B"),
                "used_bytes": info.get("used_memory", 0),
                "max_bytes": info.get("maxmemory", 0),
                "fragmentation_ratio": info.get("mem_fragmentation_ratio", 1.0),
            },
            "keyspace": {
                "hits": hits,
                "misses": misses,
                "hit_rate_percent": round(hit_rate, 2),
            },
            "eviction": {
                "policy": info.get("maxmemory_policy", "noeviction"),
                "evicted_keys": info.get("evicted_keys", 0),
                "expired_keys": info.get("expired_keys", 0),
            },
        }
    except Exception as e:
        logger.warning(f"Failed to get cache stats: {str(e)}")
        return {
            "connected": False,
            "error": str(e),
        }
