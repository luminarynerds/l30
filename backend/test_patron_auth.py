#!/usr/bin/env python3
"""
Comprehensive API Authentication Test for Patron Workflows

Tests:
1. Login endpoint functionality
2. JWT token generation
3. Protected endpoint access with tokens
4. Circulation endpoints (checkouts, holds)
5. Room booking endpoints (if available)
"""
import asyncio
import json
import sys
from typing import Dict, Optional

import httpx

# API Configuration
BASE_URL = "http://localhost:8000"
API_BASE = f"{BASE_URL}/api/v1"

# Test patron credentials (from create_test_users.py)
TEST_PATRON = {
    "email": "patron@lsc.org",
    "password": "Patron123!",
}

# Color codes for output
GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
BLUE = "\033[94m"
RESET = "\033[0m"


def print_success(msg: str):
    print(f"{GREEN}✓ {msg}{RESET}")


def print_error(msg: str):
    print(f"{RED}✗ {msg}{RESET}")


def print_info(msg: str):
    print(f"{BLUE}ℹ {msg}{RESET}")


def print_warning(msg: str):
    print(f"{YELLOW}⚠ {msg}{RESET}")


class AuthTester:
    """API Authentication Testing Suite"""

    def __init__(self):
        self.client = httpx.AsyncClient(timeout=10.0)
        self.access_token: Optional[str] = None
        self.test_results = []

    async def close(self):
        await self.client.aclose()

    def log_result(self, test_name: str, passed: bool, details: str = ""):
        self.test_results.append({
            "test": test_name,
            "passed": passed,
            "details": details
        })

    async def test_login_endpoint(self) -> bool:
        """Test 1: POST /api/v1/auth/login"""
        print_info("\n=== Test 1: Login Endpoint ===")

        try:
            # OAuth2 expects form data with username/password
            response = await self.client.post(
                f"{API_BASE}/auth/login",
                data={
                    "username": TEST_PATRON["email"],
                    "password": TEST_PATRON["password"],
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_info(f"Response: {json.dumps(data, indent=2)}")

                if "access_token" in data:
                    self.access_token = data["access_token"]
                    token_parts = self.access_token.split(".")
                    print_success(f"Login successful!")
                    print_info(f"Token format: JWT with {len(token_parts)} parts")
                    print_info(f"Token preview: {self.access_token[:50]}...")
                    self.log_result("Login Endpoint", True, "JWT token received")
                    return True
                else:
                    print_error("No access_token in response")
                    self.log_result("Login Endpoint", False, "Missing access_token")
                    return False
            else:
                error_detail = response.json() if response.text else "No response body"
                print_error(f"Login failed: {error_detail}")
                self.log_result("Login Endpoint", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Login error: {str(e)}")
            self.log_result("Login Endpoint", False, str(e))
            return False

    async def test_protected_endpoint_without_auth(self) -> bool:
        """Test 2: Access protected endpoint without authentication"""
        print_info("\n=== Test 2: Protected Endpoint (No Auth) ===")

        try:
            response = await self.client.get(f"{API_BASE}/auth/me")

            if response.status_code == 401:
                print_success("Correctly rejected unauthenticated request")
                self.log_result("Protected Endpoint (No Auth)", True, "401 as expected")
                return True
            else:
                print_warning(f"Unexpected status code: {response.status_code}")
                self.log_result("Protected Endpoint (No Auth)", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Protected Endpoint (No Auth)", False, str(e))
            return False

    async def test_protected_endpoint_with_auth(self) -> bool:
        """Test 3: Access protected endpoint with authentication"""
        print_info("\n=== Test 3: Protected Endpoint (With Auth) ===")

        if not self.access_token:
            print_error("No access token available. Login first.")
            self.log_result("Protected Endpoint (With Auth)", False, "No token")
            return False

        try:
            response = await self.client.get(
                f"{API_BASE}/auth/me",
                headers={"Authorization": f"Bearer {self.access_token}"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_success("Successfully authenticated!")
                print_info(f"User: {data.get('email', 'N/A')}")
                print_info(f"Role: {data.get('role', 'N/A')}")
                print_info(f"Response: {json.dumps(data, indent=2)}")
                self.log_result("Protected Endpoint (With Auth)", True, "Authenticated successfully")
                return True
            else:
                print_error(f"Authentication failed: {response.status_code}")
                print_info(f"Response: {response.text}")
                self.log_result("Protected Endpoint (With Auth)", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Protected Endpoint (With Auth)", False, str(e))
            return False

    async def test_circulation_checkouts(self) -> bool:
        """Test 4: GET /api/v1/circulation/checkouts"""
        print_info("\n=== Test 4: Circulation Checkouts Endpoint ===")

        if not self.access_token:
            print_error("No access token available. Login first.")
            self.log_result("Circulation Checkouts", False, "No token")
            return False

        try:
            response = await self.client.get(
                f"{API_BASE}/circulation/checkouts",
                headers={"Authorization": f"Bearer {self.access_token}"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_success(f"Retrieved checkouts: {len(data)} items")
                if data:
                    print_info(f"Sample checkout: {json.dumps(data[0], indent=2)}")
                self.log_result("Circulation Checkouts", True, f"Retrieved {len(data)} checkouts")
                return True
            else:
                print_error(f"Failed to retrieve checkouts: {response.status_code}")
                print_info(f"Response: {response.text}")
                self.log_result("Circulation Checkouts", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Circulation Checkouts", False, str(e))
            return False

    async def test_circulation_holds(self) -> bool:
        """Test 5: GET /api/v1/circulation/holds"""
        print_info("\n=== Test 5: Circulation Holds Endpoint ===")

        if not self.access_token:
            print_error("No access token available. Login first.")
            self.log_result("Circulation Holds", False, "No token")
            return False

        try:
            response = await self.client.get(
                f"{API_BASE}/circulation/holds",
                headers={"Authorization": f"Bearer {self.access_token}"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_success(f"Retrieved holds: {len(data)} items")
                if data:
                    print_info(f"Sample hold: {json.dumps(data[0], indent=2)}")
                self.log_result("Circulation Holds", True, f"Retrieved {len(data)} holds")
                return True
            else:
                print_error(f"Failed to retrieve holds: {response.status_code}")
                print_info(f"Response: {response.text}")
                self.log_result("Circulation Holds", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Circulation Holds", False, str(e))
            return False

    async def test_circulation_fines(self) -> bool:
        """Test 6: GET /api/v1/circulation/fines"""
        print_info("\n=== Test 6: Circulation Fines Endpoint ===")

        if not self.access_token:
            print_error("No access token available. Login first.")
            self.log_result("Circulation Fines", False, "No token")
            return False

        try:
            response = await self.client.get(
                f"{API_BASE}/circulation/fines",
                headers={"Authorization": f"Bearer {self.access_token}"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_success(f"Retrieved fines: {len(data)} items")
                if data:
                    print_info(f"Sample fine: {json.dumps(data[0], indent=2)}")
                self.log_result("Circulation Fines", True, f"Retrieved {len(data)} fines")
                return True
            else:
                print_error(f"Failed to retrieve fines: {response.status_code}")
                print_info(f"Response: {response.text}")
                self.log_result("Circulation Fines", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Circulation Fines", False, str(e))
            return False

    async def test_room_booking_endpoints(self) -> bool:
        """Test 7: Room booking endpoints (if available)"""
        print_info("\n=== Test 7: Room Booking Endpoints ===")

        if not self.access_token:
            print_error("No access token available. Login first.")
            self.log_result("Room Bookings", False, "No token")
            return False

        try:
            # Try to get available rooms
            response = await self.client.get(
                f"{API_BASE}/rooms",
                headers={"Authorization": f"Bearer {self.access_token}"}
            )

            print_info(f"Status Code: {response.status_code}")

            if response.status_code == 200:
                data = response.json()
                print_success(f"Retrieved rooms: {len(data) if isinstance(data, list) else 'N/A'}")
                self.log_result("Room Bookings", True, "Endpoint accessible")
                return True
            elif response.status_code == 404:
                print_warning("Room booking endpoint not found")
                self.log_result("Room Bookings", True, "Endpoint not implemented (404)")
                return True
            else:
                print_error(f"Failed to retrieve rooms: {response.status_code}")
                print_info(f"Response: {response.text}")
                self.log_result("Room Bookings", False, f"Status {response.status_code}")
                return False

        except Exception as e:
            print_error(f"Error: {str(e)}")
            self.log_result("Room Bookings", False, str(e))
            return False

    def print_summary(self):
        """Print test summary"""
        print_info("\n" + "=" * 60)
        print_info("TEST SUMMARY")
        print_info("=" * 60)

        passed = sum(1 for r in self.test_results if r["passed"])
        total = len(self.test_results)

        for result in self.test_results:
            status = f"{GREEN}PASS{RESET}" if result["passed"] else f"{RED}FAIL{RESET}"
            print(f"{status} - {result['test']}: {result['details']}")

        print_info("=" * 60)
        print_info(f"Results: {passed}/{total} tests passed")

        if passed == total:
            print_success("\n🎉 All tests passed!")
        else:
            print_error(f"\n❌ {total - passed} test(s) failed")

        return passed == total


async def main():
    """Run all authentication tests"""
    print_info("=" * 60)
    print_info("API Authentication Test Suite for Patron Workflows")
    print_info("=" * 60)
    print_info(f"API Base URL: {API_BASE}")
    print_info(f"Test User: {TEST_PATRON['email']}")

    tester = AuthTester()

    try:
        # Run tests in sequence
        await tester.test_login_endpoint()
        await tester.test_protected_endpoint_without_auth()
        await tester.test_protected_endpoint_with_auth()
        await tester.test_circulation_checkouts()
        await tester.test_circulation_holds()
        await tester.test_circulation_fines()
        await tester.test_room_booking_endpoints()

        # Print summary
        all_passed = tester.print_summary()

        # Documentation
        if tester.access_token:
            print_info("\n" + "=" * 60)
            print_info("AUTH DOCUMENTATION")
            print_info("=" * 60)
            print_info("\nHow to get an auth token:")
            print_info("1. POST to /api/v1/auth/login")
            print_info("2. Send form data with 'username' (email) and 'password'")
            print_info("3. Receive JWT token in 'access_token' field")
            print_info("\nSample token format:")
            print_info(f"  {tester.access_token[:80]}...")
            print_info("\nHow to use the token:")
            print_info("  Add header: Authorization: Bearer <token>")
            print_info("\nProtected endpoints that require auth:")
            print_info("  - GET /api/v1/auth/me")
            print_info("  - GET /api/v1/circulation/checkouts")
            print_info("  - GET /api/v1/circulation/holds")
            print_info("  - POST /api/v1/circulation/holds")
            print_info("  - GET /api/v1/circulation/fines")
            print_info("  - POST /api/v1/circulation/checkout")
            print_info("  - POST /api/v1/circulation/return/{checkout_id}")

        sys.exit(0 if all_passed else 1)

    finally:
        await tester.close()


if __name__ == "__main__":
    asyncio.run(main())
