#!/bin/bash
# Verification script for monitoring, logging, and CI/CD setup
# Little Schitt Creek Library

set -e

echo "================================================"
echo "LSC Library - Monitoring & CI/CD Verification"
echo "================================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
PASSED=0
FAILED=0

# Helper functions
check_pass() {
    echo -e "${GREEN}✓ PASS${NC}: $1"
    ((PASSED++))
}

check_fail() {
    echo -e "${RED}✗ FAIL${NC}: $1"
    ((FAILED++))
}

check_warn() {
    echo -e "${YELLOW}⚠ WARN${NC}: $1"
}

echo "1. Checking Configuration Files..."
echo "-----------------------------------"

# Check monitoring configs
if [ -f "/opt/l30/monitoring/loki-config.yaml" ]; then
    check_pass "Loki configuration exists"
else
    check_fail "Loki configuration missing"
fi

if [ -f "/opt/l30/monitoring/promtail-config.yaml" ]; then
    check_pass "Promtail configuration exists"
else
    check_fail "Promtail configuration missing"
fi

if [ -f "/opt/l30/monitoring/prometheus.yml" ]; then
    check_pass "Prometheus configuration exists"
else
    check_fail "Prometheus configuration missing"
fi

if [ -f "/opt/l30/monitoring/grafana-datasources.yaml" ]; then
    check_pass "Grafana datasources configuration exists"
else
    check_fail "Grafana datasources configuration missing"
fi

if [ -f "/opt/l30/docker-compose.monitoring.yml" ]; then
    check_pass "Monitoring docker-compose file exists"
else
    check_fail "Monitoring docker-compose file missing"
fi

echo ""
echo "2. Checking Backend Implementation..."
echo "--------------------------------------"

if [ -f "/opt/l30/backend/app/api/v1/health.py" ]; then
    check_pass "Health endpoints module exists"

    # Check for required endpoints
    if grep -q "def health_check" "/opt/l30/backend/app/api/v1/health.py"; then
        check_pass "Basic health check endpoint defined"
    else
        check_fail "Basic health check endpoint missing"
    fi

    if grep -q "def readiness_check" "/opt/l30/backend/app/api/v1/health.py"; then
        check_pass "Readiness check endpoint defined"
    else
        check_fail "Readiness check endpoint missing"
    fi

    if grep -q "def liveness_check" "/opt/l30/backend/app/api/v1/health.py"; then
        check_pass "Liveness check endpoint defined"
    else
        check_fail "Liveness check endpoint missing"
    fi
else
    check_fail "Health endpoints module missing"
fi

# Check prometheus integration
if grep -q "prometheus-fastapi-instrumentator" "/opt/l30/backend/pyproject.toml"; then
    check_pass "Prometheus instrumentation dependency added"
else
    check_fail "Prometheus instrumentation dependency missing"
fi

if grep -q "from prometheus_fastapi_instrumentator import Instrumentator" "/opt/l30/backend/app/main.py"; then
    check_pass "Prometheus instrumentation integrated in main.py"
else
    check_fail "Prometheus instrumentation not integrated"
fi

if grep -q "health.router" "/opt/l30/backend/app/main.py"; then
    check_pass "Health router included in main.py"
else
    check_fail "Health router not included in main.py"
fi

echo ""
echo "3. Checking CI/CD Workflows..."
echo "--------------------------------"

if [ -f "/opt/l30/.github/workflows/security-scan.yml" ]; then
    check_pass "Security scan workflow exists"

    # Check for security improvements
    if ! grep -q "|| true" "/opt/l30/.github/workflows/security-scan.yml"; then
        check_pass "Security failures block builds (no || true)"
    else
        check_fail "Security failures still use || true"
    fi

    if grep -q "cache: 'pip'" "/opt/l30/.github/workflows/security-scan.yml"; then
        check_pass "Pip caching enabled"
    else
        check_warn "Pip caching not enabled"
    fi
else
    check_fail "Security scan workflow missing"
fi

