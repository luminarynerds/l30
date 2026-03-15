#!/usr/bin/env python3
"""
Final comprehensive syntax fix for all model files.
Fixes all orphaned timestamp parameters from bad OPUS refactoring.
"""
import re
from pathlib import Path

def fix_file(file_path):
    """Fix all syntax errors in a single file."""
    with open(file_path, 'r') as f:
        content = f.read()

    original = content
    changes = []

    # Pattern 1: Orphaned timestamp parameters after Column closing paren
    # Example: Column(...)), server_default=func.now()), nullable=False)
    pattern1 = r'(\))\s*,\s*server_default=func\.now\(\)\s*\)\s*,?\s*(?:onupdate=func\.now\(\)\s*\)?\s*,?)?\s*(?:nullable=(?:True|False)\s*\)?)?'
    matches1 = list(re.finditer(pattern1, content))
    if matches1:
        content = re.sub(pattern1, r'\1', content)
        changes.append(f"Removed {len(matches1)} orphaned timestamp parameters")

    # Pattern 2: Incomplete Column definitions (missing closing paren)
    # Example: Column(DateTime(timezone=True)
    pattern2 = r'Column\(DateTime\(timezone=True\)\s*$'
    matches2 = list(re.finditer(pattern2, content, re.MULTILINE))
    if matches2:
        # This is trickier - we need to complete the definition
        content = re.sub(
            pattern2,
            r'Column(DateTime(timezone=True), server_default=func.now(), nullable=False)',
            content,
            flags=re.MULTILINE
        )
        changes.append(f"Fixed {len(matches2)} incomplete Column definitions")

    # Pattern 3: Orphaned bare timestamp params on their own line
    # Example: , server_default=func.now()), onupdate=func.now())
    pattern3 = r'^\s*,\s*server_default=func\.now\(\)\s*\)\s*,?\s*(?:onupdate=func\.now\(\)\s*\)?)?.*$'
    matches3 = list(re.finditer(pattern3, content, re.MULTILINE))
    if matches3:
        content = re.sub(pattern3, '', content, flags=re.MULTILINE)
        changes.append(f"Removed {len(matches3)} orphaned timestamp lines")

    if content != original:
        with open(file_path, 'w') as f:
            f.write(content)
        return changes
    return None

def main():
    """Process all model files."""
    models_dir = Path('/opt/l30/backend/app/models')
    total_files = 0
    total_changes = 0

    print("Scanning and fixing model files...")
    print("-" * 60)

    for py_file in sorted(models_dir.glob('*.py')):
        if py_file.name == '__init__.py':
            continue

        changes = fix_file(py_file)
        if changes:
            total_files += 1
            total_changes += len(changes)
            print(f"\n{py_file.name}:")
            for change in changes:
                print(f"  ✓ {change}")

    print("\n" + "=" * 60)
    print(f"Fixed {total_changes} issues across {total_files} files")
    print("=" * 60)

if __name__ == '__main__':
    main()
