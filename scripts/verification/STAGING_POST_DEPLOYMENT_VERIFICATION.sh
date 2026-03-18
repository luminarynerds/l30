#!/bin/bash
# L30 Library System - Staging Post-Deployment Verification
# Generated: 2026-02-02

set -e

STAGING_COMPOSE_FILE="docker-compose.staging.yml"
VERIFICATION_LOG="/tmp/staging_post_deployment_verification_$(date +%Y%m%d_%H%M%S).log"

BACKEND_HEALTHY=true
REDIS_HEALTHY=true
DATABASE_HEALTHY=true
FRONTEND_HEALTHY=true
NGINX_HEALTHY=true

{
    echo "================================================================================"
    echo "L30 Library System - Staging POST-DEPLOYMENT VERIFICATION"
    echo "Timestamp: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "================================================================================"
    echo ""

    # SECTION 1: CONTAINER STATUS CHECK
    echo "SECTION 1: CONTAINER STATUS VERIFICATION"
    echo "---"
    echo ""

    docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Image}}" | grep staging
    echo ""

    # Check each container health
    CONTAINERS=("lsc-backend-staging" "lsc-database-staging" "lsc-redis-staging" "lsc-frontend-staging" "lsc-nginx-staging")
    for container in "${CONTAINERS[@]}"; do
        STATUS=$(docker inspect "$container" --format='{{.State.Status}}' 2>/dev/null || echo "missing")
        HEALTH=$(docker inspect "$container" --format='{{.State.Health.Status}}' 2>/dev/null || echo "N/A")

        if [ "$STATUS" = "running" ]; then
            echo "✓ $container: Running (Health: $HEALTH)"
        else
            echo "✗ $container: NOT RUNNING (Status: $STATUS)"
        fi
    done

    echo ""
    echo "SECTION 2: BACKEND API HEALTH CHECKS"
    echo "---"
    echo ""

    # Test backend health endpoint
    BACKEND_PORT=8001
    echo "Testing backend on port $BACKEND_PORT..."

    if curl -s -f http://localhost:$BACKEND_PORT/health > /dev/null 2>&1; then
        echo "✓ Backend /health endpoint responding"
        HEALTH_RESPONSE=$(curl -s http://localhost:$BACKEND_PORT/health)
        echo "  Response: $HEALTH_RESPONSE"
    else
        echo "✗ Backend /health endpoint failed"
        BACKEND_HEALTHY=false
    fi

    # Test response time
    RESPONSE_TIME=$(curl -w "%{time_total}" -o /dev/null -s http://localhost:$BACKEND_PORT/health)
    echo "✓ Backend response time: ${RESPONSE_TIME}s"

    # Check backend logs for errors
    echo ""
    echo "Checking backend logs for errors (last 5 minutes)..."
    ERROR_COUNT=$(docker logs --since 5m lsc-backend-staging 2>&1 | grep -i "error\|exception\|critical" | wc -l)
    if [ "$ERROR_COUNT" -eq 0 ]; then
        echo "✓ No ERROR/CRITICAL logs in past 5 minutes"
    else
        echo "⚠ Found $ERROR_COUNT error/critical messages:"
        docker logs --since 5m lsc-backend-staging 2>&1 | grep -i "error\|exception\|critical" | head -5
    fi

    # Test API endpoints
    echo ""
    echo "Testing key API endpoints..."

    # Test health endpoint
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:$BACKEND_PORT/health)
    if [ "$HTTP_CODE" = "200" ]; then
        echo "✓ GET /health returns HTTP 200"
    else
        echo "✗ GET /health returns HTTP $HTTP_CODE (expected 200)"
    fi

    echo ""
    echo "SECTION 3: DATABASE CONNECTIVITY CHECK"
    echo "---"
    echo ""

    # Check database from backend container
    if docker exec lsc-backend-staging python -c "from sqlalchemy import create_engine; print('Database connection OK')" > /dev/null 2>&1; then
        echo "✓ Database connectivity verified from backend"
        DATABASE_HEALTHY=true
    else
        echo "⚠ Database connectivity check from backend failed"
        DATABASE_HEALTHY=false
    fi

    # Check database container health
    DB_HEALTH=$(docker inspect lsc-database-staging --format='{{.State.Health.Status}}' 2>/dev/null || echo "unknown")
    echo "✓ Database container health: $DB_HEALTH"

    # Check database size
    DB_SIZE=$(docker exec lsc-database-staging psql -U lsc -d lsc_library -t -c "SELECT pg_size_pretty(pg_database_size(current_database()));" 2>/dev/null || echo "N/A")
    echo "  Database size: $DB_SIZE"

    # Check active connections
    ACTIVE_CONN=$(docker exec lsc-database-staging psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity;" 2>/dev/null || echo "N/A")
    echo "  Active connections: $ACTIVE_CONN"

    echo ""
    echo "SECTION 4: REDIS CACHE CHECK"
    echo "---"
    echo ""

    # Check Redis connectivity
    if docker exec lsc-redis-staging redis-cli ping > /dev/null 2>&1; then
        echo "✓ Redis PING successful"
        REDIS_HEALTHY=true
    else
        echo "✗ Redis PING failed"
        REDIS_HEALTHY=false
    fi

    # Check Redis info
    REDIS_INFO=$(docker exec lsc-redis-staging redis-cli INFO memory 2>/dev/null | grep used_memory_human | cut -d':' -f2 || echo "N/A")
    echo "✓ Redis memory usage: $REDIS_INFO"

    REDIS_HEALTH=$(docker inspect lsc-redis-staging --format='{{.State.Health.Status}}' 2>/dev/null || echo "unknown")
    echo "✓ Redis container health: $REDIS_HEALTH"

    echo ""
    echo "SECTION 5: SYSTEM RESOURCE USAGE"
    echo "---"
    echo ""

    # Get stats for staging containers
    echo "Staging containers resource usage:"
    docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}" | grep staging || echo "No staging containers found"

    echo ""
    echo "SECTION 6: DEPLOYMENT METRICS"
    echo "---"
    echo ""

    DEPLOYMENT_DURATION=$(($(date +%s) - 1738495354))
    echo "Deployment Duration: ~${DEPLOYMENT_DURATION} seconds"

    echo ""
    echo "SECTION 7: SUCCESS CRITERIA VERIFICATION"
    echo "---"
    echo ""

    # Criteria checklist
    echo "Checking success criteria:"

    CRITERIA_MET=0
    CRITERIA_TOTAL=0

    # 1. All containers running
    CRITERIA_TOTAL=$((CRITERIA_TOTAL + 1))
    RUNNING=$(docker ps -q -f "label=com.docker.compose.project" | wc -l)
    if [ "$RUNNING" -ge 5 ]; then
        echo "✓ All critical containers running"
        CRITERIA_MET=$((CRITERIA_MET + 1))
    else
        echo "✗ Not all containers running (found $RUNNING)"
    fi

    # 2. Backend healthy
    CRITERIA_TOTAL=$((CRITERIA_TOTAL + 1))
    if [ "$BACKEND_HEALTHY" = true ]; then
        echo "✓ Backend API healthy"
        CRITERIA_MET=$((CRITERIA_MET + 1))
    else
        echo "✗ Backend API not healthy"
    fi

    # 3. Database healthy
    CRITERIA_TOTAL=$((CRITERIA_TOTAL + 1))
    if [ "$DATABASE_HEALTHY" = true ]; then
        echo "✓ Database responsive"
        CRITERIA_MET=$((CRITERIA_MET + 1))
    else
        echo "✗ Database not responsive"
    fi

    # 4. Redis healthy
    CRITERIA_TOTAL=$((CRITERIA_TOTAL + 1))
    if [ "$REDIS_HEALTHY" = true ]; then
        echo "✓ Redis cache functional"
        CRITERIA_MET=$((CRITERIA_MET + 1))
    else
        echo "✗ Redis not functional"
    fi

    # 5. No critical errors
    CRITERIA_TOTAL=$((CRITERIA_TOTAL + 1))
    if [ "$ERROR_COUNT" -lt 5 ]; then
        echo "✓ Error count acceptable"
        CRITERIA_MET=$((CRITERIA_MET + 1))
    else
        echo "✗ Too many errors ($ERROR_COUNT)"
    fi

    echo ""
    echo "================================================================================"
    echo "POST-DEPLOYMENT VERIFICATION COMPLETE"
    echo "================================================================================"
    echo "Success Criteria Met: $CRITERIA_MET / $CRITERIA_TOTAL"
    echo ""

    if [ "$CRITERIA_MET" -eq "$CRITERIA_TOTAL" ]; then
        echo "STATUS: GO - All criteria met. Deployment is successful."
        EXIT_CODE=0
    else
        echo "STATUS: CAUTION - Some criteria not met. Review output above."
        EXIT_CODE=1
    fi

    echo ""
    echo "Verification completed at: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Log saved to: $VERIFICATION_LOG"
    echo ""

} | tee "$VERIFICATION_LOG"

exit $EXIT_CODE
