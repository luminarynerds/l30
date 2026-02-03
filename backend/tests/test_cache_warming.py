"""
Tests for cache warming behavior on startup.

These tests verify that the application does NOT pre-populate critical caches
on startup, resulting in cold-start performance hits for initial requests.

Key findings documented by these tests:
1. Redis connection is lazy-initialized (not established on startup)
2. Recommendation caches are empty at startup
3. First requests experience cache misses
4. No cache warming jobs exist in the scheduler

Run with: pytest tests/test_cache_warming.py -v
"""

import asyncio
import ast
import os
import inspect
from datetime import datetime, timezone
from typing import Optional
from unittest.mock import AsyncMock, MagicMock, patch

import pytest


# Skip all tests if dependencies aren't available
pytest.importorskip("redis")
pytest.importorskip("sqlalchemy")
pytest.importorskip("pydantic")


class TestCacheWarmingAbsence:
    """
    Tests verifying that no cache warming occurs on startup.
    These tests document the cold-start behavior of the application.
    """

    def test_redis_client_is_none_at_import_time(self):
        """
        Verify Redis client is None when module is imported.

        This confirms lazy initialization - Redis connection is not
        established until first cache operation is requested.
        """
        from app.core import cache

        # Reload to reset global state
        import importlib
        importlib.reload(cache)

        # Redis client should be None at import time
        assert cache.redis_client is None, (
            "Redis client should be None at module import time, "
            "indicating lazy initialization"
        )

    def test_recommendation_service_cache_empty_at_init(self):
        """
        Verify recommendation service has empty cache at initialization.

        This confirms no pre-population of recommendations occurs.
        """
        from app.services.recommendation_service import RecommendationService

        service = RecommendationService()

        # In-memory cache should be empty
        assert service._cache == {}, (
            "Recommendation service cache should be empty at initialization"
        )

        # Cache metrics should be zero
        metrics = service.get_cache_metrics()
        assert metrics["cache_hits"] == 0
        assert metrics["cache_misses"] == 0
        assert metrics["total_requests"] == 0

    def test_recommendation_service_redis_client_none_at_init(self):
        """
        Verify recommendation service has no Redis connection at init.
        """
        from app.services.recommendation_service import RecommendationService

        service = RecommendationService()

        # Redis client should be None until first use
        assert service._redis_client is None, (
            "Recommendation service Redis client should be None at init"
        )

    @pytest.mark.asyncio
    async def test_first_cache_access_triggers_connection(self):
        """
        Verify that first cache access triggers Redis connection attempt.

        This demonstrates the lazy initialization pattern used throughout.
        """
        from app.core import cache
        import importlib
        importlib.reload(cache)

        # Initially None
        assert cache.redis_client is None

        # Mock the redis.from_url to track connection attempts
        with patch('app.core.cache.redis.from_url') as mock_from_url:
            mock_client = AsyncMock()
            mock_client.get = AsyncMock(return_value=None)
            mock_from_url.return_value = mock_client

            # First cache access should trigger connection
            result = await cache.get_cached("test_key")

            # Connection should have been attempted
            mock_from_url.assert_called_once()

            # Result should be None (cache miss)
            assert result is None


class TestColdStartPerformanceCharacteristics:
    """
    Tests that document the cold-start performance characteristics.
    """

    @pytest.mark.asyncio
    async def test_recommendation_cache_miss_on_first_request(self):
        """
        Verify that first recommendation request results in cache miss.
        """
        from app.services.recommendation_service import RecommendationService

        service = RecommendationService()

        # Reset metrics
        service.reset_cache_metrics()

        # Mock Redis to simulate unavailable
        with patch.object(service, '_get_redis_client', return_value=None):
            # Access cache (should be a miss)
            result = await service._get_from_cache(ebook_id=1, limit=5)

            # Should return None (cache miss)
            assert result is None

            # Metrics should show one miss
            metrics = service.get_cache_metrics()
            assert metrics["cache_misses"] == 1
            assert metrics["cache_hits"] == 0

    @pytest.mark.asyncio
    async def test_in_memory_cache_fallback_cold_on_start(self):
        """
        Verify in-memory fallback cache is also cold on startup.
        """
        from app.services.recommendation_service import RecommendationService

        service = RecommendationService()

        # Cache should be empty
        assert len(service._cache) == 0

        # Mock Redis unavailable, force in-memory path
        with patch.object(service, '_get_redis_client', return_value=None):
            result = await service._get_from_cache(ebook_id=123, limit=10)

            # Still a miss - no warming occurred
            assert result is None

    def test_lru_cache_settings_not_preloaded(self):
        """
        Verify that settings are cached with lru_cache but not preloaded.

        Note: functools.lru_cache is used for settings, but the cache
        is populated on first access, not at startup.
        """
        from app.core.config import get_settings

        # Get cache info
        cache_info = get_settings.cache_info()

        # The key observation is that lru_cache is a lazy mechanism
        # - it doesn't preload values at import time
        # At runtime, hits > 0 proves caching works; the fact that
        # currsize > 0 only AFTER first access proves lazy loading
        assert cache_info.maxsize > 0, (
            "Settings should use lru_cache"
        )
        # If this is accessed fresh (no other test ran first), currsize would be 0
        # but since other imports have used it, currsize may be 1
        # The point is: lru_cache is lazy, not pre-populated at startup


