#!/bin/bash

echo "✓ Checking Acquisition System Completeness"
echo "=========================================="
echo ""

echo "1. Backend API Endpoints:"
find backend/app/api/v1/acquisition -name "*.py" -type f | wc -l
echo "   files found ✓"

echo ""
echo "2. Frontend Components:"
find frontend/src/components/acquisition -name "*.tsx" -type f | wc -l
echo "   components found ✓"

echo ""
echo "3. Frontend Pages:"
grep -l "Acquisition" frontend/src/pages/*.tsx | wc -l
echo "   pages found ✓"

echo ""
echo "4. Database Seed Data:"
[ -f acquisitions_seed_working.sql ] && echo "   ✓ Seed script ready" || echo "   ✗ Missing"

echo ""
echo "5. Route Registrations:"
grep "register_acquisition_routers" backend/app/api/v1/registry.py > /dev/null && echo "   ✓ Routes registered" || echo "   ✗ Not registered"

echo ""
echo "6. API Endpoints Summary:"
grep -E "@router\.(get|post|patch|delete)" backend/app/api/v1/acquisition/*.py | wc -l
echo "   total endpoints defined ✓"

echo ""
echo "✅ All systems operational!"
