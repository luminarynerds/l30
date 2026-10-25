# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Staff help agent: feature columns and local tables.

Revision ID: help_agent_001
Revises: challenger_pii_001
Create Date: 2026-10-24
"""

from typing import Sequence, Union

from alembic import op

revision: str = "help_agent_001"
down_revision: Union[str, None] = "challenger_pii_001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Native PG enum: the audit row for an applied loan-rule change needs this value.
    op.execute("ALTER TYPE auditaction ADD VALUE IF NOT EXISTS 'help_agent_policy_changed'")
    op.execute(
        "ALTER TABLE organization_features "
        "ADD COLUMN IF NOT EXISTS help_agent_enabled BOOLEAN NOT NULL DEFAULT true"
    )
    op.execute(
        "ALTER TABLE organization_features "
        "ADD COLUMN IF NOT EXISTS help_agent_notice_acknowledged_at TIMESTAMPTZ"
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS help_agent_patron_refs (
            ref VARCHAR(32) PRIMARY KEY,
            conversation_id VARCHAR(64) NOT NULL,
            staff_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            patron_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_help_agent_patron_refs_conversation_id "
        "ON help_agent_patron_refs (conversation_id)"
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS help_agent_proposals (
            id VARCHAR(36) PRIMARY KEY,
            conversation_id VARCHAR(64) NOT NULL,
            staff_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            policy_id INTEGER NOT NULL REFERENCES circulation_policy(id) ON DELETE CASCADE,
            field VARCHAR(40) NOT NULL,
            old_value INTEGER NOT NULL,
            new_value INTEGER NOT NULL,
            reason TEXT NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'awaiting_staff',
            decided_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            decided_at TIMESTAMPTZ,
            audit_log_id INTEGER,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_help_agent_proposals_conversation_id "
        "ON help_agent_proposals (conversation_id)"
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS help_agent_proposals")
    op.execute("DROP TABLE IF EXISTS help_agent_patron_refs")
    op.execute(
        "ALTER TABLE organization_features "
        "DROP COLUMN IF EXISTS help_agent_notice_acknowledged_at"
    )
    op.execute("ALTER TABLE organization_features DROP COLUMN IF EXISTS help_agent_enabled")
