"""reconcile all PG enum labels to lowercase

Fixes the root cause of enum drift: init_schema_async_raw_sql.py used
col.type.enums which returns enum NAMES (uppercase) instead of VALUES
(lowercase). This migration renames every uppercase PG enum label to
its lowercase equivalent across all enum types.

Uses ALTER TYPE ... RENAME VALUE which is in-place — existing rows
automatically use the renamed label. Safe for live data.

Revision ID: g7i9k1m3n5p7
Revises: f6h8j0k2l4m6
Create Date: 2026-04-11 14:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

# revision identifiers, used by Alembic.
revision: str = "g7i9k1m3n5p7"
down_revision: Union[str, None] = "f6h8j0k2l4m6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None






def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise



def upgrade() -> None:
    conn = op.get_bind()

    # SIP2CommandType uses numeric values ("23", "11") — not case-sensitive.
    # Skip it to avoid spurious renames.
    UPPERCASE_VALUE_TYPES = {
        'sip2commandtype',
    }

    # Find all enum labels that contain at least one uppercase letter
    rows = conn.execute(text(
        "SELECT t.typname, e.enumlabel "
        "FROM pg_type t "
        "JOIN pg_enum e ON e.enumtypid = t.oid "
        "WHERE e.enumlabel ~ '[A-Z]' "
        "ORDER BY t.typname, e.enumsortorder"
    )).fetchall()

    if not rows:
        print("  No uppercase enum labels found — nothing to do.")
        return

    # Group by type, skipping types with intentionally uppercase values
    renames = {}
    for typname, label in rows:
        if typname in UPPERCASE_VALUE_TYPES:
            continue  # These types use uppercase values by design
        lower = label.lower()
        if lower == label:
            continue  # Already lowercase (shouldn't happen given WHERE, but safe)
        renames.setdefault(typname, []).append((label, lower))

    total_renamed = 0
    total_skipped = 0

    for typname, pairs in sorted(renames.items()):
        # First check which lowercase labels already exist for this type
        existing = {row[0] for row in conn.execute(text(
            "SELECT e.enumlabel FROM pg_type t "
            "JOIN pg_enum e ON e.enumtypid = t.oid "
            "WHERE t.typname = :tn"
        ), {"tn": typname}).fetchall()}

        for old_label, new_label in pairs:
            if new_label in existing:
                # Lowercase version already exists (both ACTIVE and active present).
                # We can't rename — instead, deprecate the uppercase one.
                dep_label = f"{new_label}_DEPRECATED_UPPER"
                if dep_label not in existing:
                    esc_old = old_label.replace("'", "''")
                    esc_dep = dep_label.replace("'", "''")
                    conn.execute(text(
                        f"ALTER TYPE {typname} RENAME VALUE '{esc_old}' TO '{esc_dep}'"
                    ))
                total_skipped += 1
                continue

            esc_old = old_label.replace("'", "''")
            esc_new = new_label.replace("'", "''")
            conn.execute(text(
                f"ALTER TYPE {typname} RENAME VALUE '{esc_old}' TO '{esc_new}'"
            ))
            existing.add(new_label)  # Track so subsequent renames in same type see it
            total_renamed += 1

    print(f"  Renamed {total_renamed} enum labels to lowercase, "
          f"skipped {total_skipped} (lowercase already existed).")


def downgrade() -> None:
    # Renaming back to uppercase would reintroduce the bug.
    # This is intentionally a one-way migration.
    pass
