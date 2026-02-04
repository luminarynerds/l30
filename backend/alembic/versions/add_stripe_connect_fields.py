"""
add_stripe_connect_fields

Revision ID: stripe_001
Revises: royalty_001
Create Date: 2026-02-04 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'stripe_001'
down_revision: Union[str, None] = 'royalty_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add Stripe Connect fields to indie_authors table
    op.add_column('indie_authors', sa.Column('stripe_account_id', sa.String(255), nullable=True))
    op.add_column('indie_authors', sa.Column('stripe_connected_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('indie_authors', sa.Column('stripe_verified', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_authors', sa.Column('stripe_charges_enabled', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_authors', sa.Column('stripe_oauth_state', sa.String(255), nullable=True))

    # Create indexes
    op.create_index('ix_indie_authors_stripe_account_id', 'indie_authors', ['stripe_account_id'], unique=True)


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_indie_authors_stripe_account_id', table_name='indie_authors')

    # Drop columns
    op.drop_column('indie_authors', 'stripe_oauth_state')
    op.drop_column('indie_authors', 'stripe_charges_enabled')
    op.drop_column('indie_authors', 'stripe_verified')
    op.drop_column('indie_authors', 'stripe_connected_at')
    op.drop_column('indie_authors', 'stripe_account_id')
