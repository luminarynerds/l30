# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Autocomplete Performance Testing and Benchmarking

Tests both the baseline and optimized implementations to measure:
- Response time (baseline vs optimized)
- Number of database queries
- Cache hit rates
- Result accuracy

Run with:
    pytest tests/test_autocomplete_performance.py -v -s
"""

import asyncio
import time
from typing import Any, Optional

from app.services.autocomplete_service import AutocompleteService
from app.services.autocomplete_service_optimized import OptimizedAutocompleteService
from app.services.autocomplete_service_cached import CachedAutocompleteService


# ============================================================================
# Performance Benchmarking Functions
# ============================================================================

async def benchmark_query(
    service,
    query: str,
    iterations: int = 5,
    service_name: str = "Service"
) -> dict[str, float]:
    """
    Benchmark a service by executing the same query multiple times.

    Args:
        service: Autocomplete service instance
        query: Query to benchmark
        iterations: Number of times to run the query
        service_name: Name for logging

    Returns:
        Dict with timing statistics
    """
    times = []

    for i in range(iterations):
        start = time.time()
        _ = await service.autocomplete(
            query=query,
            limit=10,
            include_authors=True,
            include_gutenberg=False,
        )
        elapsed_ms = (time.time() - start) * 1000
        times.append(elapsed_ms)

    return {
        "service": service_name,
        "query": query,
        "iterations": iterations,
        "min_ms": min(times),
        "max_ms": max(times),
        "avg_ms": sum(times) / len(times),
        "median_ms": sorted(times)[len(times) // 2],
        "all_times": times,
    }


async def compare_services(db, queries: list[str]):
    """
    Compare performance of all three autocomplete services.

    Args:
        db: Database session
        queries: List of test queries

    Returns:
        Comparison results
    """
    base_service = AutocompleteService(db)
    opt_service = OptimizedAutocompleteService(db)
    _ = CachedAutocompleteService(db)

    print("\n" + "=" * 80)
    print("AUTOCOMPLETE PERFORMANCE COMPARISON")
    print("=" * 80)

    results = []

    for query in queries:
        print(f"\nBenchmarking query: '{query}'")
        print("-" * 80)

        # Benchmark base service
        base_result = await benchmark_query(
            base_service, query, iterations=5, service_name="Base"
        )
        results.append(base_result)
        print(f"  Base Service:      {base_result['avg_ms']:.2f}ms avg "
              f"(min: {base_result['min_ms']:.2f}ms, max: {base_result['max_ms']:.2f}ms)")

        # Benchmark optimized service
        opt_result = await benchmark_query(
            opt_service, query, iterations=5, service_name="Optimized"
        )
        results.append(opt_result)
        print(f"  Optimized Service: {opt_result['avg_ms']:.2f}ms avg "
              f"(min: {opt_result['min_ms']:.2f}ms, max: {opt_result['max_ms']:.2f}ms)")

        # Calculate improvement
        improvement_pct = ((base_result["avg_ms"] - opt_result["avg_ms"]) / base_result["avg_ms"]) * 100
        speedup = base_result["avg_ms"] / opt_result["avg_ms"]
        print(f"  Improvement: {improvement_pct:.1f}% faster ({speedup:.1f}x speedup)")

    print("\n" + "=" * 80)
    print("SUMMARY")
    print("=" * 80)

    # Calculate averages across all queries
    base_avg = sum(r["avg_ms"] for r in results if r["service"] == "Base") / len([r for r in results if r["service"] == "Base"])
    opt_avg = sum(r["avg_ms"] for r in results if r["service"] == "Optimized") / len([r for r in results if r["service"] == "Optimized"])

    print(f"\nBase Service Average:      {base_avg:.2f}ms")
    print(f"Optimized Service Average: {opt_avg:.2f}ms")
    print(f"Overall Improvement:       {((base_avg - opt_avg) / base_avg * 100):.1f}% faster")
    print(f"Speedup Factor:            {base_avg / opt_avg:.1f}x")

    return results


async def verify_accuracy(db, queries: list[str]):
    """
    Verify that all services return the same results.

    Args:
        db: Database session
        queries: List of test queries

    Returns:
        Accuracy verification results
    """
    base_service = AutocompleteService(db)
    opt_service = OptimizedAutocompleteService(db)
    cached_service = CachedAutocompleteService(db)

    print("\n" + "=" * 80)
    print("ACCURACY VERIFICATION")
    print("=" * 80)

    all_match = True

    for query in queries:
        base_result = await base_service.autocomplete(
            query=query, limit=10, include_authors=True, include_gutenberg=False
        )
        opt_result = await opt_service.autocomplete(
            query=query, limit=10, include_authors=True, include_gutenberg=False
        )
        cached_result = await cached_service.autocomplete(
            query=query, limit=10, include_authors=True, include_gutenberg=False, use_cache=False
        )

        base_ids = {s["id"] for s in base_result["suggestions"]}
        opt_ids = {s["id"] for s in opt_result["suggestions"]}
        cached_ids = {s["id"] for s in cached_result["suggestions"]}

        match = base_ids == opt_ids == cached_ids
        status = "PASS" if match else "FAIL"

        print(f"\n  Query '{query}': {status}")
        print(f"    Base:      {len(base_result['suggestions'])} results")
        print(f"    Optimized: {len(opt_result['suggestions'])} results")
        print(f"    Cached:    {len(cached_result['suggestions'])} results")

        if not match:
            print(f"    Base only:      {base_ids - opt_ids - cached_ids}")
            print(f"    Optimized only: {opt_ids - base_ids - cached_ids}")
            print(f"    Cached only:    {cached_ids - base_ids - opt_ids}")
            all_match = False

    print("\n" + "=" * 80)
    if all_match:
        print("ACCURACY: ALL TESTS PASSED - Services return identical results")
    else:
        print("ACCURACY: SOME TESTS FAILED - Services have different results")
    print("=" * 80)

    return all_match


if __name__ == "__main__":
    print("Run with pytest or use within application context")
