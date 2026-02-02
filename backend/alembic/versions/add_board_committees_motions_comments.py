"""Add board committees, motions/resolutions, and public comments tables.

Revision ID: board_digital_asset_001
Revises: cc60c5169bbe
Create Date: 2026-02-02

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'board_digital_asset_001'
down_revision = 'cc60c5169bbe'
branch_labels = None
depends_on = None


def upgrade():
    # ============ Board Committees ============
    op.create_table(
        'board_committees',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('committee_type', sa.String(30), nullable=False, server_default='standing'),
        sa.Column('status', sa.String(30), nullable=False, server_default='active'),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('purpose', sa.Text(), nullable=True),
        sa.Column('responsibilities', sa.Text(), nullable=True),
        sa.Column('parent_committee_id', sa.Integer(), nullable=True),
        sa.Column('meeting_schedule', sa.String(500), nullable=True),
        sa.Column('default_meeting_location', sa.String(500), nullable=True),
        sa.Column('min_members', sa.Integer(), server_default='3'),
        sa.Column('max_members', sa.Integer(), nullable=True),
        sa.Column('quorum_requirement', sa.Integer(), server_default='2'),
        sa.Column('chair_term_months', sa.Integer(), server_default='12'),
        sa.Column('member_term_months', sa.Integer(), server_default='24'),
        sa.Column('established_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('dissolution_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('dissolution_reason', sa.Text(), nullable=True),
        sa.Column('is_public', sa.Boolean(), server_default='true'),
        sa.Column('public_description', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['parent_committee_id'], ['board_committees.id']),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
    )
    op.create_index('ix_board_committees_committee_type', 'board_committees', ['committee_type'])
    op.create_index('ix_board_committees_status', 'board_committees', ['status'])

    # ============ Board Committee Members ============
    op.create_table(
        'board_committee_members',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('committee_id', sa.Integer(), nullable=False),
        sa.Column('board_member_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(30), nullable=False, server_default='member'),
        sa.Column('appointed_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('term_end_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='true'),
        sa.Column('removed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('removal_reason', sa.Text(), nullable=True),
        sa.Column('removed_by_id', sa.Integer(), nullable=True),
        sa.Column('appointment_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['committee_id'], ['board_committees.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['board_member_id'], ['board_members.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['removed_by_id'], ['users.id']),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
    )
    op.create_index('ix_board_committee_members_committee_id', 'board_committee_members', ['committee_id'])
    op.create_index('ix_board_committee_members_board_member_id', 'board_committee_members', ['board_member_id'])
    op.create_index('ix_board_committee_members_is_active', 'board_committee_members', ['is_active'])

    # ============ Add committee_id to board_meetings ============
    op.add_column('board_meetings', sa.Column('committee_id', sa.Integer(), nullable=True))
    op.create_foreign_key(
        'fk_board_meetings_committee_id',
        'board_meetings', 'board_committees',
        ['committee_id'], ['id']
    )
    op.create_index('ix_board_meetings_committee_id', 'board_meetings', ['committee_id'])

    # ============ Add committee_id to board_documents ============
    op.add_column('board_documents', sa.Column('committee_id', sa.Integer(), nullable=True))
    op.create_foreign_key(
        'fk_board_documents_committee_id',
        'board_documents', 'board_committees',
        ['committee_id'], ['id'], ondelete='SET NULL'
    )
    op.create_index('ix_board_documents_committee_id', 'board_documents', ['committee_id'])

    # ============ Board Motions ============
    op.create_table(
        'board_motions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('meeting_id', sa.Integer(), nullable=False),
        sa.Column('motion_type', sa.String(30), nullable=False, server_default='main'),
        sa.Column('status', sa.String(30), nullable=False, server_default='draft'),
        sa.Column('motion_number', sa.String(50), nullable=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('motion_text', sa.Text(), nullable=False),
        sa.Column('rationale', sa.Text(), nullable=True),
        sa.Column('parent_motion_id', sa.Integer(), nullable=True),
        sa.Column('amended_text', sa.Text(), nullable=True),
        sa.Column('moved_by_id', sa.Integer(), nullable=False),
        sa.Column('moved_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('seconded_by_id', sa.Integer(), nullable=True),
        sa.Column('seconded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('discussion_opened_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('discussion_closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('discussion_notes', sa.Text(), nullable=True),
        sa.Column('vote_id', sa.Integer(), nullable=True),
        sa.Column('vote_called_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('outcome_recorded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('outcome_notes', sa.Text(), nullable=True),
        sa.Column('referred_to_committee_id', sa.Integer(), nullable=True),
        sa.Column('referred_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('referred_notes', sa.Text(), nullable=True),
        sa.Column('tabled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('tabled_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('tabled_reason', sa.Text(), nullable=True),
        sa.Column('withdrawn_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('withdrawn_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['meeting_id'], ['board_meetings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['parent_motion_id'], ['board_motions.id']),
        sa.ForeignKeyConstraint(['moved_by_id'], ['board_members.id']),
        sa.ForeignKeyConstraint(['seconded_by_id'], ['board_members.id']),
        sa.ForeignKeyConstraint(['vote_id'], ['board_votes.id']),
        sa.ForeignKeyConstraint(['referred_to_committee_id'], ['board_committees.id']),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
    )
    op.create_index('ix_board_motions_meeting_id', 'board_motions', ['meeting_id'])
    op.create_index('ix_board_motions_status', 'board_motions', ['status'])
    op.create_index('ix_board_motions_motion_type', 'board_motions', ['motion_type'])

    # ============ Board Resolutions ============
    op.create_table(
        'board_resolutions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('resolution_number', sa.String(50), nullable=False, unique=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('status', sa.String(30), nullable=False, server_default='draft'),
        sa.Column('preamble', sa.Text(), nullable=True),
        sa.Column('resolution_text', sa.Text(), nullable=False),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('tags', postgresql.JSONB(), server_default='[]'),
        sa.Column('originating_motion_id', sa.Integer(), nullable=True),
        sa.Column('meeting_id', sa.Integer(), nullable=True),
        sa.Column('committee_id', sa.Integer(), nullable=True),
        sa.Column('proposed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('proposed_by_id', sa.Integer(), nullable=True),
        sa.Column('adopted_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('adopted_vote_id', sa.Integer(), nullable=True),
        sa.Column('effective_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expiration_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('supersedes_resolution_id', sa.Integer(), nullable=True),
        sa.Column('superseded_by_resolution_id', sa.Integer(), nullable=True),
        sa.Column('superseded_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rescinded_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rescinded_by_motion_id', sa.Integer(), nullable=True),
        sa.Column('rescinded_reason', sa.Text(), nullable=True),
        sa.Column('is_public', sa.Boolean(), server_default='true'),
        sa.Column('published_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('published_by_id', sa.Integer(), nullable=True),
        sa.Column('attachment_document_ids', postgresql.JSONB(), server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['originating_motion_id'], ['board_motions.id']),
        sa.ForeignKeyConstraint(['meeting_id'], ['board_meetings.id']),
        sa.ForeignKeyConstraint(['committee_id'], ['board_committees.id']),
        sa.ForeignKeyConstraint(['proposed_by_id'], ['board_members.id']),
        sa.ForeignKeyConstraint(['adopted_vote_id'], ['board_votes.id']),
        sa.ForeignKeyConstraint(['supersedes_resolution_id'], ['board_resolutions.id']),
        sa.ForeignKeyConstraint(['superseded_by_resolution_id'], ['board_resolutions.id']),
        sa.ForeignKeyConstraint(['rescinded_by_motion_id'], ['board_motions.id']),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
        sa.ForeignKeyConstraint(['published_by_id'], ['users.id']),
    )
    op.create_index('ix_board_resolutions_resolution_number', 'board_resolutions', ['resolution_number'], unique=True)
    op.create_index('ix_board_resolutions_status', 'board_resolutions', ['status'])
    op.create_index('ix_board_resolutions_category', 'board_resolutions', ['category'])
    op.create_index('ix_board_resolutions_is_public', 'board_resolutions', ['is_public'])

    # ============ Board Public Comments ============
    op.create_table(
        'board_public_comments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('meeting_id', sa.Integer(), nullable=False),
        sa.Column('agenda_item_id', sa.Integer(), nullable=True),
        sa.Column('comment_type', sa.String(30), nullable=False, server_default='written'),
        sa.Column('status', sa.String(30), nullable=False, server_default='pending'),
        sa.Column('commenter_name', sa.String(200), nullable=False),
        sa.Column('commenter_email', sa.String(255), nullable=True),
        sa.Column('commenter_phone', sa.String(50), nullable=True),
        sa.Column('commenter_address', sa.Text(), nullable=True),
        sa.Column('organization', sa.String(200), nullable=True),
        sa.Column('is_resident', sa.Boolean(), nullable=True),
        sa.Column('subject', sa.String(500), nullable=True),
        sa.Column('comment_text', sa.Text(), nullable=False),
        sa.Column('attachment_filename', sa.String(500), nullable=True),
        sa.Column('attachment_file_path', sa.String(1000), nullable=True),
        sa.Column('attachment_mime_type', sa.String(100), nullable=True),
        sa.Column('attachment_file_size', sa.Integer(), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('moderation_notes', sa.Text(), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('read_by_id', sa.Integer(), nullable=True),
        sa.Column('reading_notes', sa.Text(), nullable=True),
        sa.Column('time_allocated_seconds', sa.Integer(), nullable=True),
        sa.Column('speaker_order', sa.Integer(), nullable=True),
        sa.Column('actual_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('include_in_minutes', sa.Boolean(), server_default='true'),
        sa.Column('redact_contact_info', sa.Boolean(), server_default='true'),
        sa.Column('staff_response', sa.Text(), nullable=True),
        sa.Column('staff_response_by_id', sa.Integer(), nullable=True),
        sa.Column('staff_response_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('board_response', sa.Text(), nullable=True),
        sa.Column('board_response_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['meeting_id'], ['board_meetings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['agenda_item_id'], ['board_agenda_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id']),
        sa.ForeignKeyConstraint(['read_by_id'], ['users.id']),
        sa.ForeignKeyConstraint(['staff_response_by_id'], ['users.id']),
    )
    op.create_index('ix_board_public_comments_meeting_id', 'board_public_comments', ['meeting_id'])
    op.create_index('ix_board_public_comments_status', 'board_public_comments', ['status'])
    op.create_index('ix_board_public_comments_comment_type', 'board_public_comments', ['comment_type'])

    # ============ Board Public Comment Periods ============
    op.create_table(
        'board_public_comment_periods',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('meeting_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('instructions', sa.Text(), nullable=True),
        sa.Column('opens_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('closes_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('scheduled_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('max_comments', sa.Integer(), nullable=True),
        sa.Column('max_speakers', sa.Integer(), nullable=True),
        sa.Column('time_per_speaker_seconds', sa.Integer(), server_default='180'),
        sa.Column('allow_written', sa.Boolean(), server_default='true'),
        sa.Column('allow_in_person', sa.Boolean(), server_default='true'),
        sa.Column('allow_virtual', sa.Boolean(), server_default='true'),
        sa.Column('require_advance_signup', sa.Boolean(), server_default='false'),
        sa.Column('agenda_item_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['meeting_id'], ['board_meetings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['agenda_item_id'], ['board_agenda_items.id']),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
    )
    op.create_index('ix_board_public_comment_periods_meeting_id', 'board_public_comment_periods', ['meeting_id'])


def downgrade():
    # Drop tables in reverse order
    op.drop_table('board_public_comment_periods')
    op.drop_table('board_public_comments')
    op.drop_table('board_resolutions')
    op.drop_table('board_motions')

    # Remove committee_id from board_documents
    op.drop_index('ix_board_documents_committee_id', table_name='board_documents')
    op.drop_constraint('fk_board_documents_committee_id', 'board_documents', type_='foreignkey')
    op.drop_column('board_documents', 'committee_id')

    # Remove committee_id from board_meetings
    op.drop_index('ix_board_meetings_committee_id', table_name='board_meetings')
    op.drop_constraint('fk_board_meetings_committee_id', 'board_meetings', type_='foreignkey')
    op.drop_column('board_meetings', 'committee_id')

    # Drop committee tables
    op.drop_table('board_committee_members')
    op.drop_table('board_committees')
