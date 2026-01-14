#!/bin/bash
# Quick API and Auth Test Script

BASE_URL="https://littleschitt.com/api/v1"

echo "========================================="
echo "LSC Library API Quick Test"
echo "========================================="
echo ""

# Test 1: Health Check
echo "1. Testing Health Endpoint..."
HEALTH=$(curl -s "${BASE_URL}/health")
if echo "$HEALTH" | grep -q "healthy"; then
    echo "   ✓ Health check passed"
else
    echo "   ✗ Health check failed"
    echo "   Response: $HEALTH"
fi
echo ""

# Test 2: Public AI Tools
echo "2. Testing AI Tools (public)..."
AI_TOOLS=$(curl -s "${BASE_URL}/ai-tools")
if echo "$AI_TOOLS" | grep -q "tool_id"; then
    echo "   ✓ AI Tools endpoint working"
    echo "$AI_TOOLS" | jq -r '.[] | "     - \(.name) (\(.tool_id))"' 2>/dev/null || echo "   (jq not available for formatting)"
else
    echo "   ✗ AI Tools endpoint failed"
    echo "   Response: $AI_TOOLS"
fi
echo ""

# Test 3: Acquisition endpoints (requires auth)
echo "3. Testing Acquisition Endpoints (will fail without auth - expected)..."
ACQ_RESPONSE=$(curl -s -w "\n%{http_code}" "${BASE_URL}/acquisition/purchase-orders")
HTTP_CODE=$(echo "$ACQ_RESPONSE" | tail -n1)
if [ "$HTTP_CODE" = "401" ]; then
    echo "   ✓ Returns 401 (authentication required) - endpoint exists"
elif [ "$HTTP_CODE" = "200" ]; then
    echo "   ✓ Returns 200 (authenticated somehow) - endpoint works"
else
    echo "   ✗ Unexpected response code: $HTTP_CODE"
fi
echo ""

# Test 4: Check CORS headers
echo "4. Testing CORS Configuration..."
CORS=$(curl -s -I -X OPTIONS "${BASE_URL}/auth/me" -H "Origin: https://littleschitt.com" | grep -i "access-control")
if [ -n "$CORS" ]; then
    echo "   ✓ CORS headers present:"
    echo "$CORS" | sed 's/^/     /'
else
    echo "   ⚠ No CORS headers found (might be an issue)"
fi
echo ""

# Summary
echo "========================================="
echo "Test Complete"
echo "========================================="
echo ""
echo "Common Issues & Solutions:"
echo ""
echo "1. Auth not keeping across tabs:"
echo "   - Check if frontend uses localStorage (persistent) vs sessionStorage (tab-specific)"
echo "   - Verify CORS allows credentials: Access-Control-Allow-Credentials: true"
echo "   - Check token expiry (access token expires in 15 min by default)"
echo ""
echo "2. APIs broken:"
echo "   - Check backend logs: docker-compose logs backend --tail=50"
echo "   - Verify migrations: docker-compose exec backend alembic current"
echo "   - Restart backend: docker-compose restart backend"
echo ""
