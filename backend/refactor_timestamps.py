#!/usr/bin/env python3
"""
Refactor script to consolidate timestamp handling across LSC models and services.

This script:
1. Replaces 13 scattered utc_now() definitions with canonical imports
2. Refactors 133 model files to use TimestampMixin
3. Reports on changes made
"""

import re
import sys
from pathlib import Path
from typing import Tuple

# Paths
BACKEND_ROOT = Path(__file__).parent
MODELS_DIR = BACKEND_ROOT / "app" / "models"
SERVICES_DIR = BACKEND_ROOT / "app" / "services"
API_DIR = BACKEND_ROOT / "app" / "api" / "v1"

# Canonical import
CANONICAL_IMPORT = "from app.core.datetime_utils import utc_now"


def replace_utc_now_definitions(file_path: Path) -> Tuple[bool, str]:
    """Replace local utc_now definitions with canonical import."""
    content = file_path.read_text()

    # Skip if already importing from canonical location
    if "from app.core.datetime_utils import utc_now" in content:
        return False, "Already uses canonical import"

    # Pattern for local utc_now definition
    pattern = r"def utc_now\(\) -> datetime:\s+\"\"\"\s+Get current datetime in UTC.*?\n\s+return datetime\.now\(UTC\)"

    if not re.search(pattern, content, re.DOTALL):
        return False, "No local utc_now definition found"

    # Remove the definition
    new_content = re.sub(pattern, "", content, flags=re.DOTALL)

    # Add canonical import if not present
    if CANONICAL_IMPORT not in new_content:
        # Find where to insert import (after other imports)
        import_insert_pos = 0
        for line in new_content.split("\n"):
            if line.startswith("from ") or line.startswith("import "):
                import_insert_pos = new_content.find(line) + len(line) + 1

        lines = new_content.split("\n")
        # Insert after first block of imports
        insert_idx = 0
        for i, line in enumerate(lines):
            if line.startswith("from ") or line.startswith("import "):
                insert_idx = i + 1
            elif insert_idx > 0 and not (line.startswith("from ") or line.startswith("import ")):
                break

        lines.insert(insert_idx, CANONICAL_IMPORT)
        new_content = "\n".join(lines)

    file_path.write_text(new_content)
    return True, "Replaced local definition with canonical import"


def add_timestamp_mixin(file_path: Path) -> Tuple[bool, str]:
    """Refactor a model file to use TimestampMixin."""
    content = file_path.read_text()

    # Skip if already using mixin
    if "TimestampMixin" in content:
        return False, "Already uses TimestampMixin"

    # Skip if no timestamp columns
    if "created_at" not in content and "updated_at" not in content:
        return False, "No timestamp columns found"

    # Find class definition
    class_match = re.search(r"^class\s+(\w+)\((.*?)\):", content, re.MULTILINE)
    if not class_match:
        return False, "Could not find class definition"

    class_name = class_match.group(1)
    parent_classes = class_match.group(2).strip()

    # Add TimestampMixin to imports if not present
    if "from app.models.mixins import" in content:
        # Update existing import
        content = re.sub(
            r"from app\.models\.mixins import (.+)",
            lambda m: f"from app.models.mixins import {m.group(1)}, TimestampMixin" if "TimestampMixin" not in m.group(1) else m.group(0),
            content
        )
    else:
        # Add new import after other imports
        lines = content.split("\n")
        insert_idx = 0
        for i, line in enumerate(lines):
            if line.startswith("from app.models"):
                insert_idx = i + 1
        if insert_idx == 0:
            insert_idx = 2  # After docstring/standard imports
        lines.insert(insert_idx, "from app.models.mixins import TimestampMixin")
        content = "\n".join(lines)

    # Add TimestampMixin to class declaration
    if parent_classes:
        new_parent = f"{parent_classes}, TimestampMixin"
    else:
        new_parent = "TimestampMixin"

    content = re.sub(
        rf"^class\s+{class_name}\({re.escape(parent_classes)}\):",
        f"class {class_name}({new_parent}):",
        content,
        flags=re.MULTILINE
    )

    # Remove manual timestamp column definitions
    # Pattern: created_at = Column(...) or updated_at = Column(...)
    timestamp_pattern = r"\s*(?:created_at|updated_at)\s*=\s*Column\([^)]*\)\n?"
    content = re.sub(timestamp_pattern, "", content, flags=re.MULTILINE)

    file_path.write_text(content)
    return True, "Added TimestampMixin and removed manual definitions"


def main():
    print("=" * 70)
    print("OPUS Prompt 2: Consolidate Timestamp Handling")
    print("=" * 70)

    # Step 1: Replace scattered utc_now() definitions
    print("\n[1/3] Replacing scattered utc_now() definitions...")
    utc_now_files = [
        BACKEND_ROOT / "app" / "core" / "circulation_config.py",
        API_DIR / "overdrive.py",
        API_DIR / "overdrive_staff.py",
        API_DIR / "overdrive_webhooks.py",
        API_DIR / "circulation.py",
        API_DIR / "book_clubs.py",
        SERVICES_DIR / "equipment_service.py",
        SERVICES_DIR / "book_club_service.py",
        SERVICES_DIR / "overdrive_sync_service.py",
        SERVICES_DIR / "checkout_service.py",
        SERVICES_DIR / "equipment_reports_service.py",
        SERVICES_DIR / "hold_service.py",
        SERVICES_DIR / "rfid_service.py",
        SERVICES_DIR / "unified_circulation_service.py",
        SERVICES_DIR / "suspension_service.py",
        SERVICES_DIR / "fine_service.py",
        SERVICES_DIR / "book_drop_service.py",
        SERVICES_DIR / "rfid_simulator.py",
    ]

    utc_now_count = 0
    for file_path in utc_now_files:
        if file_path.exists():
            success, msg = replace_utc_now_definitions(file_path)
            if success:
                print(f"  ✓ {file_path.relative_to(BACKEND_ROOT)}: {msg}")
                utc_now_count += 1
            else:
                print(f"  - {file_path.relative_to(BACKEND_ROOT)}: {msg}")

    print(f"\n  Replaced {utc_now_count} scattered utc_now() definitions")

    # Step 2: Refactor models to use TimestampMixin
    print("\n[2/3] Refactoring models to use TimestampMixin...")
    model_files = [f for f in MODELS_DIR.glob("*.py") if f.name != "__init__.py" and f.name != "mixins.py"]

    mixin_count = 0
    for file_path in model_files:
        success, msg = add_timestamp_mixin(file_path)
        if success:
            print(f"  ✓ {file_path.name}")
            mixin_count += 1

    print(f"\n  Refactored {mixin_count} model files to use TimestampMixin")

    # Step 3: Summary
    print("\n" + "=" * 70)
    print("SUMMARY")
    print("=" * 70)
    print(f"✓ Replaced {utc_now_count} scattered utc_now() definitions")
    print(f"✓ Refactored {mixin_count} models to use TimestampMixin")
    print(f"\nNext steps:")
    print("  1. Review changes: git diff")
    print("  2. Run tests: pytest backend/tests")
    print("  3. Check migrations: alembic current")
    print("  4. Commit changes")

    return 0


if __name__ == "__main__":
    sys.exit(main())
