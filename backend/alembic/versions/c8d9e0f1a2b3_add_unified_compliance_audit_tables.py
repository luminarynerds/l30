"""
add_unified_compliance_audit_tables

Revision ID: c8d9e0f1a2b3
Revises: b7e3f1a2c4d5
Create Date: 2026-02-07 12:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import ARRAY, JSONB


# revision identifiers, used by Alembic.
revision: str = 'c8d9e0f1a2b3'
down_revision: Union[str, None] = 'b7e3f1a2c4d5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Enum values
regulation_types = (
    'cipa', 'coppa', 'ferpa', 'gdpr', 'ada', 'pci_dss',
    'state_library', 'state_privacy', 'foia', 'ecpa', 'custom'
)
requirement_statuses = (
    'not_implemented', 'in_progress', 'implemented', 'verified',
    'non_compliant', 'waiver_granted', 'not_applicable'
)
verification_methods = (
    'automated_scan', 'manual_review', 'external_audit',
    'self_attestation', 'document_review', 'system_check', 'penetration_test'
)
violation_severities = ('critical', 'high', 'medium', 'low', 'informational')
violation_statuses = (
    'detected', 'confirmed', 'investigating', 'remediating',
    'resolved', 'accepted_risk', 'false_positive'
)
retention_actions = ('delete', 'anonymize', 'archive', 'flag_for_review')
incident_severities = ('critical', 'major', 'minor', 'near_miss')
incident_statuses = (
    'reported', 'triaging', 'investigating', 'containing',
    'remediating', 'resolved', 'closed'
)
incident_categories = (
    'data_breach', 'unauthorized_access', 'policy_violation',
    'improper_disclosure', 'retention_failure', 'consent_violation',
    'filtering_failure', 'records_request_error', 'training_lapse',
    'system_misconfiguration', 'other'
)
access_types = ('view', 'search', 'export', 'modify', 'delete', 'print', 'bulk_access')
data_categories = (
    'patron_pii', 'minor_data', 'checkout_history', 'financial_records',
    'reading_history', 'computer_usage', 'law_enforcement', 'staff_records',
    'incident_data', 'system_config'
)
report_types = (
    'cipa_erate', 'coppa_annual', 'ferpa_audit', 'data_retention',
    'law_enforcement_transparency', 'public_records_summary', 'board_executive',
    'staff_access_review', 'incident_summary', 'violation_summary',
    'state_compliance', 'full_audit'
)
report_statuses = (
    'generating', 'generated', 'reviewed', 'approved', 'submitted', 'archived'
)


def upgrade() -> None:
    # Create enum types - using create_type=True but with manual checkfirst via raw SQL
    conn = op.get_bind()

    # Create enums using IF NOT EXISTS (PostgreSQL 9.1+)
    enum_definitions = [
        ("regulationtype", regulation_types),
        ("requirementstatus", requirement_statuses),
        ("verificationmethod", verification_methods),
        ("violationseverity", violation_severities),
        ("violationstatus", violation_statuses),
        ("retentionaction", retention_actions),
        ("incidentseverity_comp", incident_severities),
        ("incidentstatus_comp", incident_statuses),
        ("incidentcategory", incident_categories),
        ("accesstype", access_types),
        ("datacategory", data_categories),
        ("comp_reporttype", report_types),
        ("comp_reportstatus", report_statuses),
    ]

    for enum_name, enum_values in enum_definitions:
        values_str = "', '".join(enum_values)
        conn.execute(sa.text(
            f"DO $$ BEGIN "
            f"CREATE TYPE {enum_name} AS ENUM ('{values_str}'); "
            f"EXCEPTION WHEN duplicate_object THEN null; "
            f"END $$;"
        ))

    # Now define the enum types for use in table definitions (create_type=False since they exist)
    regulationtype = sa.Enum(*regulation_types, name='regulationtype', create_type=False)
    requirementstatus = sa.Enum(*requirement_statuses, name='requirementstatus', create_type=False)
    verificationmethod = sa.Enum(*verification_methods, name='verificationmethod', create_type=False)
    violationseverity = sa.Enum(*violation_severities, name='violationseverity', create_type=False)
    violationstatus = sa.Enum(*violation_statuses, name='violationstatus', create_type=False)
    retentionaction = sa.Enum(*retention_actions, name='retentionaction', create_type=False)
    incidentseverity = sa.Enum(*incident_severities, name='incidentseverity_comp', create_type=False)
    incidentstatus = sa.Enum(*incident_statuses, name='incidentstatus_comp', create_type=False)
    incidentcategory = sa.Enum(*incident_categories, name='incidentcategory', create_type=False)
    accesstype = sa.Enum(*access_types, name='accesstype', create_type=False)
    datacategory = sa.Enum(*data_categories, name='datacategory', create_type=False)
    reporttype = sa.Enum(*report_types, name='comp_reporttype', create_type=False)
    reportstatus = sa.Enum(*report_statuses, name='comp_reportstatus', create_type=False)

    # 1. compliance_requirements
    op.create_table(
        'compliance_requirements',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('regulation_type', regulationtype, nullable=False),
        sa.Column('regulation_citation', sa.String(300), nullable=True),
        sa.Column('regulation_url', sa.String(500), nullable=True),
        sa.Column('requirement_code', sa.String(100), nullable=False),
        sa.Column('requirement_title', sa.String(500), nullable=False),
        sa.Column('requirement_description', sa.Text(), nullable=False),
        sa.Column('applies_to_minors', sa.Boolean(), default=False),
        sa.Column('status', requirementstatus, default='not_implemented', nullable=False),
        sa.Column('implementation_description', sa.Text(), nullable=True),
        sa.Column('implementation_date', sa.Date(), nullable=True),
        sa.Column('implementation_owner_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('technical_controls', JSONB, server_default='{}'),
        sa.Column('administrative_controls', JSONB, server_default='{}'),
        sa.Column('verification_method', verificationmethod, nullable=True),
        sa.Column('last_verified_date', sa.Date(), nullable=True),
        sa.Column('last_verified_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('next_verification_due', sa.Date(), nullable=True),
        sa.Column('verification_frequency_days', sa.Integer(), default=90),
        sa.Column('verification_evidence', JSONB, server_default='{}'),
        sa.Column('risk_if_non_compliant', sa.Text(), nullable=True),
        sa.Column('penalty_description', sa.Text(), nullable=True),
        sa.Column('risk_score', sa.Float(), default=0.0),
        sa.Column('state_code', sa.String(2), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_comp_req_org_reg', 'compliance_requirements', ['organization_id', 'regulation_type'])
    op.create_index('ix_comp_req_status', 'compliance_requirements', ['status'])
    op.create_index('ix_comp_req_next_verify', 'compliance_requirements', ['next_verification_due'])
    op.create_unique_constraint('uq_compliance_requirement', 'compliance_requirements',
                                ['organization_id', 'regulation_type', 'requirement_code'])

    # 2. immutable_audit_entries
    op.create_table(
        'immutable_audit_entries',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('entry_hash', sa.String(64), nullable=False),
        sa.Column('previous_hash', sa.String(64), nullable=False),
        sa.Column('sequence_number', sa.Integer(), nullable=False),
        sa.Column('actor_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('actor_role', sa.String(50), nullable=True),
        sa.Column('actor_email', sa.String(255), nullable=True),
        sa.Column('action', sa.String(100), nullable=False),
        sa.Column('action_category', sa.String(50), nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=False),
        sa.Column('resource_id', sa.String(100), nullable=True),
        sa.Column('resource_description', sa.String(500), nullable=True),
        sa.Column('justification', sa.Text(), nullable=True),
        sa.Column('regulation_context', sa.String(100), nullable=True),
        sa.Column('old_value', JSONB, nullable=True),
        sa.Column('new_value', JSONB, nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('session_id', sa.String(255), nullable=True),
        sa.Column('data_category', datacategory, nullable=True),
        sa.Column('involves_minor', sa.Boolean(), default=False),
        sa.Column('involves_pii', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('ix_immutable_audit_org_time', 'immutable_audit_entries', ['organization_id', 'created_at'])
    op.create_index('ix_immutable_audit_actor', 'immutable_audit_entries', ['actor_id', 'created_at'])
    op.create_index('ix_immutable_audit_resource', 'immutable_audit_entries', ['resource_type', 'resource_id'])
    op.create_index('ix_immutable_audit_action_cat', 'immutable_audit_entries', ['action_category', 'created_at'])
    op.create_index('ix_immutable_audit_sequence', 'immutable_audit_entries', ['organization_id', 'sequence_number'])
    op.create_index('ix_immutable_audit_data_cat', 'immutable_audit_entries', ['data_category', 'created_at'])
    op.create_index('ix_immutable_audit_hash', 'immutable_audit_entries', ['entry_hash'])

    # DB-level protection: prevent UPDATE/DELETE on immutable audit entries
    op.execute("""
        CREATE OR REPLACE FUNCTION prevent_audit_modification()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION 'Immutable audit entries cannot be modified or deleted';
            RETURN NULL;
        END;
        $$ LANGUAGE plpgsql;
    """)
    op.execute("""
        CREATE TRIGGER immutable_audit_no_update
        BEFORE UPDATE OR DELETE ON immutable_audit_entries
        FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();
    """)

    # 3. compliance_violations
    op.create_table(
        'compliance_violations',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('requirement_id', sa.Integer(), sa.ForeignKey('compliance_requirements.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('severity', violationseverity, nullable=False),
        sa.Column('status', violationstatus, default='detected', nullable=False),
        sa.Column('detected_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('detected_by', sa.String(100), nullable=False),
        sa.Column('detection_method', sa.String(100), nullable=True),
        sa.Column('scan_id', sa.String(100), nullable=True),
        sa.Column('affected_records_count', sa.Integer(), default=0),
        sa.Column('affected_users_count', sa.Integer(), default=0),
        sa.Column('involves_minors', sa.Boolean(), default=False),
        sa.Column('affected_data_categories', ARRAY(sa.String()), server_default='{}'),
        sa.Column('assigned_to_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('remediation_plan', sa.Text(), nullable=True),
        sa.Column('remediation_deadline', sa.Date(), nullable=True),
        sa.Column('remediated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('remediation_notes', sa.Text(), nullable=True),
        sa.Column('root_cause', sa.Text(), nullable=True),
        sa.Column('risk_score', sa.Float(), default=0.0),
        sa.Column('regulatory_notification_required', sa.Boolean(), default=False),
        sa.Column('regulatory_notification_sent', sa.Boolean(), default=False),
        sa.Column('regulatory_notification_date', sa.Date(), nullable=True),
        sa.Column('evidence', JSONB, server_default='{}'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_violation_org_sev', 'compliance_violations', ['organization_id', 'severity'])
    op.create_index('ix_violation_status', 'compliance_violations', ['status'])
    op.create_index('ix_violation_deadline', 'compliance_violations', ['remediation_deadline'])
    op.create_index('ix_violation_detected', 'compliance_violations', ['detected_at'])
    op.create_index('ix_violation_req', 'compliance_violations', ['requirement_id'])

    # 4. retention_policy_rules
    op.create_table(
        'retention_policy_rules',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('rule_name', sa.String(300), nullable=False),
        sa.Column('rule_description', sa.Text(), nullable=True),
        sa.Column('data_category', datacategory, nullable=False),
        sa.Column('target_table', sa.String(100), nullable=False),
        sa.Column('target_conditions', JSONB, server_default='{}'),
        sa.Column('retention_days', sa.Integer(), nullable=False),
        sa.Column('retention_basis', sa.String(200), nullable=True),
        sa.Column('expiry_action', retentionaction, nullable=False),
        sa.Column('regulation_type', regulationtype, nullable=True),
        sa.Column('regulation_citation', sa.String(300), nullable=True),
        sa.Column('state_code', sa.String(2), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('last_executed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_execution_count', sa.Integer(), default=0),
        sa.Column('next_execution_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('execution_frequency_hours', sa.Integer(), default=24),
        sa.Column('approved_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_retention_org_cat', 'retention_policy_rules', ['organization_id', 'data_category'])
    op.create_index('ix_retention_active', 'retention_policy_rules', ['is_active'])
    op.create_index('ix_retention_next_exec', 'retention_policy_rules', ['next_execution_at'])
    op.create_unique_constraint('uq_retention_rule', 'retention_policy_rules',
                                ['organization_id', 'rule_name', 'state_code'])

    # 5. compliance_incidents
    op.create_table(
        'compliance_incidents',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('incident_number', sa.String(50), unique=True, nullable=False),
        sa.Column('category', incidentcategory, nullable=False),
        sa.Column('severity', incidentseverity, nullable=False),
        sa.Column('status', incidentstatus, default='reported', nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('discovery_method', sa.String(200), nullable=True),
        sa.Column('discovery_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('affected_systems', ARRAY(sa.String()), server_default='{}'),
        sa.Column('affected_data_types', ARRAY(sa.String()), server_default='{}'),
        sa.Column('affected_records_count', sa.Integer(), default=0),
        sa.Column('affected_individuals_count', sa.Integer(), default=0),
        sa.Column('involves_minors', sa.Boolean(), default=False),
        sa.Column('regulations_implicated', ARRAY(sa.String()), server_default='{}'),
        sa.Column('reported_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('assigned_to_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('incident_commander_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('reported_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('triaged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('contained_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('containment_actions', JSONB, server_default='[]'),
        sa.Column('is_contained', sa.Boolean(), default=False),
        sa.Column('root_cause', sa.Text(), nullable=True),
        sa.Column('contributing_factors', JSONB, server_default='[]'),
        sa.Column('remediation_actions', JSONB, server_default='[]'),
        sa.Column('preventive_measures', JSONB, server_default='[]'),
        sa.Column('notification_required', sa.Boolean(), default=False),
        sa.Column('notification_deadline', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_sent', sa.Boolean(), default=False),
        sa.Column('notification_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_recipients', JSONB, server_default='[]'),
        sa.Column('lessons_learned', sa.Text(), nullable=True),
        sa.Column('policy_changes_needed', JSONB, server_default='[]'),
        sa.Column('evidence_files', JSONB, server_default='[]'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_incident_org_status', 'compliance_incidents', ['organization_id', 'status'])
    op.create_index('ix_incident_severity', 'compliance_incidents', ['severity'])
    op.create_index('ix_incident_category', 'compliance_incidents', ['category'])
    op.create_index('ix_incident_reported', 'compliance_incidents', ['reported_at'])
    op.create_index('ix_incident_notification', 'compliance_incidents', ['notification_required', 'notification_sent'])
    op.create_index('ix_incident_number', 'compliance_incidents', ['incident_number'])

    # 6. staff_access_logs
    op.create_table(
        'staff_access_logs',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('staff_role', sa.String(50), nullable=True),
        sa.Column('access_type', accesstype, nullable=False),
        sa.Column('data_category', datacategory, nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=False),
        sa.Column('resource_id', sa.String(100), nullable=True),
        sa.Column('resource_description', sa.String(500), nullable=True),
        sa.Column('target_patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('target_is_minor', sa.Boolean(), default=False),
        sa.Column('justification', sa.Text(), nullable=True),
        sa.Column('endpoint', sa.String(500), nullable=True),
        sa.Column('query_parameters', JSONB, nullable=True),
        sa.Column('records_accessed_count', sa.Integer(), default=1),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('session_id', sa.String(255), nullable=True),
        sa.Column('is_after_hours', sa.Boolean(), default=False),
        sa.Column('is_bulk_access', sa.Boolean(), default=False),
        sa.Column('is_flagged', sa.Boolean(), default=False),
        sa.Column('flag_reason', sa.String(500), nullable=True),
        sa.Column('accessed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('ix_staff_access_staff_time', 'staff_access_logs', ['staff_id', 'accessed_at'])
    op.create_index('ix_staff_access_org_time', 'staff_access_logs', ['organization_id', 'accessed_at'])
    op.create_index('ix_staff_access_patron', 'staff_access_logs', ['target_patron_id', 'accessed_at'])
    op.create_index('ix_staff_access_category', 'staff_access_logs', ['data_category', 'accessed_at'])
    op.create_index('ix_staff_access_flagged', 'staff_access_logs', ['is_flagged', 'accessed_at'])
    op.create_index('ix_staff_access_type', 'staff_access_logs', ['access_type', 'accessed_at'])

    # 7. compliance_reports
    op.create_table(
        'compliance_reports',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('report_type', reporttype, nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('status', reportstatus, default='generating', nullable=False),
        sa.Column('report_data', JSONB, server_default='{}'),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('recommendations', JSONB, server_default='[]'),
        sa.Column('total_requirements', sa.Integer(), default=0),
        sa.Column('compliant_count', sa.Integer(), default=0),
        sa.Column('non_compliant_count', sa.Integer(), default=0),
        sa.Column('violations_count', sa.Integer(), default=0),
        sa.Column('incidents_count', sa.Integer(), default=0),
        sa.Column('compliance_score', sa.Float(), default=0.0),
        sa.Column('generated_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('reviewed_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submitted_to', sa.String(300), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submission_reference', sa.String(200), nullable=True),
        sa.Column('report_file_path', sa.String(500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_report_org_type', 'compliance_reports', ['organization_id', 'report_type'])
    op.create_index('ix_report_period', 'compliance_reports', ['period_start', 'period_end'])
    op.create_index('ix_report_status', 'compliance_reports', ['status'])


def downgrade() -> None:
    # Drop trigger and function first
    op.execute("DROP TRIGGER IF EXISTS immutable_audit_no_update ON immutable_audit_entries")
    op.execute("DROP FUNCTION IF EXISTS prevent_audit_modification()")

    # Drop tables in reverse order (respecting foreign keys)
    op.drop_table('compliance_reports')
    op.drop_table('staff_access_logs')
    op.drop_table('compliance_incidents')
    op.drop_table('retention_policy_rules')
    op.drop_table('compliance_violations')
    op.drop_table('immutable_audit_entries')
    op.drop_table('compliance_requirements')

    # Drop enum types
    for name in ['comp_reportstatus', 'comp_reporttype', 'datacategory',
                 'accesstype', 'incidentcategory', 'incidentstatus_comp',
                 'incidentseverity_comp', 'retentionaction', 'violationstatus',
                 'violationseverity', 'verificationmethod', 'requirementstatus',
                 'regulationtype']:
        sa.Enum(name=name).drop(op.get_bind(), checkfirst=True)
