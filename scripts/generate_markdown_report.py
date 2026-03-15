#!/usr/bin/env python3
"""Generate human-readable markdown report from audit JSON."""

import json
from datetime import datetime
from pathlib import Path

def generate_markdown_report():
    """Create markdown report from JSON audit data."""

    # Load the JSON report
    json_path = Path("/opt/l30/PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json")
    with open(json_path) as f:
        data = json.load(f)

    # Generate markdown content
    md_lines = [
        "# Phase 2: Detailed Orphaned Endpoints Audit",
        "",
        f"**Date Generated:** {datetime.now().strftime('%Y-%m-%d')}",
        f"**Total Backend Endpoints:** {data['total_endpoints']:,}",
        f"**Used in Frontend:** {data['used_endpoints']:,} ({data['coverage_percentage']}%)",
        f"**Orphaned:** {data['orphaned_endpoints']:,} ({100 - data['coverage_percentage']:.1f}%)",
        "",
        "## Executive Summary",
        "",
        f"This audit identifies all backend API endpoints that are not currently being called by the frontend application. Out of {data['total_endpoints']:,} total endpoints defined across the backend, only {data['used_endpoints']:,} ({data['coverage_percentage']}%) are actively used by the frontend, leaving {data['orphaned_endpoints']:,} orphaned endpoints.",
        "",
        "## Summary by Category",
        "",
        "The orphaned endpoints have been automatically categorized based on naming patterns and file locations:",
        "",
    ]

    # Add category summary
    for category in sorted(data['categorized'].keys()):
        count = data['categorized'][category]['count']
        percentage = (count / data['orphaned_endpoints'] * 100)

        md_lines.extend([
            f"### {category.replace('_', ' ').title()}: {count:,} endpoints ({percentage:.1f}%)",
            "",
        ])

        # Show first 10 examples from each category
        endpoints = data['categorized'][category]['endpoints'][:10]
        for ep in endpoints:
            md_lines.append(f"- `{ep['method']:6s} {ep['path']}`")
            md_lines.append(f"  - File: `{ep['file']}`")

        if len(data['categorized'][category]['endpoints']) > 10:
            remaining = len(data['categorized'][category]['endpoints']) - 10
            md_lines.append(f"\n*...and {remaining:,} more endpoints in this category*")

        md_lines.append("")

    # Add next steps and methodology
    md_lines.extend([
        "",
        "## Next Steps",
        "",
        f"1. **Review unclear category** ({data['categorized'].get('unclear', {}).get('count', 0):,} endpoints) - These need manual review to determine their purpose and whether they should be removed",
        f"2. **Remove dead_code** ({data['categorized'].get('dead_code', {}).get('count', 0):,} endpoints) - These appear to be test/debug/deprecated code and can likely be removed immediately",
        f"3. **Evaluate incomplete_feature** ({data['categorized'].get('incomplete_feature', {}).get('count', 0):,} endpoints) - Determine if these features should be completed or removed",
        f"4. **Document internal_only** ({data['categorized'].get('internal_only', {}).get('count', 0):,} endpoints) - If these are truly internal, they should be documented or moved to admin-only routes",
        "",
        "## Data Source",
        "",
        "Complete detailed data available in: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json`",
        "",
        "This file contains every orphaned endpoint organized by category with full file paths.",
        "",
        "## Methodology",
        "",
        "The audit script (`scripts/audit_orphaned_endpoints.py`):",
        "1. Scans all Python files in `backend/app/api/v1/` for `@router` and `@app` decorator patterns",
        "2. Scans all TypeScript/TSX files in `frontend/src/` for `/api/v1/` endpoint calls",
        "3. Matches backend endpoints against frontend usage",
        "4. Categorizes orphaned endpoints based on naming patterns and keywords",
        "5. Generates comprehensive JSON report with metrics and categorization",
        "",
        "## Verification",
        "",
        "Analysis tests are available at `backend/tests/analysis/test_endpoint_coverage.py` to verify data integrity.",
        "",
        "Run with: `pytest tests/analysis/test_endpoint_coverage.py -v -m analysis`",
        "",
    ])

    # Write the markdown file
    md_path = Path("/opt/l30/docs/analysis/PHASE_2_ORPHANED_ENDPOINTS_DETAILED.md")
    md_path.parent.mkdir(parents=True, exist_ok=True)

    with open(md_path, 'w') as f:
        f.write('\n'.join(md_lines))

    print(f"Markdown report generated successfully")
    print(f"Location: {md_path}")
    print(f"Size: {md_path.stat().st_size:,} bytes")

if __name__ == "__main__":
    generate_markdown_report()
