#!/bin/bash

# Test script for validating endpoint fixes
# Run this script after deploying the fixes

set -e

BASE_URL="http://localhost:8000/api/v1"
ADMIN_TOKEN="${ADMIN_TOKEN:-}"
STAFF_TOKEN="${STAFF_TOKEN:-}"
USER_TOKEN="${USER_TOKEN:-}"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "LSC Endpoint Fix Validation Test"
echo "=================================="
echo ""

# Helper function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local token=$3
    local description=$4

    echo -n "Testing: $description... "

    if [ -z "$token" ]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$BASE_URL$endpoint" \
            -H "Authorization: Bearer $token")
    fi

    status_code=$(echo "$response" | tail -n 1)
    body=$(echo "$response" | sed '$d')

    if [[ "$status_code" =~ ^(200|201|204)$ ]]; then
        echo -e "${GREEN}✓ PASS${NC} (HTTP $status_code)"
        return 0
    elif [[ "$status_code" == "405" ]]; then
        echo -e "${RED}✗ FAIL${NC} (HTTP 405 - Method Not Allowed)"
        return 1
    elif [[ "$status_code" == "422" ]]; then
        echo -e "${RED}✗ FAIL${NC} (HTTP 422 - Validation Error)"
        echo "  Response: $body"
        return 1
    elif [[ "$status_code" == "500" ]]; then
        echo -e "${RED}✗ FAIL${NC} (HTTP 500 - Internal Server Error)"
        echo "  Response: $body"
        return 1
    else
        echo -e "${YELLOW}? UNKNOWN${NC} (HTTP $status_code)"
        return 2
    fi
}

echo "1. Testing GET /api/v1/catalog/items (was 422)"
test_endpoint "GET" "/catalog/items" "$USER_TOKEN" "List catalog items" || true
echo ""

echo "2. Testing GET /api/v1/catalog (search with query params)"
test_endpoint "GET" "/catalog?q=test&page=1" "$USER_TOKEN" "Search catalog" || true
echo ""

echo "3. Testing GET /api/v1/staff/catalog/items (was 422)"
test_endpoint "GET" "/staff/catalog/items" "$STAFF_TOKEN" "List catalog items (staff)" || true
echo ""

echo "4. Testing GET /api/v1/circulation/holds/active (was 405)"
test_endpoint "GET" "/circulation/holds/active" "$USER_TOKEN" "Get active holds" || true
echo ""

echo "5. Testing GET /api/v1/staff/reports/circulation (was 500)"
test_endpoint "GET" "/staff/reports/circulation" "$STAFF_TOKEN" "Get circulation report" || true
echo ""

echo "Test Complete!"
echo ""
echo "Legend:"
echo "  ✓ PASS  - Endpoint returns 200/201/204"
echo "  ✗ FAIL  - Endpoint returns 405/422/500 (errors we're fixing)"
echo "  ? UNKNOWN - Unexpected status code (might be auth required)"
echo ""
echo "Note: Tests may fail if:"
echo "  1. Application is not running"
echo "  2. Tokens are not provided (set ADMIN_TOKEN, STAFF_TOKEN, USER_TOKEN)"
echo "  3. Database is not initialized"
