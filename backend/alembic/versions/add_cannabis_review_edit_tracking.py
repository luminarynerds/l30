"""Add edit tracking fields to cannabis strain reviews.

Revision ID: cannabis_review_edit_tracking_001
Revises: (previous revision)
Create Date: 2026-02-01 22:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'cannabis_review_edit_tracking_001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add edit tracking and soft delete fields to strain_reviews."""
    # Add edit tracking columns
    op.add_column('strain_reviews', sa.Column('edited_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('strain_reviews', sa.Column('edited_by_id', sa.Integer(), nullable=True))
    op.add_column('strain_reviews', sa.Column('edit_count', sa.Integer(), nullable=False, server_default='0'))

    # Add soft delete columns
    op.add_column('strain_reviews', sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('strain_reviews', sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('strain_reviews', sa.Column('deleted_by_id', sa.Integer(), nullable=True))
    op.add_column('strain_reviews', sa.Column('deletion_reason', sa.String(500), nullable=True))

    # Create foreign keys
    op.create_foreign_key('fk_strain_reviews_edited_by_id', 'strain_reviews', 'users',
                          ['edited_by_id'], ['id'], ondelete='SET NULL')
    op.create_foreign_key('fk_strain_reviews_deleted_by_id', 'strain_reviews', 'users',
                          ['deleted_by_id'], ['id'], ondelete='SET NULL')

    # Create indexes
    op.create_index('ix_strain_reviews_is_deleted', 'strain_reviews', ['is_deleted'])

    # Create the edit history table
    op.create_table('strain_review_edit_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('review_id', sa.Integer(), nullable=False),
        sa.Column('title_before', sa.String(200), nullable=True),
        sa.Column('review_text_before', sa.Text(), nullable=True),
        sa.Column('rating_before', sa.Integer(), nullable=True),
        sa.Column('effects_experienced_before', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('medical_benefits_before', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('pros_before', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('cons_before', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('title_after', sa.String(200), nullable=True),
        sa.Column('review_text_after', sa.Text(), nullable=True),
        sa.Column('rating_after', sa.Integer(), nullable=True),
        sa.Column('effects_experienced_after', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('medical_benefits_after', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('pros_after', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('cons_after', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('edited_by_id', sa.Integer(), nullable=False),
        sa.Column('edit_reason', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['review_id'], ['strain_reviews.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['edited_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_strain_review_edit_history_review_id', 'strain_review_edit_history', ['review_id'])
    op.create_index('ix_strain_review_edit_history_edited_by_id', 'strain_review_edit_history', ['edited_by_id'])


def downgrade() -> None:
    """Remove edit tracking and soft delete fields."""
    # Drop edit history table
    op.drop_index('ix_strain_review_edit_history_edited_by_id', 'strain_review_edit_history')
    op.drop_index('ix_strain_review_edit_history_review_id', 'strain_review_edit_history')
    op.drop_table('strain_review_edit_history')

    # Drop indexes
    op.drop_index('ix_strain_reviews_is_deleted', 'strain_reviews')

    # Drop foreign keys
    op.drop_constraint('fk_strain_reviews_deleted_by_id', 'strain_reviews', type_='foreignkey')
    op.drop_constraint('fk_strain_reviews_edited_by_id', 'strain_reviews', type_='foreignkey')

    # Drop columns
    op.drop_column('strain_reviews', 'deletion_reason')
    op.drop_column('strain_reviews', 'deleted_by_id')
    op.drop_column('strain_reviews', 'deleted_at')
    op.drop_column('strain_reviews', 'is_deleted')
    op.drop_column('strain_reviews', 'edit_count')
    op.drop_column('strain_reviews', 'edited_by_id')
    op.drop_column('strain_reviews', 'edited_at')
