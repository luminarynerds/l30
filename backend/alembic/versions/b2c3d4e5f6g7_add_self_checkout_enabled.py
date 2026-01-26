"""
Add self_checkout_enabled column to organization_features table

Revision ID: b2c3d4e5f6g7
Revises: a7b8c9d0e1f2
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'b2c3d4e5f6g7'
down_revision: Union[str, None] = 'a7b8c9d0e1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add self_checkout_enabled column with default True
    op.add_column(
        'organization_features',
        sa.Column('self_checkout_enabled', sa.Boolean(), nullable=False, server_default='true')
    )


def downgrade() -> None:
    # Remove self_checkout_enabled column
    op.drop_column('organization_features', 'self_checkout_enabled')
