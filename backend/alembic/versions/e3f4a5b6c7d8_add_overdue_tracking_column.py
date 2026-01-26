"""
Add last_overdue_days_processed column for reading minutes tracking

Revision ID: e3f4a5b6c7d8
Revises: c1d2e3f4a5b6
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'e3f4a5b6c7d8'
down_revision: Union[str, None] = 'c1d2e3f4a5b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add last_overdue_days_processed column to track reading minutes already added
    # This prevents duplicate additions when check_and_create_overdue_fine is called
    # multiple times for the same checkout
    op.add_column(
        'checkouts',
        sa.Column(
            'last_overdue_days_processed',
            sa.Integer(),
            nullable=False,
            server_default='0'
        )
    )


def downgrade() -> None:
    op.drop_column('checkouts', 'last_overdue_days_processed')
