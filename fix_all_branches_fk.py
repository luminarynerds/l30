#!/usr/bin/env python3
"""
Remove all FK constraints to branches table throughout the codebase.
These will be re-added after migrations create the table.
"""

import re
from pathlib import Path

def fix_file(file_path):
    """Remove FK constraints to branches table."""
    with open(file_path, 'r') as f:
        content = f.read()

    original = content

    # Pattern: ForeignKey("branches.id"...) with various ondelete options
    # Replace: remove the ForeignKey call, keep just Integer and nullable

    # Complex pattern to handle multi-line and single-line ForeignKey definitions
    # Match: Integer, ForeignKey("branches.id"...
    content = re.sub(
        r',\s*ForeignKey\("branches\.id"[^)]*\)',
        '',
        content
    )

    if content != original:
        with open(file_path, 'w') as f:
            f.write(content)
        return True
    return False

def main():
    models_dir = Path('/opt/lsc/backend/app/models')
    fixed = 0
    total = 0

    files_with_fk = [
        'emergency_alert.py',
        'emergency_operations.py',
        'fair_scheduling.py',
        'focus_time.py',
        'multi_branch.py',
        'outreach.py',
        'signage.py',
        'staff_schedule_fairness.py',
        'threat_response.py',
    ]

    for file_name in files_with_fk:
        file_path = models_dir / file_name
        if file_path.exists():
            total += 1
            if fix_file(file_path):
                fixed += 1
                print(f"✅ Fixed: {file_name}")
            else:
                print(f"⏭️  Skipped: {file_name} (no changes needed)")
        else:
            print(f"⚠️  Not found: {file_name}")

    print(f"\n📊 Summary: {fixed}/{total} files fixed")

if __name__ == '__main__':
    main()
