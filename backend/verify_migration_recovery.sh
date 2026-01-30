#!/bin/bash
##############################################################################
# Alembic Migration Recovery Verification Script
#
# This script verifies that the migration recovery was successful by:
# 1. Checking migration file existence and syntax
# 2. Verifying database connectivity
# 3. Testing migration dependency chain
# 4. Validating final migration state
#
# Usage: ./verify_migration_recovery.sh
##############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Tracking
PASSED=0
FAILED=0
WARNINGS=0

##############################################################################
# Helper Functions
##############################################################################

print_header() {
    echo -e "\n${BLUE}=== $1 ===${NC}"
}

print_success() {
    echo -e "${GREEN}✓ PASS${NC}: $1"
    ((PASSED++))
}

print_error() {
    echo -e "${RED}✗ FAIL${NC}: $1"
    ((FAILED++))
}

print_warning() {
    echo -e "${YELLOW}⚠ WARN${NC}: $1"
    ((WARNINGS++))
}

check_file_exists() {
    if [[ -f "$1" ]]; then
        print_success "File exists: $1"
        return 0
    else
        print_error "File missing: $1"
        return 1
    fi
}

check_python_syntax() {
    if python3 -m py_compile "$1" 2>/dev/null; then
        print_success "Python syntax valid: $1"
        return 0
    else
        print_error "Python syntax error: $1"
        return 1
    fi
}

check_string_in_file() {
    if grep -q "$2" "$1" 2>/dev/null; then
        print_success "Found '$2' in $1"
        return 0
    else
        print_error "Missing '$2' in $1"
        return 1
    fi
}

##############################################################################
# Environment Setup
##############################################################################

print_header "Environment Validation"

if [[ -z "$DATABASE_URL" ]]; then
    print_warning "DATABASE_URL not set, skipping database tests"
    DATABASE_URL_SET=0
else
    print_success "DATABASE_URL is set"
    DATABASE_URL_SET=1
fi

if [[ -z "$SECRET_KEY" ]]; then
    print_warning "SECRET_KEY not set, skipping alembic config tests"
    SECRET_KEY_SET=0
else
    print_success "SECRET_KEY is set"
    SECRET_KEY_SET=1
fi

##############################################################################
# File Existence Checks
##############################################################################

print_header "Recovery Migration Files"

check_file_exists "alembic/versions/_000_master_merge_all_heads.py"
check_file_exists "alembic/versions/_001_reconciliation_mark_applied.py"

##############################################################################
# Python Syntax Checks
##############################################################################

print_header "Migration File Syntax Validation"

check_python_syntax "alembic/versions/_000_master_merge_all_heads.py"
check_python_syntax "alembic/versions/_001_reconciliation_mark_applied.py"
check_python_syntax "alembic/versions/legal001_add_legal_resource_center.py"
check_python_syntax "alembic/versions/add_director_legal_roles.py"
check_python_syntax "alembic/versions/add_multi_branch_consortium.py"

##############################################################################
# Dependency Chain Checks
##############################################################################

print_header "Migration Dependency Chain Validation"

# Check master merge has correct parents
check_string_in_file \
    "alembic/versions/_000_master_merge_all_heads.py" \
    "8ae3f9e092aa"
check_string_in_file \
    "alembic/versions/_000_master_merge_all_heads.py" \
    "v1_add_external_resources"

# Check reconciliation depends on master merge
check_string_in_file \
    "alembic/versions/_001_reconciliation_mark_applied.py" \
    "_000_master_merge_all_heads"

# Check legal001 rebasing
if grep -q "_001_reconciliation_mark_applied" \
    "alembic/versions/legal001_add_legal_resource_center.py"; then
    print_success "legal001 correctly rebased to _001_reconciliation_mark_applied"
else
    print_error "legal001 not rebased correctly"
fi

# Check le02 rebasing
if grep -q "legal001" "alembic/versions/add_director_legal_roles.py"; then
    print_success "le02_add_director_legal_roles correctly depends on legal001"
else
    print_error "le02_add_director_legal_roles not rebased correctly"
fi

# Check mb001 integration
if grep -q "_001_reconciliation_mark_applied" \
    "alembic/versions/add_multi_branch_consortium.py"; then
    print_success "mb001 correctly integrated with _001_reconciliation_mark_applied"
else
    print_error "mb001 not integrated correctly"
fi

##############################################################################
# Alembic Configuration Checks
##############################################################################

