"""Add hold shelf capacity management fields to branch_settings.

Revision ID: add_hold_shelf_capacity
Revises: None
Create Date: 2026-02-04 13:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_hold_shelf_capacity'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add hold shelf capacity fields to branch_settings table."""
    op.add_column('branch_settings', sa.Column('hold_shelf_capacity', sa.Integer(), server_default='500', nullable=False))
    op.add_column('branch_settings', sa.Column('hold_shelf_warning_threshold', sa.Integer(), server_default='80', nullable=False))


def downgrade() -> None:
    """Remove hold shelf capacity fields from branch_settings table."""
    op.drop_column('branch_settings', 'hold_shelf_warning_threshold')
    op.drop_column('branch_settings', 'hold_shelf_capacity')
