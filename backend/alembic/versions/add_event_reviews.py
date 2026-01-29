"""
add_event_reviews

Revision ID: add_event_reviews
Revises: add_event_tags
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'add_event_reviews'
down_revision: Union[str, None] = 'add_event_tags'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create event_reviews table
    op.create_table(
        'event_reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('patron_email', sa.String(255), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('rating >= 1 AND rating <= 5', name='check_rating_range')
    )

    # Create indexes for efficient queries
    op.create_index('ix_event_reviews_id', 'event_reviews', ['id'])
    op.create_index('ix_event_reviews_event_id', 'event_reviews', ['event_id'])
    op.create_index('ix_event_reviews_patron_email', 'event_reviews', ['patron_email'])
    # Unique constraint to prevent duplicate reviews
    op.create_index(
        'ix_event_reviews_unique_per_patron',
        'event_reviews',
        ['event_id', sa.text('lower(patron_email)')],
        unique=True
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_event_reviews_unique_per_patron', 'event_reviews')
    op.drop_index('ix_event_reviews_patron_email', 'event_reviews')
    op.drop_index('ix_event_reviews_event_id', 'event_reviews')
    op.drop_index('ix_event_reviews_id', 'event_reviews')

    # Drop table
    op.drop_table('event_reviews')
