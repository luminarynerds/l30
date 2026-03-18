#!/bin/bash
# L30 Library System - Staging Deployment Verification Script
# Generated: 2026-02-02

set -e

DEPLOYMENT_LOG="/tmp/staging_deployment_$(date +%Y%m%d_%H%M%S).log"
STAGING_ENV_FILE=".env.staging"
STAGING_COMPOSE_FILE="docker-compose.staging.yml"

{
    echo "================================================================================"
    echo "L30 Library System - Staging Deployment Verification"
    echo "Start Time: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "================================================================================"
    echo ""

    # PRE-DEPLOYMENT CHECKS
    echo "SECTION 1: PRE-DEPLOYMENT ENVIRONMENT CHECKS"
    echo "---"

    # Check if staging env file exists
    if [ -f "$STAGING_ENV_FILE" ]; then
        echo "✓ Staging environment file exists: $STAGING_ENV_FILE"
    else
        echo "✗ ERROR: Staging environment file not found: $STAGING_ENV_FILE"
        exit 1
    fi

    # Check if docker-compose staging file exists
    if [ -f "$STAGING_COMPOSE_FILE" ]; then
        echo "✓ Staging docker-compose file exists: $STAGING_COMPOSE_FILE"
    else
        echo "✗ ERROR: Staging docker-compose file not found: $STAGING_COMPOSE_FILE"
        exit 1
    fi

    # Validate staging docker-compose YAML
    echo ""
    echo "Validating docker-compose YAML syntax..."
    if docker-compose -f "$STAGING_COMPOSE_FILE" config > /dev/null 2>&1; then
        echo "✓ Docker-compose YAML is valid"
    else
        echo "✗ ERROR: Docker-compose YAML validation failed"
        docker-compose -f "$STAGING_COMPOSE_FILE" config || true
        exit 1
    fi

    # Check required environment variables in staging
    echo ""
    echo "Checking critical environment variables..."
    CRITICAL_VARS=("DATABASE_URL" "SECRET_KEY" "JWT_SECRET")
    for var in "${CRITICAL_VARS[@]}"; do
        if grep -q "^${var}=" "$STAGING_ENV_FILE"; then
            VALUE=$(grep "^${var}=" "$STAGING_ENV_FILE" | cut -d'=' -f2)
            if [ -z "$VALUE" ]; then
                echo "✗ ERROR: $var is empty in staging environment"
                exit 1
            else
                echo "✓ $var is configured"
            fi
        else
            echo "✗ ERROR: $var not found in staging environment"
            exit 1
        fi
    done

    # Check system resources
    echo ""
    echo "SECTION 2: SYSTEM RESOURCE CHECKS"
    echo "---"

    DISK_AVAILABLE=$(df / | awk 'NR==2 {print $4}')
    DISK_AVAILABLE_GB=$((DISK_AVAILABLE / 1024 / 1024))
    echo "Disk Available: ${DISK_AVAILABLE_GB}GB"
    if [ "$DISK_AVAILABLE_GB" -lt 10 ]; then
        echo "✗ WARNING: Less than 10GB disk space available"
    else
        echo "✓ Sufficient disk space (> 10GB)"
    fi

    MEMORY_AVAILABLE=$(free -m | awk 'NR==2 {print $7}')
    echo "Memory Available: ${MEMORY_AVAILABLE}MB"
    if [ "$MEMORY_AVAILABLE" -lt 512 ]; then
        echo "✗ WARNING: Less than 512MB memory available"
    else
        echo "✓ Sufficient memory available"
    fi

    # Check Docker daemon
    echo ""
    echo "SECTION 3: DOCKER CHECKS"
    echo "---"

    if docker ps > /dev/null 2>&1; then
        echo "✓ Docker daemon is running"
    else
        echo "✗ ERROR: Docker daemon not accessible"
        exit 1
    fi

    DOCKER_VERSION=$(docker --version | awk '{print $3}' | cut -d',' -f1)
    echo "✓ Docker version: $DOCKER_VERSION"

    # Check currently running containers
    echo ""
    echo "Current running containers:"
    docker ps --format "table {{.Names}}\t{{.Status}}" || true

    # Check if staging containers are already running
    echo ""
    echo "Checking for existing staging containers..."
    STAGING_CONTAINERS=$(docker ps -a --format '{{.Names}}' | grep -c "staging" || true)
    if [ "$STAGING_CONTAINERS" -gt 0 ]; then
        echo "⚠ WARNING: Found $STAGING_CONTAINERS existing staging container(s)"
        docker ps -a --format "table {{.Names}}\t{{.Status}}" | grep staging || true
    else
        echo "✓ No existing staging containers found (clean state)"
    fi

    # Check production containers for baseline
    echo ""
    echo "Production environment baseline:"
    PROD_RUNNING=$(docker ps --format '{{.Names}}' | grep -c "^lsc-" || true)
    echo "Production containers running: $PROD_RUNNING"
    docker ps --format "table {{.Names}}\t{{.Status}}" | grep "^lsc-" || true

    # Database connectivity check (production)
    echo ""
    echo "SECTION 4: PRODUCTION BASELINE CHECK"
    echo "---"

    if docker ps -q -f name='^lsc-database$' | grep -q . ; then
        echo "✓ Production database container is running"

        # Try database connectivity
        if docker exec lsc-database pg_isready -U lsc -d lsc_library > /dev/null 2>&1; then
            echo "✓ Database is responding to connections"

            # Check database size
            DB_SIZE=$(docker exec lsc-database psql -U lsc -d lsc_library -t -c "SELECT pg_size_pretty(pg_database_size(current_database()));" 2>/dev/null || echo "N/A")
            echo "  Database size: $DB_SIZE"
        else
            echo "⚠ WARNING: Could not connect to database"
        fi
    else
        echo "⚠ Production database not running (expected in staging scenario)"
    fi

    # Redis connectivity check (production)
    if docker ps -q -f name='^lsc-redis$' | grep -q . ; then
        echo "✓ Production Redis container is running"

        if docker exec lsc-redis redis-cli ping > /dev/null 2>&1; then
            echo "✓ Redis is responding"
            REDIS_INFO=$(docker exec lsc-redis redis-cli INFO memory 2>/dev/null | grep used_memory_human | cut -d':' -f2 || echo "N/A")
            echo "  Redis memory usage: $REDIS_INFO"
        else
            echo "⚠ WARNING: Could not connect to Redis"
        fi
    else
        echo "⚠ Production Redis not running (expected in staging scenario)"
    fi

    # Backend health check (production)
    if docker ps -q -f name='^lsc-backend$' | grep -q . ; then
        echo "✓ Production backend container is running"

        if curl -f http://localhost:8000/health > /dev/null 2>&1; then
            echo "✓ Backend /health endpoint is responding"
        else
            echo "⚠ WARNING: Backend health check failed"
        fi
    else
        echo "⚠ Production backend not running"
    fi

    # Network check
    echo ""
    echo "SECTION 5: DOCKER NETWORK CHECK"
    echo "---"

    if docker network ls | grep -q "lsc_network"; then
        echo "✓ L30 network already exists (will be reused)"
    else
        echo "ℹ L30 network does not exist (will be created during deploy)"
    fi

    # Pre-deployment summary
    echo ""
    echo "================================================================================"
    echo "PRE-DEPLOYMENT VERIFICATION COMPLETE"
    echo "End Time: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "================================================================================"
    echo "Status: READY FOR DEPLOYMENT"
    echo ""
    echo "Next Steps:"
    echo "1. Review this output for any errors or warnings"
    echo "2. Create pre-deployment backup (if needed)"
    echo "3. Deploy to staging: docker-compose -f docker-compose.staging.yml up -d"
    echo "4. Run post-deployment verification"
    echo ""

} | tee "$DEPLOYMENT_LOG"

echo "Log saved to: $DEPLOYMENT_LOG"
