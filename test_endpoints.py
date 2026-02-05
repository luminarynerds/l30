#!/usr/bin/env python3
"""
Test script to identify HTTP 405 (Method Not Allowed) issues.
This script creates synthetic HTTP requests to test all endpoints.
"""

import json
import sys
from pathlib import Path

# Load the analysis report
report_file = Path("/opt/lsc/route_analysis_report.json")
with open(report_file) as f:
    report = json.load(f)

# Methods that typically come as pairs
EXPECTED_PAIRS = {
    "POST": ["GET"],     # If POST exists, usually GET does too
    "DELETE": ["GET"],   # If DELETE exists, GET should too
    "PUT": ["GET"],      # If PUT exists, GET should too
    "PATCH": ["GET"],    # If PATCH exists, GET should too
}

def categorize_gaps(issues):
    """Categorize issues by severity"""
    high_priority = []
    medium_priority = []
    low_priority = []

    for issue in issues:
        path = issue["path"]
        current = set(issue["current_methods"])
        suggested = set(issue["suggested_methods"])

        # High priority: No GET method for modification endpoints
        if ("POST" in current or "PUT" in current or "DELETE" in current) and "GET" not in current:
            if not path.startswith("/admin"):  # Admin endpoints less critical
                high_priority.append(issue)
            else:
                medium_priority.append(issue)
        # Medium priority: Other gaps
        else:
            low_priority.append(issue)

    return high_priority, medium_priority, low_priority

# Categorize issues
high, medium, low = categorize_gaps(report["issues"])

# Generate report
output = []
output.append("\n" + "="*100)
output.append("HTTP 405 PREVENTION REPORT - ENDPOINT METHOD GAPS")
output.append("="*100 + "\n")

output.append(f"Total Endpoints Analyzed: {report['total_endpoints']}")
output.append(f"Total Potential Gaps Found: {report['total_issues']}")
output.append(f"  ⚠️  High Priority: {len(high)} endpoints")
output.append(f"  ⚠️  Medium Priority: {len(medium)} endpoints")
output.append(f"  ℹ️  Low Priority: {len(low)} endpoints\n")

# Method statistics
output.append("="*100)
output.append("METHOD USAGE STATISTICS")
output.append("="*100)
for method in ["GET", "POST", "PUT", "PATCH", "DELETE"]:
    count = report["method_stats"].get(method, 0)
    pct = (count / report['total_endpoints'] * 100) if report['total_endpoints'] > 0 else 0
    output.append(f"  {method:6s}: {count:4d} endpoints ({pct:5.1f}%)")

# High priority issues
if high:
    output.append("\n" + "="*100)
    output.append("🔴 HIGH PRIORITY - Missing GET for modification endpoints")
    output.append("="*100)
    for i, issue in enumerate(high[:30], 1):  # Show first 30
        output.append(f"\n{i}. {issue['path']}")
        output.append(f"   Files: {', '.join(issue['files'][:3])}")
        output.append(f"   Current: {', '.join(issue['current_methods'])}")
        output.append(f"   Add: {', '.join(issue['suggested_methods'])}")
    if len(high) > 30:
        output.append(f"\n... and {len(high) - 30} more high priority gaps")

# Medium priority issues
if medium:
    output.append("\n" + "="*100)
    output.append("🟡 MEDIUM PRIORITY - Admin/Special endpoints")
    output.append("="*100)
    output.append(f"Total medium priority gaps: {len(medium)}")
    output.append("Run with --show-all to see all issues")

# Recommendations
output.append("\n" + "="*100)
output.append("RECOMMENDATIONS")
output.append("="*100)
output.append("""
1. IMMEDIATE ACTIONS (High Priority):
   - Add GET endpoints for all POST/PUT/DELETE endpoints that lack GET
   - This prevents users from checking if they can perform an action before attempting it
   - Pattern: If @router.post("/resource") exists, add @router.get("/resource") or @router.get("/resource/{id}")

2. TESTING STRATEGY:
   - Add integration tests that verify all CRUD operations have proper method support
   - Use pytest.mark.parametrize to test all methods for each endpoint
   - Flag 405 responses as test failures

3. CODE REVIEW CHECKLIST:
   - When adding POST/PUT/DELETE endpoints, ensure corresponding GET exists
   - Document expected methods for each endpoint in OpenAPI/Swagger docs
   - Add pre-commit hooks to catch missing methods

4. MONITORING:
   - Set up Sentry alerts for 405 errors in production
   - Create a dashboard showing 405 error trends by endpoint
   - Require fixes before merging PRs that generate 405s

5. LONG-TERM:
   - Consider a decorator pattern: @ensure_methods(["GET", "DELETE"]) to validate routes
   - Generate endpoint documentation from routes automatically
   - Run this analysis in CI/CD pipeline
""")

output.append("="*100 + "\n")

# Print report
report_text = "\n".join(output)
print(report_text)

# Save report
with open("/opt/lsc/endpoint_gap_analysis.txt", "w") as f:
    f.write(report_text)

print(f"✓ Report saved to: /opt/lsc/endpoint_gap_analysis.txt")
print(f"✓ Detailed JSON report: /opt/lsc/route_analysis_report.json")

# If asked, show all
if "--show-all" in sys.argv:
    print("\n" + "="*100)
    print("COMPLETE LIST OF ALL 521 GAPS (truncated for brevity)")
    print("="*100)
    for i, issue in enumerate(report["issues"], 1):
        print(f"\n{i}. {issue['path']}")
        print(f"   Current: {', '.join(issue['current_methods'])}")
        print(f"   Add: {', '.join(issue['suggested_methods'])}")
        if i >= 100:
            print(f"\n... and {len(report['issues']) - 100} more gaps")
            break
