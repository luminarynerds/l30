# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""In-memory fallback rate limiter for when Redis is unavailable.

Uses a token bucket algorithm with LRU eviction to limit memory growth.
Applied as a fallback when Redis is unreachable, with stricter limits
(50% of normal by default) since state is not shared across workers.

This is not a replacement for Redis-based rate limiting—it's a safety net
to prevent complete loss of rate limiting during Redis outages.
"""

import threading
import time
from collections import OrderedDict
import logging

logger = logging.getLogger(__name__)


class InMemoryRateLimiter:
    """Token bucket rate limiter stored in process memory.

    Attributes:
        max_entries: Maximum number of tracked IPs before LRU eviction
        fallback_multiplier: Multiply configured limits by this factor
            (e.g., 0.5 = allow 50% of normal limits)
    """

    def __init__(self, max_entries: int = 10_000, fallback_multiplier: float = 0.5):
        """Initialize the in-memory rate limiter.

        Args:
            max_entries: Max concurrent IP entries before LRU eviction
            fallback_multiplier: Fraction of normal limits to apply
        """
        self.max_entries = max_entries
        self.fallback_multiplier = fallback_multiplier
        self._buckets: OrderedDict[str, dict] = OrderedDict()
        self._lock = threading.Lock()
        self._lock_warned_until = 0.0  # Suppress repeated warnings

    def is_allowed(self, key: str, limit: int, window_seconds: int) -> tuple[bool, int]:
        """Check if a request is allowed under the token bucket.

        Args:
            key: Client identifier (IP address)
            limit: Per-minute limit from config
            window_seconds: Time window in seconds (typically 60)

        Returns:
            (allowed: bool, remaining: int)
                - allowed: True if request is within limit
                - remaining: Tokens remaining after this request (0 if denied)
        """
        # Apply fallback multiplier to make limits stricter in memory mode
        adjusted_limit = max(1, int(limit * self.fallback_multiplier))
        now = time.monotonic()

        with self._lock:
            if key in self._buckets:
                # Move to end (mark as recently used for LRU)
                self._buckets.move_to_end(key)
                bucket = self._buckets[key]

                # Refill tokens based on elapsed time since last refill
                elapsed = now - bucket["last_refill"]
                refill_amount = int(elapsed / window_seconds * adjusted_limit)

                if refill_amount > 0:
                    bucket["tokens"] = min(adjusted_limit, bucket["tokens"] + refill_amount)
                    bucket["last_refill"] = now
            else:
                # New entry: evict oldest if at capacity
                if len(self._buckets) >= self.max_entries:
                    evicted_key = self._buckets.popitem(last=False)[0]
                    logger.debug(
                        "LRU evicted rate limiter entry",
                        extra={"evicted_ip": evicted_key, "total_entries": len(self._buckets)},
                    )

                self._buckets[key] = {
                    "tokens": adjusted_limit,
                    "last_refill": now,
                }
                bucket = self._buckets[key]

            # Consume a token if available
            if bucket["tokens"] > 0:
                bucket["tokens"] -= 1
                return True, bucket["tokens"]
            else:
                return False, 0

    def cleanup_stale(self, window_seconds: int, buffer_seconds: int = 300) -> int:
        """Remove stale entries not accessed in over window + buffer.

        Called periodically to prevent unbounded memory growth.

        Args:
            window_seconds: Rate limit window (typically 60)
            buffer_seconds: Additional grace period before eviction (default 5 min)

        Returns:
            Number of entries evicted
        """
        now = time.monotonic()
        cutoff = now - (window_seconds + buffer_seconds)

        with self._lock:
            stale_keys = [
                key for key, bucket in self._buckets.items()
                if bucket["last_refill"] < cutoff
            ]
            for key in stale_keys:
                del self._buckets[key]

        if stale_keys:
            logger.debug(
                "Cleaned up stale rate limit entries",
                extra={"evicted_count": len(stale_keys), "remaining": len(self._buckets)},
            )

        return len(stale_keys)

    def get_stats(self) -> dict:
        """Return statistics about current state.

        Used for monitoring and debugging.

        Returns:
            Dictionary with keys:
                - tracked_ips: Number of currently tracked IPs
                - max_entries: Configured max entries
                - occupancy_percent: Percentage of capacity used
        """
        return {
            "tracked_ips": len(self._buckets),
            "max_entries": self.max_entries,
            "occupancy_percent": round(100 * len(self._buckets) / self.max_entries, 2),
        }

    def warn_once(self, now: float, interval_seconds: float = 60.0) -> bool:
        """Check if we should log a warning (rate-limited).

        Prevents spam of "Redis unavailable" messages in logs.

        Args:
            now: Current time (time.time())
            interval_seconds: Minimum time between warnings

        Returns:
            True if enough time has passed to log a warning
        """
        if now >= self._lock_warned_until:
            self._lock_warned_until = now + interval_seconds
            return True
        return False
