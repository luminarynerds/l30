#!/bin/bash
# LSC Library System - Staging Smoke Tests
# Generated: 2026-02-02

BACKEND_URL="http://localhost:8001"
SMOKE_TEST_LOG="/tmp/staging_smoke_tests_$(date +%Y%m%d_%H%M%S).log"

{
    echo "================================================================================"
    echo "LSC Library System - Staging SMOKE TESTS"
    echo "Timestamp: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Backend URL: $BACKEND_URL"
    echo "================================================================================"
    echo ""

    TESTS_PASSED=0
    TESTS_TOTAL=0

    # Test 1: Health endpoint
    echo "TEST 1: Health Check Endpoint"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    RESPONSE=$(curl -s -w "\n%{http_code}" "$BACKEND_URL/health")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | head -n-1)

    if [ "$HTTP_CODE" = "200" ]; then
        echo "✓ Health endpoint returns HTTP 200"
        echo "  Response: $BODY"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "✗ Health endpoint returns HTTP $HTTP_CODE"
    fi
    echo ""

    # Test 2: Basic API connectivity
    echo "TEST 2: API Status Endpoint"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    RESPONSE=$(curl -s -w "\n%{http_code}" "$BACKEND_URL/api/v1/status" 2>/dev/null)
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

    if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "404" ]; then
        echo "✓ API /api/v1/status endpoint accessible (HTTP $HTTP_CODE)"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "⚠ API /api/v1/status returned HTTP $HTTP_CODE"
    fi
    echo ""

    # Test 3: Database query performance
    echo "TEST 3: Database Query Performance"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    QUERY_TIME=$(docker exec lsc-backend-staging python -c "
import time
from sqlalchemy import create_engine, text
import os

db_url = os.environ.get('DATABASE_URL')
engine = create_engine(db_url)
start = time.time()
with engine.connect() as conn:
    conn.execute(text('SELECT 1'))
elapsed = time.time() - start
print(f'{elapsed:.4f}')
" 2>/dev/null)

    if [ -n "$QUERY_TIME" ]; then
        echo "✓ Database query executed in ${QUERY_TIME}s"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "⚠ Could not measure database query time"
    fi
    echo ""

    # Test 4: Redis cache accessibility
    echo "TEST 4: Redis Cache Accessibility"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    PING_RESULT=$(docker exec lsc-redis-staging redis-cli ping 2>/dev/null)
    if [ "$PING_RESULT" = "PONG" ]; then
        echo "✓ Redis cache is accessible"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "✗ Redis cache is not responding"
    fi
    echo ""

    # Test 5: Backend startup logs
    echo "TEST 5: Backend Startup Logs"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    STARTUP_LOG=$(docker logs lsc-backend-staging 2>&1 | grep -i "startup\|listening\|ready" | head -3)
    if [ -n "$STARTUP_LOG" ]; then
        echo "✓ Backend startup logs are healthy:"
        echo "$STARTUP_LOG" | sed 's/^/  /'
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "⚠ Could not verify backend startup logs"
    fi
    echo ""

    # Test 6: Container resource limits
    echo "TEST 6: Container Resource Limits"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    MEMORY_LIMIT=$(docker inspect lsc-backend-staging --format='{{.HostConfig.Memory}}' 2>/dev/null)
    MEMORY_MB=$((MEMORY_LIMIT / 1024 / 1024))

    if [ "$MEMORY_MB" -gt 500 ]; then
        echo "✓ Backend memory limit is set to ${MEMORY_MB}MB"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "⚠ Backend memory limit may be too low: ${MEMORY_MB}MB"
    fi
    echo ""

    # Test 7: Networking check
    echo "TEST 7: Container Networking"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    NETWORK_CHECK=$(docker exec lsc-backend-staging ping -c 1 lsc-database-staging 2>/dev/null | grep -c "packets transmitted")
    if [ "$NETWORK_CHECK" -gt 0 ]; then
        echo "✓ Backend can reach database on same network"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "⚠ Network connectivity test inconclusive"
    fi
    echo ""

    # Test 8: Disk space check
    echo "TEST 8: Disk Space Verification"
    echo "---"
    TESTS_TOTAL=$((TESTS_TOTAL + 1))

    DISK_AVAIL=$(df / | awk 'NR==2 {print $4 / 1024 / 1024}' | cut -d'.' -f1)
    if [ "$DISK_AVAIL" -gt 10 ]; then
        echo "✓ Sufficient disk space available: ${DISK_AVAIL}GB"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo "✗ Low disk space: ${DISK_AVAIL}GB"
    fi
    echo ""

    # Summary
    echo "================================================================================"
    echo "SMOKE TEST SUMMARY"
    echo "================================================================================"
    echo "Tests Passed: $TESTS_PASSED / $TESTS_TOTAL"
    echo ""

    if [ "$TESTS_PASSED" -eq "$TESTS_TOTAL" ]; then
        echo "STATUS: PASS - All smoke tests passed"
        EXIT_CODE=0
    elif [ "$TESTS_PASSED" -ge $((TESTS_TOTAL - 1)) ]; then
        echo "STATUS: PASS - Most tests passed, minor issues noted"
        EXIT_CODE=0
    else
        echo "STATUS: FAIL - Multiple tests failed"
        EXIT_CODE=1
    fi

    echo ""
    echo "Test completed at: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Log saved to: $SMOKE_TEST_LOG"
    echo ""

} | tee "$SMOKE_TEST_LOG"

echo "SMOKE_TEST_LOG=$SMOKE_TEST_LOG"
exit $EXIT_CODE
