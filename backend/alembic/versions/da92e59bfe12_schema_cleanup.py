"""
schema_cleanup

Revision ID: da92e59bfe12
Revises: 901f08145cff
Create Date: 2026-02-18 14:29:08.966849
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'da92e59bfe12'
down_revision: Union[str, None] = '901f08145cff'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add missing column to royalty_disputes
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE royalty_disputes ADD COLUMN resolution_notes TEXT;
        EXCEPTION WHEN duplicate_column THEN NULL;
        END $$;
    """)

    # 2. Fix caregiver_contacts email index (plain -> unique)
    op.execute("""
        DROP INDEX IF EXISTS ix_caregiver_contacts_email;
    """)
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS ix_caregiver_contacts_email
        ON caregiver_contacts (email);
    """)

    # 3. volunteer_hour_logs composite index already exists (volunteer_id, date)

    # 4. Fix royalty_audit_logs FK (drop old with name, re-add without explicit name)
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE royalty_audit_logs DROP CONSTRAINT IF EXISTS royalty_audit_logs_changed_by_fkey;
            ALTER TABLE royalty_audit_logs ADD CONSTRAINT royalty_audit_logs_changed_by_fkey
                FOREIGN KEY (changed_by) REFERENCES users(id);
        EXCEPTION WHEN undefined_table THEN NULL;
        END $$;
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_caregiver_contacts_email;")
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE royalty_disputes DROP COLUMN IF EXISTS resolution_notes;
        END $$;
    """)
