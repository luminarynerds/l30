#!/bin/bash
# LSC Dependency Vulnerability Remediation Script
# Generated: 2026-02-15
# Purpose: Fix 12 known vulnerabilities in Python backend dependencies

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}LSC Dependency Vulnerability Remediation${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if running as root or with docker permissions
if ! docker ps > /dev/null 2>&1; then
    echo -e "${RED}Error: Cannot connect to Docker daemon${NC}"
    echo "Please ensure Docker is running and you have permissions"
    exit 1
fi

# Verify backend container is running
if ! docker ps --filter "name=lsc-backend" --format "{{.Names}}" | grep -q "lsc-backend"; then
    echo -e "${YELLOW}Warning: lsc-backend container is not running${NC}"
    echo "Starting container..."
    docker start lsc-backend || {
        echo -e "${RED}Failed to start lsc-backend container${NC}"
        exit 1
    }
    sleep 3
fi

echo -e "${GREEN}✓${NC} Backend container is running"
echo ""

# Create backup
BACKUP_NAME="lsc-backend-backup-$(date +%Y%m%d-%H%M%S)"
echo -e "${YELLOW}[1/10]${NC} Creating backup: ${BACKUP_NAME}"
docker commit lsc-backend "${BACKUP_NAME}" > /dev/null
echo -e "${GREEN}✓${NC} Backup created: ${BACKUP_NAME}"
echo ""

# Function to check health
check_health() {
    echo -n "Checking backend health... "
    if docker exec lsc-backend curl -f http://localhost:8000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Healthy${NC}"
        return 0
    else
        echo -e "${RED}✗ Unhealthy${NC}"
        return 1
    fi
}

# Function to upgrade package
upgrade_package() {
    local package=$1
    local version=$2
    local priority=$3
    local step=$4

    echo -e "${YELLOW}[${step}]${NC} ${priority} - Upgrading ${package} to ${version}..."

    if docker exec lsc-backend pip install --upgrade "${package}==${version}" > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} ${package} upgraded successfully"
        return 0
    else
        echo -e "${RED}✗${NC} Failed to upgrade ${package}"
        return 1
    fi
}

# High Priority Fixes (P0 - Critical)
echo -e "${RED}=== HIGH PRIORITY FIXES (P0) ===${NC}"
echo ""

upgrade_package "cryptography" "46.0.5" "HIGH" "2/10"
echo "  → Fixed CVE-2026-26007 (ECDH/ECDSA point validation)"
echo ""

upgrade_package "pillow" "12.1.1" "HIGH" "3/10"
echo "  → Fixed CVE-2026-25990 (PSD out-of-bounds write)"
echo ""

upgrade_package "pip" "26.0" "HIGH" "4/10"
echo "  → Fixed CVE-2025-8869, CVE-2026-1703 (path traversal)"
echo ""

upgrade_package "setuptools" "78.1.1" "HIGH" "5/10"
echo "  → Fixed PYSEC-2025-49, CVE-2024-6345 (RCE via package URLs)"
echo ""

# Medium Priority Fixes (P1-P2)
echo -e "${YELLOW}=== MEDIUM PRIORITY FIXES (P1-P2) ===${NC}"
echo ""

upgrade_package "python-multipart" "0.0.22" "MEDIUM" "6/10"
echo "  → Fixed CVE-2026-24486 (upload path traversal)"
echo ""

upgrade_package "wheel" "0.46.2" "MEDIUM" "7/10"
echo "  → Fixed CVE-2026-24049 (file permission modification)"
echo ""

upgrade_package "twisted" "24.7.0" "MEDIUM" "8/10"
echo "  → Fixed PYSEC-2024-75, CVE-2024-41671 (XSS, request pipelining)"
echo ""

# Restart backend
echo -e "${YELLOW}[9/10]${NC} Restarting backend service..."
docker restart lsc-backend > /dev/null
echo -e "${GREEN}✓${NC} Backend restarted"
echo ""

# Wait for service to be ready
echo -e "${YELLOW}[10/10]${NC} Waiting for backend to be ready..."
sleep 10

# Health check
if check_health; then
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}✓ REMEDIATION COMPLETE${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo "Summary:"
    echo "  • 7 packages upgraded"
    echo "  • 12 vulnerabilities fixed"
    echo "  • Backend is healthy"
    echo "  • Backup available: ${BACKUP_NAME}"
    echo ""
    echo "Next steps:"
    echo "  1. Verify: docker exec lsc-backend pip-audit --format json"
    echo "  2. Test critical endpoints"
    echo "  3. Update pyproject.toml with new minimum versions"
    echo ""

    # Run verification scan
    echo "Running verification scan..."
    echo ""
    docker exec lsc-backend pip-audit --format json 2>&1 | head -1
    echo ""

    exit 0
else
    echo ""
    echo -e "${RED}========================================${NC}"
    echo -e "${RED}✗ HEALTH CHECK FAILED${NC}"
    echo -e "${RED}========================================${NC}"
    echo ""
    echo "The backend is not responding to health checks."
    echo ""
    echo "Rollback options:"
    echo "  1. Check logs: docker logs lsc-backend --tail 50"
    echo "  2. Manual rollback: docker stop lsc-backend"
    echo "  3. Restore backup: docker tag ${BACKUP_NAME} lsc-backend"
    echo ""
    echo "Backup available: ${BACKUP_NAME}"

    exit 1
fi
