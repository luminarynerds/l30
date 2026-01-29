"""Add last_login field to users table

This migration adds a last_login timestamp field to the users table
for tracking when users last logged into the system.

Revision ID: add_last_login_001
Revises: a58748924639
Create Date: 2026-01-29

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'add_last_login_001'
down_revision: Union[str, None] = 'a58748924639'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add last_login column to users table
    op.add_column(
        'users',
        sa.Column('last_login', sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    # Remove last_login column from users table
    op.drop_column('users', 'last_login')
