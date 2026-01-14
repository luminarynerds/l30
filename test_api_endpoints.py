#!/usr/bin/env python3
"""
Quick API endpoint tester for LSC Library
Tests all major API endpoints to identify which are broken
"""
import requests
import sys
from typing import Dict, Tuple

BASE_URL = "https://littleschitt.com/api/v1"

# Test credentials (you'll need to replace with real ones)
TEST_EMAIL = "admin@example.com"
TEST_PASSWORD = "password"

def test_endpoint(method: str, endpoint: str, token: str = None, data: dict = None) -> Tuple[bool, str]:
    """Test a single endpoint"""
    url = f"{BASE_URL}{endpoint}"
    headers = {}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        if method == "GET":
            resp = requests.get(url, headers=headers, timeout=10)
        elif method == "POST":
            resp = requests.post(url, headers=headers, json=data, timeout=10)
        else:
            return False, f"Unknown method: {method}"

        if resp.status_code in [200, 201]:
            return True, f"✓ OK ({resp.status_code})"
        elif resp.status_code == 401:
            return False, f"✗ Unauthorized (401) - Auth issue"
        elif resp.status_code == 403:
            return False, f"✗ Forbidden (403) - Permission issue"
        elif resp.status_code == 404:
            return False, f"✗ Not Found (404)"
        elif resp.status_code == 500:
            return False, f"✗ Server Error (500) - Backend issue"
        else:
            return False, f"✗ HTTP {resp.status_code}"

    except requests.exceptions.ConnectionError:
        return False, "✗ Connection Error"
    except requests.exceptions.Timeout:
        return False, "✗ Timeout"
    except Exception as e:
        return False, f"✗ Error: {str(e)}"


def login() -> str:
    """Attempt to login and get token"""
    print("Attempting login...")
    url = f"{BASE_URL}/auth/login"

    try:
        resp = requests.post(url, json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        }, timeout=10)

        if resp.status_code == 200:
            token = resp.json().get("access_token")
            print(f"✓ Login successful, got token\n")
            return token
        else:
            print(f"✗ Login failed: HTTP {resp.status_code}")
            print(f"Response: {resp.text}\n")
            return None
    except Exception as e:
        print(f"✗ Login error: {e}\n")
        return None


def main():
    print("=" * 70)
    print("LSC Library API Endpoint Tester")
    print("=" * 70)
    print()

    # Try to login
    token = login()

    # Define endpoints to test
    endpoints = {
        "Health": [
            ("GET", "/health", False),
        ],
        "Auth": [
            ("GET", "/auth/me", True),
        ],
        "Acquisition": [
            ("GET", "/acquisition/purchase-orders", True),
            ("GET", "/acquisition/vendors", True),
            ("GET", "/acquisition/funds", True),
            ("GET", "/acquisition/selection-list", True),
        ],
        "AI Tools": [
            ("GET", "/ai-tools", False),
        ],
        "Reading Programs": [
            ("GET", "/reading-programs/programs", True),
            ("GET", "/reading-programs/registrations/my", True),
        ],
        "Reports/Analytics": [
            ("GET", "/reports/circulation/daily", True),
            ("GET", "/reports/analytics/dashboard", True),
        ],
        "Catalog": [
            ("GET", "/catalog/items", False),
        ],
        "Circulation": [
            ("GET", "/circulation/my-checkouts", True),
        ],
    }

    # Test each category
    total = 0
    passed = 0
    failed = 0

    for category, tests in endpoints.items():
        print(f"\n{category}:")
        print("-" * 70)

        for method, endpoint, requires_auth in tests:
            total += 1
            use_token = token if requires_auth else None

            success, message = test_endpoint(method, endpoint, use_token)

            if success:
                passed += 1
            else:
                failed += 1

            auth_marker = "🔒" if requires_auth else "🌐"
            print(f"  {auth_marker} {method:4} {endpoint:40} {message}")

    # Summary
    print("\n" + "=" * 70)
    print(f"Summary: {passed}/{total} passed, {failed}/{total} failed")
    print("=" * 70)

    if failed > 0:
        print("\nNote: Some failures may be expected (e.g., empty data, auth required)")
        sys.exit(1)
    else:
        sys.exit(0)


if __name__ == "__main__":
    main()
