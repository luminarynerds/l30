#!/usr/bin/env python3
"""
Analyze all FastAPI routes and identify potential HTTP 405 issues.
This script extracts all route definitions and suggests missing methods.
"""

import ast
import os
from collections import defaultdict
from pathlib import Path
import json

# HTTP methods typically supported
STANDARD_METHODS = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}
# Methods that usually come in pairs
METHOD_PAIRS = {
    "GET": ["POST"],
    "POST": ["GET"],
    "PUT": ["GET", "DELETE"],
    "PATCH": ["GET"],
    "DELETE": ["GET"],
}

class RouteAnalyzer(ast.NodeVisitor):
    def __init__(self, filename):
        self.filename = filename
        self.routes = defaultdict(set)
        self.router_name = None

    def visit_Assign(self, node):
        """Capture router assignment (e.g., router = APIRouter())"""
        if isinstance(node.targets[0], ast.Name):
            if isinstance(node.value, ast.Call):
                if isinstance(node.value.func, ast.Name) and node.value.func.id == "APIRouter":
                    self.router_name = node.targets[0].id
        self.generic_visit(node)

    def visit_FunctionDef(self, node):
        """Extract decorated route functions"""
        for decorator in node.decorator_list:
            method_info = self._extract_method_from_decorator(decorator)
            if method_info:
                method, path = method_info
                self.routes[path].add(method)
        self.generic_visit(node)

    def _extract_method_from_decorator(self, decorator):
        """Extract HTTP method and path from decorator"""
        if isinstance(decorator, ast.Call):
            func = decorator.func

            # Handle decorators like @router.get("/path")
            if isinstance(func, ast.Attribute):
                method = func.attr.upper()
                if method in STANDARD_METHODS:
                    # Get the path from the first argument
                    if decorator.args:
                        if isinstance(decorator.args[0], ast.Constant):
                            path = decorator.args[0].value
                            return (method, path)

        return None

def analyze_file(filepath):
    """Parse a Python file and extract routes"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            tree = ast.parse(f.read(), filename=filepath)
        analyzer = RouteAnalyzer(filepath)
        analyzer.visit(tree)
        return analyzer.routes
    except Exception as e:
        print(f"Error parsing {filepath}: {e}")
        return {}

def suggest_missing_methods(path, methods):
    """Suggest missing HTTP methods for a given path"""
    suggestions = []

    # If there's only a POST, suggest GET
    if "POST" in methods and "GET" not in methods:
        suggestions.append("GET")

    # If there's a DELETE, suggest GET
    if "DELETE" in methods and "GET" not in methods:
        suggestions.append("GET")

    # If there's a PUT, suggest GET and DELETE if missing
    if "PUT" in methods and "GET" not in methods:
        suggestions.append("GET")
    if "PUT" in methods and "DELETE" not in methods:
        suggestions.append("DELETE")

    # If there's PATCH, suggest GET if missing
    if "PATCH" in methods and "GET" not in methods:
        suggestions.append("GET")

    return suggestions

def main():
    api_dir = Path("/opt/lsc/backend/app/api/v1")
    all_routes = defaultdict(lambda: {"methods": set(), "file": None})

    # Analyze all Python files
    for py_file in sorted(api_dir.glob("*.py")):
        if py_file.name.startswith("_"):
            continue

        routes = analyze_file(py_file)
        for path, methods in routes.items():
            if path not in all_routes or all_routes[path]["file"] is None:
                all_routes[path]["file"] = py_file.name
            all_routes[path]["methods"].update(methods)

    # Generate report
    print("\n" + "="*80)
    print("API ROUTE ANALYSIS - POTENTIAL HTTP 405 GAPS")
    print("="*80 + "\n")

    issues_found = []
    total_routes = 0

    for path in sorted(all_routes.keys()):
        info = all_routes[path]
        methods = info["methods"]
        file = info["file"]
        total_routes += 1

        if not methods:
            continue

        suggestions = suggest_missing_methods(path, methods)

        if suggestions:
            issues_found.append({
                "path": path,
                "file": file,
                "current_methods": sorted(methods),
                "suggested_methods": suggestions,
            })

    # Print issues
    if issues_found:
        print(f"Found {len(issues_found)} endpoints with potential gaps:\n")
        for i, issue in enumerate(issues_found, 1):
            print(f"{i}. {issue['path']}")
            print(f"   File: {issue['file']}")
            print(f"   Current methods: {', '.join(issue['current_methods'])}")
            print(f"   Suggested to add: {', '.join(issue['suggested_methods'])}")
            print()
    else:
        print("✓ No obvious gaps found!")

    # Summary
    print("="*80)
    print(f"SUMMARY: Analyzed {total_routes} endpoints")
    print(f"Potential issues: {len(issues_found)}")
    print("="*80 + "\n")

    # Save detailed report
    report = {
        "total_endpoints": total_routes,
        "total_issues": len(issues_found),
        "issues": issues_found,
        "all_routes": {path: sorted(info["methods"]) for path, info in all_routes.items() if info["methods"]}
    }

    with open("/opt/lsc/route_analysis_report.json", "w") as f:
        json.dump(report, f, indent=2)

    print(f"Detailed report saved to: /opt/lsc/route_analysis_report.json\n")

if __name__ == "__main__":
    main()
