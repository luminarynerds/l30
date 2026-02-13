#!/usr/bin/env python3
"""
Fix ALL incomplete Column definitions by adding the proper closing and attributes.
"""

import re
from pathlib import Path

def fix_file(file_path):
    """Fix all incomplete Column definitions in a file."""
    with open(file_path, 'r') as f:
        content = f.read()

    original = content

    # Pattern: Line ending with Column(DateTime(timezone=True) with nothing after
    # This should become Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    content = re.sub(
        r'=\s*Column\(DateTime\(timezone=True\)\s*$',
        lambda m: m.group(0) + ', server_default=func.now(), nullable=False)',
        content,
        flags=re.MULTILINE
    )

    if content != original:
        with open(file_path, 'w') as f:
            f.write(content)
        return True
    return False

def main():
    models_dir = Path('/opt/lsc/backend/app/models')
    fixed = 0
    checked = 0

    for py_file in sorted(models_dir.rglob('*.py')):
        checked += 1
        if fix_file(py_file):
            fixed += 1
            print(f"✅ Fixed: {py_file.relative_to(models_dir)}")

    print(f"\n📊 Scanned {checked} files, fixed {fixed} files")

if __name__ == '__main__':
    main()
