#!/usr/bin/env python3
"""
Fix severely corrupted lines in knowledge_base.py with multiple malformed patterns.
"""

import re

def fix_knowledge_base():
    file_path = '/opt/lsc/backend/app/models/knowledge_base.py'

    with open(file_path, 'r') as f:
        lines = f.readlines()

    # Fix line 246 (0-indexed = 245)
    if 246 <= len(lines):
        lines[245] = '    assigned_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)\n'

    # Fix line 323 (0-indexed = 322)
    if 323 <= len(lines):
        lines[322] = '    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)\n'

    # Fix line 363 (0-indexed = 362) - location column
    if 363 <= len(lines):
        lines[362] = '    location = Column(String(100), nullable=True)  # "catalog", "homepage", etc.\n'

    # Fix line 391 (0-indexed = 390) - is_active column
    if 391 <= len(lines):
        lines[390] = '    is_active = Column(Boolean, default=True)\n'

    # Fix line 428 (0-indexed = 427) - signage_priority column
    if 428 <= len(lines):
        lines[427] = '    signage_priority = Column(Integer, nullable=True)\n'

    # Fix line 459 (0-indexed = 458) - created_by_id column
    if 459 <= len(lines):
        lines[458] = '    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)\n'

    # Fix line 487 (0-indexed = 486) - escalation_count_today column
    if 487 <= len(lines):
        lines[486] = '    escalation_count_today = Column(Integer, default=0)\n'

    with open(file_path, 'w') as f:
        f.writelines(lines)

    print("✅ Fixed knowledge_base.py corruption")

if __name__ == '__main__':
    fix_knowledge_base()
