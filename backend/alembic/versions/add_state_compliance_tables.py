"""add state compliance tables

Revision ID: state001
Revises:
Create Date: 2026-02-01

Adds tables for state-specific compliance configuration:
- state_compliance_configs: Per-state compliance settings
- state_confidentiality_exceptions: Exceptions to confidentiality laws
- state_report_templates: State library reporting templates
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


def downgrade() -> None:
    op.drop_table('state_report_templates')
    op.drop_table('state_confidentiality_exceptions')
    op.drop_table('state_compliance_configs')
    op.execute('DROP TYPE confidentialitystrength')
