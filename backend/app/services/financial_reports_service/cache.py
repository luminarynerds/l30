"""Financial Reports Service for LSC Library.

Provides comprehensive financial analytics and reporting including:
- Revenue summary breakdown
- Fine trends over time
- Payment method analysis
- Waived/adjusted fines tracking
- Outstanding balances aging report
- Budget vs actual analysis
- CSV/Excel/PDF export capabilities
"""

import asyncio
import csv
import io
import json
import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import Date, and_, cast, func, or_, select, extract
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..models.fine import Fine, FineStatus, FineType, FinePaymentHistory, PaymentMethod
from ..models.user import User
from ..models.circulation import Checkout

logger = logging.getLogger(__name__)



class FinancialReportsCache:
    """In-memory cache for financial reports data with stampede protection.

    Uses asyncio.Lock per key to prevent multiple concurrent requests from
    regenerating the same cached data simultaneously (thundering herd problem).
    """

    def __init__(self, ttl_seconds: int = 300):
        self._cache: "OrderedDict[str, Tuple[Any, datetime]]" = OrderedDict()
        self._ttl = ttl_seconds
        self._max_entries = 500
        self._locks: Dict[str, asyncio.Lock] = {}
        self._locks_lock = asyncio.Lock()  # Lock for managing the locks dict

    def get(self, key: str) -> Optional[Any]:
        """Get cached value if not expired."""
        if key in self._cache:
            value, timestamp = self._cache[key]
            if (datetime.now(timezone.utc) - timestamp).total_seconds() < self._ttl:
                self._cache.move_to_end(key)
                return value
            else:
                del self._cache[key]
        return None

    def set(self, key: str, value: Any) -> None:
        """Cache a value with current timestamp."""
        self._cache[key] = (value, datetime.now(timezone.utc))
        self._cache.move_to_end(key)
        self._prune()

    def clear(self) -> None:
        """Clear all cached values."""
        self._cache.clear()

    def _prune(self) -> None:
        """Remove expired entries and enforce max size.

        Also cleans up locks for entries that are no longer in cache
        to prevent unbounded _locks dictionary growth.
        """
        now = datetime.now(timezone.utc)
        expired_keys = [
            key
            for key, (_, timestamp) in self._cache.items()
            if (now - timestamp).total_seconds() >= self._ttl
        ]
        for key in expired_keys:
            del self._cache[key]

        while len(self._cache) > self._max_entries:
            removed_key = self._cache.popitem(last=False)[0]
            # Clean up lock for removed entry
            self._locks.pop(removed_key, None)

        # Clean up locks for any expired cache entries
        expired_lock_keys = [k for k in self._locks if k not in self._cache]
        for key in expired_lock_keys:
            del self._locks[key]

    async def _get_lock(self, key: str) -> asyncio.Lock:
        """Get or create a lock for the given key."""
        async with self._locks_lock:
            if key not in self._locks:
                self._locks[key] = asyncio.Lock()
            return self._locks[key]

    async def get_or_compute(
        self,
        key: str,
        compute_func: Any,
        use_cache: bool = True
    ) -> Any:
        """Get value from cache or compute it with stampede protection.

        Args:
            key: Cache key
            compute_func: Async function to compute the value on cache miss
            use_cache: Whether to use cache (default True)

        Returns:
            Cached or freshly computed value
        """
        if use_cache:
            cached = self.get(key)
            if cached is not None:
                return cached

        # Acquire per-key lock to prevent stampede
        lock = await self._get_lock(key)
        async with lock:
            # Double-check cache after acquiring lock (another request may have populated it)
            if use_cache:
                cached = self.get(key)
                if cached is not None:
                    return cached

            # Compute the value
            value = await compute_func()

            # Store in cache
            if use_cache:
                self.set(key, value)

            return value


# Global cache instance (5-minute TTL)
_financial_cache = FinancialReportsCache(ttl_seconds=300)


