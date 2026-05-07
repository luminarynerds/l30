# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for cache warming behavior on startup.

These tests verify that the application:
1. Provides configurable cache warming on startup
2. Pre-populates critical caches (Redis, DB pool, catalog, recommendations)
3. Has a scheduled cache refresh job
4. Provides cache health endpoints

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


class TestCacheWarmingService:
    """
    Tests verifying the cache warming service implementation.
    """

    def test_cache_warming_service_exists(self):
        """Verify cache warming service module exists."""
        from app.services import cache_warming_service

        assert hasattr(cache_warming_service, 'warm_caches')
        assert hasattr(cache_warming_service, 'get_cache_status')
        assert hasattr(cache_warming_service, 'refresh_caches')
        assert hasattr(cache_warming_service, 'is_cache_warm')

    def test_cache_warming_result_dataclass(self):
        """Verify CacheWarmingResult dataclass works correctly."""
        from app.services.cache_warming_service import CacheWarmingResult

        result = CacheWarmingResult(
            cache_name="test_cache",
            success=True,
            items_cached=10,
            duration_ms=50.5,
        )

        assert result.cache_name == "test_cache"
        assert result.success is True
        assert result.items_cached == 10
        assert result.duration_ms == 50.5
        assert result.error is None

    def test_cache_warming_status_dataclass(self):
        """Verify CacheWarmingStatus dataclass works correctly."""
        from app.services.cache_warming_service import (
            CacheWarmingStatus, CacheWarmingResult
        )

        status = CacheWarmingStatus(
            warmed_at=datetime.now(timezone.utc),
            is_warm=True,
            results=[
                CacheWarmingResult("redis", True, 1, 10.0),
                CacheWarmingResult("db_pool", True, 5, 20.0),
            ],
            total_duration_ms=30.0,
        )

        assert status.is_warm is True
        assert len(status.results) == 2
        assert status.total_duration_ms == 30.0

        # Test to_dict method
        status_dict = status.to_dict()
        assert "warmed_at" in status_dict
        assert "is_warm" in status_dict
        assert "caches" in status_dict
        assert len(status_dict["caches"]) == 2

    @pytest.mark.asyncio
    async def test_warm_redis_connection(self):
        """Test Redis connection warming."""
        from app.services.cache_warming_service import _warm_redis_connection

        with patch('app.core.cache.get_redis') as mock_get_redis:
            mock_client = AsyncMock()
            mock_client.ping = AsyncMock()
            mock_get_redis.return_value = mock_client

            result = await _warm_redis_connection()

            assert result.cache_name == "redis_connection"
            assert result.success is True
            assert result.items_cached == 1
            mock_client.ping.assert_called_once()

    @pytest.mark.asyncio
    async def test_warm_redis_connection_failure(self):
        """Test Redis connection warming handles failures gracefully."""
        from app.services.cache_warming_service import _warm_redis_connection

        with patch('app.core.cache.get_redis') as mock_get_redis:
            mock_get_redis.side_effect = Exception("Connection refused")

            result = await _warm_redis_connection()

            assert result.cache_name == "redis_connection"
            assert result.success is False
            assert result.error == "Connection refused"

    @pytest.mark.asyncio
    async def test_warm_caches_returns_status(self):
        """Test warm_caches returns a CacheWarmingStatus."""
        from app.services.cache_warming_service import warm_caches

        # Mock all the warming functions to avoid actual connections
        with patch('app.services.cache_warming_service._warm_redis_connection') as mock_redis, \
             patch('app.services.cache_warming_service._warm_database_pool') as mock_db, \
             patch('app.services.cache_warming_service._warm_system_settings') as mock_settings, \
             patch('app.services.cache_warming_service._warm_branding_config') as mock_branding, \
             patch('app.services.cache_warming_service._warm_popular_catalog_items') as mock_catalog, \
             patch('app.services.cache_warming_service._warm_popular_authors') as mock_authors, \
             patch('app.services.cache_warming_service._warm_catalog_search_suggestions') as mock_search, \
             patch('app.services.cache_warming_service._warm_recommendation_service') as mock_recs:

            from app.services.cache_warming_service import CacheWarmingResult

            # Set up mock returns
            mock_redis.return_value = CacheWarmingResult("redis_connection", True, 1, 10.0)
            mock_db.return_value = CacheWarmingResult("database_pool", True, 5, 20.0)
            mock_settings.return_value = CacheWarmingResult("system_settings", True, 2, 5.0)
            mock_branding.return_value = CacheWarmingResult("branding_config", True, 1, 1.0)
            mock_catalog.return_value = CacheWarmingResult("popular_catalog_items", True, 50, 100.0)
            mock_authors.return_value = CacheWarmingResult("popular_authors", True, 20, 30.0)
            mock_search.return_value = CacheWarmingResult("search_suggestions", True, 15, 25.0)
            mock_recs.return_value = CacheWarmingResult("recommendations", True, 10, 200.0)

            status = await warm_caches(
                include_recommendations=True,
                include_catalog=True,
            )

            assert status.is_warm is True
            assert len(status.results) == 8
            assert all(r.success for r in status.results)


