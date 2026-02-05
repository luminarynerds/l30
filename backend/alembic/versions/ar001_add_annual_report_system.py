"""Add state annual report system tables

This migration adds support for automated state annual reporting with
pre-populated statistical fields and year-over-year comparisons:
1. annual_reports table - Complete annual report with all statistical data
2. annual_report_validation_rules table - State-specific validation rules
3. annual_report_history table - Audit trail of report modifications

Revision ID: ar001
Revises: wrm001_add_walkin_room_management
Create Date: 2026-02-05 17:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'ar001'
down_revision: Union[str, None] = 'wrm001_add_walkin_room_management'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create annual_reports table
    op.create_table(
        'annual_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('fiscal_year', sa.Integer(), nullable=False, index=True),
        sa.Column('state_code', sa.String(2), nullable=False),
        sa.Column('library_id', sa.String(50), nullable=True),
        sa.Column('library_name', sa.String(255), nullable=False),
        sa.Column('library_type', sa.String(50), nullable=True),
        # Status
        sa.Column('status', sa.String(50), nullable=False, index=True, server_default='draft'),
        sa.Column('is_validated', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('validation_errors', sa.JSON(), nullable=True),
        sa.Column('validated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('validated_by_id', sa.Integer(), nullable=True),
        # Submission
        sa.Column('submitted_to_state_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('state_submission_reference', sa.String(100), nullable=True),
        sa.Column('submission_status', sa.String(50), nullable=True),
        sa.Column('submission_feedback', sa.Text(), nullable=True),
        # Circulation
        sa.Column('total_checkouts', sa.Integer(), nullable=True),
        sa.Column('total_renewals', sa.Integer(), nullable=True),
        sa.Column('total_returns', sa.Integer(), nullable=True),
        sa.Column('checkouts_by_item_type', sa.JSON(), nullable=True),
        sa.Column('total_holds_placed', sa.Integer(), nullable=True),
        sa.Column('total_holds_filled', sa.Integer(), nullable=True),
        sa.Column('avg_hold_wait_days', sa.Numeric(8, 2), nullable=True),
        sa.Column('items_loaned_to_other_libraries', sa.Integer(), nullable=True),
        sa.Column('items_borrowed_from_other_libraries', sa.Integer(), nullable=True),
        sa.Column('in_house_use_count', sa.Integer(), nullable=True),
        sa.Column('collection_turnover_rate', sa.Numeric(8, 4), nullable=True),
        # Patron
        sa.Column('total_registered_patrons', sa.Integer(), nullable=True),
        sa.Column('active_patrons', sa.Integer(), nullable=True),
        sa.Column('new_patrons_registered', sa.Integer(), nullable=True),
        sa.Column('patrons_renewed_library_cards', sa.Integer(), nullable=True),
        sa.Column('patrons_by_age_group', sa.JSON(), nullable=True),
        sa.Column('resident_patrons', sa.Integer(), nullable=True),
        sa.Column('non_resident_patrons', sa.Integer(), nullable=True),
        sa.Column('patrons_by_type', sa.JSON(), nullable=True),
        # Collection
        sa.Column('total_items_owned', sa.Integer(), nullable=True),
        sa.Column('total_titles_owned', sa.Integer(), nullable=True),
        sa.Column('items_by_format', sa.JSON(), nullable=True),
        sa.Column('items_added_during_year', sa.Integer(), nullable=True),
        sa.Column('items_withdrawn_during_year', sa.Integer(), nullable=True),
        sa.Column('items_withdrawn_by_reason', sa.JSON(), nullable=True),
        sa.Column('electronic_titles', sa.Integer(), nullable=True),
        sa.Column('electronic_databases', sa.Integer(), nullable=True),
        sa.Column('electronic_resources_cost', sa.Numeric(15, 2), nullable=True),
        sa.Column('total_collection_value', sa.Numeric(15, 2), nullable=True),
        # Program
        sa.Column('total_programs_offered', sa.Integer(), nullable=True),
        sa.Column('total_program_attendance', sa.Integer(), nullable=True),
        sa.Column('avg_attendance_per_program', sa.Numeric(8, 2), nullable=True),
        sa.Column('programs_by_audience', sa.JSON(), nullable=True),
        sa.Column('program_attendance_by_audience', sa.JSON(), nullable=True),
        sa.Column('childrens_programs_count', sa.Integer(), nullable=True),
        sa.Column('childrens_program_attendance', sa.Integer(), nullable=True),
        sa.Column('young_adult_programs_count', sa.Integer(), nullable=True),
        sa.Column('young_adult_program_attendance', sa.Integer(), nullable=True),
        sa.Column('adult_programs_count', sa.Integer(), nullable=True),
        sa.Column('adult_program_attendance', sa.Integer(), nullable=True),
        sa.Column('outreach_programs_count', sa.Integer(), nullable=True),
        sa.Column('outreach_program_attendance', sa.Integer(), nullable=True),
        sa.Column('virtual_programs_count', sa.Integer(), nullable=True),
        sa.Column('virtual_program_attendance', sa.Integer(), nullable=True),
        sa.Column('reading_program_participants', sa.Integer(), nullable=True),
        sa.Column('reading_program_completions', sa.Integer(), nullable=True),
        # Facility
        sa.Column('total_hours_open_per_week', sa.Integer(), nullable=True),
        sa.Column('total_hours_open_per_year', sa.Integer(), nullable=True),
        sa.Column('days_open_per_week', sa.Integer(), nullable=True),
        sa.Column('building_square_footage', sa.Integer(), nullable=True),
        sa.Column('number_of_locations', sa.Integer(), nullable=True),
        sa.Column('has_bookmobile', sa.Boolean(), nullable=True),
        sa.Column('bookmobile_hours_per_week', sa.Integer(), nullable=True),
        sa.Column('facility_amenities', sa.JSON(), nullable=True),
        # Visitor
        sa.Column('total_library_visits', sa.Integer(), nullable=True),
        sa.Column('avg_daily_visits', sa.Numeric(10, 2), nullable=True),
        sa.Column('visits_per_capita', sa.Numeric(10, 4), nullable=True),
        sa.Column('reference_questions_answered', sa.Integer(), nullable=True),
        sa.Column('avg_reference_duration_minutes', sa.Numeric(8, 2), nullable=True),
        # Technology
        sa.Column('public_computer_stations', sa.Integer(), nullable=True),
        sa.Column('public_computer_sessions_per_year', sa.Integer(), nullable=True),
        sa.Column('wifi_enabled', sa.Boolean(), nullable=True),
        sa.Column('wifi_sessions', sa.Integer(), nullable=True),
        sa.Column('technology_equipment', sa.JSON(), nullable=True),
        # Financial
        sa.Column('total_operating_revenue', sa.Numeric(15, 2), nullable=True),
        sa.Column('total_operating_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('revenue_by_source', sa.JSON(), nullable=True),
        sa.Column('expenditure_by_category', sa.JSON(), nullable=True),
        sa.Column('personnel_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('collection_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('technology_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('facility_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('other_expenditure', sa.Numeric(15, 2), nullable=True),
        sa.Column('expenditure_per_capita', sa.Numeric(10, 2), nullable=True),
        sa.Column('revenue_per_capita', sa.Numeric(10, 2), nullable=True),
        # Staff
        sa.Column('total_staff_fte', sa.Numeric(8, 2), nullable=True),
        sa.Column('librarian_fte', sa.Numeric(8, 2), nullable=True),
        sa.Column('library_technician_fte', sa.Numeric(8, 2), nullable=True),
        sa.Column('other_staff_fte', sa.Numeric(8, 2), nullable=True),
        sa.Column('volunteer_hours', sa.Integer(), nullable=True),
        sa.Column('staff_by_role', sa.JSON(), nullable=True),
        # Service population
        sa.Column('legal_service_area_population', sa.Integer(), nullable=True),
        sa.Column('unduplicated_service_population', sa.Integer(), nullable=True),
        # Prior year data
        sa.Column('prior_year_total_checkouts', sa.Integer(), nullable=True),
        sa.Column('prior_year_total_patrons', sa.Integer(), nullable=True),
        sa.Column('prior_year_total_visits', sa.Integer(), nullable=True),
        sa.Column('prior_year_total_programs', sa.Integer(), nullable=True),
        sa.Column('prior_year_total_expenditure', sa.Numeric(15, 2), nullable=True),
        # Growth metrics
        sa.Column('checkout_growth_percent', sa.Numeric(8, 2), nullable=True),
        sa.Column('patron_growth_percent', sa.Numeric(8, 2), nullable=True),
        sa.Column('visit_growth_percent', sa.Numeric(8, 2), nullable=True),
        sa.Column('program_growth_percent', sa.Numeric(8, 2), nullable=True),
        # Additional
        sa.Column('additional_metrics', sa.JSON(), nullable=True),
        sa.Column('state_specific_fields', sa.JSON(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('highlights', sa.Text(), nullable=True),
        sa.Column('data_sources', sa.JSON(), nullable=True),
        sa.Column('calculation_notes', sa.Text(), nullable=True),
        # Export
        sa.Column('pdf_file_path', sa.String(500), nullable=True),
        sa.Column('excel_file_path', sa.String(500), nullable=True),
        sa.Column('xml_file_path', sa.String(500), nullable=True),
        # Audit
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('last_modified_by_id', sa.Integer(), nullable=True),
        sa.Column('last_modified_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        # Foreign keys
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['last_modified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['validated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )

    # Create indexes
    op.create_index('ix_annual_reports_fiscal_year_state', 'annual_reports', ['fiscal_year', 'state_code'])
    op.create_index('ix_annual_reports_status', 'annual_reports', ['status'])
    op.create_index('ix_annual_reports_created_at', 'annual_reports', ['created_at'])

    # Create annual_report_validation_rules table
    op.create_table(
        'annual_report_validation_rules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(2), nullable=True),
        sa.Column('field_name', sa.String(100), nullable=False),
        sa.Column('rule_type', sa.String(50), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('rule_value', sa.String(500), nullable=True),
        sa.Column('error_message', sa.String(500), nullable=False),
        sa.Column('depends_on_field', sa.String(100), nullable=True),
        sa.Column('depends_on_operator', sa.String(20), nullable=True),
        sa.Column('depends_on_value', sa.String(200), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )

    # Create annual_report_history table
    op.create_table(
        'annual_report_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('annual_report_id', sa.Integer(), nullable=False, index=True),
        sa.Column('field_name', sa.String(100), nullable=False),
        sa.Column('old_value', sa.String(1000), nullable=True),
        sa.Column('new_value', sa.String(1000), nullable=True),
        sa.Column('change_reason', sa.Text(), nullable=True),
        sa.Column('changed_by_id', sa.Integer(), nullable=True),
        sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['annual_report_id'], ['annual_reports.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )

    # Create indexes
    op.create_index('ix_annual_report_history_report_id', 'annual_report_history', ['annual_report_id'])
    op.create_index('ix_annual_report_history_changed_at', 'annual_report_history', ['changed_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_annual_report_history_changed_at', table_name='annual_report_history')
    op.drop_index('ix_annual_report_history_report_id', table_name='annual_report_history')
    op.drop_index('ix_annual_reports_created_at', table_name='annual_reports')
    op.drop_index('ix_annual_reports_status', table_name='annual_reports')
    op.drop_index('ix_annual_reports_fiscal_year_state', table_name='annual_reports')

    # Drop tables
    op.drop_table('annual_report_history')
    op.drop_table('annual_report_validation_rules')
    op.drop_table('annual_reports')
