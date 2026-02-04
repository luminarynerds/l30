"""
add_payout_history_and_settings

Revision ID: payout_001
Revises: stripe_001
Create Date: 2026-02-04 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'payout_001'
down_revision: Union[str, None] = 'stripe_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create author_payout_history table
    op.create_table(
        'author_payout_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('stripe_transfer_id', sa.String(255), nullable=True),
        sa.Column('status', sa.String(50), nullable=False),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('requested_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('transaction_count', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['author_id'], ['indie_authors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('stripe_transfer_id', name='uq_stripe_transfer_id')
    )

    # Create indexes for author_payout_history
    op.create_index('ix_author_payout_history_author_id', 'author_payout_history', ['author_id'])
    op.create_index('ix_author_payout_history_status', 'author_payout_history', ['status'])

    # Create author_payout_settings table
    op.create_table(
        'author_payout_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('payout_frequency', sa.Enum('manual', 'weekly', 'biweekly', 'monthly', 'quarterly', name='payoutfrequency', create_type=False), nullable=False, server_default='manual'),
        sa.Column('minimum_payout_amount', sa.Float(), nullable=False, server_default='25.0'),
        sa.Column('notify_on_payout', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notify_on_checkout', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notify_earnings_summary', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notification_email', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['author_id'], ['indie_authors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('author_id', name='uq_author_payout_settings')
    )

    # Create indexes for author_payout_settings
    op.create_index('ix_author_payout_settings_author_id', 'author_payout_settings', ['author_id'])


def downgrade() -> None:
    # Drop indexes for author_payout_settings
    op.drop_index('ix_author_payout_settings_author_id', table_name='author_payout_settings')

    # Drop tables
    op.drop_table('author_payout_settings')

    # Drop indexes for author_payout_history
    op.drop_index('ix_author_payout_history_status', table_name='author_payout_history')
    op.drop_index('ix_author_payout_history_author_id', table_name='author_payout_history')

    # Drop table
    op.drop_table('author_payout_history')
