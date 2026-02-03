#!/usr/bin/env python3
"""
Analyze all FastAPI routes using regex to identify potential HTTP 405 issues.
"""

import re
import os
from collections import defaultdict
from pathlib import Path
import json

# Regex patterns for decorators
DECORATOR_PATTERNS = {
    "GET": r'@router\.get\(["\']([^"\']*)["\']',
    "POST": r'@router\.post\(["\']([^"\']*)["\']',
    "PUT": r'@router\.put\(["\']([^"\']*)["\']',
    "PATCH": r'@router\.patch\(["\']([^"\']*)["\']',
    "DELETE": r'@router\.delete\(["\']([^"\']*)["\']',
    "HEAD": r'@router\.head\(["\']([^"\']*)["\']',
}

def analyze_file(filepath):
    """Parse a Python file and extract routes using regex"""
    routes = defaultdict(set)
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()

        for method, pattern in DECORATOR_PATTERNS.items():
            matches = re.finditer(pattern, content)
            for match in matches:
                path = match.group(1)
                routes[path].add(method)

        return routes
    except Exception as e:
        print(f"Error parsing {filepath}: {e}")
        return {}

def suggest_missing_methods(path, methods):
    """Suggest missing HTTP methods for a given path"""
    suggestions = []

    # If there's only a POST, suggest GET for listing
    if "POST" in methods and "GET" not in methods:
        suggestions.append("GET")

    # If there's a DELETE, should have GET
    if "DELETE" in methods and "GET" not in methods:
        suggestions.append("GET")

    # If there's a PUT or PATCH, should have GET
    if ("PUT" in methods or "PATCH" in methods) and "GET" not in methods:
        suggestions.append("GET")

    # If there's a PUT, might want DELETE too
    if "PUT" in methods and "DELETE" not in methods and len(methods) > 1:
        suggestions.append("DELETE")

    return suggestions

def main():
    api_dir = Path("/opt/lsc/backend/app/api/v1")
    all_routes = defaultdict(lambda: {"methods": set(), "files": []})

    # Analyze all Python files
    for py_file in sorted(api_dir.glob("*.py")):
        if py_file.name.startswith("_"):
            continue

        routes = analyze_file(py_file)
        for path, methods in routes.items():
            all_routes[path]["methods"].update(methods)
            if py_file.name not in all_routes[path]["files"]:
                all_routes[path]["files"].append(py_file.name)

    # Generate report
    print("\n" + "="*100)
    print("API ROUTE ANALYSIS - IDENTIFYING POTENTIAL HTTP 405 GAPS")
    print("="*100 + "\n")

    issues_found = []
    total_routes = 0
    method_stats = defaultdict(int)

    for path in sorted(all_routes.keys()):
        info = all_routes[path]
        methods = info["methods"]
        files = info["files"]
        total_routes += 1

        # Count methods
        for method in methods:
            method_stats[method] += 1

        suggestions = suggest_missing_methods(path, methods)

        if suggestions:
            issues_found.append({
                "path": path,
                "files": files,
                "current_methods": sorted(methods),
                "suggested_methods": suggestions,
            })

    # Print issues
    if issues_found:
        print(f"Found {len(issues_found)} endpoints with potential method gaps:\n")
        for i, issue in enumerate(issues_found, 1):
            print(f"{i}. {issue['path']}")
            print(f"   Files: {', '.join(issue['files'])}")
            print(f"   Current methods: {', '.join(issue['current_methods'])}")
            print(f"   ⚠️  Consider adding: {', '.join(issue['suggested_methods'])}")
            print()
    else:
        print("✓ All major endpoints have proper method coverage!")

    # Statistics
    print("="*100)
    print("ENDPOINT STATISTICS")
    print("="*100)
    print(f"Total unique endpoints: {total_routes}")
    print(f"Total potential gaps: {len(issues_found)}")
    print(f"\nMethod usage breakdown:")
    for method in sorted(DECORATOR_PATTERNS.keys()):
        count = method_stats.get(method, 0)
        print(f"  {method:6s}: {count:4d} endpoints")

    # Most common path patterns
    print("\n" + "="*100)
    print("COMMON ENDPOINT PATTERNS")
    print("="*100)
    path_patterns = defaultdict(int)
    for path in all_routes.keys():
        if path == "":
            pattern = "(root)"
        elif "{" in path:
            pattern = "parameterized"
        else:
            pattern = "static"
        path_patterns[pattern] += 1

    for pattern, count in sorted(path_patterns.items(), key=lambda x: x[1], reverse=True):
        print(f"  {pattern:20s}: {count:4d} endpoints")

    # Save detailed report
    report = {
        "total_endpoints": total_routes,
        "total_issues": len(issues_found),
        "method_stats": dict(method_stats),
        "issues": issues_found,
        "all_routes": {path: {
            "methods": sorted(info["methods"]),
            "files": info["files"]
        } for path, info in all_routes.items()}
    }

    with open("/opt/lsc/route_analysis_report.json", "w") as f:
        json.dump(report, f, indent=2)

    print(f"\n✓ Detailed report saved to: /opt/lsc/route_analysis_report.json\n")

if __name__ == "__main__":
    main()
