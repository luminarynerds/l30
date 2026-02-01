"""Add CIPA compliance tables

Revision ID: cipa_compliance_001
Revises:
Create Date: 2026-02-01

This migration adds tables for CIPA (Children's Internet Protection Act) compliance:
- internet_policy_acceptances: Tracks AUP acknowledgments
- filter_bypass_requests: Staff-approved content filter bypasses
- computer_sessions: Public computer session management
- cipa_compliance_reports: Generated compliance reports
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'cipa_compliance_001'
down_revision = None
branch_labels = ('cipa',)
depends_on = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE policytype AS ENUM ('internet_use', 'computer_lab', 'wifi_access', 'minor_internet');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE bypassreason AS ENUM ('bona_fide_research', 'medical_information', 'legal_research', 'educational_purpose', 'other_lawful');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE bypassstatus AS ENUM ('active', 'expired', 'revoked', 'completed');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE computersessionstatus AS ENUM ('active', 'ended', 'timed_out', 'terminated');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Internet Policy Acceptances table
    op.create_table(
        'internet_policy_acceptances',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('session_id', sa.String(255), nullable=False),
        sa.Column('policy_type', sa.Enum('internet_use', 'computer_lab', 'wifi_access', 'minor_internet', name='policytype', create_type=False), nullable=False),
        sa.Column('policy_version', sa.String(50), nullable=False),
        sa.Column('is_minor', sa.Boolean(), nullable=False, default=False),
        sa.Column('patron_type', sa.String(50), nullable=True),
        sa.Column('accepted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('workstation_id', sa.String(100), nullable=True),
        sa.Column('branch_location', sa.String(100), nullable=True),
        sa.Column('device_mac_hash', sa.String(64), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_internet_policy_acceptances_id', 'internet_policy_acceptances', ['id'])
    op.create_index('ix_internet_policy_acceptances_patron_id', 'internet_policy_acceptances', ['patron_id'])
    op.create_index('ix_internet_policy_acceptances_session_id', 'internet_policy_acceptances', ['session_id'])
    op.create_index('ix_internet_policy_acceptances_workstation_id', 'internet_policy_acceptances', ['workstation_id'])
    op.create_index('ix_policy_acceptance_patron_type', 'internet_policy_acceptances', ['patron_id', 'policy_type'])
    op.create_index('ix_policy_acceptance_date_branch', 'internet_policy_acceptances', ['accepted_at', 'branch_location'])
    op.create_index('ix_policy_acceptance_minor', 'internet_policy_acceptances', ['is_minor', 'accepted_at'])

    # Filter Bypass Requests table
    op.create_table(
        'filter_bypass_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('approved_by_id', sa.Integer(), nullable=False),
        sa.Column('reason', sa.Enum('bona_fide_research', 'medical_information', 'legal_research', 'educational_purpose', 'other_lawful', name='bypassreason', create_type=False), nullable=False),
        sa.Column('reason_details', sa.String(500), nullable=True),
        sa.Column('status', sa.Enum('active', 'expired', 'revoked', 'completed', name='bypassstatus', create_type=False), nullable=False, default='active'),
        sa.Column('workstation_id', sa.String(100), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=True),
        sa.Column('bypass_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('bypass_end', sa.DateTime(timezone=True), nullable=False),
        sa.Column('patron_acknowledged_aup', sa.Boolean(), nullable=False, default=True),
        sa.Column('patron_acknowledged_monitoring', sa.Boolean(), nullable=False, default=True),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('revoked_by_id', sa.Integer(), nullable=True),
        sa.Column('revocation_reason', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()')),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['revoked_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_filter_bypass_requests_id', 'filter_bypass_requests', ['id'])
    op.create_index('ix_filter_bypass_requests_patron_id', 'filter_bypass_requests', ['patron_id'])
    op.create_index('ix_filter_bypass_requests_approved_by_id', 'filter_bypass_requests', ['approved_by_id'])
    op.create_index('ix_filter_bypass_requests_status', 'filter_bypass_requests', ['status'])
    op.create_index('ix_bypass_request_patron_status', 'filter_bypass_requests', ['patron_id', 'status'])
    op.create_index('ix_bypass_request_workstation', 'filter_bypass_requests', ['workstation_id', 'status'])
    op.create_index('ix_bypass_request_date', 'filter_bypass_requests', ['bypass_start', 'bypass_end'])

    # Computer Sessions table
    op.create_table(
        'computer_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('session_token', sa.String(255), nullable=False, unique=True),
        sa.Column('status', sa.Enum('active', 'ended', 'timed_out', 'terminated', name='computersessionstatus', create_type=False), nullable=False, default='active'),
        sa.Column('is_minor', sa.Boolean(), nullable=False, default=False),
        sa.Column('patron_type', sa.String(50), nullable=True),
        sa.Column('workstation_id', sa.String(100), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=True),
        sa.Column('policy_acceptance_id', sa.Integer(), nullable=True),
        sa.Column('active_bypass_id', sa.Integer(), nullable=True),
        sa.Column('content_filtering_enabled', sa.Boolean(), nullable=False, default=True),
        sa.Column('minor_filtering_enabled', sa.Boolean(), nullable=False, default=False),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('scheduled_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('max_duration_minutes', sa.Integer(), nullable=False, default=120),
        sa.Column('extension_count', sa.Integer(), nullable=False, default=0),
        sa.Column('terminated_by_id', sa.Integer(), nullable=True),
        sa.Column('termination_reason', sa.String(255), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()')),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['policy_acceptance_id'], ['internet_policy_acceptances.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['active_bypass_id'], ['filter_bypass_requests.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['terminated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_computer_sessions_id', 'computer_sessions', ['id'])
    op.create_index('ix_computer_sessions_patron_id', 'computer_sessions', ['patron_id'])
    op.create_index('ix_computer_sessions_session_token', 'computer_sessions', ['session_token'], unique=True)
    op.create_index('ix_computer_sessions_status', 'computer_sessions', ['status'])
    op.create_index('ix_computer_sessions_workstation_id', 'computer_sessions', ['workstation_id'])
    op.create_index('ix_computer_session_workstation_status', 'computer_sessions', ['workstation_id', 'status'])
    op.create_index('ix_computer_session_patron', 'computer_sessions', ['patron_id', 'started_at'])
    op.create_index('ix_computer_session_active', 'computer_sessions', ['status', 'started_at'])

    # CIPA Compliance Reports table
    op.create_table(
        'cipa_compliance_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('report_period_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('report_period_end', sa.DateTime(timezone=True), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=True),
        sa.Column('total_sessions', sa.Integer(), nullable=False, default=0),
        sa.Column('minor_sessions', sa.Integer(), nullable=False, default=0),
        sa.Column('adult_sessions', sa.Integer(), nullable=False, default=0),
        sa.Column('guest_sessions', sa.Integer(), nullable=False, default=0),
        sa.Column('policy_acceptances', sa.Integer(), nullable=False, default=0),
        sa.Column('minor_policy_acceptances', sa.Integer(), nullable=False, default=0),
        sa.Column('bypass_requests_total', sa.Integer(), nullable=False, default=0),
        sa.Column('bypass_requests_approved', sa.Integer(), nullable=False, default=0),
        sa.Column('bypass_requests_revoked', sa.Integer(), nullable=False, default=0),
        sa.Column('filter_blocks_total', sa.Integer(), nullable=True),
        sa.Column('filter_blocks_minors', sa.Integer(), nullable=True),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('report_file_path', sa.String(500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_cipa_compliance_reports_id', 'cipa_compliance_reports', ['id'])
    op.create_index('ix_cipa_report_period', 'cipa_compliance_reports', ['report_period_start', 'report_period_end'])


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_table('cipa_compliance_reports')
    op.drop_table('computer_sessions')
    op.drop_table('filter_bypass_requests')
    op.drop_table('internet_policy_acceptances')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS computersessionstatus")
    op.execute("DROP TYPE IF EXISTS bypassstatus")
    op.execute("DROP TYPE IF EXISTS bypassreason")
    op.execute("DROP TYPE IF EXISTS policytype")
