#!/usr/bin/env python3
"""
Test Priority 0 Critical Blockers - All Essential Endpoints

Tests all Priority 0 endpoints that librarians need to work:
1. User/Patron Management
2. Staff Interface
3. Core Circulation
4. Staff Circulation
"""

import asyncio
import json
from datetime import datetime, timezone
from httpx import AsyncClient

# Configuration
API_URL = "http://localhost:8000/api/v1"
ADMIN_EMAIL = "admin@library.local"
ADMIN_PASSWORD = "TestPassword123!"
STAFF_EMAIL = "staff@library.local"
PATRON_EMAIL = "patron@library.local"

# Global tokens
ADMIN_TOKEN = None
STAFF_TOKEN = None
PATRON_TOKEN = None

# Test results
RESULTS = {
    "passed": [],
    "failed": [],
    "total": 0,
}


def print_header(text):
    """Print section header."""
    print(f"\n{'='*70}")
    print(f"  {text}")
    print(f"{'='*70}\n")


def print_test(endpoint, method, status):
    """Print test result."""
    symbol = "✓" if status == "PASS" else "✗"
    print(f"  {symbol} {method:6} {endpoint:50} [{status}]")


async def login(email: str, password: str, client: AsyncClient) -> str:
    """Authenticate and return access token."""
    response = await client.post(
        f"{API_URL}/auth/login",
        data={"username": email, "password": password},
    )
    if response.status_code == 200:
        return response.json()["access_token"]
    else:
        print(f"  ERROR: Failed to login {email}: {response.status_code}")
        print(f"  Response: {response.text}")
        return None


async def test_endpoint(
    client: AsyncClient,
    method: str,
    endpoint: str,
    token: str,
    body: dict = None,
    params: dict = None,
    expected_status: int = 200,
) -> bool:
    """Test a single endpoint."""
    headers = {"Authorization": f"Bearer {token}"} if token else {}

    try:
        if method == "GET":
            response = await client.get(endpoint, headers=headers, params=params)
        elif method == "POST":
            response = await client.post(endpoint, headers=headers, json=body, params=params)
        elif method == "PUT":
            response = await client.put(endpoint, headers=headers, json=body)
        elif method == "DELETE":
            response = await client.delete(endpoint, headers=headers)
        else:
            return False

        success = response.status_code == expected_status
        status = "PASS" if success else f"FAIL ({response.status_code})"

        # Show relative path for cleaner output
        rel_endpoint = endpoint.replace(API_URL, "")
        print_test(rel_endpoint, method, status)

        if not success:
            print(f"    Expected: {expected_status}, Got: {response.status_code}")
            if response.status_code >= 400:
                print(f"    Response: {response.text[:200]}")

        return success
    except Exception as e:
        rel_endpoint = endpoint.replace(API_URL, "")
        print_test(rel_endpoint, method, f"ERROR: {str(e)[:30]}")
        return False


