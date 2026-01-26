"""
add_indie_ebook_reviews_table

Revision ID: 75a89c68a0dd
Revises: 48666da0eb33
Create Date: 2026-01-26 09:43:18.517870
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '75a89c68a0dd'
down_revision: Union[str, None] = '48666da0eb33'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create indie_ebook_reviews table
    op.create_table(
        'indie_ebook_reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('review_text', sa.Text(), nullable=True),
        sa.Column('helpful_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unhelpful_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_flagged', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_approved', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebooks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE')
    )

    # Create indexes
    op.create_index('ix_indie_ebook_reviews_id', 'indie_ebook_reviews', ['id'])
    op.create_index('ix_indie_ebook_reviews_ebook_id', 'indie_ebook_reviews', ['ebook_id'])
    op.create_index('ix_indie_ebook_reviews_user_id', 'indie_ebook_reviews', ['user_id'])

def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_indie_ebook_reviews_user_id', 'indie_ebook_reviews')
    op.drop_index('ix_indie_ebook_reviews_ebook_id', 'indie_ebook_reviews')
    op.drop_index('ix_indie_ebook_reviews_id', 'indie_ebook_reviews')

    # Drop table
    op.drop_table('indie_ebook_reviews')
