"""Add review response system for authors and staff.

Revision ID: rr001_add_review_response_system
Revises: rl001_add_reading_list_share_token
Create Date: 2026-02-01 00:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic
revision = 'rr001_add_review_response_system'
down_revision = 'rl001_add_reading_list_share_token'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create review response tables for event, cannabis strain, and indie ebook reviews."""

    # Create response status enum type
    response_status_enum = postgresql.ENUM(
        'PENDING', 'APPROVED', 'REJECTED',
        name='responsemoderationstatus',
        create_type=True
    )
    response_status_enum.create(op.get_bind(), checkfirst=True)

    # ============================================================================
    # Event Review Responses
    # ============================================================================
    op.create_table(
        'event_review_responses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('review_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),

        # Author information
        sa.Column('author_name', sa.String(255), nullable=True),
        sa.Column('author_email', sa.String(255), nullable=True),
        sa.Column('is_staff_response', sa.Boolean(), nullable=False, server_default='0'),

        # Moderation
        sa.Column('moderation_status', postgresql.ENUM(
            'PENDING', 'APPROVED', 'REJECTED',
            name='responsemoderationstatus',
            create_type=False
        ), nullable=False, server_default='PENDING'),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('moderation_reason', sa.Text(), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True),
                 server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True),
                 onupdate=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['review_id'], ['event_reviews.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['users.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id'],
                               ondelete='SET NULL'),
        sa.Index('ix_event_review_responses_review_id', 'review_id'),
        sa.Index('ix_event_review_responses_author_id', 'author_id'),
        sa.Index('ix_event_review_responses_moderation_status', 'moderation_status'),
    )

    # ============================================================================
    # Strain Review Responses
    # ============================================================================
    op.create_table(
        'strain_review_responses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('review_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),

        # Author information
        sa.Column('author_name', sa.String(255), nullable=True),
        sa.Column('author_email', sa.String(255), nullable=True),
        sa.Column('is_staff_response', sa.Boolean(), nullable=False, server_default='0'),

        # Moderation
        sa.Column('moderation_status', postgresql.ENUM(
            'PENDING', 'APPROVED', 'REJECTED',
            name='responsemoderationstatus',
            create_type=False
        ), nullable=False, server_default='PENDING'),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('moderation_reason', sa.Text(), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True),
                 server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True),
                 onupdate=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['review_id'], ['strain_reviews.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['users.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id'],
                               ondelete='SET NULL'),
        sa.Index('ix_strain_review_responses_review_id', 'review_id'),
        sa.Index('ix_strain_review_responses_author_id', 'author_id'),
        sa.Index('ix_strain_review_responses_moderation_status', 'moderation_status'),
    )

    # ============================================================================
    # Indie Ebook Review Responses
    # ============================================================================
    op.create_table(
        'indie_ebook_review_responses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('borrow_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),

        # Author information
        sa.Column('author_name', sa.String(255), nullable=True),
        sa.Column('author_email', sa.String(255), nullable=True),
        sa.Column('is_staff_response', sa.Boolean(), nullable=False, server_default='0'),

        # Moderation
        sa.Column('moderation_status', postgresql.ENUM(
            'PENDING', 'APPROVED', 'REJECTED',
            name='responsemoderationstatus',
            create_type=False
        ), nullable=False, server_default='PENDING'),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('moderation_reason', sa.Text(), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True),
                 server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True),
                 onupdate=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['borrow_id'], ['indie_ebook_borrows.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['users.id'],
                               ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id'],
                               ondelete='SET NULL'),
        sa.Index('ix_indie_ebook_review_responses_borrow_id', 'borrow_id'),
        sa.Index('ix_indie_ebook_review_responses_author_id', 'author_id'),
        sa.Index('ix_indie_ebook_review_responses_moderation_status', 'moderation_status'),
    )


def downgrade() -> None:
    """Drop all review response tables."""

    op.drop_table('indie_ebook_review_responses')
    op.drop_table('strain_review_responses')
    op.drop_table('event_review_responses')

    # Drop enum type
    response_status_enum = postgresql.ENUM(
        'PENDING', 'APPROVED', 'REJECTED',
        name='responsemoderationstatus'
    )
    response_status_enum.drop(op.get_bind(), checkfirst=True)