class TestCacheWarmingConfiguration:
    """Tests for cache warming configuration settings."""

    def test_cache_warming_settings_exist(self):
        """Verify cache warming settings are in config."""
        from app.core.config import get_settings

        settings = get_settings()

        assert hasattr(settings, 'cache_warming_enabled')
        assert hasattr(settings, 'cache_warming_include_recommendations')
        assert hasattr(settings, 'cache_warming_include_catalog')
        assert hasattr(settings, 'cache_refresh_interval_minutes')

    def test_cache_warming_default_values(self):
        """Verify cache warming has sensible defaults."""
        from app.core.config import get_settings

        settings = get_settings()

        # Cache warming should be enabled by default
        assert settings.cache_warming_enabled is True

        # Include recommendations and catalog by default
        assert settings.cache_warming_include_recommendations is True
        assert settings.cache_warming_include_catalog is True

        # Default refresh interval should be reasonable (30 minutes)
        assert settings.cache_refresh_interval_minutes == 30


class TestStartupEventCacheWarming:
    """Tests verifying startup event calls cache warming."""

    def test_startup_event_has_cache_warming_call(self):
        """Verify startup_event calls warm_caches when enabled."""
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

        # Look for cache warming calls
        source_segment = ast.get_source_segment(source, startup_func)
        assert 'warm_caches' in source_segment, (
            "startup_event should call warm_caches"
        )
        assert 'cache_warming_enabled' in source_segment, (
            "startup_event should check cache_warming_enabled setting"
        )


class TestCacheWarmingHealthEndpoints:
    """Tests for cache warming health endpoints."""

    def test_health_cache_endpoint_exists(self):
        """Verify /health/cache endpoint is defined in health.py."""
        import os
        health_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'api', 'v1', 'health.py'
        )

        with open(health_py_path, 'r') as f:
            source = f.read()

        # Check endpoint is defined
        assert '/health/cache' in source
        assert 'cache_health_check' in source

    def test_health_cache_warm_endpoint_exists(self):
        """Verify /health/cache/warm endpoint is defined in health.py."""
        import os
        health_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'api', 'v1', 'health.py'
        )

        with open(health_py_path, 'r') as f:
            source = f.read()

        # Check endpoint is defined
        assert '/health/cache/warm' in source
        assert 'trigger_cache_warming' in source


class TestScheduledCacheRefresh:
    """Tests for scheduled cache refresh job."""

    def test_refresh_caches_function_exists(self):
        """Verify refresh_caches job function exists in scheduler_service.py."""
        import os
        scheduler_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'services', 'scheduler_service.py'
        )

        with open(scheduler_py_path, 'r') as f:
            source = f.read()

        # Check function is defined
        assert 'async def refresh_caches()' in source
        assert 'Starting scheduled cache refresh' in source

    def test_init_scheduler_adds_cache_refresh_job(self):
        """Verify init_scheduler adds cache_refresh job when enabled."""
        import os
        scheduler_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'services', 'scheduler_service.py'
        )

        with open(scheduler_py_path, 'r') as f:
            source = f.read()

        # Check for cache refresh job registration
        assert 'cache_refresh' in source
        assert 'refresh_caches' in source
        assert 'cache_refresh_interval_minutes' in source


class TestCoreCacheModule:
    """Tests for core cache module integration."""

    def test_warm_caches_function_in_cache_module(self):
        """Verify warm_caches is available in core cache module."""
        from app.core import cache

        assert hasattr(cache, 'warm_caches')
        assert asyncio.iscoroutinefunction(cache.warm_caches)

    def test_get_cache_health_function_exists(self):
        """Verify get_cache_health function exists."""
        from app.core import cache

        assert hasattr(cache, 'get_cache_health')
        assert asyncio.iscoroutinefunction(cache.get_cache_health)

    @pytest.mark.asyncio
    async def test_warm_caches_returns_dict(self):
        """Verify core cache.warm_caches returns a dict."""
        from app.core import cache

        with patch('app.services.cache_warming_service.warm_caches') as mock_warm:
            from app.services.cache_warming_service import CacheWarmingStatus
            mock_status = CacheWarmingStatus(
                warmed_at=datetime.now(timezone.utc),
                is_warm=True,
                results=[],
                total_duration_ms=10.0,
            )
            mock_warm.return_value = mock_status

            result = await cache.warm_caches()

            assert isinstance(result, dict)
            assert 'is_warm' in result
            assert 'warmed_at' in result


