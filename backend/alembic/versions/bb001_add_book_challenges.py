"""Add book challenges and intellectual freedom tables.

Revision ID: bb001
Revises: rr001_add_review_response_system
Create Date: 2026-02-02

Tables added:
- book_challenges: Track formal challenges to library materials
- book_challenge_notes: Internal notes and timeline for challenges
- intellectual_freedom_resources: Educational content about banned books
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'bb001'
down_revision = 'rr001_add_review_response_system'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        CREATE TYPE challengestatus AS ENUM (
            'RECEIVED', 'UNDER_REVIEW', 'COMMITTEE_REVIEW', 'BOARD_REVIEW',
            'RESOLVED_RETAINED', 'RESOLVED_RESTRICTED', 'RESOLVED_REMOVED', 'WITHDRAWN'
        )
    """)
    op.execute("""
        CREATE TYPE challengeoutcome AS ENUM (
            'RETAINED', 'RETAINED_WITH_CHANGES', 'RESTRICTED', 'REMOVED', 'WITHDRAWN', 'PENDING'
        )
    """)
    op.execute("""
        CREATE TYPE challengereason AS ENUM (
            'SEXUAL_CONTENT', 'LGBTQ_CONTENT', 'VIOLENCE', 'LANGUAGE',
            'RELIGIOUS_VIEWPOINT', 'POLITICAL_VIEWPOINT', 'AGE_INAPPROPRIATE',
            'RACISM', 'DRUGS_ALCOHOL', 'ANTI_FAMILY', 'OCCULT_SUPERNATURAL', 'OTHER'
        )
    """)

    # Create book_challenges table
    op.create_table(
        'book_challenges',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(length=500), nullable=False),
        sa.Column('author', sa.String(length=255), nullable=True),
        sa.Column('isbn', sa.String(length=20), nullable=True),
        sa.Column('status', sa.Enum('RECEIVED', 'UNDER_REVIEW', 'COMMITTEE_REVIEW', 'BOARD_REVIEW',
                  'RESOLVED_RETAINED', 'RESOLVED_RESTRICTED', 'RESOLVED_REMOVED', 'WITHDRAWN',
                  name='challengestatus', create_type=False), nullable=False),
        sa.Column('primary_reason', sa.Enum('SEXUAL_CONTENT', 'LGBTQ_CONTENT', 'VIOLENCE', 'LANGUAGE',
                  'RELIGIOUS_VIEWPOINT', 'POLITICAL_VIEWPOINT', 'AGE_INAPPROPRIATE',
                  'RACISM', 'DRUGS_ALCOHOL', 'ANTI_FAMILY', 'OCCULT_SUPERNATURAL', 'OTHER',
                  name='challengereason', create_type=False), nullable=False),
        sa.Column('additional_reasons', sa.Text(), nullable=True),
        sa.Column('challenger_complaint', sa.Text(), nullable=True),
        sa.Column('challenger_name', sa.String(length=255), nullable=True),
        sa.Column('challenger_is_patron', sa.Boolean(), nullable=True, default=True),
        sa.Column('challenger_contact', sa.String(length=255), nullable=True),
        sa.Column('date_received', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('date_resolved', sa.DateTime(timezone=True), nullable=True),
        sa.Column('outcome', sa.Enum('RETAINED', 'RETAINED_WITH_CHANGES', 'RESTRICTED', 'REMOVED', 'WITHDRAWN', 'PENDING',
                  name='challengeoutcome', create_type=False), nullable=False, default='PENDING'),
        sa.Column('resolution_summary', sa.Text(), nullable=True),
        sa.Column('committee_notes', sa.Text(), nullable=True),
        sa.Column('is_public', sa.Boolean(), nullable=False, default=False),
        sa.Column('public_title', sa.String(length=255), nullable=True),
        sa.Column('public_summary', sa.Text(), nullable=True),
        sa.Column('lessons_learned', sa.Text(), nullable=True),
        sa.Column('assigned_staff_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_staff_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_book_challenges_id', 'book_challenges', ['id'], unique=False)
    op.create_index('ix_book_challenges_status', 'book_challenges', ['status'], unique=False)
    op.create_index('ix_book_challenges_catalog_item_id', 'book_challenges', ['catalog_item_id'], unique=False)
    op.create_index('ix_book_challenges_is_public', 'book_challenges', ['is_public'], unique=False)
    op.create_index('ix_book_challenges_date_received', 'book_challenges', ['date_received'], unique=False)

    # Create book_challenge_notes table
    op.create_table(
        'book_challenge_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('challenge_id', sa.Integer(), nullable=False),
        sa.Column('note', sa.Text(), nullable=False),
        sa.Column('is_internal', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['challenge_id'], ['book_challenges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_book_challenge_notes_id', 'book_challenge_notes', ['id'], unique=False)
    op.create_index('ix_book_challenge_notes_challenge_id', 'book_challenge_notes', ['challenge_id'], unique=False)

    # Create intellectual_freedom_resources table
    op.create_table(
        'intellectual_freedom_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content', sa.Text(), nullable=True),
        sa.Column('url', sa.String(length=500), nullable=True),
        sa.Column('resource_type', sa.String(length=50), nullable=False),
        sa.Column('display_order', sa.Integer(), nullable=False, default=0),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_intellectual_freedom_resources_id', 'intellectual_freedom_resources', ['id'], unique=False)
    op.create_index('ix_intellectual_freedom_resources_is_active', 'intellectual_freedom_resources', ['is_active'], unique=False)


def downgrade() -> None:
    # Drop tables
    op.drop_index('ix_intellectual_freedom_resources_is_active', table_name='intellectual_freedom_resources')
    op.drop_index('ix_intellectual_freedom_resources_id', table_name='intellectual_freedom_resources')
    op.drop_table('intellectual_freedom_resources')

    op.drop_index('ix_book_challenge_notes_challenge_id', table_name='book_challenge_notes')
    op.drop_index('ix_book_challenge_notes_id', table_name='book_challenge_notes')
    op.drop_table('book_challenge_notes')

    op.drop_index('ix_book_challenges_date_received', table_name='book_challenges')
    op.drop_index('ix_book_challenges_is_public', table_name='book_challenges')
    op.drop_index('ix_book_challenges_catalog_item_id', table_name='book_challenges')
    op.drop_index('ix_book_challenges_status', table_name='book_challenges')
    op.drop_index('ix_book_challenges_id', table_name='book_challenges')
    op.drop_table('book_challenges')

    # Drop enum types
    op.execute("DROP TYPE challengereason")
    op.execute("DROP TYPE challengeoutcome")
    op.execute("DROP TYPE challengestatus")
