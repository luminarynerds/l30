"""
add_trending_score_fields

Revision ID: trending_001
Revises: 9f57ad170154
Create Date: 2026-01-26 10:30:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'trending_001'
down_revision: Union[str, None] = '9f57ad170154'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add trending score fields for caching trending calculations
    op.add_column('indie_ebooks', sa.Column('trending_score', sa.Float(), nullable=True))
    op.add_column('indie_ebooks', sa.Column('trending_score_updated_at', sa.DateTime(timezone=True), nullable=True))

    # Create index for better trending query performance
    op.create_index('ix_indie_ebooks_trending_score', 'indie_ebooks', ['trending_score'])

def downgrade() -> None:
    # Drop index
    op.drop_index('ix_indie_ebooks_trending_score', 'indie_ebooks')

    # Drop columns
    op.drop_column('indie_ebooks', 'trending_score_updated_at')
    op.drop_column('indie_ebooks', 'trending_score')
