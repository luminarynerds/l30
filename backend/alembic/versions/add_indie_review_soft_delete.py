"""Add soft delete fields to indie ebook borrows (reviews).

Revision ID: indie_review_soft_delete_001
Revises: (previous revision)
Create Date: 2026-02-01 22:05:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'indie_review_soft_delete_001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add review text, creation timestamp, and soft delete fields to indie_ebook_borrows."""
    # Add review text and creation timestamp
    op.add_column('indie_ebook_borrows', sa.Column('review_text', sa.Text(), nullable=True))
    op.add_column('indie_ebook_borrows', sa.Column('review_created_at', sa.DateTime(timezone=True), nullable=True))

    # Add soft delete columns
    op.add_column('indie_ebook_borrows', sa.Column('is_review_deleted', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_ebook_borrows', sa.Column('review_deleted_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('indie_ebook_borrows', sa.Column('review_deleted_by_id', sa.Integer(), nullable=True))
    op.add_column('indie_ebook_borrows', sa.Column('deletion_reason', sa.String(500), nullable=True))

    # Create foreign key
    op.create_foreign_key('fk_indie_ebook_borrows_review_deleted_by_id', 'indie_ebook_borrows', 'users',
                          ['review_deleted_by_id'], ['id'], ondelete='SET NULL')

    # Create indexes
    op.create_index('ix_indie_ebook_borrows_is_review_deleted', 'indie_ebook_borrows', ['is_review_deleted'])


def downgrade() -> None:
    """Remove soft delete fields."""
    # Drop indexes
    op.drop_index('ix_indie_ebook_borrows_is_review_deleted', 'indie_ebook_borrows')

    # Drop foreign key
    op.drop_constraint('fk_indie_ebook_borrows_review_deleted_by_id', 'indie_ebook_borrows', type_='foreignkey')

    # Drop columns
    op.drop_column('indie_ebook_borrows', 'deletion_reason')
    op.drop_column('indie_ebook_borrows', 'review_deleted_by_id')
    op.drop_column('indie_ebook_borrows', 'review_deleted_at')
    op.drop_column('indie_ebook_borrows', 'is_review_deleted')
    op.drop_column('indie_ebook_borrows', 'review_created_at')
    op.drop_column('indie_ebook_borrows', 'review_text')
