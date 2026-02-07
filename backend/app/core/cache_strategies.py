"""
Domain-specific Redis caching strategies for LSC Library System.

Provides tiered TTL caching, write-through invalidation, and cache warming
for the library's 200+ business domains across 39+ PostgreSQL tables.

Key Design Principles:
- Short TTL for volatile data (checkouts, holds, fines) — 30-60s
- Medium TTL for semi-stable data (catalog, patron profiles) — 5-15min
- Long TTL for reference data (branches, policies, schedules) — 1-24hr
- Write-through invalidation on mutations
- Stampede protection via distributed locks (existing in cache.py)

Redis Key Namespace Strategy:
    lsc:{domain}:{entity}:{id_or_hash}
    lsc:{domain}:list:{hash_of_params}
    lsc:{domain}:count:{hash_of_params}
"""

import logging
from enum import Enum
from typing import Any, Callable, Dict, List, Optional

from .cache import (
    get_cached,
    get_cached_with_lock,
    invalidate_cache,
    make_cache_key,
    set_cached,
)

logger = logging.getLogger("app.cache_strategies")


# ---------------------------------------------------------------------------
# TTL Tiers
# ---------------------------------------------------------------------------

class CacheTTL(int, Enum):
    """Cache TTL tiers aligned with data volatility."""

    # Highly volatile — active circulation state
    REALTIME = 15          # 15 seconds: hold positions, availability counts
    VOLATILE = 30          # 30 seconds: active checkouts, fine balances
    SHORT = 60             # 1 minute: patron activity feeds
    # Moderately volatile — catalog and patron data
    MEDIUM = 300           # 5 minutes: search results, catalog listings
    STANDARD = 600         # 10 minutes: patron profiles, reading lists
    WARM = 900             # 15 minutes: recommendations, discovery feeds
    # Stable reference data
    LONG = 3600            # 1 hour: branch info, policies, schedules
    EXTENDED = 14400       # 4 hours: statistical summaries
    DAILY = 86400          # 24 hours: system config, fee schedules


# ---------------------------------------------------------------------------
# Cache Key Builders (Namespace: lsc:{domain}:{entity}:{identifier})
# ---------------------------------------------------------------------------

