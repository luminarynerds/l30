"""Add public meeting notice compliance fields

This migration adds fields required for public meeting notice compliance:
- notice_status: Track notice lifecycle (not_posted, draft, posted, published)
- notice_posted_at/by: When and who posted the notice
- notice_lead_days_required: Required lead time before meeting
- notice_posting_locations: JSONB array of posting locations
- notice_content: Generated notice text
- notice_document_id: Link to formal notice document
- public_comment_enabled: Whether public comment is allowed
- public_comment_instructions: Instructions for public participation
- accessibility_info: ADA accommodations info
- has_executive_session: Track closed session compliance
- executive_session_reason: Legal justification for closed session

Revision ID: add_public_meeting_notice_compliance
Revises: add_deceased_patron_handling
Create Date: 2026-02-01
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'add_public_meeting_notice_compliance'
down_revision = 'add_deceased_patron_handling'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add notice status tracking
    op.add_column(
        'board_meetings',
        sa.Column(
            'notice_status',
            sa.String(30),
            nullable=False,
            server_default='not_posted',
            index=True
        )
    )

    # Notice posting tracking
    op.add_column(
        'board_meetings',
        sa.Column('notice_posted_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'board_meetings',
        sa.Column('notice_posted_by_id', sa.Integer(), nullable=True)
    )
    op.add_column(
        'board_meetings',
        sa.Column('notice_lead_days_required', sa.Integer(), nullable=False, server_default='2')
    )

    # Notice content and locations
    op.add_column(
        'board_meetings',
        sa.Column('notice_posting_locations', postgresql.JSONB(), nullable=True, server_default='[]')
    )
    op.add_column(
        'board_meetings',
        sa.Column('notice_content', sa.Text(), nullable=True)
    )
    op.add_column(
        'board_meetings',
        sa.Column('notice_document_id', sa.Integer(), nullable=True)
    )

    # Public participation fields
    op.add_column(
        'board_meetings',
        sa.Column('public_comment_enabled', sa.Boolean(), nullable=False, server_default='true')
    )
    op.add_column(
        'board_meetings',
        sa.Column('public_comment_instructions', sa.Text(), nullable=True)
    )
    op.add_column(
        'board_meetings',
        sa.Column('accessibility_info', sa.Text(), nullable=True)
    )

    # Executive session tracking for open meeting law compliance
    op.add_column(
        'board_meetings',
        sa.Column('has_executive_session', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'board_meetings',
        sa.Column('executive_session_reason', sa.Text(), nullable=True)
    )

    # Create foreign key constraints
    op.create_foreign_key(
        'fk_board_meetings_notice_posted_by',
        'board_meetings',
        'users',
        ['notice_posted_by_id'],
        ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'fk_board_meetings_notice_document',
        'board_meetings',
        'board_documents',
        ['notice_document_id'],
        ['id'],
        ondelete='SET NULL'
    )

    # Create indexes for compliance reporting
    op.create_index(
        'ix_board_meetings_notice_status',
        'board_meetings',
        ['notice_status']
    )
    op.create_index(
        'ix_board_meetings_notice_posted_at',
        'board_meetings',
        ['notice_posted_at'],
        postgresql_where=sa.text('notice_posted_at IS NOT NULL')
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_board_meetings_notice_posted_at', table_name='board_meetings')
    op.drop_index('ix_board_meetings_notice_status', table_name='board_meetings')

    # Drop foreign keys
    op.drop_constraint('fk_board_meetings_notice_document', 'board_meetings', type_='foreignkey')
    op.drop_constraint('fk_board_meetings_notice_posted_by', 'board_meetings', type_='foreignkey')

    # Drop columns
    op.drop_column('board_meetings', 'executive_session_reason')
    op.drop_column('board_meetings', 'has_executive_session')
    op.drop_column('board_meetings', 'accessibility_info')
    op.drop_column('board_meetings', 'public_comment_instructions')
    op.drop_column('board_meetings', 'public_comment_enabled')
    op.drop_column('board_meetings', 'notice_document_id')
    op.drop_column('board_meetings', 'notice_content')
    op.drop_column('board_meetings', 'notice_posting_locations')
    op.drop_column('board_meetings', 'notice_lead_days_required')
    op.drop_column('board_meetings', 'notice_posted_by_id')
    op.drop_column('board_meetings', 'notice_posted_at')
    op.drop_column('board_meetings', 'notice_status')
