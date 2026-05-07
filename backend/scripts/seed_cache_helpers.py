# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Cache Invalidation Helpers for Seed Scripts

This module provides utilities for seed scripts to properly invalidate caches
after database mutations, ensuring that seeded data is visible to API consumers
without waiting for cache TTL expiration.

Usage in seed scripts:
    from seed_cache_helpers import SeedCacheManager

    async def main():
        async with SeedCacheManager() as cache_mgr:
            # Your seed operations
            await session.execute(text("INSERT INTO items ..."))
            await session.commit()

            # Invalidate affected caches
            await cache_mgr.invalidate_catalog_cache()
            print(f"Cleared {deleted} cache keys")
"""

import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Optional

# Try to import cache functions, gracefully degrade if not available
try:
    from app.core.cache import (
        get_redis,
        invalidate_cache,
        invalidate_catalog_cache,
    )
    CACHE_AVAILABLE = True
except ImportError:
    CACHE_AVAILABLE = False
    logging.warning("Cache module not available - cache invalidation disabled")


class SeedCacheManager:
    """Context manager for seed script cache invalidation."""

    def __init__(self):
        self.redis_client = None
        self.logger = logging.getLogger(__name__)
        self.invalidated_patterns = []

    async def __aenter__(self):
        """Enter async context."""
        try:
            if CACHE_AVAILABLE:
                self.redis_client = await get_redis()
                self.logger.info("Cache manager initialized")
        except Exception as e:
            self.logger.warning(f"Failed to initialize cache: {str(e)}")
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Exit async context."""
        # Note: Don't close Redis connection - it's a global singleton
        pass

    @asynccontextmanager
    async def operation(self, name: str):
        """
        Context manager for a seed operation.

        Usage:
            async with cache_mgr.operation("seed_catalog") as op:
                await session.execute(text("INSERT ..."))
                await session.commit()
                await op.invalidate_pattern("catalog:*")
        """

        class Operation:
            def __init__(self, manager):
                self.manager = manager
                self.name = name

            async def invalidate_pattern(self, pattern: str):
                """Invalidate cache matching pattern."""
                await self.manager.invalidate_pattern(pattern)

            async def invalidate_catalog(self):
                """Invalidate all catalog cache."""
                await self.manager.invalidate_catalog_cache()

        op = Operation(self)
        try:
            yield op
        except Exception as e:
            self.logger.error(f"Error in operation '{name}': {str(e)}")
            raise

    async def invalidate_pattern(self, pattern: str) -> int:
        """
        Invalidate cache keys matching pattern.

        Args:
            pattern: Redis pattern (e.g., "catalog:*", "featured:*")

        Returns:
            Number of keys deleted
        """
        if not CACHE_AVAILABLE or not self.redis_client:
            self.logger.debug(f"Skipping cache invalidation for {pattern} - cache not available")
            return 0

        try:
            deleted = await invalidate_cache(pattern)
            self.invalidated_patterns.append((pattern, deleted))
            self.logger.info(f"Invalidated {deleted} keys matching '{pattern}'")
            return deleted
        except Exception as e:
            self.logger.error(f"Failed to invalidate pattern '{pattern}': {str(e)}")
            return 0

    async def invalidate_catalog_cache(self) -> int:
        """
        Invalidate all catalog-related cache.

        Returns:
            Number of keys deleted
        """
        if not CACHE_AVAILABLE:
            self.logger.debug("Skipping catalog cache invalidation - cache not available")
            return 0

        try:
            deleted = await invalidate_catalog_cache()
            self.invalidated_patterns.append(("catalog:*", deleted))
            self.logger.info(f"Invalidated {deleted} catalog cache keys")
            return deleted
        except Exception as e:
            self.logger.error(f"Failed to invalidate catalog cache: {str(e)}")
            return 0

    async def invalidate_multiple(self, patterns: list) -> int:
        """
        Invalidate multiple cache patterns.

        Args:
            patterns: List of patterns (e.g., ["catalog:*", "featured:*"])

        Returns:
            Total number of keys deleted
        """
        total = 0
        for pattern in patterns:
            deleted = await self.invalidate_pattern(pattern)
            total += deleted
        return total

    def get_summary(self) -> str:
        """Get summary of cache invalidations performed."""
        if not self.invalidated_patterns:
            return "No cache invalidations performed"

        summary_lines = ["Cache Invalidation Summary:"]
        total = 0
        for pattern, deleted in self.invalidated_patterns:
            summary_lines.append(f"  - {pattern}: {deleted} keys")
            total += deleted

        summary_lines.append(f"Total: {total} keys invalidated")
        return "\n".join(summary_lines)


async def invalidate_after_seed(*patterns) -> int:
    """
    Quick helper to invalidate patterns after seed operations.

    Usage:
        # After seeding catalog
        deleted = await invalidate_after_seed("catalog:*")

        # After seeding multiple things
        deleted = await invalidate_after_seed("catalog:*", "featured:*", "system:*")
    """
    total = 0
    for pattern in patterns:
        try:
            deleted = await invalidate_cache(pattern)
            logging.info(f"Invalidated {deleted} keys matching '{pattern}'")
            total += deleted
        except Exception as e:
            logging.error(f"Failed to invalidate '{pattern}': {str(e)}")

    return total


# Sync wrapper for scripts that don't use async
def invalidate_after_seed_sync(*patterns) -> int:
    """
    Sync wrapper for cache invalidation.

    Usage:
        deleted = invalidate_after_seed_sync("catalog:*")
    """
    try:
        return asyncio.run(invalidate_after_seed(*patterns))
    except Exception as e:
        logging.error(f"Failed to invalidate cache: {str(e)}")
        return 0


# Monkey-patch helper: Call this at the end of sync seed scripts
def register_seed_cleanup(script_name: str):
    """
    Register cleanup handler for seed script.

    This will invalidate common cache patterns on exit.

    Usage:
        import atexit
        register_seed_cleanup("seed_catalog")

        # Then do seed operations
        # On exit, catalog cache will be invalidated
    """
    import atexit

    def cleanup():
        logging.info(f"Seed script '{script_name}' completed - clearing caches")
        try:
            invalidate_after_seed_sync("catalog:*")
        except Exception as e:
            logging.error(f"Failed to clear cache on exit: {str(e)}")

    atexit.register(cleanup)


if __name__ == "__main__":
    # Test the helpers
    import sys
    from pathlib import Path

    backend_path = Path(__file__).parent
    sys.path.insert(0, str(backend_path))

    async def test():
        print("Testing SeedCacheManager...")

        # Simulate Redis connection (will fail gracefully if not available)
        async with SeedCacheManager() as cache_mgr:
            print("\n1. Testing pattern invalidation:")
            await cache_mgr.invalidate_pattern("catalog:*")

            print("\n2. Testing catalog invalidation:")
            await cache_mgr.invalidate_catalog_cache()

            print("\n3. Testing multiple patterns:")
            await cache_mgr.invalidate_multiple(["catalog:*", "featured:*"])

            print("\n" + cache_mgr.get_summary())

    asyncio.run(test())