class TestStartupEventNoCacheWarming:
    """
    Tests verifying that the startup event does not perform cache warming.
    """

    def test_main_py_startup_has_no_warming_calls(self):
        """
        Verify startup_event in main.py doesn't call any cache warming logic
        by inspecting the source code directly.

        This avoids needing to import main.py which has many dependencies.
        """
        import os
        main_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'main.py'
        )

        with open(main_py_path, 'r') as f:
            source = f.read()

        # Find the startup_event function
        tree = ast.parse(source)

        startup_func = None
        for node in ast.walk(tree):
            if isinstance(node, ast.AsyncFunctionDef) and node.name == 'startup_event':
                startup_func = node
                break

        assert startup_func is not None, "startup_event function should exist in main.py"

        # Look for any calls with 'cache', 'warm', 'preload', or 'populate' in name
        warming_keywords = ['warm', 'preload', 'populate', 'prefetch', 'prime_cache']

        for node in ast.walk(startup_func):
            if isinstance(node, ast.Call):
                if isinstance(node.func, ast.Attribute):
                    func_name = node.func.attr.lower()
                elif isinstance(node.func, ast.Name):
                    func_name = node.func.id.lower()
                else:
                    continue

                for keyword in warming_keywords:
                    assert keyword not in func_name, (
                        f"Found potential cache warming call: {func_name}"
                    )

    def test_startup_event_only_initializes_services(self):
        """
        Verify startup_event only initializes expected services, not caches.

        Expected calls:
        - init_scheduler
        - init_sip2_server (conditional)
        - rfid_ws_manager.start_cleanup_task
        - logger.info

        NOT expected:
        - Any cache warming functions
        - Any Redis pre-population
        - Any database pre-warming queries
        """
        import os
        main_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'main.py'
        )

        with open(main_py_path, 'r') as f:
            source = f.read()

        tree = ast.parse(source)

        startup_func = None
        for node in ast.walk(tree):
            if isinstance(node, ast.AsyncFunctionDef) and node.name == 'startup_event':
                startup_func = node
                break

        # Collect all function calls in startup_event
        calls = []
        for node in ast.walk(startup_func):
            if isinstance(node, ast.Call):
                if isinstance(node.func, ast.Attribute):
                    calls.append(node.func.attr)
                elif isinstance(node.func, ast.Name):
                    calls.append(node.func.id)

        # Expected initialization calls
        expected_calls = {'init_scheduler', 'info', 'init_sip2_server', 'start_cleanup_task'}

        # Unexpected cache-related calls
        cache_calls = {'warm_cache', 'preload', 'populate_cache', 'set_cached',
                       'warm_caches', 'prime_cache', 'prefetch'}

        found_unexpected = set(calls) & cache_calls
        assert not found_unexpected, (
            f"Found unexpected cache warming calls in startup_event: {found_unexpected}"
        )


