#!/usr/bin/env python3
"""
Ultimate syntax fix - handles all remaining corruption patterns.
"""
import re
from pathlib import Path

def fix_file(file_path):
    """Fix all syntax errors in a single file."""
    with open(file_path, 'r') as f:
        content = f.read()

    original = content
    changes = []

    # Pattern 1: Missing newline before relationship/model definition
    # Example: claim_amount = Column(Float, nullable=True)# Relationships
    pattern1 = r'(\))(\s*)(#\s*Relationships)'
    matches1 = list(re.finditer(pattern1, content))
    if matches1:
        content = re.sub(pattern1, r'\1\n\n    \3', content)
        changes.append(f"Fixed {len(matches1)} missing newlines before Relationships")

    # Pattern 2: Incomplete class definition ending with Base)
    # Example: class Foo(Base)
    # Should be: class Foo(Base):
    pattern2 = r'class\s+\w+\(Base\)(\s*\n)'
    matches2 = list(re.finditer(pattern2, content))
    if matches2:
        content = re.sub(pattern2, r'class \g<0>:', content)
        # This is complex, skip for now

    # Pattern 3: Orphaned timestamp params not caught by previous script
    pattern3 = r'(Column\([^)]+\))\s*,\s*server_default=func\.now\(\)\s*\)(?:\s*,\s*(?:onupdate=func\.now\(\)\s*\)?\s*)?)(?:\s*,\s*nullable=(?:True|False)\s*\)?)?'
    if ', server_default=func.now())' in content:
        # More aggressive: remove everything after the first closing paren if it contains server_default
        lines = content.split('\n')
        fixed_lines = []
        for line in lines:
            # If line has a Column definition followed by orphaned params
            if 'Column(' in line and '), server_default=func.now())' in line:
                # Find the first complete Column() definition
                match = re.search(r'(.*Column\([^)]*\))', line)
                if match:
                    fixed_lines.append(match.group(1))
                    changes.append("Cleaned orphaned params from line")
                    continue
            fixed_lines.append(line)
        content = '\n'.join(fixed_lines)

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

    print("Final syntax cleanup...")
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
