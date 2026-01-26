"""
add_featured_and_staff_picks_fields

Revision ID: 9f57ad170154
Revises: def372e1ffe5
Create Date: 2026-01-26 09:57:24.574428
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '9f57ad170154'
down_revision: Union[str, None] = 'def372e1ffe5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add featured fields
    op.add_column('indie_ebooks', sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_ebooks', sa.Column('featured_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('indie_ebooks', sa.Column('featured_until', sa.DateTime(timezone=True), nullable=True))
    op.add_column('indie_ebooks', sa.Column('featured_order', sa.Integer(), nullable=True))

    # Add staff picks fields
    op.add_column('indie_ebooks', sa.Column('is_staff_pick', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_ebooks', sa.Column('staff_pick_at', sa.DateTime(timezone=True), nullable=True))

    # Create indexes for better query performance
    op.create_index('ix_indie_ebooks_is_featured', 'indie_ebooks', ['is_featured'])
    op.create_index('ix_indie_ebooks_is_staff_pick', 'indie_ebooks', ['is_staff_pick'])

def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_indie_ebooks_is_staff_pick', 'indie_ebooks')
    op.drop_index('ix_indie_ebooks_is_featured', 'indie_ebooks')

    # Drop columns
    op.drop_column('indie_ebooks', 'staff_pick_at')
    op.drop_column('indie_ebooks', 'is_staff_pick')
    op.drop_column('indie_ebooks', 'featured_order')
    op.drop_column('indie_ebooks', 'featured_until')
    op.drop_column('indie_ebooks', 'featured_at')
    op.drop_column('indie_ebooks', 'is_featured')
