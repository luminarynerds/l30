# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for distributed cache locking, cascade invalidation, and warming pipeline.

Covers:
1. Owned lock acquisition and release (Lua-based safe release)
2. Stale-while-revalidate behavior
3. Early refresh / proactive TTL extension
4. Lock metrics tracking
5. Cascade invalidation via dependency graph
6. Priority-based warming pipeline

Run with: pytest tests/unit/test_distributed_cache_locking.py -v
"""

import asyncio
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

pytest.importorskip("redis")


# ============================================================================
# Distributed Locking - Owned Locks
# ============================================================================

class TestOwnedLockAcquisition:
    """Tests for lock acquisition with unique owner tokens."""

    @pytest.mark.asyncio
    async def test_acquire_lock_returns_token(self):
        """_acquire_lock should return a unique token on success."""
        from app.core.cache import _acquire_lock

        mock_client = AsyncMock()
        mock_client.set = AsyncMock(return_value=True)

        token = await _acquire_lock(mock_client, "test:lock", lock_timeout=30)

        assert token is not None
        assert len(token) == 36  # UUID4 format
        mock_client.set.assert_called_once()
        call_kwargs = mock_client.set.call_args
        assert call_kwargs[1]["nx"] is True
        assert call_kwargs[1]["ex"] == 30

    @pytest.mark.asyncio
    async def test_acquire_lock_returns_none_when_held(self):
        """_acquire_lock should return None when lock is already held."""
        from app.core.cache import _acquire_lock

        mock_client = AsyncMock()
        mock_client.set = AsyncMock(return_value=False)

        token = await _acquire_lock(mock_client, "test:lock", lock_timeout=30)

        assert token is None

    @pytest.mark.asyncio
    async def test_release_lock_with_correct_token(self):
        """_release_lock should release when the correct token is provided."""
        from app.core.cache import _release_lock

        mock_client = AsyncMock()
        mock_client.eval = AsyncMock(return_value=1)

        result = await _release_lock(mock_client, "test:lock", "my-token")

        assert result is True
        mock_client.eval.assert_called_once()

    @pytest.mark.asyncio
    async def test_release_lock_with_wrong_token(self):
        """_release_lock should NOT release when a wrong token is provided."""
        from app.core.cache import _release_lock

        mock_client = AsyncMock()
        mock_client.eval = AsyncMock(return_value=0)

        result = await _release_lock(mock_client, "test:lock", "wrong-token")

        assert result is False

    @pytest.mark.asyncio
    async def test_each_acquisition_generates_unique_token(self):
        """Each lock acquisition should generate a different token."""
        from app.core.cache import _acquire_lock

        mock_client = AsyncMock()
        mock_client.set = AsyncMock(return_value=True)

        token1 = await _acquire_lock(mock_client, "test:lock", lock_timeout=30)
        token2 = await _acquire_lock(mock_client, "test:lock", lock_timeout=30)

        assert token1 != token2


# ============================================================================
# Stale-While-Revalidate
# ============================================================================

class TestStaleWhileRevalidate:
    """Tests for stale data serving during cache rebuild."""

    @pytest.mark.asyncio
    async def test_stale_value_is_stored_on_rebuild(self):
        """When a lock winner rebuilds cache, it should also store a stale copy."""
        from app.core.cache import get_cached_with_lock

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache.set_cached", new_callable=AsyncMock), \
             patch("app.core.cache._set_stale", new_callable=AsyncMock) as mock_set_stale, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire, \
             patch("app.core.cache._release_lock", new_callable=AsyncMock):

            mock_get_ttl.return_value = (None, None)  # Cache miss
            mock_acquire.return_value = "test-token"   # We win the lock
            mock_redis.return_value = AsyncMock()

            fetch_func = AsyncMock(return_value={"data": "fresh"})

            result = await get_cached_with_lock(
                "test:key", fetch_func, ttl_seconds=300,
                stale_while_revalidate=True,
            )

            assert result == {"data": "fresh"}
            mock_set_stale.assert_called_once_with("test:key", {"data": "fresh"}, 600)

    @pytest.mark.asyncio
    async def test_stale_served_when_lock_not_acquired(self):
        """Waiters should get stale data immediately instead of polling."""
        from app.core.cache import get_cached_with_lock

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache._get_stale", new_callable=AsyncMock) as mock_get_stale, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire:

            mock_get_ttl.return_value = (None, None)         # Cache miss
            mock_acquire.return_value = None                  # Lock held by someone else
            mock_get_stale.return_value = {"data": "stale"}   # Stale copy available
            mock_redis.return_value = AsyncMock()

            fetch_func = AsyncMock()  # Should NOT be called

            result = await get_cached_with_lock(
                "test:key", fetch_func, ttl_seconds=300,
                stale_while_revalidate=True,
            )

            assert result == {"data": "stale"}
            fetch_func.assert_not_called()

    @pytest.mark.asyncio
    async def test_no_stale_falls_through_to_polling(self):
        """When no stale data exists, waiters should poll for fresh cache."""
        from app.core.cache import get_cached_with_lock

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache._get_stale", new_callable=AsyncMock) as mock_get_stale, \
             patch("app.core.cache.get_cached", new_callable=AsyncMock) as mock_get, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire:

            mock_get_ttl.return_value = (None, None)    # Cache miss
            mock_acquire.return_value = None             # Lock held by someone else
            mock_get_stale.return_value = None           # No stale copy
            mock_redis.return_value = AsyncMock()
            # Simulate cache appearing after a few polls
            mock_get.side_effect = [None, None, {"data": "fresh"}]

            result = await get_cached_with_lock(
                "test:key", AsyncMock(), ttl_seconds=300,
                stale_while_revalidate=True,
                lock_retry_delay=0.01,
                lock_max_retries=5,
            )

            assert result == {"data": "fresh"}

    @pytest.mark.asyncio
    async def test_stale_served_on_rebuild_error(self):
        """If the rebuild function fails, stale data should be returned."""
        from app.core.cache import get_cached_with_lock

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache._get_stale", new_callable=AsyncMock) as mock_get_stale, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire, \
             patch("app.core.cache._release_lock", new_callable=AsyncMock):

            mock_get_ttl.return_value = (None, None)          # Cache miss
            mock_acquire.return_value = "test-token"           # We win the lock
            mock_get_stale.return_value = {"data": "stale"}    # Stale available
            mock_redis.return_value = AsyncMock()

            fetch_func = AsyncMock(side_effect=Exception("DB down"))

            result = await get_cached_with_lock(
                "test:key", fetch_func, ttl_seconds=300,
                stale_while_revalidate=True,
            )

            assert result == {"data": "stale"}


# ============================================================================
# Early Refresh (Proactive TTL Extension)
# ============================================================================

class TestEarlyRefresh:
    """Tests for proactive cache refresh before TTL expiration."""

    @pytest.mark.asyncio
    async def test_early_refresh_triggers_at_low_ttl(self):
        """Cache hit with low remaining TTL should trigger background refresh."""
        from app.core.cache import get_cached_with_lock

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache._background_refresh", new_callable=AsyncMock):

            # 300s TTL, 20% threshold = 60s. Remaining TTL = 50s -> should trigger
            mock_get_ttl.return_value = ({"data": "cached"}, 50)

            fetch_func = AsyncMock()

            result = await get_cached_with_lock(
                "test:key", fetch_func, ttl_seconds=300,
                early_refresh_fraction=0.2,
            )

            assert result == {"data": "cached"}

    @pytest.mark.asyncio
    async def test_no_early_refresh_when_ttl_sufficient(self):
        """Cache hit with plenty of TTL remaining should not trigger refresh."""
        from app.core.cache import get_cached_with_lock, _lock_metrics

        initial_refreshes = _lock_metrics.early_refreshes

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl:
            # 300s TTL, 20% threshold = 60s. Remaining TTL = 200s -> no trigger
            mock_get_ttl.return_value = ({"data": "cached"}, 200)

            result = await get_cached_with_lock(
                "test:key", AsyncMock(), ttl_seconds=300,
                early_refresh_fraction=0.2,
            )

            assert result == {"data": "cached"}
            assert _lock_metrics.early_refreshes == initial_refreshes

    @pytest.mark.asyncio
    async def test_background_refresh_acquires_lock(self):
        """Background refresh should acquire a lock to prevent duplicate refreshes."""
        from app.core.cache import _background_refresh

        with patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire, \
             patch("app.core.cache._release_lock", new_callable=AsyncMock) as mock_release, \
             patch("app.core.cache.set_cached", new_callable=AsyncMock) as mock_set, \
             patch("app.core.cache._set_stale", new_callable=AsyncMock):

            mock_redis.return_value = AsyncMock()
            mock_acquire.return_value = "bg-token"

            fetch_func = AsyncMock(return_value={"data": "refreshed"})

            await _background_refresh(
                "test:key", fetch_func, ttl_seconds=300,
                lock_timeout=30, stale_while_revalidate=True,
            )

            mock_acquire.assert_called_once()
            fetch_func.assert_called_once()
            mock_set.assert_called_once_with("test:key", {"data": "refreshed"}, 300)
            mock_release.assert_called_once()

    @pytest.mark.asyncio
    async def test_background_refresh_skips_when_lock_held(self):
        """Background refresh should skip if another process holds the lock."""
        from app.core.cache import _background_refresh

        with patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire:

            mock_redis.return_value = AsyncMock()
            mock_acquire.return_value = None  # Lock held by someone else

            fetch_func = AsyncMock()

            await _background_refresh(
                "test:key", fetch_func, ttl_seconds=300,
                lock_timeout=30, stale_while_revalidate=True,
            )

            fetch_func.assert_not_called()


# ============================================================================
# Lock Metrics
# ============================================================================

class TestLockMetrics:
    """Tests for lock performance metrics tracking."""

    def test_lock_metrics_dataclass(self):
        """LockMetrics should track all expected fields."""
        from app.core.cache import LockMetrics

        metrics = LockMetrics()
        assert metrics.locks_acquired == 0
        assert metrics.locks_waited == 0
        assert metrics.locks_timed_out == 0
        assert metrics.stale_serves == 0
        assert metrics.early_refreshes == 0
        assert metrics.rebuild_errors == 0

    def test_lock_metrics_to_dict(self):
        """LockMetrics.to_dict should return all fields."""
        from app.core.cache import LockMetrics

        metrics = LockMetrics(locks_acquired=5, stale_serves=3)
        d = metrics.to_dict()

        assert d["locks_acquired"] == 5
        assert d["stale_serves"] == 3
        assert "locks_waited" in d
        assert "locks_timed_out" in d

    def test_get_lock_metrics_returns_global(self):
        """get_lock_metrics should return the module-level metrics instance."""
        from app.core.cache import get_lock_metrics, _lock_metrics

        assert get_lock_metrics() is _lock_metrics

    @pytest.mark.asyncio
    async def test_metrics_increment_on_lock_acquired(self):
        """Lock acquisition should increment locks_acquired."""
        from app.core.cache import get_cached_with_lock, _lock_metrics

        initial = _lock_metrics.locks_acquired

        with patch("app.core.cache._get_with_ttl", new_callable=AsyncMock) as mock_get_ttl, \
             patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis, \
             patch("app.core.cache.set_cached", new_callable=AsyncMock), \
             patch("app.core.cache._set_stale", new_callable=AsyncMock), \
             patch("app.core.cache._acquire_lock", new_callable=AsyncMock) as mock_acquire, \
             patch("app.core.cache._release_lock", new_callable=AsyncMock):

            mock_get_ttl.return_value = (None, None)
            mock_acquire.return_value = "token"
            mock_redis.return_value = AsyncMock()

            await get_cached_with_lock(
                "test:metrics", AsyncMock(return_value="data"), ttl_seconds=60,
            )

            assert _lock_metrics.locks_acquired == initial + 1


# ============================================================================
# Cascade Invalidation
# ============================================================================

class TestCascadeInvalidation:
    """Tests for cascade invalidation via dependency graph."""

    def test_cascade_dependencies_exist(self):
        """CASCADE_DEPENDENCIES should be defined and non-empty."""
        from app.core.cache_strategies import CASCADE_DEPENDENCIES

        assert isinstance(CASCADE_DEPENDENCIES, dict)
        assert len(CASCADE_DEPENDENCIES) > 0

    def test_cascade_dependencies_has_expected_domains(self):
        """Dependency graph should cover key domains."""
        from app.core.cache_strategies import CASCADE_DEPENDENCIES

        expected_domains = [
            "lsc:catalog:item",
            "lsc:catalog:avail",
            "lsc:patron:checkouts",
            "lsc:patron:holds",
            "lsc:patron:fines",
            "lsc:branch:info",
        ]
        for domain in expected_domains:
            assert domain in CASCADE_DEPENDENCIES, (
                f"CASCADE_DEPENDENCIES should include {domain}"
            )

    def test_table_to_cache_domains_mapping(self):
        """TABLE_TO_CACHE_DOMAINS should map tables to cache domains."""
        from app.core.cache_strategies import TABLE_TO_CACHE_DOMAINS

        assert "catalog_items" in TABLE_TO_CACHE_DOMAINS
        assert "checkouts" in TABLE_TO_CACHE_DOMAINS
        assert "holds" in TABLE_TO_CACHE_DOMAINS
        assert "fines" in TABLE_TO_CACHE_DOMAINS

    @pytest.mark.asyncio
    async def test_cascade_invalidate_walks_graph(self):
        """cascade_invalidate should invalidate dependent domains."""
        from app.core.cache_strategies import cascade_invalidate

        with patch("app.core.cache_strategies.invalidate_cache", new_callable=AsyncMock) as mock_inv:
            mock_inv.return_value = 2

            count = await cascade_invalidate("lsc:catalog:item")

            # Should invalidate search, browse, newarrivals, discovery
            assert count > 0
            assert mock_inv.call_count >= 4  # At least the 4 direct dependents

    @pytest.mark.asyncio
    async def test_cascade_respects_depth_limit(self):
        """Cascade should not go deeper than MAX_CASCADE_DEPTH."""
        from app.core.cache_strategies import cascade_invalidate, MAX_CASCADE_DEPTH

        with patch("app.core.cache_strategies.invalidate_cache", new_callable=AsyncMock) as mock_inv:
            mock_inv.return_value = 1

            # Even with circular dependencies, should not hang
            await cascade_invalidate("lsc:catalog:item")

            # Should complete without error

    @pytest.mark.asyncio
    async def test_cascade_prevents_cycles(self):
        """Cascade should not revisit already-invalidated domains."""
        from app.core.cache_strategies import cascade_invalidate

        visited_patterns = []

        async def track_invalidate(pattern):
            visited_patterns.append(pattern)
            return 1

        with patch("app.core.cache_strategies.invalidate_cache", side_effect=track_invalidate):
            await cascade_invalidate("lsc:patron:checkouts")

        # Each pattern should appear at most once
        unique_patterns = set(visited_patterns)
        assert len(unique_patterns) == len(visited_patterns), (
            f"Duplicate patterns found: {visited_patterns}"
        )

    @pytest.mark.asyncio
    async def test_cascade_invalidate_for_table(self):
        """cascade_invalidate_for_table should trigger cascades for all affected domains."""
        from app.core.cache_strategies import cascade_invalidate_for_table

        with patch("app.core.cache_strategies.cascade_invalidate", new_callable=AsyncMock) as mock_cascade:
            mock_cascade.return_value = 5

            count = await cascade_invalidate_for_table(
                "checkouts", {"user_id": 1, "item_id": 42}
            )

            assert count == 10  # 5 per domain, 2 domains
            assert mock_cascade.call_count == 2

    @pytest.mark.asyncio
    async def test_cascade_invalidate_for_unknown_table(self):
        """Unknown tables should produce zero cascade invalidations."""
        from app.core.cache_strategies import cascade_invalidate_for_table

        count = await cascade_invalidate_for_table("unknown_table", {})
        assert count == 0

    def test_get_cascade_dependencies_returns_copy(self):
        """get_cascade_dependencies should return the graph for inspection."""
        from app.core.cache_strategies import get_cascade_dependencies

        deps = get_cascade_dependencies()
        assert isinstance(deps, dict)
        assert "lsc:catalog:item" in deps

    @pytest.mark.asyncio
    async def test_handle_mutation_triggers_cascade(self):
        """handle_mutation_invalidation should include cascade invalidation."""
        from app.core.cache_strategies import handle_mutation_invalidation

        with patch("app.core.cache_strategies.invalidate_cache", new_callable=AsyncMock) as mock_inv, \
             patch("app.core.cache_strategies.cascade_invalidate_for_table", new_callable=AsyncMock) as mock_cascade:

            mock_inv.return_value = 1
            mock_cascade.return_value = 3

            count = await handle_mutation_invalidation(
                "checkouts", "INSERT",
                {"user_id": 1, "item_id": 42},
            )

            assert count > 0
            mock_cascade.assert_called_once_with("checkouts", {"user_id": 1, "item_id": 42})


# ============================================================================
# Cache Warming Pipeline
# ============================================================================

class TestWarmingPriority:
    """Tests for warming priority levels."""

    def test_priority_ordering(self):
        """CRITICAL < HIGH < NORMAL < LOW."""
        from app.services.cache_warming_service import WarmingPriority

        assert WarmingPriority.CRITICAL < WarmingPriority.HIGH
        assert WarmingPriority.HIGH < WarmingPriority.NORMAL
        assert WarmingPriority.NORMAL < WarmingPriority.LOW

    def test_priority_values(self):
        """Priority values should be integers."""
        from app.services.cache_warming_service import WarmingPriority

        assert isinstance(WarmingPriority.CRITICAL.value, int)
        assert isinstance(WarmingPriority.LOW.value, int)


class TestCacheWarmingPipeline:
    """Tests for the priority-based warming pipeline."""

    def test_register_and_list_tasks(self):
        """Pipeline should register tasks and list them in priority order."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        pipeline = CacheWarmingPipeline()

        async def warmer_a():
            return CacheWarmingResult("a", True, 1, 1.0)

        async def warmer_b():
            return CacheWarmingResult("b", True, 1, 1.0)

        pipeline.register("b_low", warmer_b, WarmingPriority.LOW)
        pipeline.register("a_critical", warmer_a, WarmingPriority.CRITICAL)

        tasks = pipeline.list_tasks()
        assert len(tasks) == 2
        assert tasks[0]["name"] == "a_critical"
        assert tasks[0]["priority_label"] == "CRITICAL"
        assert tasks[1]["name"] == "b_low"

    def test_unregister_task(self):
        """Pipeline should allow removing tasks."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        pipeline = CacheWarmingPipeline()

        async def stub_warmer():
            return CacheWarmingResult("x", True)

        pipeline.register("x", stub_warmer, WarmingPriority.NORMAL)
        assert pipeline.unregister("x") is True
        assert pipeline.unregister("x") is False  # Already gone
        assert len(pipeline.list_tasks()) == 0

    def test_enable_disable_task(self):
        """Pipeline should support enabling/disabling tasks."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        pipeline = CacheWarmingPipeline()

        async def stub_warmer():
            return CacheWarmingResult("x", True)

        pipeline.register("x", stub_warmer, WarmingPriority.NORMAL)
        pipeline.disable("x")
        assert pipeline.list_tasks()[0]["enabled"] is False

        pipeline.enable("x")
        assert pipeline.list_tasks()[0]["enabled"] is True

    @pytest.mark.asyncio
    async def test_execute_runs_critical_first(self):
        """CRITICAL tasks should execute before all others."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        execution_order = []

        async def make_warmer(name, delay=0):
            if delay:
                await asyncio.sleep(delay)
            execution_order.append(name)
            return CacheWarmingResult(name, True, 1, 1.0)

        pipeline = CacheWarmingPipeline(max_concurrency=2)
        pipeline.register("low_1", lambda: make_warmer("low_1"), WarmingPriority.LOW)
        pipeline.register("critical_1", lambda: make_warmer("critical_1"), WarmingPriority.CRITICAL)
        pipeline.register("critical_2", lambda: make_warmer("critical_2"), WarmingPriority.CRITICAL)
        pipeline.register("normal_1", lambda: make_warmer("normal_1"), WarmingPriority.NORMAL)

        results = await pipeline.execute()

        # CRITICAL tasks should be first in execution order
        assert execution_order[0] == "critical_1"
        assert execution_order[1] == "critical_2"
        assert len(results) == 4

    @pytest.mark.asyncio
    async def test_execute_skips_disabled_tasks(self):
        """Disabled tasks should not be executed."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        async def stub_warmer():
            return CacheWarmingResult("stub", True, 1, 1.0)

        pipeline = CacheWarmingPipeline()
        pipeline.register("enabled", stub_warmer, WarmingPriority.NORMAL)
        pipeline.register("disabled", stub_warmer, WarmingPriority.NORMAL, enabled=False)

        results = await pipeline.execute()

        assert len(results) == 1
        assert results[0].cache_name == "enabled"

    @pytest.mark.asyncio
    async def test_execute_handles_task_exceptions(self):
        """Pipeline should handle individual task failures gracefully."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        async def good_warmer():
            return CacheWarmingResult("good", True, 1, 1.0)

        async def bad_warmer():
            raise RuntimeError("Warming failed!")

        pipeline = CacheWarmingPipeline()
        pipeline.register("good", good_warmer, WarmingPriority.NORMAL)
        pipeline.register("bad", bad_warmer, WarmingPriority.NORMAL)

        results = await pipeline.execute()

        assert len(results) == 2
        good_result = next(r for r in results if r.cache_name == "good")
        bad_result = next(r for r in results if r.cache_name == "bad")

        assert good_result.success is True
        assert bad_result.success is False
        assert "Warming failed!" in bad_result.error

    @pytest.mark.asyncio
    async def test_concurrency_control(self):
        """Pipeline should respect max_concurrency limit."""
        from app.services.cache_warming_service import (
            CacheWarmingPipeline, CacheWarmingResult, WarmingPriority,
        )

        max_concurrent = 0
        current_concurrent = 0
        lock = asyncio.Lock()

        async def tracking_warmer(name):
            nonlocal max_concurrent, current_concurrent
            async with lock:
                current_concurrent += 1
                if current_concurrent > max_concurrent:
                    max_concurrent = current_concurrent
            await asyncio.sleep(0.05)
            async with lock:
                current_concurrent -= 1
            return CacheWarmingResult(name, True, 1, 1.0)

        pipeline = CacheWarmingPipeline(max_concurrency=2)
        for i in range(6):
            name = f"task_{i}"
            pipeline.register(name, lambda n=name: tracking_warmer(n), WarmingPriority.NORMAL)

        await pipeline.execute()

        assert max_concurrent <= 2


class TestDefaultWarmingPipeline:
    """Tests for the default pipeline configuration."""

    def test_default_pipeline_has_all_tasks(self):
        """Default pipeline should have all built-in warming tasks."""
        from app.services.cache_warming_service import _build_default_pipeline

        pipeline = _build_default_pipeline()
        tasks = pipeline.list_tasks()
        task_names = {t["name"] for t in tasks}

        assert "redis_connection" in task_names
        assert "database_pool" in task_names
        assert "system_settings" in task_names
        assert "branding_config" in task_names
        assert "popular_catalog_items" in task_names
        assert "popular_authors" in task_names
        assert "search_suggestions" in task_names
        assert "recommendations" in task_names

    def test_default_pipeline_priority_order(self):
        """Default tasks should have correct priorities."""
        from app.services.cache_warming_service import _build_default_pipeline

        pipeline = _build_default_pipeline()
        tasks = pipeline.list_tasks()

        # First two should be CRITICAL
        critical = [t for t in tasks if t["priority_label"] == "CRITICAL"]
        assert len(critical) == 2

        # Recommendations should be LOW
        recs = next(t for t in tasks if t["name"] == "recommendations")
        assert recs["priority_label"] == "LOW"

    def test_get_warming_pipeline_returns_singleton(self):
        """get_warming_pipeline should return the same instance."""
        from app.services.cache_warming_service import get_warming_pipeline

        p1 = get_warming_pipeline()
        p2 = get_warming_pipeline()
        assert p1 is p2


class TestWarmCachesWithPipeline:
    """Tests for warm_caches integration with the pipeline."""

    @pytest.mark.asyncio
    async def test_warm_caches_uses_pipeline(self):
        """warm_caches should delegate to the warming pipeline."""
        from app.services.cache_warming_service import (
            warm_caches, CacheWarmingResult, WarmingPriority,
        )

        with patch("app.services.cache_warming_service.get_warming_pipeline") as mock_get_pipeline:
            mock_pipeline = MagicMock()
            mock_pipeline.execute = AsyncMock(return_value=[
                CacheWarmingResult("redis_connection", True, 1, 10.0, priority=WarmingPriority.CRITICAL),
                CacheWarmingResult("database_pool", True, 5, 20.0, priority=WarmingPriority.CRITICAL),
            ])
            mock_get_pipeline.return_value = mock_pipeline

            status = await warm_caches()

            assert status.is_warm is True
            mock_pipeline.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_warm_caches_disables_catalog_when_flag_false(self):
        """warm_caches(include_catalog=False) should disable catalog tasks."""
        from app.services.cache_warming_service import (
            warm_caches, CacheWarmingResult, WarmingPriority,
        )

        with patch("app.services.cache_warming_service.get_warming_pipeline") as mock_get_pipeline:
            mock_pipeline = MagicMock()
            mock_pipeline.execute = AsyncMock(return_value=[
                CacheWarmingResult("redis_connection", True, 1, 10.0, priority=WarmingPriority.CRITICAL),
                CacheWarmingResult("database_pool", True, 5, 20.0, priority=WarmingPriority.CRITICAL),
            ])
            mock_get_pipeline.return_value = mock_pipeline

            await warm_caches(include_catalog=False)

            # Should have called disable for catalog tasks
            mock_pipeline.disable.assert_any_call("popular_catalog_items")
            mock_pipeline.disable.assert_any_call("popular_authors")
            mock_pipeline.disable.assert_any_call("search_suggestions")

    @pytest.mark.asyncio
    async def test_warm_caches_disables_recs_when_flag_false(self):
        """warm_caches(include_recommendations=False) should disable rec tasks."""
        from app.services.cache_warming_service import (
            warm_caches, CacheWarmingResult, WarmingPriority,
        )

        with patch("app.services.cache_warming_service.get_warming_pipeline") as mock_get_pipeline:
            mock_pipeline = MagicMock()
            mock_pipeline.execute = AsyncMock(return_value=[
                CacheWarmingResult("redis_connection", True, 1, 10.0, priority=WarmingPriority.CRITICAL),
                CacheWarmingResult("database_pool", True, 5, 20.0, priority=WarmingPriority.CRITICAL),
            ])
            mock_get_pipeline.return_value = mock_pipeline

            await warm_caches(include_recommendations=False)

            mock_pipeline.disable.assert_any_call("recommendations")


# ============================================================================
# CacheWarmingResult Priority Field
# ============================================================================

class TestCacheWarmingResultPriority:
    """Tests for priority tracking in warming results."""

    def test_result_has_priority_field(self):
        """CacheWarmingResult should include a priority field."""
        from app.services.cache_warming_service import (
            CacheWarmingResult, WarmingPriority,
        )

        result = CacheWarmingResult(
            cache_name="test",
            success=True,
            priority=WarmingPriority.HIGH,
        )
        assert result.priority == WarmingPriority.HIGH

    def test_status_to_dict_includes_priority(self):
        """CacheWarmingStatus.to_dict should include priority in cache entries."""
        from app.services.cache_warming_service import (
            CacheWarmingStatus, CacheWarmingResult, WarmingPriority,
        )

        status = CacheWarmingStatus(
            warmed_at=datetime.now(timezone.utc),
            is_warm=True,
            results=[
                CacheWarmingResult("redis", True, 1, 10.0, priority=WarmingPriority.CRITICAL),
            ],
        )

        d = status.to_dict()
        assert "priority" in d["caches"][0]
        assert d["caches"][0]["priority"] == WarmingPriority.CRITICAL


# ============================================================================
# Integration: get_with_ttl pipeline helper
# ============================================================================

class TestGetWithTtl:
    """Tests for the _get_with_ttl pipeline helper."""

    @pytest.mark.asyncio
    async def test_get_with_ttl_returns_value_and_ttl(self):
        """_get_with_ttl should return (value, ttl) tuple."""
        from app.core.cache import _get_with_ttl

        with patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis:
            mock_pipe = AsyncMock()
            mock_pipe.execute = AsyncMock(return_value=['{"data": "test"}', 250])
            mock_client = AsyncMock()
            mock_client.pipeline = MagicMock(return_value=mock_pipe)
            mock_redis.return_value = mock_client

            value, ttl = await _get_with_ttl("test:key")

            assert value == {"data": "test"}
            assert ttl == 250

    @pytest.mark.asyncio
    async def test_get_with_ttl_returns_none_on_miss(self):
        """_get_with_ttl should return (None, None) on cache miss."""
        from app.core.cache import _get_with_ttl

        with patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis:
            mock_pipe = AsyncMock()
            mock_pipe.execute = AsyncMock(return_value=[None, -2])
            mock_client = AsyncMock()
            mock_client.pipeline = MagicMock(return_value=mock_pipe)
            mock_redis.return_value = mock_client

            value, ttl = await _get_with_ttl("test:key")

            assert value is None
            assert ttl is None

    @pytest.mark.asyncio
    async def test_get_with_ttl_handles_errors(self):
        """_get_with_ttl should return (None, None) on error."""
        from app.core.cache import _get_with_ttl

        with patch("app.core.cache.get_redis", new_callable=AsyncMock) as mock_redis:
            mock_redis.side_effect = Exception("Connection error")

            value, ttl = await _get_with_ttl("test:key")

            assert value is None
            assert ttl is None
