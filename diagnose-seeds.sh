#!/bin/bash
#
# LSC Seed Data Diagnostic Script
# Comprehensive system check without requiring database to be running
#

set +e  # Don't exit on errors

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
CHECKS_PASSED=0
CHECKS_FAILED=0
CHECKS_WARNING=0

# Helper functions
print_header() {
    echo ""
    echo "================================================================================================"
    echo "$1"
    echo "================================================================================================"
}

print_check() {
    echo -n "$1... "
}

print_pass() {
    echo -e "${GREEN}✓ PASS${NC}"
    ((CHECKS_PASSED++))
}

print_fail() {
    echo -e "${RED}✗ FAIL${NC}"
    if [ -n "$1" ]; then
        echo "  Reason: $1"
    fi
    ((CHECKS_FAILED++))
}

print_warning() {
    echo -e "${YELLOW}⚠ WARNING${NC}"
    if [ -n "$1" ]; then
        echo "  Info: $1"
    fi
    ((CHECKS_WARNING++))
}

print_info() {
    echo -e "${BLUE}ℹ INFO${NC}"
    if [ -n "$1" ]; then
        echo "  $1"
    fi
}

# Main diagnostic
main() {
    echo ""
    echo -e "${BLUE}"
    echo "╔══════════════════════════════════════════════════════════════════════════════════════════════╗"
    echo "║                    LSC SEED DATA DIAGNOSTIC SYSTEM                                         ║"
    echo "║                                                                                              ║"
    echo "║ This script diagnoses issues with seeded data in LSC without requiring the database to     ║"
    echo "║ be running. It checks prerequisites, seed scripts, and provides detailed troubleshooting.  ║"
    echo "╚══════════════════════════════════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"

    # ======================================================================
    # 1. ENVIRONMENT CHECK
    # ======================================================================
    print_header "1. ENVIRONMENT CHECK"

    print_check "Home directory exists"
    if [ -d "/home/user/lsc" ]; then
        print_pass
    else
        print_fail "LSC directory not found at /home/user/lsc"
    fi

    print_check "Project structure"
    if [ -d "/home/user/lsc/backend" ] && [ -d "/home/user/lsc/frontend" ]; then
        print_pass
    else
        print_fail "Missing backend or frontend directory"
    fi

    print_check "Docker/Docker Compose available"
    if command -v docker &> /dev/null; then
        DOCKER_VERSION=$(docker --version | cut -d' ' -f3 | tr -d ',')
        echo -e "${GREEN}✓ PASS${NC} (version: $DOCKER_VERSION)"
        ((CHECKS_PASSED++))
    else
        print_fail "Docker not installed or not in PATH"
    fi

    print_check "Python available"
    if command -v python3 &> /dev/null; then
        PYTHON_VERSION=$(python3 --version)
        echo -e "${GREEN}✓ PASS${NC} ($PYTHON_VERSION)"
        ((CHECKS_PASSED++))
    else
        print_fail "Python 3 not found"
    fi

    # ======================================================================
    # 2. SEED SCRIPT FILES CHECK
    # ======================================================================
    print_header "2. SEED SCRIPT FILES"

    SEED_FILES=(
        "backend/app/seeds/__init__.py"
        "backend/app/seeds/cli.py"
        "backend/app/seeds/seeder.py"
        "backend/app/seeds/bootstrap_library_system.py"
    )

    for file in "${SEED_FILES[@]}"; do
        print_check "Seed file exists: $file"
        if [ -f "/home/user/lsc/$file" ]; then
            SIZE=$(stat -f%z "/home/user/lsc/$file" 2>/dev/null || stat -c%s "/home/user/lsc/$file" 2>/dev/null)
            echo -e "${GREEN}✓ PASS${NC} ($SIZE bytes)"
            ((CHECKS_PASSED++))
        else
            print_fail "File not found"
        fi
    done

    # ======================================================================
    # 3. DATABASE CONFIGURATION CHECK
    # ======================================================================
    print_header "3. DATABASE CONFIGURATION"

    print_check "DATABASE_URL environment variable"
    if [ -n "$DATABASE_URL" ]; then
        # Mask password
        MASKED_URL=$(echo "$DATABASE_URL" | sed 's/:.*@/:[MASKED]@/')
        echo -e "${GREEN}✓ PASS${NC}"
        ((CHECKS_PASSED++))
        echo "  URL: $MASKED_URL"
    else
        print_warning "DATABASE_URL not set (will use default)"
    fi

    print_check ".env.example file exists"
    if [ -f "/home/user/lsc/.env.example" ]; then
        print_pass
    else
        print_fail "Configuration example file missing"
    fi

    print_check "Docker Compose file exists"
    if [ -f "/home/user/lsc/docker-compose.yml" ]; then
        echo -e "${GREEN}✓ PASS${NC}"
        ((CHECKS_PASSED++))

        # Check database service configuration
        print_check "Database service configured in docker-compose"
        if grep -q "database:" "/home/user/lsc/docker-compose.yml"; then
            print_pass
            # Extract database details
            DB_IMAGE=$(grep -A 1 "image:" "/home/user/lsc/docker-compose.yml" | head -2 | tail -1 | tr -d ' ')
            if [ -n "$DB_IMAGE" ]; then
                echo "  Database image: $DB_IMAGE"
            fi
        else
            print_fail "No database service found"
        fi
    else
        print_fail "docker-compose.yml not found"
    fi

    # ======================================================================
    # 4. DATABASE RUNTIME CHECK
    # ======================================================================
    print_header "4. DATABASE RUNTIME STATUS"

    print_check "Docker daemon running"
    if docker ps &>/dev/null; then
        print_pass
    else
        print_fail "Docker daemon not accessible"
    fi

    print_check "Database container status"
    if docker ps -a | grep -q "lsc-database\|database"; then
        if docker ps | grep -q "lsc-database\|database"; then
            echo -e "${GREEN}✓ PASS${NC} (Container is running)"
            ((CHECKS_PASSED++))

            print_check "Database health check"
            HEALTH=$(docker inspect --format='{{.State.Health.Status}}' lsc-database 2>/dev/null || echo "unknown")
            if [ "$HEALTH" = "healthy" ]; then
                echo -e "${GREEN}✓ PASS${NC} (Health: $HEALTH)"
                ((CHECKS_PASSED++))
            elif [ "$HEALTH" != "unknown" ]; then
                echo -e "${YELLOW}⚠ WARNING${NC} (Health: $HEALTH)"
                ((CHECKS_WARNING++))
            else
                print_info "Health check not available (may still be working)"
            fi
        else
            echo -e "${YELLOW}⚠ WARNING${NC} (Container exists but not running)"
            ((CHECKS_WARNING++))
            echo "  To start: docker compose up -d database"
        fi
    else
        echo -e "${YELLOW}⚠ WARNING${NC} (Container doesn't exist)"
        ((CHECKS_WARNING++))
        echo "  To create and start: docker compose up -d database"
    fi

    # Try psql connection if available
    if command -v psql &> /dev/null; then
        print_check "Database psql connection"
        if psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1;" &>/dev/null 2>&1; then
            print_pass
        else
            echo -e "${YELLOW}⚠ WARNING${NC} (Cannot connect with psql)"
            ((CHECKS_WARNING++))
        fi
    fi

    # ======================================================================
    # 5. DATABASE SCHEMA CHECK
    # ======================================================================
    print_header "5. DATABASE SCHEMA CHECK"

    if command -v psql &> /dev/null && psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1;" &>/dev/null 2>&1; then

        print_check "Library system table exists"
        if psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1 FROM library_system LIMIT 1;" &>/dev/null 2>&1; then
            print_pass
        else
            print_fail "Table doesn't exist (migrations not applied)"
        fi

        print_check "Regions table exists"
        if psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT COUNT(*) FROM region;" &>/dev/null 2>&1; then
            REGION_COUNT=$(psql -h localhost -p 5434 -U lsc -d lsc_library -t -c "SELECT COUNT(*) FROM region;" 2>/dev/null | tr -d ' ')
            if [ "$REGION_COUNT" -gt 0 ]; then
                echo -e "${GREEN}✓ PASS${NC} ($REGION_COUNT regions found)"
                ((CHECKS_PASSED++))
            else
                echo -e "${YELLOW}⚠ WARNING${NC} (Table exists but no regions seeded)"
                ((CHECKS_WARNING++))
            fi
        else
            print_fail "Table doesn't exist"
        fi

        print_check "Branches table exists"
        if psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT COUNT(*) FROM branch;" &>/dev/null 2>&1; then
            BRANCH_COUNT=$(psql -h localhost -p 5434 -U lsc -d lsc_library -t -c "SELECT COUNT(*) FROM branch;" 2>/dev/null | tr -d ' ')
            if [ "$BRANCH_COUNT" -gt 0 ]; then
                echo -e "${GREEN}✓ PASS${NC} ($BRANCH_COUNT branches found)"
                ((CHECKS_PASSED++))
            else
                echo -e "${YELLOW}⚠ WARNING${NC} (Table exists but no branches seeded)"
                ((CHECKS_WARNING++))
            fi
        else
            print_fail "Table doesn't exist"
        fi

    else
        echo -e "${BLUE}ℹ INFO${NC}"
        echo "  Skipping schema checks (database not accessible via psql)"
        echo "  Run: docker compose up -d database"
        echo "  Then re-run this script"
    fi

    # ======================================================================
    # 6. ALEMBIC MIGRATIONS CHECK
    # ======================================================================
    print_header "6. DATABASE MIGRATIONS"

    if [ -d "/home/user/lsc/backend/alembic" ]; then
        print_check "Alembic directory exists"
        print_pass

        MIGRATION_COUNT=$(find /home/user/lsc/backend/alembic/versions -name "*.py" -type f 2>/dev/null | wc -l)
        echo "  Migration files found: $MIGRATION_COUNT"

        if command -v python3 &> /dev/null && [ -d "/home/user/lsc/backend" ]; then
            print_check "Alembic configuration"
            if [ -f "/home/user/lsc/backend/alembic.ini" ]; then
                echo -e "${GREEN}✓ PASS${NC}"
                ((CHECKS_PASSED++))
            else
                print_fail "alembic.ini not found"
            fi
        fi
    else
        print_fail "Alembic directory not found"
    fi

    # ======================================================================
    # 7. SUMMARY
    # ======================================================================
    print_header "DIAGNOSTIC SUMMARY"

    echo ""
    echo "Test Results:"
    echo -e "  ${GREEN}Passed:${NC}  $CHECKS_PASSED"
    echo -e "  ${YELLOW}Warning:${NC} $CHECKS_WARNING"
    echo -e "  ${RED}Failed:${NC}  $CHECKS_FAILED"
    echo ""

    if [ $CHECKS_FAILED -eq 0 ] && [ $CHECKS_WARNING -eq 0 ]; then
        echo -e "${GREEN}✓ All checks passed! System is ready.${NC}"
        echo ""
        echo "Next steps:"
        echo "  1. Verify seeded data: Read SEED_DATA_DEBUG_GUIDE.md"
        echo "  2. Start backend: docker compose up -d backend"
        echo "  3. Check logs: docker logs -f lsc-backend"
        RETURN_CODE=0
    elif [ $CHECKS_FAILED -eq 0 ]; then
        echo -e "${YELLOW}⚠ Some warnings detected. System may need attention.${NC}"
        echo ""
        echo "Common issues and fixes:"
        echo "  • Database not running: docker compose up -d database"
        echo "  • Migrations not applied: cd backend && alembic upgrade head"
        echo "  • Seeds not run: cd backend && python -m app.seeds.cli bootstrap"
        echo ""
        echo "For detailed help, see: SEED_DATA_DEBUG_GUIDE.md"
        RETURN_CODE=1
    else
        echo -e "${RED}✗ Some checks failed. System needs repair.${NC}"
        echo ""
        echo "Critical issues to fix:"
        echo "  1. Check that all required files exist"
        echo "  2. Verify Docker is installed and running"
        echo "  3. Ensure database is configured correctly"
        echo ""
        echo "For detailed troubleshooting, see: SEED_DATA_DEBUG_GUIDE.md"
        RETURN_CODE=2
    fi

    echo ""
    echo "Generated: $(date)"
    echo ""

    return $RETURN_CODE
}

# Run main
main
exit $?
