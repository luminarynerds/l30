"""Add indie author following feature

Revision ID: add_indie_author_following
Revises:
Create Date: 2026-02-02 20:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_indie_author_following'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # Create indie_author_follows table
    op.create_table(
        'indie_author_follows',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['indie_author.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'author_id', name='uq_user_author_follow')
    )
    op.create_index('ix_indie_author_follows_user_id', 'indie_author_follows', ['user_id'])
    op.create_index('ix_indie_author_follows_author_id', 'indie_author_follows', ['author_id'])

    # Create indie_borrow_history table for recommendations
    op.create_table(
        'indie_borrow_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('borrowed_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('returned_at', sa.DateTime(), nullable=True),
        sa.Column('completed', sa.Boolean(), default=False, nullable=False),
        sa.Column('rating', sa.Integer(), nullable=True),  # 1-5 star rating
        sa.Column('review_text', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebook.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['indie_author.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_indie_borrow_history_user_id', 'indie_borrow_history', ['user_id'])
    op.create_index('ix_indie_borrow_history_ebook_id', 'indie_borrow_history', ['ebook_id'])
    op.create_index('ix_indie_borrow_history_author_id', 'indie_borrow_history', ['author_id'])

    # Add new columns to indie_author for analytics
    op.add_column('indie_author', sa.Column('total_followers', sa.Integer(), default=0, nullable=False))
    op.add_column('indie_author', sa.Column('average_rating', sa.Float(), nullable=True))
    op.add_column('indie_author', sa.Column('rating_count', sa.Integer(), default=0, nullable=False))
    op.add_column('indie_author', sa.Column('monthly_borrows', sa.Integer(), default=0, nullable=False))

    # Add rating columns to indie_ebook if not present
    op.add_column('indie_ebook', sa.Column('average_rating', sa.Float(), nullable=True))
    op.add_column('indie_ebook', sa.Column('rating_count', sa.Integer(), default=0, nullable=False))


def downgrade():
    # Drop new columns
    op.drop_column('indie_ebook', 'rating_count')
    op.drop_column('indie_ebook', 'average_rating')
    op.drop_column('indie_author', 'monthly_borrows')
    op.drop_column('indie_author', 'rating_count')
    op.drop_column('indie_author', 'average_rating')
    op.drop_column('indie_author', 'total_followers')

    # Drop tables
    op.drop_index('ix_indie_borrow_history_author_id')
    op.drop_index('ix_indie_borrow_history_ebook_id')
    op.drop_index('ix_indie_borrow_history_user_id')
    op.drop_table('indie_borrow_history')

    op.drop_index('ix_indie_author_follows_author_id')
    op.drop_index('ix_indie_author_follows_user_id')
    op.drop_table('indie_author_follows')