if [ -f "/opt/l30/.github/workflows/build-images.yml" ]; then
    check_pass "Build images workflow exists"

    # Check for key features
    if grep -q "trivy" "/opt/l30/.github/workflows/build-images.yml"; then
        check_pass "Trivy vulnerability scanning enabled"
    else
        check_fail "Trivy scanning not enabled"
    fi

    if grep -q "ghcr.io" "/opt/l30/.github/workflows/build-images.yml"; then
        check_pass "GitHub Container Registry configured"
    else
        check_fail "GHCR not configured"
    fi
else
    check_fail "Build images workflow missing"
fi

if [ -f "/opt/l30/.github/workflows/deploy-production.yml" ]; then
    check_pass "Production deployment workflow exists"

    # Check for required features
    if grep -q "workflow_dispatch" "/opt/l30/.github/workflows/deploy-production.yml"; then
        check_pass "Manual trigger configured"
    else
        check_fail "Manual trigger not configured"
    fi

    if grep -q "backup" "/opt/l30/.github/workflows/deploy-production.yml"; then
        check_pass "Backup step included"
    else
        check_fail "Backup step missing"
    fi

    if grep -q "rollback" "/opt/l30/.github/workflows/deploy-production.yml"; then
        check_pass "Rollback capability included"
    else
        check_fail "Rollback capability missing"
    fi
else
    check_fail "Production deployment workflow missing"
fi

echo ""
echo "4. Checking Documentation..."
echo "------------------------------"

if [ -f "/opt/l30/docs/MONITORING_SETUP.md" ]; then
    check_pass "Comprehensive monitoring documentation exists"
else
    check_fail "Monitoring documentation missing"
fi

if [ -f "/opt/l30/docs/QUICK_START_MONITORING.md" ]; then
    check_pass "Quick start guide exists"
else
    check_fail "Quick start guide missing"
fi

if [ -f "/opt/l30/MONITORING_CICD_SUMMARY.md" ]; then
    check_pass "Implementation summary exists"
else
    check_fail "Implementation summary missing"
fi

echo ""
echo "5. Checking Docker Compose Health Checks..."
echo "----------------------------------------------"

if grep -q "/api/v1/health/ready" "/opt/l30/docker-compose.prod.yml"; then
    check_pass "Backend health check uses readiness endpoint"
else
    check_fail "Backend health check not updated"
fi

echo ""
echo "6. Testing Service Connectivity (if running)..."
echo "--------------------------------------------------"

# Check if services are running (optional)
if docker ps | grep -q "lsc-backend-prod"; then
    check_pass "Backend container is running"

    # Test health endpoints
    if curl -sf http://localhost:8000/api/v1/health > /dev/null 2>&1; then
        check_pass "Backend health endpoint responds"
    else
        check_warn "Backend health endpoint not accessible (service may not be running)"
    fi
else
    check_warn "Backend container not running (skip connectivity tests)"
fi

if docker ps | grep -q "lsc-prometheus-prod"; then
    check_pass "Prometheus container is running"
else
    check_warn "Prometheus container not running"
fi

if docker ps | grep -q "lsc-grafana-prod"; then
    check_pass "Grafana container is running"
else
    check_warn "Grafana container not running"
fi

if docker ps | grep -q "lsc-loki-prod"; then
    check_pass "Loki container is running"
else
    check_warn "Loki container not running"
fi

echo ""
echo "================================================"
echo "Verification Summary"
echo "================================================"
echo -e "${GREEN}Passed${NC}: $PASSED"
echo -e "${RED}Failed${NC}: $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! Monitoring & CI/CD setup is complete.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Start monitoring stack: docker-compose -f docker-compose.prod.yml -f docker-compose.monitoring.yml up -d"
    echo "2. Access Grafana: http://localhost:3000"
    echo "3. Access Prometheus: http://localhost:9090"
    echo "4. Review documentation: /opt/l30/docs/MONITORING_SETUP.md"
    exit 0
else
    echo -e "${RED}✗ Some checks failed. Please review the output above.${NC}"
    exit 1
fi
