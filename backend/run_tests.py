#!/usr/bin/env python
"""Simple test runner to verify fixes"""
import subprocess
import sys

# Run the tests
result = subprocess.run(
    [sys.executable, "-m", "pytest", "tests/unit/test_auth.py", "-v", "--tb=short"],
    cwd="/opt/lsc/backend"
)

sys.exit(result.returncode)
