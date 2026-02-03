"""
Additional pytest fixtures and configuration for 405 error prevention tests.

This module extends the main conftest.py with fixtures specifically for
endpoint method testing. It can be imported by tests that need additional
fixtures beyond those in the main conftest.py.

Usage:
    from conftest_405 import custom_fixture
"""

import pytest
import json
from typing import Dict, List, Set, Optional
from pathlib import Path
from collections import defaultdict


@pytest.fixture(scope="session")
def endpoint_report_data() -> Dict:
    """Load the endpoint analysis report data."""
    report_path = Path(__file__).parent.parent.parent.parent / "route_analysis_report.json"

    if not report_path.exists():
        return {
            "total_endpoints": 0,
            "total_issues": 0,
            "method_stats": {},
            "endpoints": [],
            "issues": [],
        }

    try:
        with open(report_path, 'r') as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError) as e:
        print(f"Warning: Could not load route analysis report: {e}")
        return {
            "total_endpoints": 0,
            "total_issues": 0,
            "method_stats": {},
            "endpoints": [],
            "issues": [],
        }


@pytest.fixture(scope="session")
def endpoint_methods_map(endpoint_report_data) -> Dict[str, Set[str]]:
    """Create a map of endpoint paths to supported methods."""
    methods_map = defaultdict(set)

    for endpoint in endpoint_report_data.get("endpoints", []):
        path = endpoint.get("path", "")
        if path:
            methods = set(endpoint.get("methods", []))
            methods_map[path].update(methods)

    # Also collect from issues
    for issue in endpoint_report_data.get("issues", []):
        path = issue.get("path", "")
        if path:
            current_methods = set(issue.get("current_methods", []))
            methods_map[path].update(current_methods)

    return dict(methods_map)


@pytest.fixture(scope="session")
def high_traffic_endpoints(endpoint_report_data) -> List[str]:
    """Get list of high-traffic endpoint patterns."""
    high_traffic_patterns = [
        "/users",
        "/books",
        "/catalog",
        "/circulation",
        "/checkouts",
        "/holds",
        "/fines",
        "/reading-lists",
        "/reviews",
        "/search",
    ]

    # Filter to those that exist in the analysis
    available_endpoints = [ep.get("path", "") for ep in endpoint_report_data.get("endpoints", [])]

    return [
        pattern for pattern in high_traffic_patterns
        if any(pattern.lower() in ep.lower() for ep in available_endpoints)
    ]


@pytest.fixture
def method_test_data() -> Dict:
    """Provide common test data for method testing."""
    return {
        "valid_json": {"test": "data"},
        "invalid_json": {"": ""},
        "missing_required": {},
        "extra_fields": {"field": "value", "extra_unexpected": "field"},
    }


@pytest.fixture
def expected_error_codes() -> Dict[str, List[int]]:
    """Define expected error codes for different scenarios."""
    return {
        "missing_resource": [404, 410],
        "unauthorized": [401, 403],
        "invalid_input": [400, 422],
        "method_not_supported": [405],  # This should NOT occur in valid scenarios
        "success": [200, 201, 204],
    }


@pytest.fixture
def mock_endpoint_data() -> Dict:
    """Provide mock data for testing various endpoint scenarios."""
    return {
        "user_id": "550e8400-e29b-41d4-a716-446655440000",
        "email": "test@example.com",
        "name": "Test User",
        "resource_id": "123456",
        "title": "Test Resource",
        "description": "A test resource for endpoint testing",
    }


class EndpointValidator:
    """Utilities for validating endpoint configurations."""

    @staticmethod
    def has_method_support(methods: Set[str], required_method: str) -> bool:
        """Check if endpoint supports required method."""
        return required_method.upper() in methods

    @staticmethod
    def has_crud_consistency(methods: Set[str]) -> bool:
        """Check if endpoint follows CRUD consistency patterns."""
        # If has update/delete, should have read
        if ("PUT" in methods or "DELETE" in methods) and "GET" not in methods:
            return False

        # If has create without read, might be questionable
        # (but valid in some cases)

        return True

    @staticmethod
    def get_missing_methods(current: Set[str], expected: Set[str]) -> Set[str]:
        """Get missing methods from expected set."""
        return expected - current

    @staticmethod
    def validate_no_405(status_code: int) -> bool:
        """Validate that status code is not 405."""
        return status_code != 405


@pytest.fixture
def endpoint_validator() -> EndpointValidator:
    """Provide endpoint validation utilities."""
    return EndpointValidator()


# Test markers and hooks

def pytest_configure(config):
    """Configure pytest with custom markers for 405 tests."""
    config.addinivalue_line(
        "markers",
        "405_prevention: Tests to prevent HTTP 405 errors"
    )
    config.addinivalue_line(
        "markers",
        "endpoint_methods: Tests for endpoint HTTP method support"
    )
    config.addinivalue_line(
        "markers",
        "high_traffic: Tests for high-traffic endpoints"
    )


@pytest.fixture(scope="session", autouse=True)
def log_test_environment(endpoint_report_data):
    """Log test environment information at session start."""
    print("\n" + "="*80)
    print("HTTP 405 ERROR PREVENTION TEST SUITE")
    print("="*80)

    total_endpoints = endpoint_report_data.get("total_endpoints", 0)
    total_issues = endpoint_report_data.get("total_issues", 0)
    method_stats = endpoint_report_data.get("method_stats", {})

    print(f"\nEndpoint Analysis:")
    print(f"  Total Endpoints: {total_endpoints}")
    print(f"  Total Issues: {total_issues}")
    print(f"  Coverage: {100 * (1 - total_issues/total_endpoints if total_endpoints > 0 else 0):.1f}%")

    print(f"\nHTTP Method Distribution:")
    for method in ["GET", "POST", "PUT", "PATCH", "DELETE"]:
        count = method_stats.get(method, 0)
        if count > 0:
            pct = 100 * count / total_endpoints if total_endpoints > 0 else 0
            print(f"  {method:6s}: {count:4d} endpoints ({pct:5.1f}%)")

    print("\n" + "="*80 + "\n")


# Session-scoped test report

@pytest.fixture(scope="session", autouse=True)
def generate_session_report(endpoint_report_data, request):
    """Generate a session report with endpoint method analysis."""
    report_lines = []

    report_lines.append("="*80)
    report_lines.append("HTTP 405 PREVENTION TEST SESSION REPORT")
    report_lines.append("="*80)

    total_endpoints = endpoint_report_data.get("total_endpoints", 0)
    total_issues = endpoint_report_data.get("total_issues", 0)

    report_lines.extend([
        f"\nSession Information:",
        f"  Test Framework: pytest",
        f"  Python Version: {__import__('sys').version.split()[0]}",
        f"  FastAPI Version: {__import__('fastapi').__version__}",
        f"\nEndpoint Statistics:",
        f"  Total Endpoints Analyzed: {total_endpoints}",
        f"  Issues Identified: {total_issues}",
    ])

    # Write to file after session completes
    report_path = Path(__file__).parent.parent.parent.parent / "test_session_report.txt"

    def write_report():
        with open(report_path, 'w') as f:
            f.write("\n".join(report_lines))
            f.write("\n")

    request.addfinalizer(write_report)

    return "\n".join(report_lines)


if __name__ == "__main__":
    # For manual testing/debugging
    print("This module provides fixtures for 405 error prevention tests.")
    print("Run with: pytest -c pytest_405.ini app/tests/test_endpoint_methods.py")
