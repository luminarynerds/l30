"""Add age transition settings to system_settings

Revision ID: age001
Revises: add_patron_merge_audit
Create Date: 2026-02-01

This migration adds:
- age_transition_threshold: Age at which CHILD accounts auto-transition to PATRON (default 18)
- auto_transition_enabled: Enable/disable automatic transitions (default True)
- forgive_reading_minutes_on_transition: Forgive reading minutes on transition (default True)

These settings support the automatic child-to-adult account transition feature
that runs as a daily scheduled job.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers
revision = 'age001'
down_revision = 'add_patron_merge_audit'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add age transition settings columns to system_settings table
    op.add_column(
        'system_settings',
        sa.Column(
            'age_transition_threshold',
            sa.Integer(),
            nullable=True,
            server_default='18',
            comment='Age at which CHILD accounts automatically transition to PATRON'
        )
    )
    op.add_column(
        'system_settings',
        sa.Column(
            'auto_transition_enabled',
            sa.Boolean(),
            nullable=True,
            server_default='true',
            comment='Enable/disable automatic child-to-adult transitions'
        )
    )
    op.add_column(
        'system_settings',
        sa.Column(
            'forgive_reading_minutes_on_transition',
            sa.Boolean(),
            nullable=True,
            server_default='true',
            comment='Forgive outstanding reading minutes when child account transitions to adult'
        )
    )


def downgrade() -> None:
    # Remove age transition settings columns
    op.drop_column('system_settings', 'forgive_reading_minutes_on_transition')
    op.drop_column('system_settings', 'auto_transition_enabled')
    op.drop_column('system_settings', 'age_transition_threshold')
