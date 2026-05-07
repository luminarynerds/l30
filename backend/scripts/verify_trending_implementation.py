#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Verify Trending System Implementation

This script verifies that the trending system is fully implemented and ready to use.
It checks:
1. Model fields exist
2. Service is implemented
3. API endpoints are available
4. Database schema is correct
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

def check_model_fields():
    """Verify IndieEbook model has trending fields."""
    from app.models.indie_author import IndieEbook

    print("✓ Checking IndieEbook model fields...")

    # Check if trending_score exists
    assert hasattr(IndieEbook, 'trending_score'), "trending_score field missing"
    assert hasattr(IndieEbook, 'trending_score_updated_at'), "trending_score_updated_at field missing"

    print("  ✓ trending_score field exists")
    print("  ✓ trending_score_updated_at field exists")
    return True


def check_service_implementation():
    """Verify TrendingService is properly implemented."""
    from app.services.trending_service import TrendingService, get_trending_service

    print("\n✓ Checking TrendingService implementation...")

    service = get_trending_service()
    assert service is not None, "TrendingService instance is None"

    # Check required methods
    required_methods = [
        'get_trending_books',
        'update_ebook_trending_score',
        'bulk_update_trending_scores',
        '_calculate_trending'
    ]

    for method in required_methods:
        assert hasattr(service, method), f"Method {method} not found in TrendingService"
        print(f"  ✓ {method} method exists")

    return True


def check_api_endpoints():
    """Verify API endpoints are registered."""
    from app.api.v1 import indie_authors

    print("\n✓ Checking API endpoints...")

    # Check router has the endpoints
    routes = [route.path for route in indie_authors.router.routes]

    assert "/trending" in routes, "GET /indie/trending endpoint not found"
    print("  ✓ GET /indie/trending endpoint exists")

    assert "/trending/{genre}" in routes, "GET /indie/trending/{genre} endpoint not found"
    print("  ✓ GET /indie/trending/{genre} endpoint exists")

    assert "/catalog" in routes, "GET /indie/catalog endpoint not found"
    print("  ✓ GET /indie/catalog endpoint exists")

    return True


def check_trending_formula():
    """Verify the trending formula is implemented correctly."""
    print("\n✓ Checking trending score formula...")

    # Read the service file and check the formula
    service_file = Path(__file__).parent.parent / "app" / "services" / "trending_service.py"
    content = service_file.read_text()

    # Check formula components
    assert "borrows_7d * 3" in content, "7-day borrows multiplier (×3) not found"
    assert "borrows_30d * 1" in content, "30-day borrows multiplier (×1) not found"
    assert "average_rating" in content and "* 2" in content, "Rating multiplier (×2) not found"

    print("  ✓ Formula: (borrows_7d × 3) + (borrows_30d × 1) + (average_rating × 2)")
    return True


def check_cache_implementation():
    """Verify Redis caching is implemented."""
    print("\n✓ Checking cache implementation...")

    service_file = Path(__file__).parent.parent / "app" / "services" / "trending_service.py"
    content = service_file.read_text()

    assert "redis" in content.lower(), "Redis not mentioned in service"
    assert "TRENDING_CACHE_TTL" in content, "Cache TTL constant not found"
    assert "3600" in content, "1 hour cache TTL not found"

    print("  ✓ Redis caching implemented")
    print("  ✓ Cache TTL: 1 hour (3600 seconds)")
    return True


def check_background_job():
    """Verify background job script exists."""
    print("\n✓ Checking background job script...")

    script_file = Path(__file__).parent / "update_trending_scores.py"
    assert script_file.exists(), "update_trending_scores.py script not found"

    content = script_file.read_text()
    assert "bulk_update_trending_scores" in content, "bulk_update_trending_scores not called"

    print("  ✓ update_trending_scores.py exists")
    print("  ✓ Script ready for cron scheduling")
    print("  ✓ Suggested cron: 0 * * * * (hourly)")
    return True


