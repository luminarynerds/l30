"""
Add public records request tables

Create tables for tracking FOIA and public records requests:
- public_records_requests: Main request tracking
- public_records_audit_logs: Audit trail
- public_records_redactions: Redaction tracking for documents

Revision ID: prr01_add_public_records
Revises: le01_add_law_enforcement
Create Date: 2026-02-01 10:00:00.000000

This implements the missing FOIA/public records request handling
identified in the records management review.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'prr01_add_public_records'
down_revision: Union[str, None] = 'le01_add_law_enforcement'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        CREATE TYPE publicrecordsrequesttype AS ENUM (
            'foia_federal', 'state_open_records', 'municipal_records',
            'media_inquiry', 'research_request', 'internal_audit'
        )
    """)

    op.execute("""
        CREATE TYPE publicrecordsrequeststatus AS ENUM (
            'received', 'acknowledged', 'in_progress', 'pending_clarification',
            'pending_fee_payment', 'records_located', 'under_review',
            'redaction_in_progress', 'ready_for_release', 'completed',
            'denied', 'partially_denied', 'withdrawn', 'appealed'
        )
    """)

    op.execute("""
        CREATE TYPE exemptiontype AS ENUM (
            'personal_privacy', 'law_enforcement', 'attorney_client',
            'trade_secret', 'security', 'deliberative', 'personnel',
            'minor_protection', 'coppa', 'ferpa', 'hipaa', 'other'
        )
    """)

    op.execute("""
        CREATE TYPE jurisdictiontype AS ENUM (
            'federal', 'california', 'texas', 'new_york', 'florida',
            'illinois', 'pennsylvania', 'ohio', 'georgia', 'michigan', 'other'
        )
    """)

    op.execute("""
        CREATE TYPE publicrecordsauditaction AS ENUM (
            'request_received', 'request_acknowledged', 'status_changed',
            'clarification_requested', 'clarification_received',
            'records_search_started', 'records_located', 'no_records_found',
            'redaction_started', 'redaction_completed', 'exemption_applied',
            'fee_estimated', 'fee_waived', 'fee_paid', 'records_released',
            'request_denied', 'appeal_filed', 'appeal_decided',
            'extension_requested', 'extension_granted', 'note_added',
            'document_attached', 'viewed'
        )
    """)

    # Create public_records_requests table
    op.create_table(
        'public_records_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tracking_number', sa.String(50), nullable=False),

        # Request classification
        sa.Column('request_type', postgresql.ENUM(
            'foia_federal', 'state_open_records', 'municipal_records',
            'media_inquiry', 'research_request', 'internal_audit',
            name='publicrecordsrequesttype',
            create_type=False
        ), nullable=False),
        sa.Column('jurisdiction', postgresql.ENUM(
            'federal', 'california', 'texas', 'new_york', 'florida',
            'illinois', 'pennsylvania', 'ohio', 'georgia', 'michigan', 'other',
            name='jurisdictiontype',
            create_type=False
        ), nullable=False),

        # Requester information
        sa.Column('requester_name', sa.String(200), nullable=False),
        sa.Column('requester_organization', sa.String(255), nullable=True),
        sa.Column('requester_email', sa.String(255), nullable=True),
        sa.Column('requester_phone', sa.String(50), nullable=True),
        sa.Column('requester_address', sa.Text(), nullable=True),
        sa.Column('is_media', sa.Boolean(), nullable=False, default=False),
        sa.Column('is_commercial', sa.Boolean(), nullable=False, default=False),

        # Request details
        sa.Column('date_received', sa.DateTime(timezone=True), nullable=False),
        sa.Column('date_acknowledged', sa.DateTime(timezone=True), nullable=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('records_date_range_start', sa.Date(), nullable=True),
        sa.Column('records_date_range_end', sa.Date(), nullable=True),
        sa.Column('preferred_format', sa.String(100), nullable=True),

        # Deadline tracking
        sa.Column('response_deadline', sa.Date(), nullable=False),
        sa.Column('extension_granted', sa.Boolean(), nullable=False, default=False),
        sa.Column('extension_reason', sa.Text(), nullable=True),
        sa.Column('extended_deadline', sa.Date(), nullable=True),

        # Status
        sa.Column('status', postgresql.ENUM(
            'received', 'acknowledged', 'in_progress', 'pending_clarification',
            'pending_fee_payment', 'records_located', 'under_review',
            'redaction_in_progress', 'ready_for_release', 'completed',
            'denied', 'partially_denied', 'withdrawn', 'appealed',
            name='publicrecordsrequeststatus',
            create_type=False
        ), nullable=False, default='received'),

        # Assignment
        sa.Column('assigned_to_id', sa.Integer(), nullable=True),

        # Fee tracking
        sa.Column('fee_estimate', sa.Numeric(10, 2), nullable=True),
        sa.Column('fee_estimate_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fee_waived', sa.Boolean(), nullable=False, default=False),
        sa.Column('fee_waiver_reason', sa.Text(), nullable=True),
        sa.Column('fee_paid', sa.Numeric(10, 2), nullable=True),
        sa.Column('fee_paid_date', sa.DateTime(timezone=True), nullable=True),

        # Response details
        sa.Column('response_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_method', sa.String(100), nullable=True),
        sa.Column('records_provided_count', sa.Integer(), nullable=True),
        sa.Column('records_withheld_count', sa.Integer(), nullable=True),
        sa.Column('response_summary', sa.Text(), nullable=True),

        # Denial information
        sa.Column('denial_reason', sa.Text(), nullable=True),
        sa.Column('exemptions_cited', postgresql.JSON(), nullable=True),

        # Appeal tracking
        sa.Column('appeal_filed', sa.Boolean(), nullable=False, default=False),
        sa.Column('appeal_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('appeal_deadline', sa.Date(), nullable=True),
        sa.Column('appeal_decision', sa.String(50), nullable=True),
        sa.Column('appeal_decision_date', sa.DateTime(timezone=True), nullable=True),

        # Internal notes
        sa.Column('internal_notes', sa.Text(), nullable=True),

        # Document references
        sa.Column('request_document_id', sa.String(255), nullable=True),
        sa.Column('response_document_id', sa.String(255), nullable=True),
        sa.Column('released_documents_path', sa.String(500), nullable=True),

        # Metadata
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),

        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('tracking_number'),
        sa.ForeignKeyConstraint(['assigned_to_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for public_records_requests
    op.create_index('ix_prr_id', 'public_records_requests', ['id'])
    op.create_index('ix_prr_tracking_number', 'public_records_requests', ['tracking_number'])
    op.create_index('ix_prr_request_type', 'public_records_requests', ['request_type'])
    op.create_index('ix_prr_status', 'public_records_requests', ['status'])
    op.create_index('ix_prr_response_deadline', 'public_records_requests', ['response_deadline'])
    op.create_index('ix_prr_status_deadline', 'public_records_requests', ['status', 'response_deadline'])
    op.create_index('ix_prr_type_status', 'public_records_requests', ['request_type', 'status'])
    op.create_index('ix_prr_assigned', 'public_records_requests', ['assigned_to_id', 'status'])

    # Create public_records_audit_logs table
    op.create_table(
        'public_records_audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('request_id', sa.Integer(), nullable=False),
        sa.Column('action', postgresql.ENUM(
            'request_received', 'request_acknowledged', 'status_changed',
            'clarification_requested', 'clarification_received',
            'records_search_started', 'records_located', 'no_records_found',
            'redaction_started', 'redaction_completed', 'exemption_applied',
            'fee_estimated', 'fee_waived', 'fee_paid', 'records_released',
            'request_denied', 'appeal_filed', 'appeal_decided',
            'extension_requested', 'extension_granted', 'note_added',
            'document_attached', 'viewed',
            name='publicrecordsauditaction',
            create_type=False
        ), nullable=False),
        sa.Column('performed_by_id', sa.Integer(), nullable=True),
        sa.Column('details', postgresql.JSON(), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),

        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['request_id'], ['public_records_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['performed_by_id'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for public_records_audit_logs
    op.create_index('ix_pra_id', 'public_records_audit_logs', ['id'])
    op.create_index('ix_pra_performed_by', 'public_records_audit_logs', ['performed_by_id'])
    op.create_index('ix_pra_request_action', 'public_records_audit_logs', ['request_id', 'action'])
    op.create_index('ix_pra_date_range', 'public_records_audit_logs', ['created_at', 'request_id'])

    # Create public_records_redactions table
    op.create_table(
        'public_records_redactions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('request_id', sa.Integer(), nullable=False),
        sa.Column('document_name', sa.String(255), nullable=False),
        sa.Column('page_number', sa.Integer(), nullable=True),
        sa.Column('section_reference', sa.String(255), nullable=True),
        sa.Column('exemption_type', postgresql.ENUM(
            'personal_privacy', 'law_enforcement', 'attorney_client',
            'trade_secret', 'security', 'deliberative', 'personnel',
            'minor_protection', 'coppa', 'ferpa', 'hipaa', 'other',
            name='exemptiontype',
            create_type=False
        ), nullable=False),
        sa.Column('exemption_description', sa.Text(), nullable=True),
        sa.Column('redaction_description', sa.Text(), nullable=True),
        sa.Column('redacted_by_id', sa.Integer(), nullable=True),
        sa.Column('redacted_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),

        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['request_id'], ['public_records_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['redacted_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for public_records_redactions
    op.create_index('ix_prred_id', 'public_records_redactions', ['id'])
    op.create_index('ix_prred_request_exemption', 'public_records_redactions', ['request_id', 'exemption_type'])


def downgrade() -> None:
    # Drop tables
    op.drop_table('public_records_redactions')
    op.drop_table('public_records_audit_logs')
    op.drop_table('public_records_requests')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS publicrecordsauditaction")
    op.execute("DROP TYPE IF EXISTS jurisdictiontype")
    op.execute("DROP TYPE IF EXISTS exemptiontype")
    op.execute("DROP TYPE IF EXISTS publicrecordsrequeststatus")
    op.execute("DROP TYPE IF EXISTS publicrecordsrequesttype")