class TestCacheWarmingLazyInit:
    """
    Tests verifying lazy initialization still works alongside cache warming.

    Cache warming is an optional optimization - the lazy init pattern
    should still work if warming is disabled or fails.
    """

    def test_redis_client_is_none_at_import_time(self):
        """
        Verify Redis client is None when module is imported.

        Even with cache warming, the redis client should be None
        at import time (warming happens later in startup_event).
        """
        from app.core import cache

        # Reload to reset global state
        import importlib
        importlib.reload(cache)

        # Redis client should be None at import time
        assert cache.redis_client is None, (
            "Redis client should be None at module import time"
        )

    def test_recommendation_service_cache_empty_at_init(self):
        """
        Verify recommendation service has empty cache at initialization.

        Warming populates caches, but a fresh service instance starts empty.
        """
        from app.services.recommendation_service import RecommendationService

        service = RecommendationService()

        # In-memory cache should be empty at init
        assert service._cache == {}

        # Cache metrics should be zero
        metrics = service.get_cache_metrics()
        assert metrics["cache_hits"] == 0
        assert metrics["cache_misses"] == 0

    @pytest.mark.asyncio
    async def test_first_cache_access_triggers_connection(self):
        """
        Verify that first cache access triggers Redis connection attempt.

        This ensures lazy initialization still works as a fallback.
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
            _ = await cache.get_cached("test_key")

            # Connection should have been attempted
            mock_from_url.assert_called_once()


class TestCacheWarmingGracefulDegradation:
    """Tests for graceful degradation when cache warming fails."""

    @pytest.mark.asyncio
    async def test_warming_failure_does_not_crash_startup(self):
        """Verify cache warming failure doesn't prevent application startup."""
        # This is implicitly tested by the try/except in startup_event
        # We verify the pattern exists in the source
        import os
        main_py_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            'app', 'main.py'
        )

        with open(main_py_path, 'r') as f:
            source = f.read()

        # Should have try/except around cache warming
        assert 'Cache warming failed (non-fatal)' in source, (
            "startup_event should handle cache warming failures gracefully"
        )

    @pytest.mark.asyncio
    async def test_individual_cache_failures_are_isolated(self):
        """Verify one cache failure doesn't affect others."""
        from app.services.cache_warming_service import warm_caches, CacheWarmingResult

        with patch('app.services.cache_warming_service._warm_redis_connection') as mock_redis, \
             patch('app.services.cache_warming_service._warm_database_pool') as mock_db, \
             patch('app.services.cache_warming_service._warm_system_settings') as mock_settings, \
             patch('app.services.cache_warming_service._warm_branding_config') as mock_branding, \
             patch('app.services.cache_warming_service._warm_popular_catalog_items') as mock_catalog, \
             patch('app.services.cache_warming_service._warm_popular_authors') as mock_authors, \
             patch('app.services.cache_warming_service._warm_catalog_search_suggestions') as mock_search, \
             patch('app.services.cache_warming_service._warm_recommendation_service') as mock_recs:

            # Redis succeeds
            mock_redis.return_value = CacheWarmingResult("redis_connection", True, 1, 10.0)
            # DB pool succeeds
            mock_db.return_value = CacheWarmingResult("database_pool", True, 5, 20.0)
            # Settings fails
            mock_settings.return_value = CacheWarmingResult(
                "system_settings", False, 0, 5.0, error="Settings error"
            )
            # Others succeed
            mock_branding.return_value = CacheWarmingResult("branding_config", True, 1, 1.0)
            mock_catalog.return_value = CacheWarmingResult("popular_catalog_items", True, 50, 100.0)
            mock_authors.return_value = CacheWarmingResult("popular_authors", True, 20, 30.0)
            mock_search.return_value = CacheWarmingResult("search_suggestions", True, 15, 25.0)
            mock_recs.return_value = CacheWarmingResult("recommendations", True, 10, 200.0)

            status = await warm_caches()

            # Overall should be warm (core infrastructure succeeded)
            assert status.is_warm is True

            # But we should have recorded the failure
            settings_result = next(r for r in status.results if r.cache_name == "system_settings")
            assert settings_result.success is False
            assert settings_result.error == "Settings error"


class TestCacheWarmingMetrics:
    """Tests for cache warming metrics and monitoring."""

    @pytest.mark.asyncio
    async def test_warming_status_tracks_duration(self):
        """Verify warming status tracks total duration."""
        from app.services.cache_warming_service import warm_caches, CacheWarmingResult

        with patch('app.services.cache_warming_service._warm_redis_connection') as mock_redis, \
             patch('app.services.cache_warming_service._warm_database_pool') as mock_db, \
             patch('app.services.cache_warming_service._warm_system_settings') as mock_settings, \
             patch('app.services.cache_warming_service._warm_branding_config') as mock_branding:

            mock_redis.return_value = CacheWarmingResult("redis", True, 1, 10.0)
            mock_db.return_value = CacheWarmingResult("db", True, 1, 20.0)
            mock_settings.return_value = CacheWarmingResult("settings", True, 1, 5.0)
            mock_branding.return_value = CacheWarmingResult("branding", True, 1, 1.0)

            status = await warm_caches(include_catalog=False, include_recommendations=False)

            # Total duration should be tracked
            assert status.total_duration_ms > 0

    @pytest.mark.asyncio
    async def test_is_cache_warm_function(self):
        """Verify is_cache_warm returns correct status."""
        from app.services.cache_warming_service import is_cache_warm, _warming_status

        # Initially not warm
        _warming_status.is_warm = False
        assert is_cache_warm() is False

        # After warming
        _warming_status.is_warm = True
        assert is_cache_warm() is True
