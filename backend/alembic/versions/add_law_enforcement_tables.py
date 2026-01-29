"""
Add law enforcement request tables

Create tables for tracking law enforcement requests for patron data:
- law_enforcement_requests: Main request tracking
- law_enforcement_audit_logs: Immutable audit trail
- law_enforcement_checklists: Workflow checklist items
- law_enforcement_response_templates: Response templates

Revision ID: le01_add_law_enforcement
Revises: add_event_tags
Create Date: 2026-01-29 10:00:00.000000

SECURITY NOTICE: These tables contain sensitive information about
law enforcement interactions. Access should be strictly controlled
at the application level to Director/Legal roles only.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'le01_add_law_enforcement'
down_revision: Union[str, None] = 'add_event_tags'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    request_type_enum = postgresql.ENUM(
        'subpoena', 'warrant', 'national_security_letter', 'court_order', 'informal_request',
        name='requesttype',
        create_type=False
    )

    legal_review_status_enum = postgresql.ENUM(
        'pending_review', 'under_review', 'approved', 'rejected', 'requires_modification', 'appealing',
        name='legalreviewstatus',
        create_type=False
    )

    workflow_status_enum = postgresql.ENUM(
        'received', 'validating', 'legal_review', 'patron_notification', 'preparing_response',
        'response_sent', 'completed', 'rejected', 'withdrawn',
        name='workflowstatus',
        create_type=False
    )

    checklist_item_type_enum = postgresql.ENUM(
        'receive_request', 'verify_validity', 'verify_jurisdiction', 'verify_scope',
        'legal_review', 'director_approval', 'notify_patron', 'prepare_response',
        'minimize_data', 'document_compliance', 'send_response', 'final_review',
        name='checklistitemtype',
        create_type=False
    )

    audit_action_type_enum = postgresql.ENUM(
        'request_created', 'request_updated', 'status_changed', 'legal_review_updated',
        'checklist_updated', 'document_attached', 'document_removed', 'patron_notified',
        'response_prepared', 'response_sent', 'data_exported', 'note_added', 'viewed',
        name='auditactiontype',
        create_type=False
    )

    # Create enum types in database
    op.execute("CREATE TYPE requesttype AS ENUM ('subpoena', 'warrant', 'national_security_letter', 'court_order', 'informal_request')")
    op.execute("CREATE TYPE legalreviewstatus AS ENUM ('pending_review', 'under_review', 'approved', 'rejected', 'requires_modification', 'appealing')")
    op.execute("CREATE TYPE workflowstatus AS ENUM ('received', 'validating', 'legal_review', 'patron_notification', 'preparing_response', 'response_sent', 'completed', 'rejected', 'withdrawn')")
    op.execute("CREATE TYPE checklistitemtype AS ENUM ('receive_request', 'verify_validity', 'verify_jurisdiction', 'verify_scope', 'legal_review', 'director_approval', 'notify_patron', 'prepare_response', 'minimize_data', 'document_compliance', 'send_response', 'final_review')")
    op.execute("CREATE TYPE auditactiontype AS ENUM ('request_created', 'request_updated', 'status_changed', 'legal_review_updated', 'checklist_updated', 'document_attached', 'document_removed', 'patron_notified', 'response_prepared', 'response_sent', 'data_exported', 'note_added', 'viewed')")

    # Create law_enforcement_requests table
    op.create_table(
        'law_enforcement_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tracking_number', sa.String(50), nullable=False),

        # Agency information
        sa.Column('requesting_agency', sa.String(255), nullable=False),
        sa.Column('agency_contact_name', sa.String(200), nullable=True),
        sa.Column('agency_contact_phone', sa.String(50), nullable=True),
        sa.Column('agency_contact_email', sa.String(255), nullable=True),
        sa.Column('agency_case_number', sa.String(100), nullable=True),

        # Request details
        sa.Column('request_type', sa.Enum('subpoena', 'warrant', 'national_security_letter', 'court_order', 'informal_request', name='requesttype'), nullable=False),
        sa.Column('date_received', sa.DateTime(timezone=True), nullable=False),
        sa.Column('date_due', sa.DateTime(timezone=True), nullable=True),

        # Affected patron
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('patron_name_on_request', sa.String(200), nullable=True),
        sa.Column('patron_identifiers', sa.Text(), nullable=True),

        # What data is being requested
        sa.Column('data_requested', sa.Text(), nullable=False),
        sa.Column('data_date_range_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('data_date_range_end', sa.DateTime(timezone=True), nullable=True),

        # Legal review
        sa.Column('legal_review_status', sa.Enum('pending_review', 'under_review', 'approved', 'rejected', 'requires_modification', 'appealing', name='legalreviewstatus'), nullable=False, server_default='pending_review'),
        sa.Column('legal_reviewer_id', sa.Integer(), nullable=True),
        sa.Column('legal_review_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('legal_review_notes', sa.Text(), nullable=True),

        # Workflow status
        sa.Column('workflow_status', sa.Enum('received', 'validating', 'legal_review', 'patron_notification', 'preparing_response', 'response_sent', 'completed', 'rejected', 'withdrawn', name='workflowstatus'), nullable=False, server_default='received'),

        # Response tracking
        sa.Column('response_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('responding_staff_id', sa.Integer(), nullable=True),
        sa.Column('response_method', sa.String(100), nullable=True),
        sa.Column('response_summary', sa.Text(), nullable=True),
        sa.Column('data_provided_summary', sa.Text(), nullable=True),

        # Patron notification
        sa.Column('patron_notification_permitted', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('patron_notification_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('patron_notification_method', sa.String(100), nullable=True),
        sa.Column('gag_order_until', sa.DateTime(timezone=True), nullable=True),

        # Document references
        sa.Column('original_request_document_id', sa.String(255), nullable=True),
        sa.Column('response_document_id', sa.String(255), nullable=True),

        # Internal notes
        sa.Column('internal_notes', sa.Text(), nullable=True),

        # Metadata
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['legal_reviewer_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['responding_staff_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('tracking_number'),
    )

    # Create indexes for law_enforcement_requests
    op.create_index('ix_law_enforcement_requests_id', 'law_enforcement_requests', ['id'])
    op.create_index('ix_law_enforcement_requests_tracking_number', 'law_enforcement_requests', ['tracking_number'])
    op.create_index('ix_law_enforcement_requests_patron_id', 'law_enforcement_requests', ['patron_id'])
    op.create_index('ix_law_enforcement_requests_request_type', 'law_enforcement_requests', ['request_type'])
    op.create_index('ix_law_enforcement_requests_legal_review_status', 'law_enforcement_requests', ['legal_review_status'])
    op.create_index('ix_law_enforcement_requests_workflow_status', 'law_enforcement_requests', ['workflow_status'])
    op.create_index('ix_law_enforcement_requests_created_at', 'law_enforcement_requests', ['created_at'])
    op.create_index('ix_le_request_date_status', 'law_enforcement_requests', ['date_received', 'workflow_status'])
    op.create_index('ix_le_request_type_status', 'law_enforcement_requests', ['request_type', 'workflow_status'])

    # Create law_enforcement_audit_logs table (IMMUTABLE)
    op.create_table(
        'law_enforcement_audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('request_id', sa.Integer(), nullable=False),
        sa.Column('action', sa.Enum('request_created', 'request_updated', 'status_changed', 'legal_review_updated', 'checklist_updated', 'document_attached', 'document_removed', 'patron_notified', 'response_prepared', 'response_sent', 'data_exported', 'note_added', 'viewed', name='auditactiontype'), nullable=False),
        sa.Column('performed_by_id', sa.Integer(), nullable=True),
        sa.Column('details', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['request_id'], ['law_enforcement_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['performed_by_id'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for law_enforcement_audit_logs
    op.create_index('ix_law_enforcement_audit_logs_id', 'law_enforcement_audit_logs', ['id'])
    op.create_index('ix_law_enforcement_audit_logs_request_id', 'law_enforcement_audit_logs', ['request_id'])
    op.create_index('ix_law_enforcement_audit_logs_action', 'law_enforcement_audit_logs', ['action'])
    op.create_index('ix_law_enforcement_audit_logs_performed_by_id', 'law_enforcement_audit_logs', ['performed_by_id'])
    op.create_index('ix_law_enforcement_audit_logs_created_at', 'law_enforcement_audit_logs', ['created_at'])
    op.create_index('ix_le_audit_request_action', 'law_enforcement_audit_logs', ['request_id', 'action'])
    op.create_index('ix_le_audit_date_range', 'law_enforcement_audit_logs', ['created_at', 'request_id'])

    # Create law_enforcement_checklists table
    op.create_table(
        'law_enforcement_checklists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('request_id', sa.Integer(), nullable=False),
        sa.Column('item_type', sa.Enum('receive_request', 'verify_validity', 'verify_jurisdiction', 'verify_scope', 'legal_review', 'director_approval', 'notify_patron', 'prepare_response', 'minimize_data', 'document_compliance', 'send_response', 'final_review', name='checklistitemtype'), nullable=False),
        sa.Column('item_description', sa.String(500), nullable=False),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_applicable', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('completed_by_id', sa.Integer(), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completion_notes', sa.Text(), nullable=True),
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['request_id'], ['law_enforcement_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['completed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('request_id', 'item_type', name='uq_le_checklist_request_item'),
    )

    # Create indexes for law_enforcement_checklists
    op.create_index('ix_law_enforcement_checklists_id', 'law_enforcement_checklists', ['id'])
    op.create_index('ix_law_enforcement_checklists_request_id', 'law_enforcement_checklists', ['request_id'])
    op.create_index('ix_le_checklist_status', 'law_enforcement_checklists', ['request_id', 'is_completed'])

    # Create law_enforcement_response_templates table
    op.create_table(
        'law_enforcement_response_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('template_type', sa.String(50), nullable=False),
        sa.Column('applicable_request_types', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('subject_template', sa.String(500), nullable=True),
        sa.Column('body_template', sa.Text(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('name'),
    )

    # Create indexes for law_enforcement_response_templates
    op.create_index('ix_law_enforcement_response_templates_id', 'law_enforcement_response_templates', ['id'])
    op.create_index('ix_law_enforcement_response_templates_template_type', 'law_enforcement_response_templates', ['template_type'])

    # Insert default response templates
    op.execute("""
        INSERT INTO law_enforcement_response_templates (name, description, template_type, subject_template, body_template)
        VALUES
        (
            'Acknowledgment of Receipt',
            'Standard acknowledgment that a law enforcement request has been received',
            'acknowledgment',
            'Receipt of Law Enforcement Request - {{tracking_number}}',
            'Dear {{agency_contact}},

This letter acknowledges receipt of your {{request_type}} dated {{date_received}}, assigned tracking number {{tracking_number}}.

We have received your request for information regarding library records. This request is currently under review by our legal counsel to ensure compliance with applicable state and federal law.

We will respond to your request within the timeframe required by law. If you have questions about the status of this request, please reference the tracking number above.

Sincerely,
{{library_name}}'
        ),
        (
            'Request for Clarification',
            'Request additional information or clarification from the requesting agency',
            'clarification',
            'Clarification Needed - {{tracking_number}}',
            'Dear {{agency_contact}},

We have received your {{request_type}} (Tracking #: {{tracking_number}}) requesting library records.

Before we can process this request, we require clarification on the following:

[SPECIFY CLARIFICATION NEEDED]

Please respond to this request at your earliest convenience. We are committed to complying with valid legal process and want to ensure we provide the appropriate records.

Sincerely,
{{library_name}}'
        ),
        (
            'Compliance Response',
            'Standard response when complying with a valid request',
            'compliance',
            'Response to Law Enforcement Request - {{tracking_number}}',
            'Dear {{agency_contact}},

In response to your {{request_type}} (Tracking #: {{tracking_number}}), please find enclosed the requested records.

The enclosed materials include:
{{data_requested}}

These records are provided in compliance with applicable law. The patron has been notified of this disclosure as permitted by law.

If you have any questions about the enclosed materials, please contact us.

Sincerely,
{{library_name}}'
        ),
        (
            'Objection Letter',
            'Response when objecting to or challenging a request',
            'objection',
            'Objection to Law Enforcement Request - {{tracking_number}}',
            'Dear {{agency_contact}},

We have received your {{request_type}} (Tracking #: {{tracking_number}}).

After careful review with legal counsel, we respectfully object to this request for the following reasons:

[SPECIFY LEGAL GROUNDS FOR OBJECTION]

We believe this request does not meet the legal requirements for disclosure of library records under applicable state and federal law.

We remain committed to cooperating with legitimate law enforcement requests that comply with applicable legal requirements.

Sincerely,
{{library_name}}'
        ),
        (
            'Patron Notification',
            'Template for notifying patron about a law enforcement request (when permitted)',
            'patron_notification',
            'Notice Regarding Your Library Records',
            'Dear {{patron_name}},

We are writing to inform you that {{library_name}} has received a {{request_type}} from {{agency_name}} requesting access to certain library records associated with your account.

[DESCRIBE WHAT WAS REQUESTED WITHOUT COMPROMISING INVESTIGATION]

Under applicable law, we are required to comply with valid legal process. However, we want you to be aware of this request.

If you have questions about your rights or wish to seek legal advice, we encourage you to consult with an attorney.

Sincerely,
{{library_name}}'
        );
    """)

    # Add a rule to prevent updates/deletes on audit log (PostgreSQL specific)
    # This creates an immutable audit log
    op.execute("""
        CREATE OR REPLACE RULE law_enforcement_audit_log_no_update AS
        ON UPDATE TO law_enforcement_audit_logs
        DO INSTEAD NOTHING;
    """)

    op.execute("""
        CREATE OR REPLACE RULE law_enforcement_audit_log_no_delete AS
        ON DELETE TO law_enforcement_audit_logs
        DO INSTEAD NOTHING;
    """)


def downgrade() -> None:
    # Remove rules
    op.execute("DROP RULE IF EXISTS law_enforcement_audit_log_no_delete ON law_enforcement_audit_logs")
    op.execute("DROP RULE IF EXISTS law_enforcement_audit_log_no_update ON law_enforcement_audit_logs")

    # Drop law_enforcement_response_templates table
    op.drop_index('ix_law_enforcement_response_templates_template_type', 'law_enforcement_response_templates')
    op.drop_index('ix_law_enforcement_response_templates_id', 'law_enforcement_response_templates')
    op.drop_table('law_enforcement_response_templates')

    # Drop law_enforcement_checklists table
    op.drop_index('ix_le_checklist_status', 'law_enforcement_checklists')
    op.drop_index('ix_law_enforcement_checklists_request_id', 'law_enforcement_checklists')
    op.drop_index('ix_law_enforcement_checklists_id', 'law_enforcement_checklists')
    op.drop_table('law_enforcement_checklists')

    # Drop law_enforcement_audit_logs table
    op.drop_index('ix_le_audit_date_range', 'law_enforcement_audit_logs')
    op.drop_index('ix_le_audit_request_action', 'law_enforcement_audit_logs')
    op.drop_index('ix_law_enforcement_audit_logs_created_at', 'law_enforcement_audit_logs')
    op.drop_index('ix_law_enforcement_audit_logs_performed_by_id', 'law_enforcement_audit_logs')
    op.drop_index('ix_law_enforcement_audit_logs_action', 'law_enforcement_audit_logs')
    op.drop_index('ix_law_enforcement_audit_logs_request_id', 'law_enforcement_audit_logs')
    op.drop_index('ix_law_enforcement_audit_logs_id', 'law_enforcement_audit_logs')
    op.drop_table('law_enforcement_audit_logs')

    # Drop law_enforcement_requests table
    op.drop_index('ix_le_request_type_status', 'law_enforcement_requests')
    op.drop_index('ix_le_request_date_status', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_created_at', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_workflow_status', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_legal_review_status', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_request_type', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_patron_id', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_tracking_number', 'law_enforcement_requests')
    op.drop_index('ix_law_enforcement_requests_id', 'law_enforcement_requests')
    op.drop_table('law_enforcement_requests')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS auditactiontype")
    op.execute("DROP TYPE IF EXISTS checklistitemtype")
    op.execute("DROP TYPE IF EXISTS workflowstatus")
    op.execute("DROP TYPE IF EXISTS legalreviewstatus")
    op.execute("DROP TYPE IF EXISTS requesttype")
