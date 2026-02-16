"""Create board_audit_logs table for tracking board governance activities.

This migration creates the board_audit_logs table with comprehensive audit trail
tracking for all board operations including documents, meetings, attendance, and minutes.

The table includes:
- BoardAuditAction enum type for audit action types
- board_audit_logs table with all audit columns
- Proper indexes on frequently-queried columns
- Timezone-aware created_at timestamp

Revision ID: 007_create_board_audit_logs
Revises: 006_add_trigram_indexes
Create Date: 2026-02-16 18:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy import text

# revision identifiers, used by Alembic.
revision = '007_create_board_audit_logs'
down_revision = '006_add_trigram_indexes'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create board_audit_logs table and enum type."""

    # Create the BoardAuditAction enum type
    # All 48 action types used in board governance audit logging
    op.execute(text("""
        CREATE TYPE boardauditaction AS ENUM (
            'MEETING_CREATED',
            'MEETING_UPDATED',
            'MEETING_CANCELLED',
            'MEETING_DELETED',
            'MEETING_NOTICE_GENERATED',
            'MEETING_NOTICE_POSTED',
            'MEETING_NOTICE_PUBLISHED',
            'MEETING_AGENDA_PUBLISHED',
            'AGENDA_ITEM_ADDED',
            'AGENDA_ITEM_UPDATED',
            'AGENDA_ITEM_DELETED',
            'MINUTES_CREATED',
            'MINUTES_UPDATED',
            'MINUTES_APPROVED',
            'MINUTES_PUBLISHED',
            'MINUTES_VIEWED',
            'MINUTES_DELETED',
            'VOTE_CREATED',
            'VOTE_OPENED',
            'VOTE_CLOSED',
            'VOTE_DELETED',
            'VOTE_CAST',
            'MOTION_CREATED',
            'MOTION_SECONDED',
            'MOTION_DISCUSSION_OPENED',
            'MOTION_DISCUSSION_CLOSED',
            'MOTION_TABLED',
            'MOTION_WITHDRAWN',
            'MOTION_PASSED',
            'MOTION_FAILED',
            'MOTION_AMENDED',
            'MOTION_DELETED',
            'DOCUMENT_CREATED',
            'DOCUMENT_UPDATED',
            'DOCUMENT_PUBLISHED',
            'DOCUMENT_VIEWED',
            'DOCUMENT_ARCHIVED',
            'DOCUMENT_DELETED',
            'ACTION_ITEM_CREATED',
            'ACTION_ITEM_UPDATED',
            'ACTION_ITEM_STATUS_CHANGED',
            'ACTION_ITEM_DELETED',
            'BOARD_MEMBER_CREATED',
            'BOARD_MEMBER_UPDATED',
            'BOARD_MEMBER_DELETED',
            'BOARD_MEMBER_TERM_ENDED',
            'COMMITTEE_CREATED',
            'COMMITTEE_UPDATED',
            'COMMITTEE_DELETED',
            'COMMITTEE_MEMBER_ADDED',
            'COMMITTEE_MEMBER_REMOVED',
            'ATTENDANCE_RECORDED',
            'ATTENDANCE_CHECKED_IN',
            'ATTENDANCE_CHECKED_OUT',
            'ATTENDANCE_MARKED_ABSENT',
            'STRATEGIC_GOAL_CREATED',
            'STRATEGIC_GOAL_UPDATED',
            'STRATEGIC_GOAL_DELETED',
            'STRATEGIC_MILESTONE_CREATED',
            'STRATEGIC_MILESTONE_DELETED',
            'PUBLIC_COMMENT_SUBMITTED',
            'PUBLIC_COMMENT_APPROVED',
            'PUBLIC_COMMENT_REJECTED',
            'PUBLIC_COMMENT_READ_INTO_RECORD'
        );
    """))

    # Create the board_audit_logs table
    op.create_table(
        'board_audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('action', postgresql.ENUM('MEETING_CREATED', 'MEETING_UPDATED', 'MEETING_CANCELLED',
                                           'MEETING_DELETED', 'MEETING_NOTICE_GENERATED',
                                           'MEETING_NOTICE_POSTED', 'MEETING_NOTICE_PUBLISHED',
                                           'MEETING_AGENDA_PUBLISHED', 'AGENDA_ITEM_ADDED',
                                           'AGENDA_ITEM_UPDATED', 'AGENDA_ITEM_DELETED',
                                           'MINUTES_CREATED', 'MINUTES_UPDATED', 'MINUTES_APPROVED',
                                           'MINUTES_PUBLISHED', 'MINUTES_VIEWED', 'MINUTES_DELETED',
                                           'VOTE_CREATED', 'VOTE_OPENED', 'VOTE_CLOSED', 'VOTE_DELETED',
                                           'VOTE_CAST', 'MOTION_CREATED', 'MOTION_SECONDED',
                                           'MOTION_DISCUSSION_OPENED', 'MOTION_DISCUSSION_CLOSED',
                                           'MOTION_TABLED', 'MOTION_WITHDRAWN', 'MOTION_PASSED',
                                           'MOTION_FAILED', 'MOTION_AMENDED', 'MOTION_DELETED',
                                           'DOCUMENT_CREATED', 'DOCUMENT_UPDATED', 'DOCUMENT_PUBLISHED',
                                           'DOCUMENT_VIEWED', 'DOCUMENT_ARCHIVED', 'DOCUMENT_DELETED',
                                           'ACTION_ITEM_CREATED', 'ACTION_ITEM_UPDATED',
                                           'ACTION_ITEM_STATUS_CHANGED', 'ACTION_ITEM_DELETED',
                                           'BOARD_MEMBER_CREATED', 'BOARD_MEMBER_UPDATED',
                                           'BOARD_MEMBER_DELETED', 'BOARD_MEMBER_TERM_ENDED',
                                           'COMMITTEE_CREATED', 'COMMITTEE_UPDATED', 'COMMITTEE_DELETED',
                                           'COMMITTEE_MEMBER_ADDED', 'COMMITTEE_MEMBER_REMOVED',
                                           'ATTENDANCE_RECORDED', 'ATTENDANCE_CHECKED_IN',
                                           'ATTENDANCE_CHECKED_OUT', 'ATTENDANCE_MARKED_ABSENT',
                                           'STRATEGIC_GOAL_CREATED', 'STRATEGIC_GOAL_UPDATED',
                                           'STRATEGIC_GOAL_DELETED', 'STRATEGIC_MILESTONE_CREATED',
                                           'STRATEGIC_MILESTONE_DELETED', 'PUBLIC_COMMENT_SUBMITTED',
                                           'PUBLIC_COMMENT_APPROVED', 'PUBLIC_COMMENT_REJECTED',
                                           'PUBLIC_COMMENT_READ_INTO_RECORD',
                                           name='boardauditaction', native_enum=True),
          nullable=False),
        sa.Column('entity_type', sa.String(length=50), nullable=False),
        sa.Column('entity_id', sa.Integer(), nullable=False),
        sa.Column('meeting_id', sa.Integer(), nullable=True),
        sa.Column('details', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('user_agent', sa.String(length=500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['meeting_id'], ['board_meetings.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for frequently-queried columns
    op.create_index(op.f('ix_board_audit_logs_user_id'), 'board_audit_logs', ['user_id'], unique=False)
    op.create_index(op.f('ix_board_audit_logs_action'), 'board_audit_logs', ['action'], unique=False)
    op.create_index(op.f('ix_board_audit_logs_entity_type'), 'board_audit_logs', ['entity_type'], unique=False)
    op.create_index(op.f('ix_board_audit_logs_entity_id'), 'board_audit_logs', ['entity_id'], unique=False)
    op.create_index(op.f('ix_board_audit_logs_meeting_id'), 'board_audit_logs', ['meeting_id'], unique=False)
    op.create_index(op.f('ix_board_audit_logs_created_at'), 'board_audit_logs', ['created_at'], unique=False)

    # Create composite indexes for common queries
    op.create_index('ix_board_audit_meeting_created', 'board_audit_logs',
                   ['meeting_id', 'created_at'], unique=False)
    op.create_index('ix_board_audit_user_created', 'board_audit_logs',
                   ['user_id', 'created_at'], unique=False)
    op.create_index('ix_board_audit_action_created', 'board_audit_logs',
                   ['action', 'created_at'], unique=False)


def downgrade() -> None:
    """Remove board_audit_logs table and enum type."""

    # Drop indexes
    op.drop_index('ix_board_audit_action_created', table_name='board_audit_logs')
    op.drop_index('ix_board_audit_user_created', table_name='board_audit_logs')
    op.drop_index('ix_board_audit_meeting_created', table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_created_at'), table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_meeting_id'), table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_entity_id'), table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_entity_type'), table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_action'), table_name='board_audit_logs')
    op.drop_index(op.f('ix_board_audit_logs_user_id'), table_name='board_audit_logs')

    # Drop table
    op.drop_table('board_audit_logs')

    # Drop enum type
    op.execute(text('DROP TYPE boardauditaction;'))