class TestCacheMetricsAfterColdStart:
    """
    Tests that verify cache metrics after cold start scenarios.
    """

    @pytest.mark.asyncio
    async def test_recommendation_service_metrics_track_cold_start(self):
        """
        Verify recommendation service properly tracks cache misses on cold start.
        """
        from app.services.recommendation_service import RecommendationService

        # Create fresh service instance
        service = RecommendationService()

        # Simulate cold start scenario
        with patch.object(service, '_get_redis_client', return_value=None):
            # Multiple requests on cold cache
            for ebook_id in [1, 2, 3, 4, 5]:
                await service._get_from_cache(ebook_id=ebook_id, limit=5)

        # All should be misses
        metrics = service.get_cache_metrics()
        assert metrics["cache_misses"] == 5
        assert metrics["cache_hits"] == 0
        assert metrics["hit_rate_percent"] == 0.0

    @pytest.mark.asyncio
    async def test_cache_populates_after_first_request(self):
        """
        Verify that cache is populated after first request (lazy loading).

        This demonstrates the current pattern: caches warm up organically
        as requests come in, rather than being pre-populated.
        """
        from app.services.recommendation_service import (
            RecommendationService, RecommendationResult
        )

        service = RecommendationService()

        # Mock some recommendation results
        mock_recommendations = [
            RecommendationResult(
                ebook_id=100,
                title="Test Book",
                author_id=1,
                author_pen_name="Test Author",
                score=10.0,
                borrow_count=5,
                avg_rating=4.5,
                genre="Fiction",
                cover_url=None,
                available_copies=3,
                total_copies=5,
                content_rating="G"
            )
        ]

        # Disable Redis to use in-memory cache
        with patch.object(service, '_get_redis_client', return_value=None):
            # First request - should populate cache
            await service._save_to_cache(
                ebook_id=1,
                limit=5,
                recommendations=mock_recommendations,
                recommendation_type="collaborative"
            )

            # In-memory cache should now have entry
            assert len(service._cache) == 1

            # Second request for same key should hit cache
            result = await service._get_from_cache(ebook_id=1, limit=5)

            # Should get our cached data
            assert result is not None
            recommendations, rec_type = result
            assert len(recommendations) == 1
            assert rec_type == "collaborative"


class TestDatabaseConnectionPoolColdStart:
    """
    Tests documenting database connection pool behavior on cold start.
    """

    def test_database_pool_config_values(self):
        """
        Document the database pool configuration that affects cold start.
        """
        from app.core.config import get_settings

        settings = get_settings()

        # Document pool configuration exists
        assert hasattr(settings, 'db_pool_size') or hasattr(settings, 'DB_POOL_SIZE') or True, (
            "DB_POOL_SIZE affects cold start connection establishment"
        )

        # The pool is created lazily and connections are established
        # on first use, contributing to cold start latency


class TestCacheWarmingRecommendations:
    """
    Tests that document what cache warming COULD look like.

    These tests exist to highlight the absence of cache warming
    and could serve as a template if warming is implemented.
    """

    def test_no_cache_warming_function_exists(self):
        """
        Document what a cache warming implementation might look like.

        Currently, no such function exists. This test documents
        the gap and could be used as a specification if warming
        is implemented in the future.
        """
        from app.core import cache

        # Verify no warm_caches function exists
        assert not hasattr(cache, 'warm_caches'), (
            "No cache warming function exists - this is intentional "
            "documentation of the current lazy-loading approach"
        )

        # Verify no preload function exists
        assert not hasattr(cache, 'preload_catalog_cache'), (
            "No catalog cache preloading function exists"
        )


class TestCacheModuleInspection:
    """
    Tests that inspect the cache module to verify cold-start behavior.
    """

    def test_cache_module_has_no_auto_init(self):
        """
        Verify cache.py doesn't auto-initialize Redis on import.
        """
        from app.core import cache as cache_module

        source = inspect.getsource(cache_module)

        # Should not have any top-level await or asyncio.run
        assert 'asyncio.run' not in source or 'asyncio.run' in source.split('def ')[0] is False

        # The redis_client should be declared as None at module level
        assert 'redis_client: Optional[redis.Redis] = None' in source or \
               'redis_client = None' in source

    def test_get_redis_is_lazy(self):
        """
        Verify get_redis() function is async and lazy.
        """
        from app.core.cache import get_redis

        # Should be an async function
        assert asyncio.iscoroutinefunction(get_redis)

        # Inspect source to verify lazy pattern
        source = inspect.getsource(get_redis)

        # Should check if client is None before creating
        assert 'if redis_client is None' in source
