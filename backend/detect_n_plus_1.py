#!/usr/bin/env python3
"""
N+1 Query Pattern Detector for LSC
Scans service files for loops that perform database queries (classic N+1 problem)
"""

import re
from pathlib import Path
from collections import defaultdict

# Track findings
n_plus_1_patterns = []
analysis_stats = {
    "files_scanned": 0,
    "loops_found": 0,
    "potential_n_plus_1": 0,
    "by_severity": {"high": 0, "medium": 0, "low": 0}
}

def detect_n_plus_1_in_file(file_path, content):
    """Detect N+1 patterns in a single file."""
    findings = []
    lines = content.split('\n')

    # Pattern 1: for loop with query inside
    # for item in items:
    #     db.query(...) or session.query(...) or await db.get(...)

    in_loop = False
    loop_start_line = 0
    loop_indent = 0

    for i, line in enumerate(lines, 1):
        # Detect loop start
        if re.match(r'\s*(for|while)\s+\w+\s+in\s+', line):
            in_loop = True
            loop_start_line = i
            loop_indent = len(line) - len(line.lstrip())
            continue

        # Check if we're still in the loop
        if in_loop:
            current_indent = len(line) - len(line.lstrip())

            # Exit loop if dedented
            if line.strip() and current_indent <= loop_indent:
                in_loop = False
                continue

            # Look for query patterns inside loop
            query_patterns = [
                r'\.query\(',
                r'\.get\(',
                r'\.filter\(',
                r'\.all\(',
                r'\.first\(',
                r'await\s+.*\.get\(',
                r'await\s+.*\.query\(',
                r'session\.execute\(',
            ]

            for pattern in query_patterns:
                if re.search(pattern, line):
                    # Check if it's loading relationships (common N+1)
                    severity = "medium"

                    # High severity if filtering by loop variable
                    loop_match = re.search(r'for\s+(\w+)\s+in', lines[loop_start_line - 1])
                    if loop_match:
                        loop_var = loop_match.group(1)
                        if loop_var in line or f"{loop_var}." in line:
                            severity = "high"

                    # Low severity if using joinedload/selectinload
                    if 'joinedload' in line or 'selectinload' in line or 'subqueryload' in line:
                        severity = "low"

                    findings.append({
                        'file': str(file_path),
                        'loop_line': loop_start_line,
                        'query_line': i,
                        'loop_code': lines[loop_start_line - 1].strip(),
                        'query_code': line.strip(),
                        'severity': severity,
                        'pattern': pattern
                    })

                    analysis_stats["potential_n_plus_1"] += 1
                    analysis_stats["by_severity"][severity] += 1
                    break

    return findings

def scan_services():
    """Scan all service files."""
    services_dir = Path("app/services")

    for service_file in services_dir.rglob("*.py"):
        if service_file.name == "__init__.py":
            continue

        try:
            content = service_file.read_text()
            analysis_stats["files_scanned"] += 1

            # Count loops
            loop_count = len(re.findall(r'^\s*(for|while)\s+', content, re.MULTILINE))
            analysis_stats["loops_found"] += loop_count

            # Detect N+1 patterns
            findings = detect_n_plus_1_in_file(service_file, content)
            n_plus_1_patterns.extend(findings)

        except Exception as e:
            print(f"Error scanning {service_file}: {e}")

