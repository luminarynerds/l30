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


def upgrade() -> None:
    # ADD VALUE cannot run inside a transaction block — commit first.
    op.execute("COMMIT")

    op.execute("ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'automated_review'")
    op.execute("ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'returned'")
    op.execute("ALTER TYPE ebooksubmissionstatus ADD VALUE IF NOT EXISTS 'declined'")

    # Lowercase newsletterfrequency values (RENAME VALUE is idempotent-safe
    # because we already applied this to the live DB).
    # Wrap in DO block to skip gracefully if already lowercase.
    op.execute("""
        DO $$
        BEGIN
            ALTER TYPE newsletterfrequency RENAME VALUE 'WEEKLY' TO 'weekly';
        EXCEPTION WHEN invalid_parameter_value THEN NULL;
        END $$;
    """)
    op.execute("""
        DO $$
        BEGIN
            ALTER TYPE newsletterfrequency RENAME VALUE 'BIWEEKLY' TO 'biweekly';
        EXCEPTION WHEN invalid_parameter_value THEN NULL;
        END $$;
    """)
    op.execute("""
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