async def main():
    """Run all Priority 0 endpoint tests."""
    global ADMIN_TOKEN, STAFF_TOKEN, PATRON_TOKEN

    async with AsyncClient(timeout=10.0) as client:
        print_header("TEAM DELTA MISSION: Priority 0 Critical Blockers Test")

        # Step 1: Authentication
        print_header("Step 1: Authentication Setup")
        print("Logging in users...")

        ADMIN_TOKEN = await login(ADMIN_EMAIL, ADMIN_PASSWORD, client)
        STAFF_TOKEN = await login(STAFF_EMAIL, STAFF_PASSWORD, client)
        PATRON_TOKEN = await login(PATRON_EMAIL, PATRON_PASSWORD, client)

        if not ADMIN_TOKEN:
            print("\n  ERROR: Failed to authenticate admin user. Aborting tests.")
            return

        print(f"\n  Admin token: {ADMIN_TOKEN[:20]}...")
        print(f"  Staff token: {STAFF_TOKEN[:20] if STAFF_TOKEN else 'FAILED'}...")
        print(f"  Patron token: {PATRON_TOKEN[:20] if PATRON_TOKEN else 'FAILED'}...")

        # Step 2: User Management Tests
        print_header("Step 2: User/Patron Management Endpoints")

        # GET /api/v1/users - list all users
        result = await test_endpoint(
            client, "GET", f"{API_URL}/users", ADMIN_TOKEN, params={"limit": 10}
        )
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /users")
        else: RESULTS["failed"].append("GET /users")

        # GET /api/v1/users/me - current user
        result = await test_endpoint(client, "GET", f"{API_URL}/users/me", ADMIN_TOKEN)
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /users/me")
        else: RESULTS["failed"].append("GET /users/me")

        # GET /api/v1/users/{id} - specific user
        # First get a user ID from the list
        response = await client.get(
            f"{API_URL}/users",
            headers={"Authorization": f"Bearer {ADMIN_TOKEN}"},
            params={"limit": 1},
        )
        if response.status_code == 200 and response.json()["users"]:
            user_id = response.json()["users"][0]["id"]
            result = await test_endpoint(
                client, "GET", f"{API_URL}/users/{user_id}", ADMIN_TOKEN
            )
            RESULTS["total"] += 1
            if result: RESULTS["passed"].append("GET /users/{id}")
            else: RESULTS["failed"].append("GET /users/{id}")

        # PUT /api/v1/users/{id} - update user
        if response.status_code == 200 and response.json()["users"]:
            user_id = response.json()["users"][0]["id"]
            result = await test_endpoint(
                client,
                "PUT",
                f"{API_URL}/users/{user_id}",
                ADMIN_TOKEN,
                body={"phone": "+1-555-0123"},
            )
            RESULTS["total"] += 1
            if result: RESULTS["passed"].append("PUT /users/{id}")
            else: RESULTS["failed"].append("PUT /users/{id}")

        # Step 3: Staff Interface Tests
        print_header("Step 3: Staff Interface Endpoints")

        # GET /api/v1/staff - list all staff
        result = await test_endpoint(
            client, "GET", f"{API_URL}/staff", STAFF_TOKEN, params={"limit": 10}
        )
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /staff")
        else: RESULTS["failed"].append("GET /staff")

        # GET /api/v1/staff/{id} - specific staff member
        response = await client.get(
            f"{API_URL}/staff",
            headers={"Authorization": f"Bearer {STAFF_TOKEN}"},
            params={"limit": 1},
        )
        if response.status_code == 200 and response.json()["staff"]:
            staff_id = response.json()["staff"][0]["id"]
            result = await test_endpoint(
                client, "GET", f"{API_URL}/staff/{staff_id}", STAFF_TOKEN
            )
            RESULTS["total"] += 1
            if result: RESULTS["passed"].append("GET /staff/{id}")
            else: RESULTS["failed"].append("GET /staff/{id}")

        # Step 4: Core Circulation Tests
        print_header("Step 4: Core Circulation Endpoints")

        # GET /api/v1/circulation/checkouts/active - view active checkouts
        result = await test_endpoint(
            client,
            "GET",
            f"{API_URL}/circulation/checkouts/active",
            PATRON_TOKEN if PATRON_TOKEN else ADMIN_TOKEN,
            params={"page": 1},
        )
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /circulation/checkouts/active")
        else: RESULTS["failed"].append("GET /circulation/checkouts/active")

        # GET /api/v1/circulation/checkouts - alternative active checkouts
        result = await test_endpoint(
            client,
            "GET",
            f"{API_URL}/circulation/checkouts",
            PATRON_TOKEN if PATRON_TOKEN else ADMIN_TOKEN,
            params={"page": 1},
        )
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /circulation/checkouts")
        else: RESULTS["failed"].append("GET /circulation/checkouts")

        # POST /api/v1/circulation/checkout - checkout item
        # This would require a valid item_id and patron
        print("  (Skipping POST /circulation/checkout - requires valid item setup)")

        # POST /api/v1/circulation/checkin - return item
        # This would require an active checkout
        print("  (Skipping POST /circulation/checkin - requires active checkout)")

        # Step 5: Staff Circulation Tests
        print_header("Step 5: Staff Circulation Endpoints")

        # GET /api/v1/staff/checkouts - view all checkouts
        result = await test_endpoint(
            client, "GET", f"{API_URL}/staff/checkouts", STAFF_TOKEN, params={"limit": 10}
        )
        RESULTS["total"] += 1
        if result: RESULTS["passed"].append("GET /staff/checkouts")
        else: RESULTS["failed"].append("GET /staff/checkouts")

        # Summary
        print_header("Test Summary")
        print(f"  Total Tests: {RESULTS['total']}")
        print(f"  Passed: {len(RESULTS['passed'])}")
        print(f"  Failed: {len(RESULTS['failed'])}")

        if RESULTS["passed"]:
            print(f"\n  PASSED TESTS:")
            for test in RESULTS["passed"]:
                print(f"    ✓ {test}")

        if RESULTS["failed"]:
            print(f"\n  FAILED TESTS:")
            for test in RESULTS["failed"]:
                print(f"    ✗ {test}")

        pass_rate = (len(RESULTS["passed"]) / RESULTS["total"] * 100) if RESULTS["total"] > 0 else 0
        print(f"\n  Pass Rate: {pass_rate:.1f}%")

        if len(RESULTS["failed"]) == 0:
            print("\n  STATUS: ALL TESTS PASSED!")
        else:
            print(f"\n  STATUS: {len(RESULTS['failed'])} TEST(S) FAILED")


if __name__ == "__main__":
    asyncio.run(main())
