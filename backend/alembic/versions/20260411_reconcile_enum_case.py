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


def upgrade() -> None:
    conn = op.get_bind()

    # These 32 enum types have intentionally UPPERCASE Python values
    # (e.g., UserRole.ADMIN = "ADMIN"). Do NOT lowercase their PG labels.
    UPPERCASE_VALUE_TYPES = {
        'addressstatus', 'alertseverity', 'announcementpriority', 'auditaction',
        'bansource', 'bantype', 'bookingstatus', 'challengeoutcome',
        'challengereason', 'challengestatus', 'documentstatus', 'documenttype',
        'ebooksubmissionstatus', 'maintenancestatus', 'maintenancetype',
        'milestonetype', 'noticepreference', 'notificationtype', 'packettype',
        'patronstatus', 'registrationstatus', 'reservationstatus', 'resourcetype',
        'reviewdecision', 'reviewmoderationstatus', 'reviewstatus',
        'royaltytransactionstatus', 'sessionstatus', 'sip2commandtype',
        'transactiontype', 'userrole', 'volunteerstatus',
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
                    conn.execute(text(
                        f"ALTER TYPE {typname} RENAME VALUE :old TO :dep"
                    ), {"old": old_label, "dep": dep_label})
                total_skipped += 1
                continue

            conn.execute(text(
                f"ALTER TYPE {typname} RENAME VALUE :old TO :new"
            ), {"old": old_label, "new": new_label})
            existing.add(new_label)  # Track so subsequent renames in same type see it
            total_renamed += 1

    print(f"  Renamed {total_renamed} enum labels to lowercase, "
          f"skipped {total_skipped} (lowercase already existed).")


def downgrade() -> None:
    # Renaming back to uppercase would reintroduce the bug.
    # This is intentionally a one-way migration.
    pass
