#!/bin/bash

echo "=========================================="
echo "ESSENTIALS MODE IMPLEMENTATION VERIFICATION"
echo "=========================================="
echo ""

PASS=0
FAIL=0

check_file() {
    if [ -f "$1" ]; then
        echo "✓ $1"
        ((PASS++))
    else
        echo "✗ MISSING: $1"
        ((FAIL++))
    fi
}

check_content() {
    if grep -q "$2" "$1" 2>/dev/null; then
        echo "✓ $1 contains '$2'"
        ((PASS++))
    else
        echo "✗ $1 missing '$2'"
        ((FAIL++))
    fi
}

echo "FRONTEND FILES:"
echo "==============="
check_file "/opt/lsc/frontend/src/contexts/EssentialsModeContext.tsx"
check_file "/opt/lsc/frontend/src/components/EssentialsHomePage.tsx"
check_file "/opt/lsc/frontend/src/components/EssentialsAccountPage.tsx"

echo ""
echo "FRONTEND INTEGRATIONS:"
echo "====================="
check_content "/opt/lsc/frontend/src/pages/HomePage.tsx" "useEssentialsMode"
check_content "/opt/lsc/frontend/src/pages/HomePage.tsx" "EssentialsHomePage"
check_content "/opt/lsc/frontend/src/pages/AccountPage.tsx" "useEssentialsMode"
check_content "/opt/lsc/frontend/src/pages/AccountPage.tsx" "EssentialsAccountPage"
check_content "/opt/lsc/frontend/src/components/Layout.tsx" "toggleMode"
check_content "/opt/lsc/frontend/src/App.tsx" "EssentialsModeProvider"

echo ""
echo "BACKEND FILES:"
echo "=============="
check_content "/opt/lsc/backend/app/models/user.py" "ui_mode"
check_content "/opt/lsc/backend/app/schemas/patron.py" "ui_mode"
check_content "/opt/lsc/backend/app/api/v1/auth.py" "ui-mode"

echo ""
echo "TEST DOCUMENTATION:"
echo "==================="
check_file "/opt/lsc/TEST_REPORT_ESSENTIALS_MODE_2026-02-22.md"
check_file "/opt/lsc/TEST_INSTRUCTIONS_MANUAL.md"
check_file "/opt/lsc/COMPLETE_TEST_VERIFICATION_REPORT.md"
check_file "/opt/lsc/ESSENTIALS_MODE_TEST_RESULTS.md"
check_file "/opt/lsc/TASK_7_COMPLETION_SUMMARY.md"

echo ""
echo "=========================================="
echo "VERIFICATION RESULTS:"
echo "  PASS: $PASS"
echo "  FAIL: $FAIL"
echo "=========================================="

if [ $FAIL -eq 0 ]; then
    echo "✓ ALL CHECKS PASSED - READY FOR TESTING"
    exit 0
else
    echo "✗ SOME CHECKS FAILED - REVIEW ERRORS ABOVE"
    exit 1
fi
