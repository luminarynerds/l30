#!/usr/bin/env python3
"""
Test actual API connectivity between frontend expectations and backend reality
"""

import asyncio
import sys
from pathlib import Path

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent))

from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)

def test_endpoint(method: str, path: str, description: str):
    """Test a single endpoint"""
    try:
        if method == "GET":
            response = client.get(path)
        elif method == "POST":
            response = client.post(path, json={})
        elif method == "PUT":
            response = client.put(path, json={})
        elif method == "DELETE":
            response = client.delete(path)
        else:
            print(f"❌ {method} {path} - Unknown method")
            return False

        # Check if endpoint exists (not 404)
        if response.status_code == 404:
            print(f"❌ {method} {path} - NOT FOUND - {description}")
            return False
        elif response.status_code in [401, 403]:
            print(f"✅ {method} {path} - EXISTS (auth required) - {description}")
            return True
        elif response.status_code < 500:
            print(f"✅ {method} {path} - EXISTS (status {response.status_code}) - {description}")
            return True
        else:
            print(f"⚠️  {method} {path} - SERVER ERROR ({response.status_code}) - {description}")
            return False
    except Exception as e:
        print(f"❌ {method} {path} - ERROR: {e}")
        return False

def main():
    print("=" * 80)
    print("API CONNECTIVITY TEST")
    print("Testing critical endpoints expected by frontend")
    print("=" * 80)
    print()

    # Critical circulation endpoints
    print("### CIRCULATION ENDPOINTS ###")
    circulation_tests = [
        ("GET", "/api/v1/circulation/checkouts", "User checkouts list"),
        ("GET", "/api/v1/circulation/checkouts/active", "Active checkouts"),
        ("GET", "/api/v1/circulation/holds", "User holds list"),
        ("GET", "/api/v1/circulation/history", "Checkout history"),
        ("GET", "/api/v1/circulation/fines", "User fines"),
        ("GET", "/api/v1/circulation/fines/summary", "Fines summary"),
        ("POST", "/api/v1/circulation/checkout", "Checkout item"),
        ("POST", "/api/v1/circulation/checkin", "Checkin item"),
        ("POST", "/api/v1/circulation/holds", "Place hold"),
        ("POST", "/api/v1/circulation/renew/1", "Renew item"),
        ("DELETE", "/api/v1/circulation/holds/1", "Cancel hold"),
    ]

    results = []
    for method, path, desc in circulation_tests:
        results.append(test_endpoint(method, path, desc))

    print()
    print("### CATALOG ENDPOINTS ###")
    catalog_tests = [
        ("GET", "/api/v1/catalog", "Catalog list"),
        ("GET", "/api/v1/catalog/1", "Catalog item detail"),
        ("GET", "/api/v1/catalog/barcode/123", "Lookup by barcode"),
    ]

    for method, path, desc in catalog_tests:
        results.append(test_endpoint(method, path, desc))

    print()
    print("### AUTH ENDPOINTS ###")
    auth_tests = [
        ("POST", "/api/v1/auth/login", "Login"),
        ("POST", "/api/v1/auth/register", "Register"),
        ("GET", "/api/v1/auth/me", "Current user"),
    ]

    for method, path, desc in auth_tests:
        results.append(test_endpoint(method, path, desc))

    print()
    print("### STAFF ENDPOINTS ###")
    staff_tests = [
        ("GET", "/api/v1/staff/dashboard", "Staff dashboard"),
        ("GET", "/api/v1/staff/patrons", "Patron list"),
    ]

    for method, path, desc in staff_tests:
        results.append(test_endpoint(method, path, desc))

    print()
    print("=" * 80)
    print(f"SUMMARY: {sum(results)}/{len(results)} endpoints found")
    print("=" * 80)

    if sum(results) < len(results):
        print("\n⚠️  Some endpoints are missing or misconfigured")
        return 1
    else:
        print("\n✅ All critical endpoints are accessible!")
        return 0

if __name__ == "__main__":
    exit(main())
