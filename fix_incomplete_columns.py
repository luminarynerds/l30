#!/usr/bin/env python3
"""
Fix incomplete Column(DateTime(timezone=True) definitions that are missing closing parens.
"""

import re
from pathlib import Path

def fix_incomplete_columns(file_path):
    """Fix incomplete Column definitions in a file."""
    with open(file_path, 'r') as f:
        lines = f.readlines()

    modified = False
    i = 0
    while i < len(lines):
        line = lines[i]
        # Check if line ends with incomplete Column(DateTime(timezone=True)
        if re.search(r'=\s*Column\(DateTime\(timezone=True\)\s*$', line):
            # This is incomplete - it needs closing parens and attributes
            # Look at the next line to see what should come
            if i + 1 < len(lines):
                next_line = lines[i + 1]
                # If next line is blank or a comment, add defaults
                if next_line.strip() == '' or next_line.strip().startswith('#'):
                    # Add the missing closing parens and attributes
                    lines[i] = line.rstrip() + ', server_default=func.now(), nullable=False)\n'
                    modified = True
            else:
                # Last line, just close it
                lines[i] = line.rstrip() + ', server_default=func.now(), nullable=False)\n'
                modified = True
        i += 1

    if modified:
        with open(file_path, 'w') as f:
            f.writelines(lines)
        return True
    return False

def main():
    models_dir = Path('/opt/lsc/backend/app/models')
    fixed_count = 0

    # Find all files with incomplete columns
    incomplete_files = [
        'notification.py',
        'board/motion.py',
        'board/public_comment.py',
        'board/brief.py',
        'board/committee.py',
        'board/minutes.py',
        'board/document.py',
        'board/action_item.py',
        'board/attendance.py',
        'board/agenda.py',
        'board/vote.py',
        'board/meeting.py',
        'annual_report.py',
        'knowledge_base.py',
    ]

    for file_name in incomplete_files:
        file_path = models_dir / file_name
        if file_path.exists():
            if fix_incomplete_columns(file_path):
                fixed_count += 1
                print(f"✅ Fixed: {file_name}")
        else:
            print(f"⚠️  Not found: {file_name}")

    print(f"\n📊 Summary: {fixed_count} files fixed")

if __name__ == '__main__':
    main()