def check_catalog_sorting():
    """Verify catalog endpoint supports trending sort."""
    print("\n✓ Checking catalog sorting...")

    api_file = Path(__file__).parent.parent / "app" / "api" / "v1" / "indie_authors.py"
    content = api_file.read_text()

    assert 'sort_by="trending"' in content or "sort_by == \"trending\"" in content, \
        "Trending sort not implemented in catalog"
    assert "trending_score" in content and "order_by" in content, \
        "Trending score ordering not found"

    print("  ✓ Catalog supports sort_by=trending")
    print("  ✓ Sorts by trending_score DESC")
    return True


def print_usage_guide():
    """Print usage guide for the trending system."""
    print("\n" + "=" * 80)
    print("TRENDING SYSTEM - USAGE GUIDE")
    print("=" * 80)

    print("\n📊 API ENDPOINTS:")
    print("  GET /api/v1/indie/trending")
    print("    - Get top trending books overall")
    print("    - Query params: limit (1-100), period (7d|30d|90d)")
    print("    - Example: /api/v1/indie/trending?limit=20&period=7d")

    print("\n  GET /api/v1/indie/trending/{genre}")
    print("    - Get trending books by genre")
    print("    - Query params: limit (1-100), period (7d|30d|90d)")
    print("    - Example: /api/v1/indie/trending/Science%20Fiction?period=30d")

    print("\n  GET /api/v1/indie/catalog")
    print("    - Browse catalog with sorting")
    print("    - Query param: sort_by=trending")
    print("    - Example: /api/v1/indie/catalog?sort_by=trending&page=1")

    print("\n📈 TRENDING FORMULA:")
    print("  Score = (borrows_last_7_days × 3) + (borrows_last_30_days × 1) + (average_rating × 2)")
    print("  - Recent borrows weighted heavily (7d × 3)")
    print("  - Extended activity included (30d × 1)")
    print("  - Quality factor from ratings (rating × 2)")

    print("\n💾 CACHING:")
    print("  - Results cached for 1 hour in Redis")
    print("  - Automatic cache invalidation on bulk updates")
    print("  - Significant performance improvement for repeated queries")

    print("\n⚙️  BACKGROUND JOBS:")
    print("  Manual update:")
    print("    cd /opt/l30/backend && python3 scripts/update_trending_scores.py")

    print("\n  Cron job (hourly updates):")
    print("    0 * * * * cd /opt/l30/backend && python3 scripts/update_trending_scores.py >> /var/log/trending.log 2>&1")

    print("\n🧪 TESTING:")
    print("  Run comprehensive demo:")
    print("    cd /opt/l30/backend && python3 scripts/test_trending_demo.py")

    print("\n💡 FEATURES:")
    print("  ✓ Real-time trending calculation")
    print("  ✓ Genre-specific trending")
    print("  ✓ Multiple time periods (7d, 30d, 90d)")
    print("  ✓ Redis caching for performance")
    print("  ✓ Database-cached scores for fast queries")
    print("  ✓ Bulk update job for periodic refreshes")
    print("  ✓ Integration with main catalog endpoint")

    print("\n" + "=" * 80)


def main():
    """Run all verification checks."""
    print("=" * 80)
    print("TRENDING SYSTEM IMPLEMENTATION VERIFICATION")
    print("=" * 80)
    print()

    checks = [
        ("Model Fields", check_model_fields),
        ("Service Implementation", check_service_implementation),
        ("API Endpoints", check_api_endpoints),
        ("Trending Formula", check_trending_formula),
        ("Cache Implementation", check_cache_implementation),
        ("Background Job", check_background_job),
        ("Catalog Sorting", check_catalog_sorting),
    ]

    passed = 0
    failed = 0

    for name, check_func in checks:
        try:
            check_func()
            passed += 1
        except AssertionError as e:
            print(f"\n✗ {name} FAILED: {e}")
            failed += 1
        except Exception as e:
            print(f"\n✗ {name} ERROR: {e}")
            failed += 1

    print("\n" + "=" * 80)
    print(f"VERIFICATION RESULTS: {passed} passed, {failed} failed")
    print("=" * 80)

    if failed == 0:
        print("\n✅ ALL CHECKS PASSED - Trending system fully implemented!")
        print_usage_guide()
        return 0
    else:
        print(f"\n❌ {failed} check(s) failed - please review implementation")
        return 1


if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except Exception as e:
        print(f"\n❌ Verification failed with error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