print_header "Alembic Configuration"

if [[ -f "alembic.ini" ]]; then
    print_success "alembic.ini exists"
else
    print_error "alembic.ini missing"
fi

if [[ -f "alembic/env.py" ]]; then
    print_success "alembic/env.py exists"
else
    print_error "alembic/env.py missing"
fi

##############################################################################
# Database Connectivity Tests (if DATABASE_URL set)
##############################################################################

if [[ $DATABASE_URL_SET -eq 1 ]]; then
    print_header "Database Connectivity"

    # Test database connection
    if python3 << 'EOF' 2>/dev/null; then
from sqlalchemy import create_engine, text
import os
try:
    engine = create_engine(os.getenv('DATABASE_URL'))
    with engine.connect() as conn:
        result = conn.execute(text('SELECT 1'))
        print("Connected to database successfully")
except Exception as e:
    print(f"Connection failed: {e}")
    exit(1)
EOF
        print_success "Database connection successful"
    else
        print_error "Database connection failed"
    fi
fi

##############################################################################
# Migration History Checks (if connectivity OK)
##############################################################################

if [[ $DATABASE_URL_SET -eq 1 && $SECRET_KEY_SET -eq 1 ]]; then
    print_header "Migration History"

    # Check if alembic_version table exists
    if python3 << 'EOF' 2>/dev/null; then
from sqlalchemy import create_engine, text, inspect
import os
try:
    engine = create_engine(os.getenv('DATABASE_URL'))
    inspector = inspect(engine)
    if 'alembic_version' in inspector.get_table_names():
        with engine.connect() as conn:
            result = conn.execute(text('SELECT COUNT(*) as cnt FROM alembic_version'))
            count = result.fetchone()[0]
            print(f"alembic_version table has {count} entries")
    else:
        print("alembic_version table does not exist (expected if migrations not run)")
except Exception as e:
    print(f"Error checking migrations: {e}")
EOF
        print_success "Migration history accessible"
    else
        print_warning "Could not check migration history (alembic not initialized)"
    fi
fi

##############################################################################
# Feature Migration Checks
##############################################################################

print_header "Feature Migration Content Validation"

# Check legal001 content
if grep -q "legal_topics" "alembic/versions/legal001_add_legal_resource_center.py"; then
    print_success "legal001 contains legal_topics table"
else
    print_warning "legal001 might not have legal_topics table"
fi

# Check mb001 content
if grep -q "library_systems" "alembic/versions/add_multi_branch_consortium.py"; then
    print_success "mb001 contains library_systems table"
else
    print_warning "mb001 might not have library_systems table"
fi

# Check le02 content
if grep -q "ALTER TYPE userrole" "alembic/versions/add_director_legal_roles.py"; then
    print_success "le02 modifies userrole enum"
else
    print_warning "le02 might not modify userrole enum"
fi

##############################################################################
# Documentation Checks
##############################################################################

print_header "Recovery Documentation"

check_file_exists "MIGRATION_RECOVERY_GUIDE.md"
check_file_exists "MIGRATION_QUICK_START.md"
check_file_exists "MIGRATION_STATE_ANALYSIS.md"
check_file_exists "MIGRATION_CHANGES_SUMMARY.md"

##############################################################################
# Final Report
##############################################################################

print_header "Verification Summary"

echo ""
echo "Passed:   $((PASSED))"
echo "Failed:   $((FAILED))"
echo "Warnings: $((WARNINGS))"
echo ""

if [[ $FAILED -eq 0 ]]; then
    echo -e "${GREEN}✓ VERIFICATION PASSED${NC}"
    echo ""
    echo "The migration recovery has been successfully implemented."
    echo "You can now proceed with executing the recovery process:"
    echo ""
    echo "  cd /opt/lsc/backend"
    echo "  python3 -m alembic upgrade _000_master_merge_all_heads"
    echo "  python3 -m alembic upgrade _001_reconciliation_mark_applied"
    echo "  python3 -m alembic upgrade legal001"
    echo "  python3 -m alembic upgrade le02_add_director_legal_roles"
    echo "  python3 -m alembic upgrade mb001"
    echo ""
    exit 0
else
    echo -e "${RED}✗ VERIFICATION FAILED${NC}"
    echo ""
    echo "Please fix the issues above before proceeding."
    echo "See MIGRATION_RECOVERY_GUIDE.md for more information."
    echo ""
    exit 1
fi
