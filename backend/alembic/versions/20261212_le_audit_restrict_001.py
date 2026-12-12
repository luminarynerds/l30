# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""law_enforcement_audit_logs: change FK to RESTRICT

Revision ID: le_audit_restrict_001
Revises: challenger_pii_001
Create Date: 2026-12-12

Law-enforcement audit records are legally mandated; the prior
ON DELETE CASCADE on law_enforcement_audit_logs.request_id meant a
request deletion silently purged its audit trail. Switch to RESTRICT so
the database refuses such a delete. Also adds an index on request_id
that the audit's read path needs regardless.
"""
from alembic import op


revision = "le_audit_restrict_001"
down_revision = "challenger_pii_001"
branch_labels = None
depends_on = None


_FK_NAME = "law_enforcement_audit_logs_request_id_fkey"
_IX_NAME = "ix_law_enforcement_audit_logs_request_id"


def upgrade() -> None:
    op.drop_constraint(
        _FK_NAME, "law_enforcement_audit_logs", type_="foreignkey"
    )
    op.create_foreign_key(
        _FK_NAME,
        "law_enforcement_audit_logs",
        "law_enforcement_requests",
        ["request_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index(
        _IX_NAME,
        "law_enforcement_audit_logs",
        ["request_id"],
        if_not_exists=True,
    )


def downgrade() -> None:
    op.drop_index(_IX_NAME, table_name="law_enforcement_audit_logs", if_exists=True)
    op.drop_constraint(
        _FK_NAME, "law_enforcement_audit_logs", type_="foreignkey"
    )
    op.create_foreign_key(
        _FK_NAME,
        "law_enforcement_audit_logs",
        "law_enforcement_requests",
        ["request_id"],
        ["id"],
        ondelete="CASCADE",
    )
