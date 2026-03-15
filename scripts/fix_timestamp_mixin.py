#!/usr/bin/env python3
"""
Fix TimestampMixin inheritance for models that reference created_at/updated_at
but don't inherit from TimestampMixin.
"""

import re
from pathlib import Path
import sys

def fix_timestamp_inheritance(filepath: Path) -> tuple[bool, int]:
    """
    Add TimestampMixin to class inheritance if the model references
    created_at or updated_at in indexes.

    Returns: (was_modified, num_fixes)
    """
    try:
        content = filepath.read_text()
        original_content = content
        fixes = 0

        # Check if file imports TimestampMixin
        if 'TimestampMixin' not in content:
            return False, 0

        # Find all classes that inherit from Base but not TimestampMixin
        # and have indexes/references to created_at or updated_at

        # Pattern: class ClassName(Base): or class ClassName(Base, OtherMixin):
        # but NOT class ClassName(Base, TimestampMixin):
        class_pattern = r'^class\s+(\w+)\(Base(?:,\s*(?!.*TimestampMixin)[^)]+)?\):'

        for match in re.finditer(class_pattern, content, re.MULTILINE):
            class_name = match.group(1)
            class_start = match.start()

            # Find the class body (until next class or end of file)
            next_class = re.search(r'\nclass\s+\w+\(', content[class_start + len(match.group(0)):])
            if next_class:
                class_end = class_start + len(match.group(0)) + next_class.start()
            else:
                class_end = len(content)

            class_body = content[class_start:class_end]

            # Check if this class references created_at or updated_at
            if ('created_at' in class_body or 'updated_at' in class_body):
                # Check if it's in an index
                if (re.search(r'Index\([^)]*["\']created_at["\']', class_body) or
                    re.search(r'Index\([^)]*["\']updated_at["\']', class_body) or
                    re.search(r'ix_\w+_created_at', class_body) or
                    re.search(r'ix_\w+_updated_at', class_body)):

                    # Fix the inheritance
                    old_sig = match.group(0)

                    if '(' in old_sig and old_sig.endswith('):'):
                        # Has Base and possibly other mixins
                        new_sig = old_sig.replace('):', ', TimestampMixin):')
                    else:
                        # Should not happen with our pattern, but handle it
                        new_sig = old_sig.replace('(Base):', '(Base, TimestampMixin):')

                    content = content.replace(old_sig, new_sig)
                    fixes += 1
                    print(f"  Added TimestampMixin to {class_name}")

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

    print(f"Scanning {len(model_files)} model files for TimestampMixin issues...")

    for filepath in model_files:
        if filepath.name in ("__init__.py", "mixins.py"):
            continue

        was_modified, num_fixes = fix_timestamp_inheritance(filepath)

        if was_modified:
            total_files_modified += 1
            total_fixes += num_fixes
            print(f"✓ Fixed {filepath.name}: {num_fixes} classes")

    print(f"\n{'='*60}")
    print(f"Summary:")
    print(f"  Files scanned: {len(model_files)}")
    print(f"  Files modified: {total_files_modified}")
    print(f"  Total classes fixed: {total_fixes}")
    print(f"{'='*60}")

    return 0 if total_files_modified > 0 else 1

if __name__ == "__main__":
    sys.exit(main())
