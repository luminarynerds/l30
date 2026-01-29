"""Add comprehensive usage statistics tables for IMLS/PLA reporting.

Revision ID: add_usage_statistics
Revises: add_lost_damaged_workflows
Create Date: 2026-01-29

This migration creates tables for:
- Circulation statistics (checkouts, renewals, holds by item type, branch, time period)
- Collection statistics (items owned, added, withdrawn by category)
- Patron statistics (registered users, active users, new registrations)
- Program statistics (events held, total attendance, attendance per event)
- Computer usage (sessions, hours, unique users)
- Reference questions (count, type, method)
- Visit statistics (door count integration or manual entry)
- Peer comparison data (import from similar libraries)
- Statistical reports (generated reports tracking)
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_usage_statistics'
down_revision = 'add_lost_damaged_workflows'
branch_labels = None
depends_on = None


def upgrade():
    # Create circulation_statistics table - aggregated circulation data
    op.create_table(
        'circulation_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),  # daily, weekly, monthly, yearly
        sa.Column('branch_location', sa.String(length=100), nullable=True),  # NULL = all branches

        # Item type breakdowns (stored as JSONB for flexibility)
        sa.Column('checkouts_by_item_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('renewals_by_item_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('holds_placed_by_item_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('holds_filled_by_item_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Totals
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_renewals', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_holds_placed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_holds_filled', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_returns', sa.Integer(), nullable=False, server_default='0'),

        # ILL (Interlibrary Loan)
        sa.Column('items_loaned_to_other_libraries', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('items_borrowed_from_other_libraries', sa.Integer(), nullable=False, server_default='0'),

        # In-house usage (materials used but not checked out)
        sa.Column('in_house_use_count', sa.Integer(), nullable=False, server_default='0'),

        # Turnover rate
        sa.Column('collection_turnover_rate', sa.Numeric(precision=8, scale=4), nullable=True),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_circulation_statistics_id', 'circulation_statistics', ['id'], unique=False)
    op.create_index('ix_circulation_statistics_period', 'circulation_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_circulation_statistics_period_type', 'circulation_statistics', ['period_type'], unique=False)
    op.create_index('ix_circulation_statistics_branch', 'circulation_statistics', ['branch_location'], unique=False)
    op.create_index('ix_circulation_statistics_period_branch', 'circulation_statistics', ['period_type', 'branch_location', 'period_start'], unique=False)

    # Create collection_statistics table
    op.create_table(
        'collection_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('snapshot_date', sa.Date(), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Holdings by format/category (JSONB for flexibility)
        sa.Column('items_owned_by_format', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('items_owned_by_collection', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('items_owned_by_subject', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Changes during period
        sa.Column('items_added_by_format', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('items_withdrawn_by_format', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('items_withdrawn_by_reason', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Totals
        sa.Column('total_items_owned', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_titles_owned', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_items_added', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_items_withdrawn', sa.Integer(), nullable=False, server_default='0'),

        # E-resources (if applicable)
        sa.Column('electronic_titles', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('electronic_databases', sa.Integer(), nullable=False, server_default='0'),

        # Physical formats
        sa.Column('print_materials', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('audio_materials', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('video_materials', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('other_materials', sa.Integer(), nullable=False, server_default='0'),

        # Serial subscriptions
        sa.Column('current_serial_subscriptions', sa.Integer(), nullable=False, server_default='0'),

        # Collection value
        sa.Column('total_collection_value', sa.Numeric(precision=15, scale=2), nullable=True),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_collection_statistics_id', 'collection_statistics', ['id'], unique=False)
    op.create_index('ix_collection_statistics_date', 'collection_statistics', ['snapshot_date'], unique=False)
    op.create_index('ix_collection_statistics_branch', 'collection_statistics', ['branch_location'], unique=False)
    op.create_index('ix_collection_statistics_date_branch', 'collection_statistics', ['snapshot_date', 'branch_location'], unique=False)

    # Create patron_statistics table
    op.create_table(
        'patron_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Patron counts
        sa.Column('total_registered_patrons', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('new_registrations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('expired_cards', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('renewed_cards', sa.Integer(), nullable=False, server_default='0'),

        # Active patrons (those with activity in period)
        sa.Column('active_borrowers', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('active_patrons_any_service', sa.Integer(), nullable=False, server_default='0'),

        # Demographics (JSONB for flexibility)
        sa.Column('patrons_by_age_group', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('patrons_by_patron_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('patrons_by_zip_code', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Engagement metrics
        sa.Column('avg_checkouts_per_active_patron', sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column('avg_visits_per_active_patron', sa.Numeric(precision=8, scale=2), nullable=True),

        # Resident vs non-resident
        sa.Column('resident_patrons', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('non_resident_patrons', sa.Integer(), nullable=False, server_default='0'),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_patron_statistics_id', 'patron_statistics', ['id'], unique=False)
    op.create_index('ix_patron_statistics_period', 'patron_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_patron_statistics_period_type', 'patron_statistics', ['period_type'], unique=False)
    op.create_index('ix_patron_statistics_branch', 'patron_statistics', ['branch_location'], unique=False)

    # Create program_statistics table
    op.create_table(
        'program_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Event counts by category (JSONB for flexibility)
        sa.Column('events_by_category', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('events_by_age_group', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('attendance_by_category', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('attendance_by_age_group', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Totals
        sa.Column('total_programs_offered', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_program_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('avg_attendance_per_program', sa.Numeric(precision=8, scale=2), nullable=True),

        # Children's programs (required by IMLS)
        sa.Column('childrens_programs_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('childrens_program_attendance', sa.Integer(), nullable=False, server_default='0'),

        # Young adult programs
        sa.Column('young_adult_programs_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('young_adult_program_attendance', sa.Integer(), nullable=False, server_default='0'),

        # Adult programs
        sa.Column('adult_programs_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('adult_program_attendance', sa.Integer(), nullable=False, server_default='0'),

        # Other program types
        sa.Column('outreach_programs_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('outreach_program_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('virtual_programs_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('virtual_program_attendance', sa.Integer(), nullable=False, server_default='0'),

        # Reading programs (summer reading, etc.)
        sa.Column('reading_program_participants', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reading_program_completions', sa.Integer(), nullable=False, server_default='0'),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_program_statistics_id', 'program_statistics', ['id'], unique=False)
    op.create_index('ix_program_statistics_period', 'program_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_program_statistics_period_type', 'program_statistics', ['period_type'], unique=False)
    op.create_index('ix_program_statistics_branch', 'program_statistics', ['branch_location'], unique=False)

    # Create computer_usage_statistics table
    op.create_table(
        'computer_usage_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Session counts
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_users', sa.Integer(), nullable=False, server_default='0'),

        # Usage time
        sa.Column('total_hours_used', sa.Numeric(precision=10, scale=2), nullable=False, server_default='0'),
        sa.Column('avg_session_length_minutes', sa.Numeric(precision=8, scale=2), nullable=True),

        # Breakdowns (JSONB for flexibility)
        sa.Column('sessions_by_hour_of_day', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('sessions_by_day_of_week', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('sessions_by_workstation', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Wireless network (if tracked)
        sa.Column('wifi_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('wifi_unique_devices', sa.Integer(), nullable=False, server_default='0'),

        # Printing/copying (if integrated)
        sa.Column('print_jobs', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('pages_printed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('copy_jobs', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('pages_copied', sa.Integer(), nullable=False, server_default='0'),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_computer_usage_statistics_id', 'computer_usage_statistics', ['id'], unique=False)
    op.create_index('ix_computer_usage_statistics_period', 'computer_usage_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_computer_usage_statistics_period_type', 'computer_usage_statistics', ['period_type'], unique=False)
    op.create_index('ix_computer_usage_statistics_branch', 'computer_usage_statistics', ['branch_location'], unique=False)

    # Create reference_questions table for tracking individual questions
    op.create_table(
        'reference_questions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('asked_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Question type (based on READ scale)
        sa.Column('question_type', sa.String(length=50), nullable=False),  # directional, ready_reference, research, readers_advisory, technical

        # Method of contact
        sa.Column('contact_method', sa.String(length=50), nullable=False),  # in_person, phone, email, chat, text, social_media

        # Duration (optional)
        sa.Column('duration_minutes', sa.Integer(), nullable=True),

        # Patron type (optional, anonymous)
        sa.Column('patron_type', sa.String(length=50), nullable=True),  # adult, young_adult, child, unknown

        # Subject area (optional)
        sa.Column('subject_area', sa.String(length=100), nullable=True),

        # Referral
        sa.Column('was_referred', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('referred_to', sa.String(length=100), nullable=True),

        # Staff member who answered (optional tracking)
        sa.Column('answered_by_id', sa.Integer(), nullable=True),

        # Notes (no PII)
        sa.Column('notes', sa.Text(), nullable=True),

        # Metadata
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['answered_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_reference_questions_id', 'reference_questions', ['id'], unique=False)
    op.create_index('ix_reference_questions_asked_at', 'reference_questions', ['asked_at'], unique=False)
    op.create_index('ix_reference_questions_branch', 'reference_questions', ['branch_location'], unique=False)
    op.create_index('ix_reference_questions_type_method', 'reference_questions', ['question_type', 'contact_method'], unique=False)
    op.create_index('ix_reference_questions_date_branch', 'reference_questions', ['asked_at', 'branch_location'], unique=False)

    # Create reference_statistics table for aggregated stats
    op.create_table(
        'reference_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Total questions
        sa.Column('total_questions', sa.Integer(), nullable=False, server_default='0'),

        # By type (JSONB)
        sa.Column('questions_by_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('questions_by_method', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('questions_by_patron_type', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('questions_by_subject', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Averages
        sa.Column('avg_duration_minutes', sa.Numeric(precision=8, scale=2), nullable=True),

        # Referral statistics
        sa.Column('total_referrals', sa.Integer(), nullable=False, server_default='0'),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_reference_statistics_id', 'reference_statistics', ['id'], unique=False)
    op.create_index('ix_reference_statistics_period', 'reference_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_reference_statistics_period_type', 'reference_statistics', ['period_type'], unique=False)
    op.create_index('ix_reference_statistics_branch', 'reference_statistics', ['branch_location'], unique=False)

    # Create visit_counts table for tracking daily visits
    op.create_table(
        'visit_counts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('count_date', sa.Date(), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Door counts
        sa.Column('door_count', sa.Integer(), nullable=False, server_default='0'),

        # Source of count
        sa.Column('count_source', sa.String(length=50), nullable=False),  # door_counter, manual, estimated

        # Hourly breakdown (if available)
        sa.Column('counts_by_hour', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Adjustments
        sa.Column('adjustment_factor', sa.Numeric(precision=5, scale=3), nullable=True),  # e.g., 0.5 for double-counting doors
        sa.Column('adjusted_count', sa.Integer(), nullable=True),

        # Weather/notes (can affect visits)
        sa.Column('weather_notes', sa.String(length=100), nullable=True),
        sa.Column('special_circumstances', sa.Text(), nullable=True),  # e.g., "Library closed early due to weather"

        # Who recorded it
        sa.Column('recorded_by_id', sa.Integer(), nullable=True),

        # Metadata
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['recorded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_visit_counts_id', 'visit_counts', ['id'], unique=False)
    op.create_index('ix_visit_counts_date', 'visit_counts', ['count_date'], unique=False)
    op.create_index('ix_visit_counts_branch', 'visit_counts', ['branch_location'], unique=False)
    op.create_index('ix_visit_counts_date_branch', 'visit_counts', ['count_date', 'branch_location'], unique=True)

    # Create visit_statistics table for aggregated stats
    op.create_table(
        'visit_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),

        # Totals
        sa.Column('total_visits', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('avg_daily_visits', sa.Numeric(precision=10, scale=2), nullable=True),

        # Peak times
        sa.Column('peak_hour', sa.Integer(), nullable=True),  # 0-23
        sa.Column('peak_day_of_week', sa.Integer(), nullable=True),  # 0-6 (Mon-Sun)

        # Visits by day of week (JSONB)
        sa.Column('visits_by_day_of_week', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('visits_by_hour', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Per capita (requires population data)
        sa.Column('visits_per_capita', sa.Numeric(precision=8, scale=4), nullable=True),
        sa.Column('population_served', sa.Integer(), nullable=True),

        # Metadata
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_visit_statistics_id', 'visit_statistics', ['id'], unique=False)
    op.create_index('ix_visit_statistics_period', 'visit_statistics', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_visit_statistics_period_type', 'visit_statistics', ['period_type'], unique=False)
    op.create_index('ix_visit_statistics_branch', 'visit_statistics', ['branch_location'], unique=False)

    # Create peer_comparison_libraries table
    op.create_table(
        'peer_comparison_libraries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_name', sa.String(length=200), nullable=False),
        sa.Column('library_id', sa.String(length=50), nullable=True),  # FSCS ID or other identifier
        sa.Column('state', sa.String(length=2), nullable=True),
        sa.Column('city', sa.String(length=100), nullable=True),

        # Comparison criteria
        sa.Column('population_served', sa.Integer(), nullable=True),
        sa.Column('total_operating_expenditure', sa.Numeric(precision=15, scale=2), nullable=True),
        sa.Column('total_staff_fte', sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column('collection_size', sa.Integer(), nullable=True),
        sa.Column('service_area_sq_miles', sa.Numeric(precision=10, scale=2), nullable=True),

        # Is this our library?
        sa.Column('is_our_library', sa.Boolean(), nullable=False, server_default='false'),

        # Active for comparison
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),

        # Metadata
        sa.Column('added_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_peer_comparison_libraries_id', 'peer_comparison_libraries', ['id'], unique=False)
    op.create_index('ix_peer_comparison_libraries_name', 'peer_comparison_libraries', ['library_name'], unique=False)
    op.create_index('ix_peer_comparison_libraries_state', 'peer_comparison_libraries', ['state'], unique=False)
    op.create_index('ix_peer_comparison_libraries_active', 'peer_comparison_libraries', ['is_active'], unique=False)

    # Create peer_comparison_data table
    op.create_table(
        'peer_comparison_data',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('peer_library_id', sa.Integer(), nullable=False),
        sa.Column('data_year', sa.Integer(), nullable=False),
        sa.Column('data_source', sa.String(length=50), nullable=True),  # IMLS, state library, manual

        # Core IMLS/PLA metrics
        sa.Column('total_circulation', sa.Integer(), nullable=True),
        sa.Column('total_visits', sa.Integer(), nullable=True),
        sa.Column('registered_borrowers', sa.Integer(), nullable=True),
        sa.Column('total_programs', sa.Integer(), nullable=True),
        sa.Column('total_program_attendance', sa.Integer(), nullable=True),
        sa.Column('reference_transactions', sa.Integer(), nullable=True),
        sa.Column('computer_uses', sa.Integer(), nullable=True),

        # Collection metrics
        sa.Column('print_collection', sa.Integer(), nullable=True),
        sa.Column('electronic_collection', sa.Integer(), nullable=True),
        sa.Column('audio_collection', sa.Integer(), nullable=True),
        sa.Column('video_collection', sa.Integer(), nullable=True),

        # Financial metrics
        sa.Column('total_operating_revenue', sa.Numeric(precision=15, scale=2), nullable=True),
        sa.Column('total_operating_expenditure', sa.Numeric(precision=15, scale=2), nullable=True),
        sa.Column('collection_expenditure', sa.Numeric(precision=15, scale=2), nullable=True),
        sa.Column('staff_expenditure', sa.Numeric(precision=15, scale=2), nullable=True),

        # Staff metrics
        sa.Column('total_staff_fte', sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column('librarian_fte', sa.Numeric(precision=8, scale=2), nullable=True),

        # Calculated per-capita metrics (stored for convenience)
        sa.Column('circulation_per_capita', sa.Numeric(precision=10, scale=4), nullable=True),
        sa.Column('visits_per_capita', sa.Numeric(precision=10, scale=4), nullable=True),
        sa.Column('expenditure_per_capita', sa.Numeric(precision=10, scale=4), nullable=True),

        # Extended metrics (JSONB for flexibility)
        sa.Column('additional_metrics', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Metadata
        sa.Column('imported_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('imported_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['peer_library_id'], ['peer_comparison_libraries.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['imported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_peer_comparison_data_id', 'peer_comparison_data', ['id'], unique=False)
    op.create_index('ix_peer_comparison_data_library', 'peer_comparison_data', ['peer_library_id'], unique=False)
    op.create_index('ix_peer_comparison_data_year', 'peer_comparison_data', ['data_year'], unique=False)
    op.create_index('ix_peer_comparison_data_library_year', 'peer_comparison_data', ['peer_library_id', 'data_year'], unique=True)

    # Create statistical_reports table for tracking generated reports
    op.create_table(
        'statistical_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('report_name', sa.String(length=200), nullable=False),
        sa.Column('report_type', sa.String(length=50), nullable=False),  # imls_survey, pla_benchmark, custom, trend, comparison

        # Time period covered
        sa.Column('period_start', sa.Date(), nullable=True),
        sa.Column('period_end', sa.Date(), nullable=True),
        sa.Column('fiscal_year', sa.Integer(), nullable=True),

        # Scope
        sa.Column('branch_location', sa.String(length=100), nullable=True),
        sa.Column('includes_all_branches', sa.Boolean(), nullable=False, server_default='true'),

        # Report configuration
        sa.Column('report_parameters', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('included_statistics', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Generated file
        sa.Column('file_format', sa.String(length=20), nullable=True),  # pdf, xlsx, csv
        sa.Column('file_path', sa.String(length=500), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=True),

        # Status
        sa.Column('status', sa.String(length=20), nullable=False, server_default='pending'),  # pending, generating, completed, failed
        sa.Column('error_message', sa.Text(), nullable=True),

        # Who generated it
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('generated_at', sa.DateTime(timezone=True), nullable=True),

        # Access tracking
        sa.Column('download_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_downloaded_at', sa.DateTime(timezone=True), nullable=True),

        # Metadata
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_statistical_reports_id', 'statistical_reports', ['id'], unique=False)
    op.create_index('ix_statistical_reports_type', 'statistical_reports', ['report_type'], unique=False)
    op.create_index('ix_statistical_reports_status', 'statistical_reports', ['status'], unique=False)
    op.create_index('ix_statistical_reports_period', 'statistical_reports', ['period_start', 'period_end'], unique=False)
    op.create_index('ix_statistical_reports_generated_by', 'statistical_reports', ['generated_by_id'], unique=False)

    # Create usage_statistics_settings table for configuration
    op.create_table(
        'usage_statistics_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),  # NULL = system-wide

        # Auto-generation settings
        sa.Column('auto_generate_daily', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_generate_weekly', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_generate_monthly', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_generate_yearly', sa.Boolean(), nullable=False, server_default='true'),

        # Fiscal year settings
        sa.Column('fiscal_year_start_month', sa.Integer(), nullable=False, server_default='7'),  # Default July

        # Population data (for per capita calculations)
        sa.Column('legal_service_area_population', sa.Integer(), nullable=True),
        sa.Column('population_data_year', sa.Integer(), nullable=True),

        # Door counter settings
        sa.Column('door_counter_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('door_counter_adjustment_factor', sa.Numeric(precision=5, scale=3), nullable=True, server_default='1.0'),

        # Sampling settings (for reference questions)
        sa.Column('reference_sampling_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('reference_sample_weeks', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('reference_extrapolation_factor', sa.Numeric(precision=5, scale=2), nullable=True),

        # IMLS/PLA reporting
        sa.Column('imls_library_id', sa.String(length=50), nullable=True),  # FSCS ID
        sa.Column('state_library_id', sa.String(length=50), nullable=True),

        # Active flag
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),

        # Metadata
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_usage_statistics_settings_id', 'usage_statistics_settings', ['id'], unique=False)
    op.create_index('ix_usage_statistics_settings_branch', 'usage_statistics_settings', ['branch_location'], unique=False)


def downgrade():
    # Drop usage_statistics_settings table
    op.drop_index('ix_usage_statistics_settings_branch', table_name='usage_statistics_settings')
    op.drop_index('ix_usage_statistics_settings_id', table_name='usage_statistics_settings')
    op.drop_table('usage_statistics_settings')

    # Drop statistical_reports table
    op.drop_index('ix_statistical_reports_generated_by', table_name='statistical_reports')
    op.drop_index('ix_statistical_reports_period', table_name='statistical_reports')
    op.drop_index('ix_statistical_reports_status', table_name='statistical_reports')
    op.drop_index('ix_statistical_reports_type', table_name='statistical_reports')
    op.drop_index('ix_statistical_reports_id', table_name='statistical_reports')
    op.drop_table('statistical_reports')

    # Drop peer_comparison_data table
    op.drop_index('ix_peer_comparison_data_library_year', table_name='peer_comparison_data')
    op.drop_index('ix_peer_comparison_data_year', table_name='peer_comparison_data')
    op.drop_index('ix_peer_comparison_data_library', table_name='peer_comparison_data')
    op.drop_index('ix_peer_comparison_data_id', table_name='peer_comparison_data')
    op.drop_table('peer_comparison_data')

    # Drop peer_comparison_libraries table
    op.drop_index('ix_peer_comparison_libraries_active', table_name='peer_comparison_libraries')
    op.drop_index('ix_peer_comparison_libraries_state', table_name='peer_comparison_libraries')
    op.drop_index('ix_peer_comparison_libraries_name', table_name='peer_comparison_libraries')
    op.drop_index('ix_peer_comparison_libraries_id', table_name='peer_comparison_libraries')
    op.drop_table('peer_comparison_libraries')

    # Drop visit_statistics table
    op.drop_index('ix_visit_statistics_branch', table_name='visit_statistics')
    op.drop_index('ix_visit_statistics_period_type', table_name='visit_statistics')
    op.drop_index('ix_visit_statistics_period', table_name='visit_statistics')
    op.drop_index('ix_visit_statistics_id', table_name='visit_statistics')
    op.drop_table('visit_statistics')

    # Drop visit_counts table
    op.drop_index('ix_visit_counts_date_branch', table_name='visit_counts')
    op.drop_index('ix_visit_counts_branch', table_name='visit_counts')
    op.drop_index('ix_visit_counts_date', table_name='visit_counts')
    op.drop_index('ix_visit_counts_id', table_name='visit_counts')
    op.drop_table('visit_counts')

    # Drop reference_statistics table
    op.drop_index('ix_reference_statistics_branch', table_name='reference_statistics')
    op.drop_index('ix_reference_statistics_period_type', table_name='reference_statistics')
    op.drop_index('ix_reference_statistics_period', table_name='reference_statistics')
    op.drop_index('ix_reference_statistics_id', table_name='reference_statistics')
    op.drop_table('reference_statistics')

    # Drop reference_questions table
    op.drop_index('ix_reference_questions_date_branch', table_name='reference_questions')
    op.drop_index('ix_reference_questions_type_method', table_name='reference_questions')
    op.drop_index('ix_reference_questions_branch', table_name='reference_questions')
    op.drop_index('ix_reference_questions_asked_at', table_name='reference_questions')
    op.drop_index('ix_reference_questions_id', table_name='reference_questions')
    op.drop_table('reference_questions')

    # Drop computer_usage_statistics table
    op.drop_index('ix_computer_usage_statistics_branch', table_name='computer_usage_statistics')
    op.drop_index('ix_computer_usage_statistics_period_type', table_name='computer_usage_statistics')
    op.drop_index('ix_computer_usage_statistics_period', table_name='computer_usage_statistics')
    op.drop_index('ix_computer_usage_statistics_id', table_name='computer_usage_statistics')
    op.drop_table('computer_usage_statistics')

    # Drop program_statistics table
    op.drop_index('ix_program_statistics_branch', table_name='program_statistics')
    op.drop_index('ix_program_statistics_period_type', table_name='program_statistics')
    op.drop_index('ix_program_statistics_period', table_name='program_statistics')
    op.drop_index('ix_program_statistics_id', table_name='program_statistics')
    op.drop_table('program_statistics')

    # Drop patron_statistics table
    op.drop_index('ix_patron_statistics_branch', table_name='patron_statistics')
    op.drop_index('ix_patron_statistics_period_type', table_name='patron_statistics')
    op.drop_index('ix_patron_statistics_period', table_name='patron_statistics')
    op.drop_index('ix_patron_statistics_id', table_name='patron_statistics')
    op.drop_table('patron_statistics')

    # Drop collection_statistics table
    op.drop_index('ix_collection_statistics_date_branch', table_name='collection_statistics')
    op.drop_index('ix_collection_statistics_branch', table_name='collection_statistics')
    op.drop_index('ix_collection_statistics_date', table_name='collection_statistics')
    op.drop_index('ix_collection_statistics_id', table_name='collection_statistics')
    op.drop_table('collection_statistics')

    # Drop circulation_statistics table
    op.drop_index('ix_circulation_statistics_period_branch', table_name='circulation_statistics')
    op.drop_index('ix_circulation_statistics_branch', table_name='circulation_statistics')
    op.drop_index('ix_circulation_statistics_period_type', table_name='circulation_statistics')
    op.drop_index('ix_circulation_statistics_period', table_name='circulation_statistics')
    op.drop_index('ix_circulation_statistics_id', table_name='circulation_statistics')
    op.drop_table('circulation_statistics')
