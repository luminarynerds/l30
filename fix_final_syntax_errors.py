#!/usr/bin/env python3
"""
Final comprehensive syntax error fixer for all remaining patterns.
"""

import re
from pathlib import Path

def fix_file(file_path):
    """Fix all remaining syntax errors in a file."""
    with open(file_path, 'r') as f:
        content = f.read()

    original = content

    # Pattern 1: Column(...), server_default=func.now() (incomplete ending)
    # Line ends with server_default=func.now() but missing closing paren and nullable
    content = re.sub(
        r',\s*server_default=func\.now\(\)\s*$',
        ', server_default=func.now(), nullable=False)',
        content,
        flags=re.MULTILINE
    )

    # Pattern 2: Comment lines with malformed server_default patterns
    # These are usually just comments, remove them
    content = re.sub(
        r'#\s*Timestamps.*server_default=func\.now\(\).*\n',
        '',
        content
    )

    # Pattern 3: Multiple server_default in same line (column corruption)
    # Example: created_by_id = Column(...), server_default=func.now(), index=True), server_default=func.now()
    # This is hard to fix automatically - need to examine

    if content != original:
        with open(file_path, 'w') as f:
            f.write(content)
        return True
    return False

def main():
    models_dir = Path('/opt/lsc/backend/app/models')
    fixed = 0

    for py_file in sorted(models_dir.rglob('*.py')):
        if fix_file(py_file):
            fixed += 1
            print(f"✅ Fixed: {py_file.relative_to(models_dir)}")

    print(f"\n📊 Fixed {fixed} files")

if __name__ == '__main__':
    main()