def generate_report():
    """Generate markdown report."""
    report = []
    report.append("# N+1 Query Pattern Detection Report")
    report.append("")
    report.append(f"**Generated**: {Path('docs').exists()}")
    report.append("")

    # Summary
    report.append("## Summary")
    report.append("")
    report.append(f"- **Service Files Scanned**: {analysis_stats['files_scanned']}")
    report.append(f"- **Total Loops Found**: {analysis_stats['loops_found']}")
    report.append(f"- **Potential N+1 Patterns**: {analysis_stats['potential_n_plus_1']}")
    report.append("")
    report.append("### By Severity")
    report.append("")
    report.append(f"- 🔴 **High**: {analysis_stats['by_severity']['high']} (Loop variable used in query)")
    report.append(f"- 🟡 **Medium**: {analysis_stats['by_severity']['medium']} (Query in loop, unclear usage)")
    report.append(f"- 🟢 **Low**: {analysis_stats['by_severity']['low']} (Uses eager loading)")
    report.append("")

    # High severity issues
    report.append("## 🔴 High Severity N+1 Patterns")
    report.append("")
    report.append("These are definite N+1 queries that should be fixed immediately.")
    report.append("")

    high_severity = [p for p in n_plus_1_patterns if p['severity'] == 'high']

    if high_severity:
        for i, pattern in enumerate(high_severity[:20], 1):  # Top 20
            report.append(f"### {i}. {pattern['file']} (Lines {pattern['loop_line']}-{pattern['query_line']})")
            report.append("")
            report.append("**Loop:**")
            report.append(f"```python")
            report.append(f"# Line {pattern['loop_line']}")
            report.append(pattern['loop_code'])
            report.append("```")
            report.append("")
            report.append("**Query in Loop:**")
            report.append(f"```python")
            report.append(f"# Line {pattern['query_line']}")
            report.append(pattern['query_code'])
            report.append("```")
            report.append("")
            report.append("**Fix:**")
            report.append("```python")
            report.append("# Use eager loading instead:")
            report.append("# Option 1: joinedload (for many-to-one, one-to-one)")
            report.append("# items = db.query(Model).options(joinedload(Model.relationship)).all()")
            report.append("")
            report.append("# Option 2: selectinload (for one-to-many, many-to-many)")
            report.append("# items = db.query(Model).options(selectinload(Model.relationship)).all()")
            report.append("```")
            report.append("")
    else:
        report.append("✅ No high severity N+1 patterns found!")
        report.append("")

    # Medium severity
    report.append("## 🟡 Medium Severity Patterns")
    report.append("")

    medium_severity = [p for p in n_plus_1_patterns if p['severity'] == 'medium']

    if medium_severity:
        report.append("| File | Loop Line | Query Line | Code |")
        report.append("|------|-----------|------------|------|")

        for pattern in medium_severity[:30]:  # Top 30
            file_short = pattern['file'].replace('app/services/', '')
            loop_code_short = pattern['loop_code'][:50] + "..." if len(pattern['loop_code']) > 50 else pattern['loop_code']
            report.append(f"| {file_short} | {pattern['loop_line']} | {pattern['query_line']} | `{loop_code_short}` |")

        report.append("")
    else:
        report.append("✅ No medium severity patterns found!")
        report.append("")

    # Recommendations
    report.append("## Recommendations")
    report.append("")
    report.append("### Quick Wins (High Priority)")
    report.append("")
    report.append(f"1. Fix all **{analysis_stats['by_severity']['high']} high severity** N+1 patterns")
    report.append("2. Use SQLAlchemy's `joinedload()` for many-to-one relationships")
    report.append("3. Use `selectinload()` for one-to-many relationships")
    report.append("4. Enable query logging to monitor improvements")
    report.append("")

    report.append("### Testing N+1 Fixes")
    report.append("")
    report.append("```python")
    report.append("# Add to test to enforce query budgets")
    report.append("from sqlalchemy import event")
    report.append("from sqlalchemy.engine import Engine")
    report.append("")
    report.append("query_count = 0")
    report.append("")
    report.append("@event.listens_for(Engine, 'before_cursor_execute')")
    report.append("def before_cursor_execute(conn, cursor, statement, params, context, executemany):")
    report.append("    global query_count")
    report.append("    query_count += 1")
    report.append("")
    report.append("# In test:")
    report.append("query_count = 0")
    report.append("result = service.get_items_with_relations()")
    report.append("assert query_count <= 3, f'Too many queries: {query_count}'")
    report.append("```")
    report.append("")

    return "\n".join(report)

if __name__ == "__main__":
    print("🔍 Scanning services for N+1 query patterns...")
    print()

    scan_services()

    print(f"✅ Scan Complete!")
    print(f"   Files scanned: {analysis_stats['files_scanned']}")
    print(f"   Loops found: {analysis_stats['loops_found']}")
    print(f"   Potential N+1 patterns: {analysis_stats['potential_n_plus_1']}")
    print(f"     - High severity: {analysis_stats['by_severity']['high']}")
    print(f"     - Medium severity: {analysis_stats['by_severity']['medium']}")
    print(f"     - Low severity: {analysis_stats['by_severity']['low']}")
    print()

    # Generate report
    report = generate_report()

    # Save
    Path("docs").mkdir(exist_ok=True)
    report_file = Path("docs/n_plus_1_analysis.md")
    report_file.write_text(report)

    print(f"📄 Report saved: {report_file}")
