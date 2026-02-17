#!/usr/bin/env python3
"""
Phase 3: Remove dead code endpoints identified in Phase 2 audit.
This script automatically removes endpoints marked with dead code indicators.
"""

import json
import re
from pathlib import Path
from collections import defaultdict

def load_audit_data():
    """Load the Phase 2 audit data."""
    with open('PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json') as f:
        return json.load(f)

def get_dead_code_endpoints():
    """Extract dead code endpoints from audit."""
    data = load_audit_data()
    return data['categorized']['dead_code']['endpoints']

def find_endpoint_in_file(file_path, path, method):
    """Find the endpoint definition in a file and return line numbers."""
    with open(file_path) as f:
        lines = f.readlines()

    matches = []
    for i, line in enumerate(lines, 1):
        # Look for @router.{method}("{path}") or @router.{method}('{path}')
        pattern = rf'@router\.{method.lower()}\(["\']?{re.escape(path)}'
        if re.search(pattern, line, re.IGNORECASE):
            matches.append((i, line.strip()))

    return matches

def extract_function_block(lines, start_decorator_line):
    """Extract the full function block from decorator to end."""
    # Find the function def line
    func_start = None
    for i in range(start_decorator_line - 1, len(lines)):
        if 'def ' in lines[i]:
            func_start = i
            break

    if func_start is None:
        return None, None

    # Find the end of the function (next @router, @app, or end of class)
    func_end = len(lines)
    for i in range(func_start + 1, len(lines)):
        if re.match(r'^@(router|app|deprecated)', lines[i].lstrip()):
            func_end = i
            break
        elif re.match(r'^(class |def )', lines[i]) and not lines[i].startswith(' '):
            func_end = i
            break

    return start_decorator_line - 1, func_end

def remove_endpoint(file_path, start_line, end_line, endpoint_info):
    """Remove endpoint from file."""
    with open(file_path) as f:
        lines = f.readlines()

    # Remove lines (convert to 0-indexed)
    removed_lines = lines[:start_line] + lines[end_line:]

    with open(file_path, 'w') as f:
        f.writelines(removed_lines)

    return len(lines) - len(removed_lines)

def main():
    """Execute Phase 3 Task 1: Remove dead code endpoints."""

    print("=" * 80)
    print("PHASE 3, TASK 1: REMOVE DEAD CODE ENDPOINTS")
    print("=" * 80)
    print()

    # Get dead code endpoints
    dead_code = get_dead_code_endpoints()
    print(f"Found {len(dead_code)} dead code endpoints to remove\n")

    # Group by file
    by_file = defaultdict(list)
    for endpoint in dead_code:
        file = endpoint['file']
        by_file[file].append(endpoint)

    # Summary
    print("ENDPOINTS TO REMOVE BY FILE:")
    print("-" * 80)
    for file in sorted(by_file.keys()):
        endpoints = by_file[file]
        print(f"\n{file}: {len(endpoints)} endpoints")
        for ep in endpoints:
            print(f"  {ep['method']:6s} {ep['path']}")

    print("\n" + "=" * 80)
    print("\nREMOVAL STRATEGY:")
    print("-" * 80)
    print("""
1. This script identifies where each endpoint is defined
2. Manual removal is recommended to ensure:
   - No syntax errors after removal
   - Tests are properly updated
   - No unintended side effects
   - Clean git history (one commit per file or batch)

3. For each file with dead code endpoints:
   - Review the endpoint code
   - Delete the @router decorator and function
   - Delete any related tests
   - Verify the file compiles
   - Commit the changes

DEAD CODE ENDPOINTS FOUND:
""")

    # Generate removal list
    removal_list = []
    for file in sorted(by_file.keys()):
        endpoints = by_file[file]
        for ep in endpoints:
            removal_list.append({
                'file': file,
                'method': ep['method'],
                'path': ep['path'],
                'status': 'PENDING'
            })

    # Save removal list to JSON
    with open('PHASE_3_DEAD_CODE_REMOVAL_LIST.json', 'w') as f:
        json.dump({
            'total': len(removal_list),
            'endpoints': removal_list
        }, f, indent=2)

    print(f"\nGenerated removal list: PHASE_3_DEAD_CODE_REMOVAL_LIST.json")
    print(f"Total endpoints: {len(removal_list)}")
    print("\nNext steps:")
    print("1. Review PHASE_3_DEAD_CODE_REMOVAL_LIST.json")
    print("2. For each file, manually remove endpoints")
    print("3. Test compilation and run tests")
    print("4. Commit changes")
    print("5. Update PHASE_3_REMOVAL_LOG.md with progress")

if __name__ == '__main__':
    main()
