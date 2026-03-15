#!/usr/bin/env python3
"""
Comprehensive fix for all malformed Column definitions caused by bad bulk edit.

Fixes patterns like:
  Column(...)), server_default=func.now()), onupdate=func.now())
  Column(...), server_default=func.now()), onupdate=func.now())
"""

import re
from pathlib import Path
import sys

def fix_file(filepath: Path) -> tuple[bool, int]:
    """Fix all malformed patterns in a file."""
    try:
        content = filepath.read_text()
        original = content
        fixes = 0

        # Pattern 1: Column(...)), server_default... (extra closing paren before comma)
        # Example: Column(Integer, ForeignKey("users.id"))), server_default=func.now()), nullable=False)
        pattern1 = r'(Column\([^)]+\)\)),\s*server_default=func\.now\(\)\),\s*(?:onupdate=func\.now\(\)\),?\s*)?'
        matches1 = list(re.finditer(pattern1, content))
        for match in reversed(matches1):  # Reverse to maintain positions
            # Extract just the Column part, remove the extra closing paren
            fixed = match.group(1)[:-1]  # Remove last char which is the extra )
            content = content[:match.start()] + fixed + content[match.end():]
            fixes += 1
            print(f"  Fixed pattern1: {match.group(0)[:60]}...")

        # Pattern 2: Column(...), server_default=func.now()), onupdate=func.now())
        # The orphaned timestamp params after a valid Column
        pattern2 = r'(Column\([^)]+\)),\s*server_default=func\.now\(\)\),\s*(?:onupdate=func\.now\(\)\),?\s*)?'
        matches2 = list(re.finditer(pattern2, content))
        for match in reversed(matches2):
            # Just keep the Column part
            fixed = match.group(1)
            content = content[:match.start()] + fixed + content[match.end():]
            fixes += 1
            print(f"  Fixed pattern2: {match.group(0)[:60]}...")

        # Pattern 3: Standalone orphaned params (lines with just the bad syntax)
        # ), server_default=func.now()), onupdate=func.now())
        pattern3 = r'^\s*\),\s*server_default=func\.now\(\)\),\s*(?:onupdate=func\.now\(\)\),?\s*)?$'
        matches3 = list(re.finditer(pattern3, content, re.MULTILINE))
        for match in reversed(matches3):
            # Remove these lines entirely
            content = content[:match.start()] + content[match.end():]
            fixes += 1
            print(f"  Removed orphaned line: {match.group(0).strip()}")

        # Pattern 4: Comments with malformed syntax
        # # Comment, server_default=func.now()), onupdate=func.now())
        pattern4 = r'(#[^,\n]+),\s*server_default=func\.now\(\)\),\s*(?:onupdate=func\.now\(\)\),?\s*)?'
        matches4 = list(re.finditer(pattern4, content))
        for match in reversed(matches4):
            # Keep just the comment
            fixed = match.group(1)
            content = content[:match.start()] + fixed + content[match.end():]
            fixes += 1
            print(f"  Fixed comment: {match.group(0)[:60]}...")

        # Pattern 5: Variable assignment with orphaned params
        # var = something, server_default=func.now()), onupdate=func.now())
        pattern5 = r'([a-zA-Z_][a-zA-Z0-9_]*\s*=\s*[^,\n]+),\s*server_default=func\.now\(\)\),\s*(?:onupdate=func\.now\(\)\),?\s*)?'
        matches5 = list(re.finditer(pattern5, content))
        for match in reversed(matches5):
            fixed = match.group(1)
            content = content[:match.start()] + fixed + content[match.end():]
            fixes += 1
            print(f"  Fixed assignment: {match.group(0)[:60]}...")

        if content != original:
            filepath.write_text(content)
            return True, fixes
        return False, 0

    except Exception as e:
        print(f"ERROR processing {filepath}: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        return False, 0

def main():
    models_dir = Path("/opt/l30/backend/app/models")

    if not models_dir.exists():
        print(f"ERROR: Models directory not found: {models_dir}", file=sys.stderr)
        sys.exit(1)

    total_files_modified = 0
    total_fixes = 0

    model_files = sorted(models_dir.glob("*.py"))
    print(f"Scanning {len(model_files)} model files for syntax errors...")
    print()

    for filepath in model_files:
        if filepath.name == "__init__.py":
            continue

        was_modified, num_fixes = fix_file(filepath)

        if was_modified:
            total_files_modified += 1
            total_fixes += num_fixes
            print(f"✓ Fixed {filepath.name}: {num_fixes} issues")
            print()

    print(f"{'='*60}")
    print(f"Summary:")
    print(f"  Files scanned: {len(model_files)}")
    print(f"  Files modified: {total_files_modified}")
    print(f"  Total fixes: {total_fixes}")
    print(f"{'='*60}")

    return 0

if __name__ == "__main__":
    sys.exit(main())
