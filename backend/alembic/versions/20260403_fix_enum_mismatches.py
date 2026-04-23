"""fix enum mismatches: ebooksubmissionstatus + newsletterfrequency

Add missing values to ebooksubmissionstatus enum (automated_review,
returned, declined) and lowercase newsletterfrequency values that were
stored as UPPERCASE.

These were applied manually to the live database; this migration
persists the changes for future deployments.

Revision ID: b2d4e6f8a1c3
Revises: a7b3c9d1e5f2
Create Date: 2026-04-03 00:00:00.000000

"""
from typing import Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b2d4e6f8a1c3"
down_revision: Union[str, None] = "9175e2ca719d"
branch_labels = None
depends_on = None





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
    # ADD VALUE cannot run inside a transaction block — commit first.
    _safe_op(op.execute, "COMMIT")

    _safe_op(op.execute, "ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'automated_review'")
    _safe_op(op.execute, "ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'returned'")
    _safe_op(op.execute, "ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'declined'")

    # Lowercase newsletterfrequency values (RENAME VALUE is idempotent-safe
    # because we already applied this to the live DB).
    # Wrap in DO block to skip gracefully if already lowercase.
    _safe_op(op.execute, """
        DO $$
        BEGIN
            ALTER TYPE newsletterfrequency RENAME VALUE 'WEEKLY' TO 'weekly';
        EXCEPTION WHEN invalid_parameter_value THEN NULL;
        END $$;
    """)
    _safe_op(op.execute, """
        DO $$
        BEGIN
            ALTER TYPE newsletterfrequency RENAME VALUE 'BIWEEKLY' TO 'biweekly';
        EXCEPTION WHEN invalid_parameter_value THEN NULL;
        END $$;
    """)
    _safe_op(op.execute, """
        DO $$
        BEGIN
            ALTER TYPE newsletterfrequency RENAME VALUE 'MONTHLY' TO 'monthly';
        EXCEPTION WHEN invalid_parameter_value THEN NULL;
        END $$;
    """)


def downgrade() -> None:
    # Enum ADD VALUE is not reversible in PostgreSQL.
    # Lowercase rename is not reversed — uppercase values should not return.
    pass
