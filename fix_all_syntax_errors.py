#!/usr/bin/env python3
"""
Fix all orphaned ), server_default=func.now()) and ), onupdate=func.now()) syntax errors
in the models directory.
"""

import re
import os
from pathlib import Path

def fix_syntax_errors(file_path):
    """Fix syntax errors in a file."""
    with open(file_path, 'r') as f:
        content = f.read()

    original_content = content

    # Pattern 1: Remove orphaned ), server_default=func.now()) from end of lines
    # This appears at the end of column definitions
    content = re.sub(r'(["\'])\s*,\s*server_default=func\.now\(\)\)', r'\1', content)

    # Pattern 2: Remove orphaned ), onupdate=func.now()) from end of lines
    content = re.sub(r'(["\'])\s*,\s*onupdate=func\.now\(\)\)', r'\1', content)

    # Pattern 3: Handle relationship() definitions with server_default
    # relationship("Model", back_populates="field"), server_default=func.now())
    content = re.sub(r'(relationship\([^)]+\))\s*,\s*server_default=func\.now\(\)\)', r'\1)', content)

    # Pattern 4: Handle ForeignKey with server_default appended
    # ForeignKey("table.id", ondelete="CASCADE")), server_default=func.now())
    content = re.sub(r'(ForeignKey\([^)]+\))\s*\),\s*server_default=func\.now\(\)', r'\1)', content)

    # Pattern 5: Other orphaned patterns with multiple commas
    # ), server_default=func.now())
    content = re.sub(r'\),\s*server_default=func\.now\(\)\)', ')', content)

    # Pattern 6: ), onupdate=func.now()) patterns
    content = re.sub(r'\),\s*onupdate=func\.now\(\)\)', ')', content)

    if content != original_content:
        with open(file_path, 'w') as f:
            f.write(content)
        return True
    return False

def main():
    models_dir = Path('/opt/lsc/backend/app/models')
    fixed_count = 0
    error_count = 0

    # Get all Python files
    py_files = list(models_dir.rglob('*.py'))

    print(f"Scanning {len(py_files)} Python files for syntax errors...")

    for py_file in sorted(py_files):
        try:
            if fix_syntax_errors(py_file):
                fixed_count += 1
                print(f"✅ Fixed: {py_file.relative_to(models_dir)}")
        except Exception as e:
            error_count += 1
            print(f"❌ Error in {py_file.relative_to(models_dir)}: {e}")

    print(f"\n📊 Summary: {fixed_count} files fixed, {error_count} errors")

if __name__ == '__main__':
    main()
