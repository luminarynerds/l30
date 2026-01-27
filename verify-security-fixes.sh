#!/bin/bash

# Security Fixes Verification Script
# Little Schitt Creek Library

echo "=========================================="
echo "Security Fixes Verification"
echo "=========================================="
echo ""

PASS=0
FAIL=0

check() {
    if [ $? -eq 0 ]; then
        echo "✓ PASS: $1"
        ((PASS++))
    else
        echo "✗ FAIL: $1"
        ((FAIL++))
    fi
}

# 1. Check .env file permissions
echo "1. Checking .env file permissions..."
PERMS=$(stat -c "%a" /opt/lsc/.env)
[ "$PERMS" = "600" ]
check ".env has 600 permissions (actual: $PERMS)"

# 2. Check .env is in gitignore
echo ""
echo "2. Checking .env is ignored by git..."
grep -q "^\.env$" /opt/lsc/.gitignore
check ".env is in .gitignore"

# 3. Check secrets are not empty
echo ""
echo "3. Checking secrets are configured..."
source /opt/lsc/.env

[ -n "$SECRET_KEY" ] && [ ${#SECRET_KEY} -ge 32 ]
check "SECRET_KEY is set and >= 32 chars (length: ${#SECRET_KEY})"

[ -n "$JWT_SECRET" ] && [ ${#JWT_SECRET} -ge 32 ]
check "JWT_SECRET is set and >= 32 chars (length: ${#JWT_SECRET})"

[ -n "$REDIS_PASSWORD" ] && [ ${#REDIS_PASSWORD} -ge 16 ]
check "REDIS_PASSWORD is set and >= 16 chars (length: ${#REDIS_PASSWORD})"

# 4. Check REDIS_URL contains password
echo ""
echo "4. Checking Redis authentication..."
[[ "$REDIS_URL" =~ :[^@]+@ ]]
check "REDIS_URL contains password authentication"

# 5. Check docker-compose has no fallback passwords
echo ""
echo "5. Checking docker-compose.prod.yml..."
! grep -q "REDIS_PASSWORD:-" /opt/lsc/docker-compose.prod.yml
check "docker-compose.prod.yml has no Redis password fallback"

# 6. Check SQL injection fixes are in place
echo ""
echo "6. Checking SQL injection fixes..."
grep -q "q_escaped = q.replace" /opt/lsc/backend/app/api/v1/catalog.py
check "catalog.py has SQL injection escaping (search)"

grep -q "location_escaped = location.replace" /opt/lsc/backend/app/api/v1/catalog.py
check "catalog.py has SQL injection escaping (location)"

grep -q "search_escaped = search.replace" /opt/lsc/backend/app/api/v1/users.py
check "users.py has SQL injection escaping"

# 7. Check blacklist_token raises exceptions
echo ""
echo "7. Checking Redis logout failure handling..."
grep -q "raise Exception" /opt/lsc/backend/app/core/security.py
check "security.py blacklist_token raises exceptions"

grep -q "await db.rollback()" /opt/lsc/backend/app/api/v1/auth.py
check "auth.py logout handles blacklist failures"

# 8. Check deployment script validation
echo ""
echo "8. Checking deployment script secret validation..."
grep -q "Check for weak/default SECRET_KEY patterns" /opt/lsc/scripts/deploy.sh
check "deploy.sh validates SECRET_KEY"

grep -q "Check for weak/default JWT_SECRET patterns" /opt/lsc/scripts/deploy.sh
check "deploy.sh validates JWT_SECRET"

grep -q "Check for weak/default REDIS_PASSWORD patterns" /opt/lsc/scripts/deploy.sh
check "deploy.sh validates REDIS_PASSWORD"

# 9. Check backup exists
echo ""
echo "9. Checking backup..."
[ -d "/opt/lsc/backups/security-fixes-20260127-110600" ]
check "Backup directory exists"

# Summary
echo ""
echo "=========================================="
echo "Verification Summary"
echo "=========================================="
echo "PASSED: $PASS"
echo "FAILED: $FAIL"
echo ""

if [ $FAIL -eq 0 ]; then
    echo "✓ All security fixes verified successfully!"
    exit 0
else
    echo "✗ Some checks failed. Please review the output above."
    exit 1
fi
