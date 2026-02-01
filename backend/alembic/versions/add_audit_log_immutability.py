"""
Add immutability protection to audit_logs table

Adds PostgreSQL RULEs to prevent UPDATE and DELETE operations on the
audit_logs table, making it an append-only immutable audit trail.

This matches the protection already in place for law_enforcement_audit_logs.

Revision ID: audit_immutability_001
Revises: (leave as None, will be set during merge)
Create Date: 2026-02-01
"""

from typing import Sequence, Union
from alembic import op

revision: str = 'audit_immutability_001'
down_revision: Union[str, None] = None  # Will be set during migration merge
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add rules to prevent updates/deletes on audit_logs (PostgreSQL specific)
    # This creates an immutable audit log
    op.execute("""
        CREATE OR REPLACE RULE audit_log_no_update AS
        ON UPDATE TO audit_logs
        DO INSTEAD NOTHING;
    """)

    op.execute("""
        CREATE OR REPLACE RULE audit_log_no_delete AS
        ON DELETE TO audit_logs
        DO INSTEAD NOTHING;
    """)


def downgrade() -> None:
    # Remove rules
    op.execute("DROP RULE IF EXISTS audit_log_no_delete ON audit_logs")
    op.execute("DROP RULE IF EXISTS audit_log_no_update ON audit_logs")
