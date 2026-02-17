"""Create book challenge and intellectual freedom resource tables.

This migration creates tables for:
- book_challenges: Track formal challenges to library materials
- book_challenge_notes: Timeline notes and internal/external comments
- intellectual_freedom_resources: Educational resources for the public page

Revision: 009_create_book_challenge_tables
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '009_create_book_challenge_tables'
down_revision = '008_add_patron_autocomplete_indexes'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create book challenge tracking tables."""

    # ===== BOOK CHALLENGES =====
    op.create_table(
        'book_challenges',
        sa.Column('id', sa.Integer(), nullable=False),
        # Book information
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('isbn', sa.String(20), nullable=True),
        # Challenge details
        sa.Column('status', sa.String(50), nullable=False, server_default='RECEIVED'),
        sa.Column('primary_reason', sa.String(50), nullable=False),
        sa.Column('additional_reasons', sa.Text(), nullable=True),
        sa.Column('challenger_complaint', sa.Text(), nullable=True),
        # Challenger information
        sa.Column('challenger_name', sa.String(255), nullable=True),
        sa.Column('challenger_is_patron', sa.Boolean(), server_default='true'),
        sa.Column('challenger_contact', sa.String(255), nullable=True),
        # Review process
        sa.Column('date_received', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('date_resolved', sa.DateTime(timezone=True), nullable=True),
        sa.Column('outcome', sa.String(50), nullable=False, server_default='PENDING'),
        # Resolution details
        sa.Column('resolution_summary', sa.Text(), nullable=True),
        sa.Column('committee_notes', sa.Text(), nullable=True),
        # Public story
        sa.Column('is_public', sa.Boolean(), server_default='false'),
        sa.Column('public_title', sa.String(255), nullable=True),
        sa.Column('public_summary', sa.Text(), nullable=True),
        sa.Column('lessons_learned', sa.Text(), nullable=True),
        # Staff references
        sa.Column('assigned_staff_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_staff_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_book_challenges_id', 'book_challenges', ['id'])
    op.create_index('ix_book_challenges_status', 'book_challenges', ['status'])
    op.create_index('ix_book_challenges_is_public', 'book_challenges', ['is_public'])
    op.create_index('ix_book_challenges_catalog_item_id', 'book_challenges', ['catalog_item_id'])

    # ===== BOOK CHALLENGE NOTES =====
    op.create_table(
        'book_challenge_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('challenge_id', sa.Integer(), nullable=False),
        sa.Column('note', sa.Text(), nullable=False),
        sa.Column('is_internal', sa.Boolean(), server_default='true'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['challenge_id'], ['book_challenges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_book_challenge_notes_id', 'book_challenge_notes', ['id'])
    op.create_index('ix_book_challenge_notes_challenge_id', 'book_challenge_notes', ['challenge_id'])

    # ===== INTELLECTUAL FREEDOM RESOURCES =====
    op.create_table(
        'intellectual_freedom_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content', sa.Text(), nullable=True),
        sa.Column('url', sa.String(500), nullable=True),
        sa.Column('resource_type', sa.String(50), nullable=False),
        sa.Column('display_order', sa.Integer(), server_default='0'),
        sa.Column('is_active', sa.Boolean(), server_default='true'),
        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        # Constraints
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_intellectual_freedom_resources_id', 'intellectual_freedom_resources', ['id'])
    op.create_index('ix_intellectual_freedom_resources_is_active', 'intellectual_freedom_resources', ['is_active'])


def downgrade() -> None:
    """Drop book challenge tracking tables."""
    op.drop_table('book_challenge_notes')
    op.drop_table('book_challenges')
    op.drop_table('intellectual_freedom_resources')
