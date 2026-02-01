"""Add suspension and block tracking fields

This migration adds fields for tracking suspension and block status:
- suspension_reason: Text explaining why account was suspended
- suspended_until: Auto-lift date for suspensions
- suspended_at: When suspension was applied
- suspended_by_id: Staff who suspended (null for auto)
- block_reason: Text explaining why account was blocked
- blocked_at: When block was applied
- blocked_by_id: Staff who blocked

Revision ID: add_suspension_tracking_fields
Revises: add_deceased_patron_handling
Create Date: 2026-02-01
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_suspension_tracking_fields'
down_revision = 'add_deceased_patron_handling'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add suspension tracking fields
    op.add_column(
        'users',
        sa.Column('suspension_reason', sa.String(500), nullable=True)
    )
    op.add_column(
        'users',
        sa.Column('suspended_until', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'users',
        sa.Column('suspended_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'users',
        sa.Column('suspended_by_id', sa.Integer(), nullable=True)
    )

    # Add block tracking fields
    op.add_column(
        'users',
        sa.Column('block_reason', sa.String(500), nullable=True)
    )
    op.add_column(
        'users',
        sa.Column('blocked_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'users',
        sa.Column('blocked_by_id', sa.Integer(), nullable=True)
    )

    # Create index on suspended_until for efficient scheduler queries
    op.create_index(
        'ix_users_suspended_until',
        'users',
        ['suspended_until'],
        postgresql_where=sa.text('suspended_until IS NOT NULL')
    )

    # Create index on patron_status for filtering
    op.create_index(
        'ix_users_patron_status',
        'users',
        ['patron_status']
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_users_patron_status', table_name='users')
    op.drop_index('ix_users_suspended_until', table_name='users')

    # Drop block tracking fields
    op.drop_column('users', 'blocked_by_id')
    op.drop_column('users', 'blocked_at')
    op.drop_column('users', 'block_reason')

    # Drop suspension tracking fields
    op.drop_column('users', 'suspended_by_id')
    op.drop_column('users', 'suspended_at')
    op.drop_column('users', 'suspended_until')
    op.drop_column('users', 'suspension_reason')
