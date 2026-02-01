"""Add patron merge audit table

Creates the patron_merge_audits table for tracking patron account merges.
This provides a complete audit trail with:
- Who performed the merge
- Which patrons were involved
- What data was transferred
- Complete snapshot of deleted patron's data

Revision ID: add_patron_merge_audit
Revises: add_rubrics
Create Date: 2026-02-01

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'add_patron_merge_audit'
down_revision = 'add_rubrics'
branch_labels = None
depends_on = None


def upgrade():
    # Create patron_merge_audits table
    op.create_table(
        'patron_merge_audits',
        sa.Column('id', sa.Integer(), nullable=False),

        # The patron account that was kept (merged into)
        sa.Column('primary_patron_id', sa.Integer(), nullable=True),

        # The patron account that was deleted (merged from)
        # Stored as integer only since the user is deleted after merge
        sa.Column('secondary_patron_id', sa.Integer(), nullable=False),

        # Staff member who performed the merge
        sa.Column('merged_by_id', sa.Integer(), nullable=True),

        # Timestamp of the merge operation
        sa.Column('merged_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),

        # JSON containing details of what data was transferred
        sa.Column('data_transferred', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # JSON snapshot of the secondary patron's data before deletion
        sa.Column('data_archived', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Summary counts for quick reference
        sa.Column('checkouts_transferred', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('holds_transferred', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('fines_transferred', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reading_lists_transferred', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('favorites_transferred', sa.Integer(), nullable=False, server_default='0'),

        # Additional context/notes
        sa.Column('notes', sa.Text(), nullable=True),

        # IP address and user agent for security tracking
        sa.Column('ip_address', sa.Text(), nullable=True),
        sa.Column('user_agent', sa.Text(), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        # Foreign keys
        sa.ForeignKeyConstraint(['primary_patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['merged_by_id'], ['users.id'], ondelete='SET NULL'),

        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for efficient querying
    op.create_index('ix_patron_merge_audits_id', 'patron_merge_audits', ['id'])
    op.create_index('ix_patron_merge_audits_primary_patron_id', 'patron_merge_audits', ['primary_patron_id'])
    op.create_index('ix_patron_merge_audits_secondary_patron_id', 'patron_merge_audits', ['secondary_patron_id'])
    op.create_index('ix_patron_merge_audits_merged_by_id', 'patron_merge_audits', ['merged_by_id'])
    op.create_index('ix_patron_merge_audits_merged_at', 'patron_merge_audits', ['merged_at'])

    # Composite index for finding merge history involving any patron
    op.create_index(
        'ix_patron_merge_audits_patron_involvement',
        'patron_merge_audits',
        ['primary_patron_id', 'secondary_patron_id']
    )


def downgrade():
    op.drop_index('ix_patron_merge_audits_patron_involvement', 'patron_merge_audits')
    op.drop_index('ix_patron_merge_audits_merged_at', 'patron_merge_audits')
    op.drop_index('ix_patron_merge_audits_merged_by_id', 'patron_merge_audits')
    op.drop_index('ix_patron_merge_audits_secondary_patron_id', 'patron_merge_audits')
    op.drop_index('ix_patron_merge_audits_primary_patron_id', 'patron_merge_audits')
    op.drop_index('ix_patron_merge_audits_id', 'patron_merge_audits')
    op.drop_table('patron_merge_audits')
