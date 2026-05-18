#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

# L30 Library Health Check Script
# Comprehensive health monitoring for production deployment

set -e

echo "=========================================="
echo "L30 Library - Health Check Report"
echo "=========================================="
echo "Generated: $(date)"
echo ""

# Configuration
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
PROJECT_DIR="/opt/l30"
API_URL="${1:-http://localhost}"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo -e "${RED}[FAIL]${NC} $1"
}

warning() {
  echo -e "${YELLOW}[WARN]${NC} $1"
}

success() {
  echo -e "${GREEN}[PASS]${NC} $1"
}

info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

cd "$PROJECT_DIR"

TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

check_result() {
  ((TOTAL_CHECKS++))
  if [ $1 -eq 0 ]; then
    ((PASSED_CHECKS++))
    success "$2"
  else
    ((FAILED_CHECKS++))
    error "$2"
  fi
}

echo "1. Docker Services Status"
echo "---"

# Check if services are running
RUNNING_CONTAINERS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps --services --filter "status=running" 2>/dev/null | wc -l)
TOTAL_CONTAINERS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" config --services 2>/dev/null | wc -l)

if [ "$RUNNING_CONTAINERS" -eq "$TOTAL_CONTAINERS" ]; then
  success "All $TOTAL_CONTAINERS containers running"
  check_result 0 "Container count"
else
  error "Only $RUNNING_CONTAINERS/$TOTAL_CONTAINERS containers running"
  check_result 1 "Container count"
fi

# Check each service
for service in database redis l30-backend frontend nginx; do
  STATUS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps --filter "service=$service" --format "{{.State}}" 2>/dev/null || echo "unknown")
  if [ "$STATUS" = "running" ]; then
    success "Service $service: $STATUS"
    check_result 0 "Service $service status"
  else
    error "Service $service: $STATUS"
    check_result 1 "Service $service status"
  fi
done

echo ""
echo "2. Container Health Status"
echo "---"

# Check health status for services with health checks
for service in database redis l30-backend frontend nginx; do
  HEALTH=$(docker inspect lsc-${service}-prod --format='{{.State.Health.Status}}' 2>/dev/null || echo "no health check")

  if [ "$HEALTH" = "healthy" ]; then
    success "$service health: $HEALTH"
    check_result 0 "$service health"
  elif [ "$HEALTH" = "no health check" ]; then
    warning "$service has no health check configured"
  else
    error "$service health: $HEALTH"
    check_result 1 "$service health"
  fi
done

echo ""
echo "3. Database Connectivity"
echo "---"

# Test database connection
if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database pg_isready -U lsc -d lsc_library &> /dev/null; then
  success "Database connection successful"
  check_result 0 "Database connectivity"

  # Check database size
  DB_SIZE=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT pg_size_pretty(pg_database_size('lsc_library'))" 2>/dev/null || echo "unknown")
  info "Database size: $DB_SIZE"

  # Check table count
  TABLE_COUNT=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
  success "Tables in database: $TABLE_COUNT"
else
  error "Database connection failed"
  check_result 1 "Database connectivity"
fi

echo ""
echo "4. Redis Connectivity"
echo "---"

# Test redis connection
REDIS_PASSWORD=$(grep "REDIS_PASSWORD" "$PROJECT_DIR/.env.production" 2>/dev/null | cut -d= -f2 || echo "")

if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" ping &> /dev/null; then
  success "Redis connection successful"
  check_result 0 "Redis connectivity"

  # Check redis info
  REDIS_KEYS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" DBSIZE 2>/dev/null | grep keys | awk '{print $2}' || echo "0")
  info "Redis keys: $REDIS_KEYS"

  REDIS_MEM=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO memory 2>/dev/null | grep used_memory_human | cut -d: -f2 || echo "unknown")
  info "Redis memory usage: $REDIS_MEM"
else
  error "Redis connection failed"
  check_result 1 "Redis connectivity"
fi

echo ""
echo "5. API Endpoints"
echo "---"

# Health check endpoint
if curl -f -s "$API_URL/api/health" &> /dev/null; then
  success "Health endpoint responding"
  check_result 0 "Health endpoint"
else
  error "Health endpoint not responding"
  check_result 1 "Health endpoint"
fi

# Frontend endpoint
if curl -f -s "$API_URL/" &> /dev/null; then
  success "Frontend responding"
  check_result 0 "Frontend endpoint"
else
  error "Frontend not responding"
  check_result 1 "Frontend endpoint"
fi

# API documentation
if curl -f -s "$API_URL/docs" &> /dev/null; then
  success "API documentation available"
  check_result 0 "API docs endpoint"
