#!/usr/bin/env python3
"""
Quick integration test for the unified item issues service.

This script tests the service layer without requiring a database,
just to verify imports and basic structure are correct.
"""

import sys
from pathlib import Path

# Add the backend to path
sys.path.insert(0, str(Path(__file__).parent))

def test_imports():
    """Test that all modules import successfully."""
    try:
        from app.services.item_issues_unified_service import (
            ItemIssuesUnifiedService,
            UnifiedItemIssue,
        )
        print("✓ Service imports successful")

        from app.schemas.item_issues_unified import (
            UnifiedItemIssueResponse,
            UnifiedItemIssuesListResponse,
            UpdateStatusRequest,
            BulkUpdateStatusRequest,
            ContactPatronRequest,
        )
        print("✓ Schema imports successful")

        from app.api.v1.staff_lost_damaged.item_issues_unified import router
        print("✓ API endpoint imports successful")

        return True
    except ImportError as e:
        print(f"✗ Import failed: {e}")
        return False


def test_unified_item_issue_dataclass():
    """Test UnifiedItemIssue dataclass structure."""
    from app.services.item_issues_unified_service import UnifiedItemIssue
    from datetime import datetime, timezone

    try:
        issue = UnifiedItemIssue(
            id=1,
            issue_type="lost",
            status="reported",
            patron_id=123,
            patron_name="John Doe",
            patron_email="john@example.com",
            item_title="The Great Gatsby",
            item_copy_id=456,
            reported_at=datetime.now(timezone.utc),
            reported_by_id=789,
            reported_by_name="Staff Member",
            lost_type="lost_by_patron",
            replacement_cost=25.00,
        )

        assert issue.id == 1
        assert issue.issue_type == "lost"
        assert issue.patron_name == "John Doe"
        print("✓ UnifiedItemIssue dataclass works correctly")
        return True
    except Exception as e:
        print(f"✗ UnifiedItemIssue test failed: {e}")
        return False


def test_response_schema():
    """Test Pydantic response schemas."""
    from app.schemas.item_issues_unified import UnifiedItemIssueResponse
    from datetime import datetime, timezone

    try:
        response = UnifiedItemIssueResponse(
            id=1,
            issue_type="lost",
            status="reported",
            patron_id=123,
            patron_name="John Doe",
            patron_email="john@example.com",
            item_title="The Great Gatsby",
            item_copy_id=456,
            reported_at=datetime.now(timezone.utc),
            reported_by_id=789,
            reported_by_name="Staff Member",
            lost_type="lost_by_patron",
            replacement_cost=25.00,
            days_since_reported=5,
        )

        # Test serialization
        data = response.model_dump()
        assert data["id"] == 1
        assert data["issue_type"] == "lost"
        print("✓ Response schema serialization works")
        return True
    except Exception as e:
        print(f"✗ Response schema test failed: {e}")
        return False


def main():
    """Run all tests."""
    print("=" * 60)
    print("Unified Item Issues Service - Integration Test")
    print("=" * 60)
    print()

    tests = [
        ("Import Test", test_imports),
        ("UnifiedItemIssue Dataclass", test_unified_item_issue_dataclass),
        ("Response Schema", test_response_schema),
    ]

    results = []
    for test_name, test_func in tests:
        print(f"Running: {test_name}")
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"✗ {test_name} crashed: {e}")
            results.append((test_name, False))
        print()

    print("=" * 60)
    print("Test Results")
    print("=" * 60)
    for test_name, result in results:
        status = "PASS" if result else "FAIL"
        print(f"{test_name}: {status}")

    passed = sum(1 for _, r in results if r)
    total = len(results)
    print()
    print(f"Summary: {passed}/{total} tests passed")

    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
