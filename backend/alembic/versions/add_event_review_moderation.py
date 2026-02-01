"""
add_event_review_moderation

Revision ID: add_event_review_moderation
Revises: add_event_reviews
Create Date: 2026-02-01
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'add_event_review_moderation'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum type for ReviewModerationStatus
    op.execute("""
        CREATE TYPE reviewmoderationstatus AS ENUM ('PENDING', 'APPROVED', 'REJECTED')
    """)

    # Add moderation-related columns to event_reviews table
    op.add_column('event_reviews', sa.Column(
        'moderation_status',
        sa.Enum('PENDING', 'APPROVED', 'REJECTED', name='reviewmoderationstatus'),
        nullable=False,
        server_default='PENDING'
    ))

    op.add_column('event_reviews', sa.Column(
        'moderated_by',
        sa.String(255),
        nullable=True
    ))

    op.add_column('event_reviews', sa.Column(
        'moderated_at',
        sa.DateTime(timezone=True),
        nullable=True
    ))

    op.add_column('event_reviews', sa.Column(
        'moderation_reason',
        sa.Text(),
        nullable=True
    ))

    # Add content removal columns
    op.add_column('event_reviews', sa.Column(
        'is_removed',
        sa.Integer(),
        nullable=False,
        server_default='0'
    ))

    op.add_column('event_reviews', sa.Column(
        'removal_reason',
        sa.Text(),
        nullable=True
    ))

    op.add_column('event_reviews', sa.Column(
        'removed_by',
        sa.String(255),
        nullable=True
    ))

    op.add_column('event_reviews', sa.Column(
        'removed_at',
        sa.DateTime(timezone=True),
        nullable=True
    ))

    # Add indexes for efficient queries
    op.create_index(
        'ix_event_reviews_moderation_status',
        'event_reviews',
        ['moderation_status']
    )

    op.create_index(
        'ix_event_reviews_moderated_by',
        'event_reviews',
        ['moderated_by']
    )

    op.create_index(
        'ix_event_reviews_is_removed',
        'event_reviews',
        ['is_removed']
    )

    # Add constraint for is_removed binary value
    op.create_check_constraint(
        'check_is_removed_binary',
        'event_reviews',
        'is_removed IN (0, 1)'
    )

    # Add constraint for moderation_status and moderated_by correlation
    # If status is not PENDING, moderated_by must be set
    op.create_check_constraint(
        'check_moderation_status_consistency',
        'event_reviews',
        '(moderation_status = \'PENDING\' AND moderated_by IS NULL) OR (moderation_status != \'PENDING\' AND moderated_by IS NOT NULL)'
    )


def downgrade() -> None:
    # Drop constraints
    op.drop_constraint('check_moderation_status_consistency', 'event_reviews')
    op.drop_constraint('check_is_removed_binary', 'event_reviews')

    # Drop indexes
    op.drop_index('ix_event_reviews_is_removed', 'event_reviews')
    op.drop_index('ix_event_reviews_moderated_by', 'event_reviews')
    op.drop_index('ix_event_reviews_moderation_status', 'event_reviews')

    # Drop columns
    op.drop_column('event_reviews', 'removed_at')
    op.drop_column('event_reviews', 'removed_by')
    op.drop_column('event_reviews', 'removal_reason')
    op.drop_column('event_reviews', 'is_removed')
    op.drop_column('event_reviews', 'moderation_reason')
    op.drop_column('event_reviews', 'moderated_at')
    op.drop_column('event_reviews', 'moderated_by')
    op.drop_column('event_reviews', 'moderation_status')

    # Drop enum type
    op.execute("DROP TYPE reviewmoderationstatus")
