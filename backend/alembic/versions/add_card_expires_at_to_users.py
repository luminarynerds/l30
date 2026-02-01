"""Add card_expires_at field to users table

This migration adds a card_expires_at timestamp field to the users table
for tracking when patron library cards expire. This enables:
- Card expiration validation during checkout
- Grace period support
- Automatic card renewal workflows

Revision ID: add_card_expires_001
Revises: add_last_login_001
Create Date: 2026-02-01

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'add_card_expires_001'
down_revision: Union[str, None] = 'add_last_login_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add card_expires_at column to users table
    op.add_column(
        'users',
        sa.Column('card_expires_at', sa.DateTime(timezone=True), nullable=True)
    )

    # Add index for efficient expiration queries (e.g., finding expiring cards)
    op.create_index(
        'ix_users_card_expires_at',
        'users',
        ['card_expires_at'],
        unique=False
    )


def downgrade() -> None:
    # Remove index first
    op.drop_index('ix_users_card_expires_at', table_name='users')

    # Remove card_expires_at column from users table
    op.drop_column('users', 'card_expires_at')
