#!/usr/bin/env python3
"""
Script to find and catalog all HTTP 500 errors in the LSC codebase.
Generates a comprehensive report with file locations, error types, and context.
"""

import os
import re
import json
from pathlib import Path
from collections import defaultdict
from typing import List, Dict, Tuple, Any

# Configuration
BACKEND_PATH = Path("/home/user/lsc/backend")
IGNORE_DIRS = {".git", "__pycache__", ".pytest_cache", "node_modules", "venv", ".venv", "dist", "build"}
IGNORE_FILES = {".pyc", ".pyo", ".pyd", "__pycache__"}
PYTHON_FILES = {".py"}

# Patterns to match
PATTERNS = {
    "http_exception_500": r"raise\s+HTTPException\s*\(\s*status_code\s*=\s*500",
    "http_exception_500_const": r"raise\s+HTTPException\s*\(\s*status_code\s*=\s*status\.HTTP_500",
    "internal_server_error": r"raise\s+InternalServerError\s*\(",
    "service_unavailable": r"raise\s+ServiceUnavailableError\s*\(",
    "server_error_response": r"server_error_response\s*\(",
    "database_error": r"raise\s+(?:InternalServerError|HTTPException).*(?:DATABASE_ERROR|database)",
    "generic_except_500": r"except\s+(?:Exception|Error).*?raise\s+HTTPException\s*\(\s*status_code\s*=\s*500",
}

class ErrorCatalog:
    def __init__(self):
        self.errors: List[Dict[str, Any]] = []
        self.stats = defaultdict(int)
        self.files_affected: Dict[str, List[Dict]] = defaultdict(list)

    def add_error(self, file_path: str, line_num: int, error_type: str,
                  line_content: str, context: List[str] = None) -> None:
        """Add an error to the catalog."""
        error_entry = {
            "file": file_path,
            "line": line_num,
            "type": error_type,
            "line_content": line_content.strip(),
            "context": context or []
        }
        self.errors.append(error_entry)
        self.files_affected[file_path].append(error_entry)
        self.stats[error_type] += 1
        self.stats["total"] += 1

    def get_file_context(self, file_path: str, line_num: int, context_lines: int = 3) -> List[str]:
        """Get surrounding context lines from a file."""
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                lines = f.readlines()
                start = max(0, line_num - context_lines - 1)
                end = min(len(lines), line_num + context_lines)
                return [f"{i+1:4d}: {lines[i].rstrip()}" for i in range(start, end)]
        except Exception:
            return []

    def search_file(self, file_path: str) -> None:
        """Search a single file for 500 error patterns."""
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                lines = f.readlines()

            for line_num, line in enumerate(lines, 1):
                for pattern_name, pattern in PATTERNS.items():
                    if re.search(pattern, line):
                        context = self.get_file_context(file_path, line_num, context_lines=2)
                        relative_path = str(Path(file_path).relative_to(Path("/home/user/lsc")))
                        self.add_error(
                            relative_path,
                            line_num,
                            pattern_name,
                            line,
                            context
                        )
        except Exception as e:
            print(f"Error reading {file_path}: {e}")

    def scan_directory(self, start_path: Path = None) -> None:
        """Recursively scan directory for Python files."""
        if start_path is None:
            start_path = BACKEND_PATH

        for root, dirs, files in os.walk(start_path):
            # Filter out ignored directories
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]

            for file in files:
                if any(file.endswith(ext) for ext in PYTHON_FILES):
                    file_path = os.path.join(root, file)
                    print(f"Scanning: {file_path}")
                    self.search_file(file_path)

    def generate_report(self) -> str:
        """Generate a formatted report."""
        report = []
        report.append("=" * 100)
        report.append("HTTP 500 ERROR CATALOG - LSC CODEBASE")
        report.append("=" * 100)
        report.append("")

        # Summary Statistics
        report.append("STATISTICS")
        report.append("-" * 100)
        report.append(f"Total 500 errors found: {self.stats['total']}")
        report.append(f"Files affected: {len(self.files_affected)}")
        report.append("")
        report.append("Breakdown by error type:")
        for error_type, count in sorted(self.stats.items()):
            if error_type != "total":
                report.append(f"  {error_type}: {count}")
        report.append("")

        # Detailed Listing by File
        report.append("DETAILED ERRORS BY FILE")
        report.append("-" * 100)

        for file_path in sorted(self.files_affected.keys()):
            errors = self.files_affected[file_path]
            report.append(f"\n📄 {file_path}")
            report.append(f"   Errors found: {len(errors)}")

            for error in errors:
                report.append(f"\n   Line {error['line']}: {error['type']}")
                report.append(f"   Code: {error['line_content']}")
                if error['context']:
                    report.append("   Context:")
                    for context_line in error['context']:
                        report.append(f"     {context_line}")

        # Summary by Error Type
        report.append("\n" + "=" * 100)
        report.append("SUMMARY BY ERROR TYPE")
        report.append("=" * 100)

        for error_type in sorted(set(e['type'] for e in self.errors)):
            errors_of_type = [e for e in self.errors if e['type'] == error_type]
            report.append(f"\n{error_type.upper()} ({len(errors_of_type)} instances)")
            report.append("-" * 100)
            for error in errors_of_type:
                report.append(f"  {error['file']}:{error['line']}")

        return "\n".join(report)

    def save_json_report(self, output_path: str) -> None:
        """Save structured report as JSON."""
        data = {
            "metadata": {
                "total_errors": self.stats['total'],
                "files_affected": len(self.files_affected),
                "error_types": dict(self.stats)
            },
            "errors": self.errors,
            "files_summary": {
                file_path: len(errors)
                for file_path, errors in self.files_affected.items()
            }
        }
        with open(output_path, 'w') as f:
            json.dump(data, f, indent=2)
        print(f"✅ JSON report saved to: {output_path}")

    def save_csv_report(self, output_path: str) -> None:
        """Save structured report as CSV."""
        import csv
        with open(output_path, 'w', newline='') as f:
            writer = csv.DictWriter(
                f,
                fieldnames=['file', 'line', 'type', 'line_content']
            )
            writer.writeheader()
            for error in self.errors:
                writer.writerow({
                    'file': error['file'],
                    'line': error['line'],
                    'type': error['type'],
                    'line_content': error['line_content']
                })
        print(f"✅ CSV report saved to: {output_path}")


def main():
    print("🔍 Starting scan for HTTP 500 errors...\n")

    catalog = ErrorCatalog()
    catalog.scan_directory()

    # Generate reports
    print("\n" + "=" * 100)
    print("SCAN COMPLETE")
    print("=" * 100)

    # Print text report
    report = catalog.generate_report()
    print(report)

    # Save reports
    text_report_path = "/home/user/lsc/500_ERRORS_REPORT.txt"
    json_report_path = "/home/user/lsc/500_ERRORS_REPORT.json"
    csv_report_path = "/home/user/lsc/500_ERRORS_REPORT.csv"

    with open(text_report_path, 'w') as f:
        f.write(report)
    print(f"\n✅ Text report saved to: {text_report_path}")

    catalog.save_json_report(json_report_path)
    catalog.save_csv_report(csv_report_path)

    print("\n" + "=" * 100)
    print("All reports generated successfully!")
    print("=" * 100)


if __name__ == "__main__":
    main()