class CacheKeyBuilder:
    """Generates consistent, hierarchical cache keys for the LSC system."""

    PREFIX = "lsc"

    # --- Patron Domain ---
    @staticmethod
    def patron(patron_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:patron:profile:{patron_id}"

    @staticmethod
    def patron_fines(patron_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:patron:fines:{patron_id}"

    @staticmethod
    def patron_checkouts(patron_id: int, status: Optional[str] = None) -> str:
        suffix = f":{status}" if status else ":all"
        return f"{CacheKeyBuilder.PREFIX}:patron:checkouts:{patron_id}{suffix}"

    @staticmethod
    def patron_holds(patron_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:patron:holds:{patron_id}"

    @staticmethod
    def patron_activity(patron_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:patron:activity:{patron_id}"

    @staticmethod
    def patron_reading_history(patron_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:patron:reading:{patron_id}"

    # --- Catalog Domain ---
    @staticmethod
    def catalog_item(item_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:catalog:item:{item_id}"

    @staticmethod
    def catalog_search(**params) -> str:
        return make_cache_key(f"{CacheKeyBuilder.PREFIX}:catalog:search", **params)

    @staticmethod
    def catalog_browse(item_type: str, page: int, per_page: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:catalog:browse:{item_type}:{page}:{per_page}"

    @staticmethod
    def catalog_availability(item_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:catalog:avail:{item_id}"

    @staticmethod
    def catalog_new_arrivals(item_type: Optional[str] = None) -> str:
        suffix = f":{item_type}" if item_type else ":all"
        return f"{CacheKeyBuilder.PREFIX}:catalog:newarrivals{suffix}"

    # --- Circulation Domain ---
    @staticmethod
    def hold_queue(item_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:circ:holdqueue:{item_id}"

    @staticmethod
    def overdue_count(branch_id: Optional[int] = None) -> str:
        suffix = f":{branch_id}" if branch_id else ":all"
        return f"{CacheKeyBuilder.PREFIX}:circ:overdue_count{suffix}"

    # --- Branch & Reference Domain ---
    @staticmethod
    def branch(branch_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:branch:info:{branch_id}"

    @staticmethod
    def branch_hours(branch_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:branch:hours:{branch_id}"

    @staticmethod
    def branch_list() -> str:
        return f"{CacheKeyBuilder.PREFIX}:branch:list"

    @staticmethod
    def fine_policies() -> str:
        return f"{CacheKeyBuilder.PREFIX}:ref:finepolicies"

    # --- Reporting Domain ---
    @staticmethod
    def report(report_type: str, **params) -> str:
        return make_cache_key(f"{CacheKeyBuilder.PREFIX}:report:{report_type}", **params)

    @staticmethod
    def daily_stats(date_str: str, branch_id: Optional[int] = None) -> str:
        suffix = f":{branch_id}" if branch_id else ":all"
        return f"{CacheKeyBuilder.PREFIX}:report:daily:{date_str}{suffix}"

    # --- Indie Ebook Domain ---
    @staticmethod
    def indie_ebook(ebook_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:indie:ebook:{ebook_id}"

    @staticmethod
    def indie_discovery(feed_type: str, **params) -> str:
        return make_cache_key(f"{CacheKeyBuilder.PREFIX}:indie:discovery:{feed_type}", **params)

    @staticmethod
    def indie_recommendations(ebook_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:indie:recs:{ebook_id}"

    # --- Staff & Schedule Domain ---
    @staticmethod
    def staff_schedule(branch_id: int, date_str: str) -> str:
        return f"{CacheKeyBuilder.PREFIX}:staff:schedule:{branch_id}:{date_str}"

    # --- Reading Programs ---
    @staticmethod
    def reading_program(program_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:reading:program:{program_id}"

    @staticmethod
    def reading_leaderboard(program_id: int) -> str:
        return f"{CacheKeyBuilder.PREFIX}:reading:leaderboard:{program_id}"


# ---------------------------------------------------------------------------
# Domain-Specific Cache Strategies
# ---------------------------------------------------------------------------

class CacheStrategy:
    """
    High-level caching operations with domain-aware TTLs and invalidation.

    Usage:
        strategy = CacheStrategy()

        # Read-through: fetch from cache, fallback to DB
        patron = await strategy.get_patron_profile(patron_id, fetch_func)

        # Write-through: invalidate on mutation
        await strategy.invalidate_patron(patron_id)
    """

    # --- Patron Operations ---

    async def get_patron_profile(
        self, patron_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache patron profile with medium TTL."""
        key = CacheKeyBuilder.patron(patron_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.STANDARD)

    async def get_patron_fines(
        self, patron_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache patron fine balance with volatile TTL (changes on payment)."""
        key = CacheKeyBuilder.patron_fines(patron_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.VOLATILE)

    async def get_patron_checkouts(
        self, patron_id: int, status: Optional[str], fetch_func: Callable
    ) -> Optional[Any]:
        """Cache patron checkouts with volatile TTL."""
        key = CacheKeyBuilder.patron_checkouts(patron_id, status)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.VOLATILE)

    async def get_patron_holds(
        self, patron_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache patron holds with realtime TTL (hold queue changes frequently)."""
        key = CacheKeyBuilder.patron_holds(patron_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.REALTIME)

    async def invalidate_patron(self, patron_id: int) -> int:
        """Invalidate all cached data for a patron."""
        return await invalidate_cache(f"lsc:patron:*:{patron_id}*")

    # --- Catalog Operations ---

    async def get_catalog_item(
        self, item_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache catalog item with standard TTL."""
        key = CacheKeyBuilder.catalog_item(item_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.STANDARD)

    async def get_catalog_search(
        self, params: Dict[str, Any], fetch_func: Callable
    ) -> Optional[Any]:
        """Cache catalog search results with medium TTL."""
        key = CacheKeyBuilder.catalog_search(**params)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.MEDIUM)

    async def get_catalog_availability(
        self, item_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache item availability with realtime TTL."""
        key = CacheKeyBuilder.catalog_availability(item_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.REALTIME)

    async def invalidate_catalog_item(self, item_id: int) -> int:
        """Invalidate a specific catalog item and related caches."""
        count = await invalidate_cache(f"lsc:catalog:item:{item_id}")
        count += await invalidate_cache(f"lsc:catalog:avail:{item_id}")
        count += await invalidate_cache(f"lsc:circ:holdqueue:{item_id}")
        # Also invalidate search results (they may contain this item)
        count += await invalidate_cache("lsc:catalog:search:*")
        count += await invalidate_cache("lsc:catalog:browse:*")
        return count

    async def invalidate_all_catalog(self) -> int:
        """Invalidate all catalog caches (after bulk operations)."""
        return await invalidate_cache("lsc:catalog:*")

    # --- Circulation Operations ---

    async def get_hold_queue(
        self, item_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache hold queue with realtime TTL."""
        key = CacheKeyBuilder.hold_queue(item_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.REALTIME)

    async def invalidate_circulation(
        self,
        patron_id: Optional[int] = None,
        item_id: Optional[int] = None,
    ) -> int:
        """Invalidate circulation caches after checkout/return/hold operations."""
        count = 0
        if patron_id:
            count += await invalidate_cache(f"lsc:patron:checkouts:{patron_id}*")
            count += await invalidate_cache(f"lsc:patron:holds:{patron_id}")
            count += await invalidate_cache(f"lsc:patron:fines:{patron_id}")
            count += await invalidate_cache(f"lsc:patron:activity:{patron_id}")
        if item_id:
            count += await invalidate_cache(f"lsc:catalog:avail:{item_id}")
            count += await invalidate_cache(f"lsc:circ:holdqueue:{item_id}")
        count += await invalidate_cache("lsc:circ:overdue_count:*")
        return count

    # --- Branch & Reference Data ---

    async def get_branch_info(
        self, branch_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache branch info with long TTL (rarely changes)."""
        key = CacheKeyBuilder.branch(branch_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.LONG)

    async def get_branch_list(self, fetch_func: Callable) -> Optional[Any]:
        """Cache branch list with long TTL."""
        key = CacheKeyBuilder.branch_list()
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.LONG)

    async def get_fine_policies(self, fetch_func: Callable) -> Optional[Any]:
        """Cache fine policies with daily TTL."""
        key = CacheKeyBuilder.fine_policies()
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.DAILY)

    async def invalidate_branch(self, branch_id: Optional[int] = None) -> int:
        """Invalidate branch caches."""
        if branch_id:
            count = await invalidate_cache(f"lsc:branch:*:{branch_id}")
        else:
            count = await invalidate_cache("lsc:branch:*")
        return count

    # --- Report Caching ---

    async def get_report(
        self, report_type: str, params: Dict[str, Any], fetch_func: Callable
    ) -> Optional[Any]:
        """Cache report results with extended TTL."""
        key = CacheKeyBuilder.report(report_type, **params)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.EXTENDED)

    async def get_daily_stats(
        self, date_str: str, branch_id: Optional[int], fetch_func: Callable
    ) -> Optional[Any]:
        """Cache daily stats with extended TTL (historical data is immutable)."""
        key = CacheKeyBuilder.daily_stats(date_str, branch_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.EXTENDED)

    async def invalidate_reports(self) -> int:
        """Invalidate all report caches."""
        return await invalidate_cache("lsc:report:*")

    # --- Indie Ebook Operations ---

    async def get_indie_discovery(
        self, feed_type: str, params: Dict[str, Any], fetch_func: Callable
    ) -> Optional[Any]:
        """Cache indie discovery feed with warm TTL."""
        key = CacheKeyBuilder.indie_discovery(feed_type, **params)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.WARM)

    async def get_indie_recommendations(
        self, ebook_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache ebook recommendations with warm TTL."""
        key = CacheKeyBuilder.indie_recommendations(ebook_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.WARM)

    async def invalidate_indie(self, ebook_id: Optional[int] = None) -> int:
        """Invalidate indie ebook caches."""
        if ebook_id:
            count = await invalidate_cache(f"lsc:indie:ebook:{ebook_id}")
            count += await invalidate_cache(f"lsc:indie:recs:{ebook_id}")
        else:
            count = await invalidate_cache("lsc:indie:*")
        return count

    # --- Reading Programs ---

    async def get_reading_leaderboard(
        self, program_id: int, fetch_func: Callable
    ) -> Optional[Any]:
        """Cache reading leaderboard with short TTL."""
        key = CacheKeyBuilder.reading_leaderboard(program_id)
        return await get_cached_with_lock(key, fetch_func, ttl_seconds=CacheTTL.SHORT)

    async def invalidate_reading_program(self, program_id: int) -> int:
        """Invalidate reading program caches."""
        count = await invalidate_cache(f"lsc:reading:program:{program_id}")
        count += await invalidate_cache(f"lsc:reading:leaderboard:{program_id}")
        return count


# ---------------------------------------------------------------------------
# Invalidation Event Map
# Maps database mutations to cache invalidation actions
# ---------------------------------------------------------------------------

INVALIDATION_MAP: Dict[str, Dict[str, List[str]]] = {
    # Table: { operation: [cache patterns to invalidate] }
    "checkouts": {
        "INSERT": ["lsc:patron:checkouts:{user_id}*", "lsc:catalog:avail:{item_id}",
                    "lsc:circ:overdue_count:*", "lsc:patron:activity:{user_id}"],
        "UPDATE": ["lsc:patron:checkouts:{user_id}*", "lsc:catalog:avail:{item_id}",
                    "lsc:circ:overdue_count:*", "lsc:patron:fines:{user_id}"],
        "DELETE": ["lsc:patron:checkouts:{user_id}*", "lsc:catalog:avail:{item_id}"],
    },
    "holds": {
        "INSERT": ["lsc:patron:holds:{user_id}", "lsc:circ:holdqueue:{item_id}",
                    "lsc:catalog:avail:{item_id}"],
        "UPDATE": ["lsc:patron:holds:{user_id}", "lsc:circ:holdqueue:{item_id}"],
        "DELETE": ["lsc:patron:holds:{user_id}", "lsc:circ:holdqueue:{item_id}"],
    },
    "fines": {
        "INSERT": ["lsc:patron:fines:{user_id}", "lsc:patron:activity:{user_id}"],
        "UPDATE": ["lsc:patron:fines:{user_id}"],
        "DELETE": ["lsc:patron:fines:{user_id}"],
    },
    "catalog_items": {
        "INSERT": ["lsc:catalog:search:*", "lsc:catalog:browse:*",
                    "lsc:catalog:newarrivals:*"],
        "UPDATE": ["lsc:catalog:item:{id}", "lsc:catalog:search:*",
                    "lsc:catalog:browse:*"],
        "DELETE": ["lsc:catalog:item:{id}", "lsc:catalog:search:*",
                    "lsc:catalog:browse:*"],
    },
    "users": {
        "UPDATE": ["lsc:patron:profile:{id}"],
        "DELETE": ["lsc:patron:*:{id}*"],
    },
    "fine_policies": {
        "INSERT": ["lsc:ref:finepolicies"],
        "UPDATE": ["lsc:ref:finepolicies"],
        "DELETE": ["lsc:ref:finepolicies"],
    },
    "branches": {
        "UPDATE": ["lsc:branch:*:{id}", "lsc:branch:list"],
        "DELETE": ["lsc:branch:*:{id}", "lsc:branch:list"],
    },
    "reading_logs": {
        "INSERT": ["lsc:patron:reading:{user_id}", "lsc:reading:leaderboard:*"],
        "UPDATE": ["lsc:patron:reading:{user_id}", "lsc:reading:leaderboard:*"],
    },
}


async def handle_mutation_invalidation(
    table: str, operation: str, row_data: Dict[str, Any]
) -> int:
    """
    Invalidate caches based on a database mutation.

    Call this after INSERT/UPDATE/DELETE operations on tracked tables.

    Args:
        table: Table name (e.g., "checkouts")
        operation: SQL operation ("INSERT", "UPDATE", "DELETE")
        row_data: Dictionary with column values (at minimum: id, user_id, item_id)

    Returns:
        Number of cache keys invalidated
    """
    table_rules = INVALIDATION_MAP.get(table, {})
    patterns = table_rules.get(operation, [])

    if not patterns:
        return 0

    total_invalidated = 0
    for pattern in patterns:
        # Substitute placeholders with actual values
        resolved = pattern
        for key, value in row_data.items():
            resolved = resolved.replace(f"{{{key}}}", str(value))

        # Only invalidate if all placeholders were resolved
        if "{" not in resolved:
            count = await invalidate_cache(resolved)
            total_invalidated += count

    if total_invalidated > 0:
        logger.debug(
            f"Cache invalidation: {table}.{operation} cleared {total_invalidated} keys"
        )

    return total_invalidated


# Global strategy instance
_strategy: Optional[CacheStrategy] = None


def get_cache_strategy() -> CacheStrategy:
    """Get or create the global cache strategy instance."""
    global _strategy
    if _strategy is None:
        _strategy = CacheStrategy()
    return _strategy
