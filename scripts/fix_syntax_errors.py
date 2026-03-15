#!/usr/bin/env python3
"""
Fix bulk syntax errors in model files caused by malformed column definitions.

Pattern to fix:
  Column(...), server_default=func.now()), onupdate=func.now())

Should be:
  Column(...)  # Timestamps handled by TimestampMixin

Or for comment-only lines:
  # Timestamps, server_default=func.now()), onupdate=func.now())

Should be:
  # Timestamps (created_at/updated_at provided by TimestampMixin)
"""

import re
from pathlib import Path
import sys

def fix_model_file(filepath: Path) -> tuple[bool, int]:
    """
    Fix syntax errors in a single model file.

    Returns: (was_modified, num_fixes)
    """
    try:
        content = filepath.read_text()
        original_content = content
        fixes = 0

        # Pattern 1: Column(...), server_default=func.now()), onupdate=func.now())
        # This is the main syntax error - orphaned timestamp params
        pattern1 = r'(Column\([^)]+\)),\s*server_default=func\.now\(\)\),\s*onupdate=func\.now\(\)\)'
        matches1 = list(re.finditer(pattern1, content))
        for match in matches1:
            # Replace with just the Column definition
            content = content.replace(match.group(0), match.group(1))
            fixes += 1

        # Pattern 2: Comment lines with malformed timestamp syntax
        # # Some comment, server_default=func.now()), onupdate=func.now())
        pattern2 = r'(#[^,\n]+),\s*server_default=func\.now\(\)\),\s*onupdate=func\.now\(\)\)'
        matches2 = list(re.finditer(pattern2, content))
        for match in matches2:
            # Replace with clean comment
            content = content.replace(
                match.group(0),
                f"{match.group(1)} (timestamps provided by TimestampMixin)"
            )
            fixes += 1

        # Pattern 3: Lines that end with just the orphaned params (no Column)
        # field_name, server_default=func.now()), onupdate=func.now())
        pattern3 = r'([a-zA-Z_][a-zA-Z0-9_]*),\s*server_default=func\.now\(\)\),\s*onupdate=func\.now\(\)\)'
        matches3 = list(re.finditer(pattern3, content))
        for match in matches3:
            # Just remove the orphaned params
            content = content.replace(match.group(0), match.group(1))
            fixes += 1

        # Pattern 4: Standalone lines with just the orphaned syntax
        # ), server_default=func.now()), onupdate=func.now())
        pattern4 = r'^\s*\),\s*server_default=func\.now\(\)\),\s*onupdate=func\.now\(\)\)\s*$'
        matches4 = list(re.finditer(pattern4, content, re.MULTILINE))
        for match in matches4:
            # Remove these lines entirely
            content = content.replace(match.group(0), '')
            fixes += 1

        if content != original_content:
            filepath.write_text(content)
            return True, fixes
        return False, 0

    except Exception as e:
        print(f"ERROR processing {filepath}: {e}", file=sys.stderr)
        return False, 0

def main():
    models_dir = Path("/opt/l30/backend/app/models")

    if not models_dir.exists():
        print(f"ERROR: Models directory not found: {models_dir}", file=sys.stderr)
        sys.exit(1)

    total_files_modified = 0
    total_fixes = 0

    # Process all Python files in the models directory
    model_files = sorted(models_dir.glob("*.py"))

    print(f"Scanning {len(model_files)} model files...")

    for filepath in model_files:
        if filepath.name == "__init__.py":
            continue

        was_modified, num_fixes = fix_model_file(filepath)

        if was_modified:
            total_files_modified += 1
            total_fixes += num_fixes
            print(f"✓ Fixed {filepath.name}: {num_fixes} issues")

    print(f"\n{'='*60}")
    print(f"Summary:")
    print(f"  Files scanned: {len(model_files)}")
    print(f"  Files modified: {total_files_modified}")
    print(f"  Total fixes: {total_fixes}")
    print(f"{'='*60}")

    return 0 if total_files_modified > 0 else 1

if __name__ == "__main__":
    sys.exit(main())
