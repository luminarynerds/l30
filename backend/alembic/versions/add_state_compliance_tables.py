"""add state compliance tables

Revision ID: state001
Revises:
Create Date: 2026-02-01

Adds tables for state-specific compliance configuration:
- state_compliance_configs: Per-state compliance settings
- state_confidentiality_exceptions: Exceptions to confidentiality laws
- state_report_templates: State library reporting templates
- local_compliance_configs: County/municipal level configs
- regulation_monitors: Track regulation changes
- regulation_alerts: Alerts for regulation changes
- vpat_reports: VPAT accessibility reports
- vpat_criteria: Individual VPAT criterion evaluations
- compliance_dashboard_configs: User dashboard preferences
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'state001'
down_revision = None
branch_labels = ('state_compliance',)
depends_on = None


def upgrade() -> None:
    # Create enum for confidentiality strength
    confidentiality_strength_enum = postgresql.ENUM(
        'strict', 'standard', 'limited',
        name='confidentialitystrength',
        create_type=False
    )

    # Create the enum type
    op.execute("CREATE TYPE confidentialitystrength AS ENUM ('strict', 'standard', 'limited')")

    # Create state_compliance_configs table
    op.create_table(
        'state_compliance_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(length=2), nullable=False),
        sa.Column('state_name', sa.String(length=100), nullable=False),

        # Patron Confidentiality Laws
        sa.Column('confidentiality_statute', sa.String(length=255), nullable=True),
        sa.Column('confidentiality_strength', confidentiality_strength_enum, nullable=False, server_default='standard'),
        sa.Column('requires_court_order', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('subpoena_sufficient', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('grand_jury_subpoena_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('patron_notification_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('patron_notification_allowed', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notification_delay_days', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('circulation_records_protected', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('registration_records_protected', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('internet_usage_protected', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('program_attendance_protected', sa.Boolean(), nullable=False, server_default='false'),

        # Data Retention Periods
        sa.Column('checkout_record_retention_years', sa.Integer(), nullable=True),
        sa.Column('financial_record_retention_years', sa.Integer(), nullable=True),
        sa.Column('patron_data_retention_after_closure_days', sa.Integer(), nullable=True),
        sa.Column('system_log_retention_days', sa.Integer(), nullable=True),
        sa.Column('minimum_financial_retention_years', sa.Integer(), nullable=False, server_default='7'),

        # Law Enforcement Response Requirements
        sa.Column('le_response_deadline_days', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('le_extension_allowed', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('le_extension_max_days', sa.Integer(), nullable=True),
        sa.Column('le_legal_review_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('le_director_approval_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('le_scope_narrowing_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('le_response_template_name', sa.String(length=100), nullable=True),

        # State Library Reporting
        sa.Column('state_library_name', sa.String(length=255), nullable=True),
        sa.Column('state_library_id', sa.String(length=50), nullable=True),
        sa.Column('annual_report_due_month', sa.Integer(), nullable=True),
        sa.Column('annual_report_due_day', sa.Integer(), nullable=True),
        sa.Column('required_statistics', sa.JSON(), nullable=True),
        sa.Column('state_report_template', sa.String(length=100), nullable=True),

        # ID Verification Requirements
        sa.Column('require_photo_id_for_adult_registration', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('require_photo_id_for_minor_registration', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('require_residency_proof', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('accepted_id_types', sa.JSON(), nullable=True),
        sa.Column('residency_proof_types', sa.JSON(), nullable=True),
        sa.Column('adult_age_threshold', sa.Integer(), nullable=False, server_default='18'),
        sa.Column('teen_age_threshold', sa.Integer(), nullable=False, server_default='13'),
        sa.Column('default_card_validity_years', sa.Integer(), nullable=False, server_default='3'),

        # Accessibility Requirements
        sa.Column('additional_accessibility_statute', sa.String(length=255), nullable=True),
        sa.Column('accessibility_notes', sa.Text(), nullable=True),

        # Metadata
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('last_reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes
    op.create_index('ix_state_compliance_configs_state_code', 'state_compliance_configs', ['state_code'], unique=True)

    # Create state_confidentiality_exceptions table
    op.create_table(
        'state_confidentiality_exceptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(length=2), nullable=False),
        sa.Column('exception_name', sa.String(length=200), nullable=False),
        sa.Column('exception_description', sa.Text(), nullable=True),
        sa.Column('applies_to_agency_type', sa.String(length=100), nullable=True),
        sa.Column('applies_to_record_type', sa.String(length=100), nullable=True),
        sa.Column('requires_emergency', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('requires_minor_involved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('statute_reference', sa.String(length=255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_state_confidentiality_exceptions_state_code', 'state_confidentiality_exceptions', ['state_code'])

    # Create state_report_templates table
    op.create_table(
        'state_report_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(length=2), nullable=False),
        sa.Column('template_name', sa.String(length=100), nullable=False),
        sa.Column('template_description', sa.Text(), nullable=True),
        sa.Column('field_mappings', sa.JSON(), nullable=False),
        sa.Column('required_fields', sa.JSON(), nullable=True),
        sa.Column('calculated_fields', sa.JSON(), nullable=True),
        sa.Column('output_format', sa.String(length=20), nullable=False, server_default='xlsx'),
        sa.Column('submission_portal_url', sa.String(length=500), nullable=True),
        sa.Column('submission_instructions', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('version', sa.String(length=20), nullable=True),
        sa.Column('valid_from', sa.Date(), nullable=True),
        sa.Column('valid_until', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_state_report_templates_state_code', 'state_report_templates', ['state_code'])
    op.create_index('ix_state_report_templates_template_name', 'state_report_templates', ['template_name'], unique=True)

    # Insert default state configurations
    op.execute("""
        INSERT INTO state_compliance_configs (
            state_code, state_name, confidentiality_statute, confidentiality_strength,
            requires_court_order, patron_notification_required,
            require_photo_id_for_adult_registration, state_library_name,
            annual_report_due_month, annual_report_due_day, additional_accessibility_statute
        ) VALUES
        ('CA', 'California', 'Cal. Gov. Code § 6267', 'strict', true, true, true,
         'California State Library', 10, 15, 'Unruh Civil Rights Act'),
        ('TX', 'Texas', 'Tex. Gov. Code § 552.124', 'standard', true, true, false,
         'Texas State Library and Archives Commission', 9, 30, NULL),
        ('NY', 'New York', 'CPLR § 4509', 'strict', true, true, false,
         'New York State Library', 12, 31, NULL),
        ('FL', 'Florida', 'Fla. Stat. § 257.261', 'standard', true, true, false,
         'Florida Department of State, Division of Library and Information Services', 11, 1, NULL),
        ('IL', 'Illinois', '75 ILCS 70/1', 'strict', true, true, false,
         'Illinois State Library', 3, 1, 'Illinois Human Rights Act')
    """)

    # Create additional enum types
    op.execute("CREATE TYPE regulationmonitoringsource AS ENUM ('state_library', 'state_legislature', 'federal', 'ala', 'local_government', 'court_decision', 'manual')")
    op.execute("CREATE TYPE regulationchangestatus AS ENUM ('proposed', 'pending', 'enacted', 'effective', 'repealed', 'under_review')")
    op.execute("CREATE TYPE vpatconformancelevel AS ENUM ('supports', 'partially_supports', 'does_not_support', 'not_applicable', 'not_evaluated')")

    # Create local_compliance_configs table
    op.create_table(
        'local_compliance_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(length=2), nullable=False),
        sa.Column('jurisdiction_type', sa.String(length=20), nullable=False),
        sa.Column('jurisdiction_name', sa.String(length=200), nullable=False),
        sa.Column('jurisdiction_code', sa.String(length=50), nullable=True),

        # Local ordinances
        sa.Column('local_privacy_ordinance', sa.String(length=255), nullable=True),
        sa.Column('local_privacy_ordinance_url', sa.String(length=500), nullable=True),
        sa.Column('privacy_stricter_than_state', sa.Boolean(), nullable=False, server_default='false'),

        # Retention overrides
        sa.Column('local_retention_override', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('checkout_record_retention_years', sa.Integer(), nullable=True),
        sa.Column('financial_record_retention_years', sa.Integer(), nullable=True),

        # ID requirements
        sa.Column('require_local_residency', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('local_residency_proof_types', sa.JSON(), nullable=True),
        sa.Column('non_resident_fee', sa.String(length=20), nullable=True),
        sa.Column('non_resident_allowed', sa.Boolean(), nullable=False, server_default='true'),

        # Accessibility
        sa.Column('local_accessibility_ordinance', sa.String(length=255), nullable=True),
        sa.Column('accessibility_contact_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('accessibility_contact_email', sa.String(length=255), nullable=True),
        sa.Column('accessibility_contact_phone', sa.String(length=20), nullable=True),

        # Reporting
        sa.Column('local_library_system', sa.String(length=255), nullable=True),
        sa.Column('local_system_id', sa.String(length=50), nullable=True),
        sa.Column('local_reports_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('local_report_types', sa.JSON(), nullable=True),
        sa.Column('local_report_due_dates', sa.JSON(), nullable=True),

        # Special programs
        sa.Column('sanctuary_city_policies', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('local_children_programs', sa.JSON(), nullable=True),
        sa.Column('local_senior_programs', sa.JSON(), nullable=True),
        sa.Column('local_ada_accommodations', sa.JSON(), nullable=True),

        # Metadata
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('effective_date', sa.Date(), nullable=True),
        sa.Column('last_reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_local_compliance_configs_state_code', 'local_compliance_configs', ['state_code'])
    op.create_index('ix_local_compliance_configs_jurisdiction_code', 'local_compliance_configs', ['jurisdiction_code'])

    # Create regulation_monitors table
    regulationmonitoringsource_enum = postgresql.ENUM(
        'state_library', 'state_legislature', 'federal', 'ala', 'local_government', 'court_decision', 'manual',
        name='regulationmonitoringsource', create_type=False
    )
    regulationchangestatus_enum = postgresql.ENUM(
        'proposed', 'pending', 'enacted', 'effective', 'repealed', 'under_review',
        name='regulationchangestatus', create_type=False
    )

    op.create_table(
        'regulation_monitors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('regulation_name', sa.String(length=500), nullable=False),
        sa.Column('regulation_number', sa.String(length=100), nullable=True),
        sa.Column('jurisdiction_type', sa.String(length=20), nullable=False),
        sa.Column('jurisdiction_code', sa.String(length=50), nullable=True),

        sa.Column('source', regulationmonitoringsource_enum, nullable=False),
        sa.Column('source_url', sa.String(length=500), nullable=True),
        sa.Column('source_feed_url', sa.String(length=500), nullable=True),

        sa.Column('status', regulationchangestatus_enum, nullable=False, server_default='proposed'),
        sa.Column('proposed_date', sa.Date(), nullable=True),
        sa.Column('enacted_date', sa.Date(), nullable=True),
        sa.Column('effective_date', sa.Date(), nullable=True),

        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('full_text_url', sa.String(length=500), nullable=True),
        sa.Column('impact_assessment', sa.Text(), nullable=True),

        sa.Column('affects_patron_privacy', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affects_data_retention', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affects_law_enforcement', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affects_accessibility', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affects_reporting', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affects_registration', sa.Boolean(), nullable=False, server_default='false'),

        sa.Column('priority', sa.String(length=20), nullable=False, server_default='medium'),
        sa.Column('requires_action', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('action_deadline', sa.Date(), nullable=True),
        sa.Column('action_notes', sa.Text(), nullable=True),

        sa.Column('reviewed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('review_notes', sa.Text(), nullable=True),

        sa.Column('config_changes_required', sa.JSON(), nullable=True),

        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    # Create regulation_alerts table
    op.create_table(
        'regulation_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('regulation_monitor_id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('priority', sa.String(length=20), nullable=False, server_default='medium'),

        sa.Column('assigned_to_id', sa.Integer(), nullable=True),
        sa.Column('assigned_at', sa.DateTime(timezone=True), nullable=True),

        sa.Column('is_resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),

        sa.Column('notification_sent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notification_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_recipients', sa.JSON(), nullable=True),

        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_regulation_alerts_regulation_monitor_id', 'regulation_alerts', ['regulation_monitor_id'])

    # Create vpat_reports table
    vpatconformancelevel_enum = postgresql.ENUM(
        'supports', 'partially_supports', 'does_not_support', 'not_applicable', 'not_evaluated',
        name='vpatconformancelevel', create_type=False
    )

    op.create_table(
        'vpat_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('report_name', sa.String(length=255), nullable=False),
        sa.Column('report_version', sa.String(length=20), nullable=False),
        sa.Column('vpat_version', sa.String(length=20), nullable=False, server_default='2.4'),

        sa.Column('product_name', sa.String(length=255), nullable=False, server_default='LSC Library System'),
        sa.Column('product_version', sa.String(length=50), nullable=True),
        sa.Column('product_description', sa.Text(), nullable=True),

        sa.Column('evaluation_date', sa.Date(), nullable=False),
        sa.Column('evaluator_name', sa.String(length=200), nullable=True),
        sa.Column('evaluator_organization', sa.String(length=200), nullable=True),
        sa.Column('evaluation_methods', sa.JSON(), nullable=True),

        sa.Column('vendor_contact_name', sa.String(length=200), nullable=True),
        sa.Column('vendor_contact_email', sa.String(length=255), nullable=True),
        sa.Column('vendor_contact_phone', sa.String(length=20), nullable=True),

        sa.Column('wcag_version', sa.String(length=10), nullable=False, server_default='2.1'),
        sa.Column('wcag_level', sa.String(length=5), nullable=False, server_default='AA'),
        sa.Column('section_508_applicable', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('en_301_549_applicable', sa.Boolean(), nullable=False, server_default='false'),

        sa.Column('overall_conformance', vpatconformancelevel_enum, nullable=False, server_default='partially_supports'),

        sa.Column('general_notes', sa.Text(), nullable=True),
        sa.Column('legal_disclaimer', sa.Text(), nullable=True),

        sa.Column('is_current', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('superseded_by_id', sa.Integer(), nullable=True),

        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    # Create vpat_criteria table
    op.create_table(
        'vpat_criteria',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('vpat_report_id', sa.Integer(), nullable=False),
        sa.Column('standard', sa.String(length=50), nullable=False),
        sa.Column('criterion_id', sa.String(length=20), nullable=False),
        sa.Column('criterion_name', sa.String(length=500), nullable=False),
        sa.Column('level', sa.String(length=5), nullable=True),

        sa.Column('conformance_level', vpatconformancelevel_enum, nullable=False),
        sa.Column('remarks', sa.Text(), nullable=True),
        sa.Column('test_results', sa.JSON(), nullable=True),
        sa.Column('screenshots', sa.JSON(), nullable=True),

        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_vpat_criteria_vpat_report_id', 'vpat_criteria', ['vpat_report_id'])

    # Create compliance_dashboard_configs table
    op.create_table(
        'compliance_dashboard_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('enabled_widgets', sa.JSON(), nullable=False),

        sa.Column('email_alerts_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('alert_frequency', sa.String(length=20), nullable=False, server_default='daily'),
        sa.Column('alert_priorities', sa.JSON(), nullable=True),

        sa.Column('default_state_filter', sa.String(length=2), nullable=True),
        sa.Column('default_date_range_days', sa.Integer(), nullable=False, server_default='90'),

        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_compliance_dashboard_configs_user_id', 'compliance_dashboard_configs', ['user_id'], unique=True)


def downgrade() -> None:
    op.drop_table('compliance_dashboard_configs')
    op.drop_table('vpat_criteria')
    op.drop_table('vpat_reports')
    op.drop_table('regulation_alerts')
    op.drop_table('regulation_monitors')
    op.drop_table('local_compliance_configs')
    op.drop_table('state_report_templates')
    op.drop_table('state_confidentiality_exceptions')
    op.drop_table('state_compliance_configs')
    op.execute('DROP TYPE vpatconformancelevel')
    op.execute('DROP TYPE regulationchangestatus')
    op.execute('DROP TYPE regulationmonitoringsource')
    op.execute('DROP TYPE confidentialitystrength')