else
  warning "API documentation not available"
fi

# OpenAPI schema
if curl -f -s "$API_URL/openapi.json" &> /dev/null; then
  success "OpenAPI schema available"
  check_result 0 "OpenAPI schema"
else
  warning "OpenAPI schema not available"
fi

echo ""
echo "6. SSL/TLS Configuration"
echo "---"

# Check SSL certificate if HTTPS endpoint
if [[ "$API_URL" == https://* ]]; then
  DOMAIN=$(echo "$API_URL" | cut -d/ -f3)

  # Check certificate expiration
  EXPIRY=$(echo | openssl s_client -connect "$DOMAIN:443" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2 || echo "unknown")

  if [ "$EXPIRY" != "unknown" ]; then
    # Check if expiry is more than 30 days away
    EXPIRY_EPOCH=$(date -d "$EXPIRY" +%s 2>/dev/null || echo 0)
    CURRENT_EPOCH=$(date +%s)
    DAYS_UNTIL_EXPIRY=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

    if [ "$DAYS_UNTIL_EXPIRY" -gt 30 ]; then
      success "SSL certificate expires in $DAYS_UNTIL_EXPIRY days ($EXPIRY)"
      check_result 0 "SSL certificate validity"
    elif [ "$DAYS_UNTIL_EXPIRY" -gt 0 ]; then
      warning "SSL certificate expires in $DAYS_UNTIL_EXPIRY days ($EXPIRY)"
      check_result 1 "SSL certificate validity"
    else
      error "SSL certificate expired on $EXPIRY"
      check_result 1 "SSL certificate validity"
    fi
  else
    warning "Could not determine certificate expiration"
  fi

  # Check security headers
  HEADERS=$(curl -sI "$API_URL" 2>/dev/null)

  if echo "$HEADERS" | grep -q "Strict-Transport-Security"; then
    success "HSTS header present"
    check_result 0 "HSTS header"
  else
    warning "HSTS header missing"
  fi

  if echo "$HEADERS" | grep -q "X-Frame-Options"; then
    success "X-Frame-Options header present"
    check_result 0 "X-Frame-Options header"
  else
    warning "X-Frame-Options header missing"
  fi

  if echo "$HEADERS" | grep -q "X-Content-Type-Options"; then
    success "X-Content-Type-Options header present"
    check_result 0 "X-Content-Type-Options header"
  else
    warning "X-Content-Type-Options header missing"
  fi
fi

echo ""
echo "7. Resource Usage"
echo "---"

# Check disk space
DISK_USAGE=$(df -h "$PROJECT_DIR" | tail -1 | awk '{print $5}')
DISK_AVAILABLE=$(df -h "$PROJECT_DIR" | tail -1 | awk '{print $4}')

echo "Disk Usage: $DISK_USAGE (Available: $DISK_AVAILABLE)"

if [ "${DISK_USAGE%\%}" -gt 80 ]; then
  warning "Disk usage high: $DISK_USAGE"
  check_result 1 "Disk space"
else
  success "Disk usage: $DISK_USAGE"
  check_result 0 "Disk space"
fi

# Check docker container resources
echo ""
info "Container Resource Usage:"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}" 2>/dev/null | grep lsc || true

echo ""
echo "8. Log Analysis"
echo "---"

# Check for recent errors
RECENT_ERRORS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" logs --since 1h l30-backend 2>/dev/null | grep -i "error" | wc -l || echo 0)

if [ "$RECENT_ERRORS" -eq 0 ]; then
  success "No errors in last hour"
  check_result 0 "Error logs"
else
  warning "Found $RECENT_ERRORS errors in last hour"
  check_result 1 "Error logs"

  # Show sample errors
  echo "Sample errors:"
  docker-compose -f "$DOCKER_COMPOSE_FILE" logs --since 1h l30-backend 2>/dev/null | grep -i "error" | tail -3 || true
fi

echo ""
echo "=========================================="
echo "Health Check Summary"
echo "=========================================="
echo "Total Checks: $TOTAL_CHECKS"
echo -e "Passed: ${GREEN}$PASSED_CHECKS${NC}"
echo -e "Failed: ${RED}$FAILED_CHECKS${NC}"

if [ "$FAILED_CHECKS" -eq 0 ]; then
  echo ""
  echo -e "${GREEN}All health checks passed!${NC}"
  exit 0
else
  echo ""
  echo -e "${RED}$FAILED_CHECKS health check(s) failed.${NC}"
  echo "Please review the issues above and take corrective action."
  exit 1
fi
