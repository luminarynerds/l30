"""Add book drop and batch check-in tables.

Revision ID: add_book_drop_tables
Revises:
Create Date: 2026-01-29

This migration adds support for:
- Book drop locations with backdating configuration
- SIP2 device integration for materials handling
- Batch check-in sessions
- Check-in results and statistics
- Exception handling during check-in
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_book_drop_tables'
down_revision = 'add_event_tags'  # Point to latest migration
branch_labels = None
depends_on = None


def upgrade():
    # Create enum types
    op.execute("""
        CREATE TYPE book_drop_status_enum AS ENUM ('active', 'inactive', 'maintenance');
        CREATE TYPE backdate_mode_enum AS ENUM ('none', 'fixed_time', 'processing_schedule', 'custom_hours');
        CREATE TYPE check_in_session_status_enum AS ENUM ('active', 'paused', 'completed', 'cancelled');
        CREATE TYPE check_in_result_status_enum AS ENUM ('success', 'hold_trapped', 'transit_required', 'exception', 'not_checked_out', 'item_not_found', 'condition_issue');
        CREATE TYPE exception_type_enum AS ENUM ('damaged_item', 'item_note', 'patron_blocked', 'patron_note', 'overdue_fine', 'lost_item_returned', 'claims_returned', 'missing_parts', 'wrong_item', 'other');
        CREATE TYPE sip2_device_status_enum AS ENUM ('online', 'offline', 'error', 'maintenance');
        CREATE TYPE sort_destination_enum AS ENUM ('hold_shelf', 'transit', 'reshelve', 'exception', 'condition_check');
    """)

    # Create sip2_devices table (must be created before book_drops due to FK)
    op.create_table(
        'sip2_devices',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('device_id', sa.String(length=50), nullable=False),
        sa.Column('host', sa.String(length=255), nullable=False),
        sa.Column('port', sa.Integer(), nullable=False, server_default='6001'),
        sa.Column('institution_id', sa.String(length=100), nullable=False),
        sa.Column('terminal_password', sa.String(length=100), nullable=True),
        sa.Column('status', sa.Enum('online', 'offline', 'error', 'maintenance', name='sip2_device_status_enum', create_type=False), nullable=False, server_default='offline'),
        sa.Column('last_communication', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('timeout_seconds', sa.Integer(), nullable=True, server_default='30'),
        sa.Column('retry_attempts', sa.Integer(), nullable=True, server_default='3'),
        sa.Column('supports_checkin', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('supports_checkout', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('supports_sorting', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('sort_bin_mapping', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sip2_devices_id'), 'sip2_devices', ['id'], unique=False)
    op.create_index(op.f('ix_sip2_devices_device_id'), 'sip2_devices', ['device_id'], unique=True)
    op.create_index(op.f('ix_sip2_devices_status'), 'sip2_devices', ['status'], unique=False)

    # Create book_drops table
    op.create_table(
        'book_drops',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('code', sa.String(length=20), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch_location', sa.String(length=100), nullable=False),
        sa.Column('physical_location', sa.String(length=255), nullable=True),
        sa.Column('status', sa.Enum('active', 'inactive', 'maintenance', name='book_drop_status_enum', create_type=False), nullable=False, server_default='active'),
        sa.Column('backdate_mode', sa.Enum('none', 'fixed_time', 'processing_schedule', 'custom_hours', name='backdate_mode_enum', create_type=False), nullable=False, server_default='fixed_time'),
        sa.Column('backdate_fixed_time', sa.Time(), nullable=True),
        sa.Column('backdate_hours', sa.Integer(), nullable=True),
        sa.Column('backdate_days', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('processing_start_time', sa.Time(), nullable=True),
        sa.Column('processing_end_time', sa.Time(), nullable=True),
        sa.Column('exempt_overnight_fines', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('max_backdate_hours', sa.Integer(), nullable=True, server_default='16'),
        sa.Column('sip2_device_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['sip2_device_id'], ['sip2_devices.id'], ),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_book_drops_id'), 'book_drops', ['id'], unique=False)
    op.create_index(op.f('ix_book_drops_code'), 'book_drops', ['code'], unique=True)
    op.create_index(op.f('ix_book_drops_branch_location'), 'book_drops', ['branch_location'], unique=False)
    op.create_index(op.f('ix_book_drops_status'), 'book_drops', ['status'], unique=False)

    # Create check_in_sessions table
    op.create_table(
        'check_in_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_code', sa.String(length=50), nullable=False),
        sa.Column('book_drop_id', sa.Integer(), nullable=True),
        sa.Column('branch_location', sa.String(length=100), nullable=False),
        sa.Column('workstation_id', sa.String(length=50), nullable=True),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('active', 'paused', 'completed', 'cancelled', name='check_in_session_status_enum', create_type=False), nullable=False, server_default='active'),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('use_backdating', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('backdate_to', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_items', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('successful_checkins', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('holds_trapped', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('transits_created', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('exceptions_count', sa.Integer(), nullable=True, server_default='0'),
        sa.ForeignKeyConstraint(['book_drop_id'], ['book_drops.id'], ),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_check_in_sessions_id'), 'check_in_sessions', ['id'], unique=False)
    op.create_index(op.f('ix_check_in_sessions_session_code'), 'check_in_sessions', ['session_code'], unique=True)
    op.create_index(op.f('ix_check_in_sessions_book_drop_id'), 'check_in_sessions', ['book_drop_id'], unique=False)
    op.create_index(op.f('ix_check_in_sessions_branch_location'), 'check_in_sessions', ['branch_location'], unique=False)
    op.create_index(op.f('ix_check_in_sessions_staff_id'), 'check_in_sessions', ['staff_id'], unique=False)
    op.create_index(op.f('ix_check_in_sessions_status'), 'check_in_sessions', ['status'], unique=False)
    op.create_index('ix_checkin_sessions_date_branch', 'check_in_sessions', ['started_at', 'branch_location'], unique=False)

    # Create check_in_results table
    op.create_table(
        'check_in_results',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('barcode', sa.String(length=50), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('success', 'hold_trapped', 'transit_required', 'exception', 'not_checked_out', 'item_not_found', 'condition_issue', name='check_in_result_status_enum', create_type=False), nullable=False),
        sa.Column('sort_destination', sa.Enum('hold_shelf', 'transit', 'reshelve', 'exception', 'condition_check', name='sort_destination_enum', create_type=False), nullable=True),
        sa.Column('sort_bin', sa.String(length=50), nullable=True),
        sa.Column('hold_id', sa.Integer(), nullable=True),
        sa.Column('hold_patron_id', sa.Integer(), nullable=True),
        sa.Column('destination_branch', sa.String(length=100), nullable=True),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('effective_checkin_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('was_overdue', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('overdue_days', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('fine_amount', sa.Numeric(precision=10, scale=2), nullable=True, server_default='0'),
        sa.Column('fine_waived_by_backdate', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('condition_checked', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('condition_status', sa.String(length=50), nullable=True),
        sa.Column('condition_notes', sa.Text(), nullable=True),
        sa.Column('exception_type', sa.Enum('damaged_item', 'item_note', 'patron_blocked', 'patron_note', 'overdue_fine', 'lost_item_returned', 'claims_returned', 'missing_parts', 'wrong_item', 'other', name='exception_type_enum', create_type=False), nullable=True),
        sa.Column('exception_message', sa.Text(), nullable=True),
        sa.Column('exception_resolved', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['session_id'], ['check_in_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ),
        sa.ForeignKeyConstraint(['hold_id'], ['holds.id'], ),
        sa.ForeignKeyConstraint(['hold_patron_id'], ['users.id'], ),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_check_in_results_id'), 'check_in_results', ['id'], unique=False)
    op.create_index(op.f('ix_check_in_results_session_id'), 'check_in_results', ['session_id'], unique=False)
    op.create_index(op.f('ix_check_in_results_barcode'), 'check_in_results', ['barcode'], unique=False)
    op.create_index(op.f('ix_check_in_results_status'), 'check_in_results', ['status'], unique=False)
    op.create_index('ix_checkin_results_session_status', 'check_in_results', ['session_id', 'status'], unique=False)

    # Create check_in_statistics table
    op.create_table(
        'check_in_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('hour', sa.Integer(), nullable=False),
        sa.Column('day_of_week', sa.Integer(), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=False),
        sa.Column('book_drop_id', sa.Integer(), nullable=True),
        sa.Column('total_checkins', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('staff_checkins', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('book_drop_checkins', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('self_service_checkins', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('successful_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('holds_trapped_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('transits_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('exceptions_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('overdue_items_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('total_fines_amount', sa.Numeric(precision=10, scale=2), nullable=True, server_default='0'),
        sa.Column('fines_waived_amount', sa.Numeric(precision=10, scale=2), nullable=True, server_default='0'),
        sa.Column('avg_processing_time', sa.Float(), nullable=True, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['book_drop_id'], ['book_drops.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('date', 'hour', 'branch_location', 'book_drop_id', name='uq_checkin_stats_date_hour_location')
    )
    op.create_index(op.f('ix_check_in_statistics_id'), 'check_in_statistics', ['id'], unique=False)
    op.create_index(op.f('ix_check_in_statistics_date'), 'check_in_statistics', ['date'], unique=False)
    op.create_index(op.f('ix_check_in_statistics_branch_location'), 'check_in_statistics', ['branch_location'], unique=False)
    op.create_index('ix_checkin_stats_date_branch', 'check_in_statistics', ['date', 'branch_location'], unique=False)

    # Create check_in_exceptions table
    op.create_table(
        'check_in_exceptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('check_in_result_id', sa.Integer(), nullable=False),
        sa.Column('exception_type', sa.Enum('damaged_item', 'item_note', 'patron_blocked', 'patron_note', 'overdue_fine', 'lost_item_returned', 'claims_returned', 'missing_parts', 'wrong_item', 'other', name='checkin_exception_type_enum', create_type=True), nullable=False),
        sa.Column('severity', sa.String(length=20), nullable=True, server_default='normal'),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('exception_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('requires_action', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('action_taken', sa.Text(), nullable=True),
        sa.Column('resolved', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['check_in_result_id'], ['check_in_results.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_check_in_exceptions_id'), 'check_in_exceptions', ['id'], unique=False)
    op.create_index(op.f('ix_check_in_exceptions_check_in_result_id'), 'check_in_exceptions', ['check_in_result_id'], unique=False)
    op.create_index(op.f('ix_check_in_exceptions_exception_type'), 'check_in_exceptions', ['exception_type'], unique=False)


def downgrade():
    # Drop tables in reverse order
    op.drop_index(op.f('ix_check_in_exceptions_exception_type'), table_name='check_in_exceptions')
    op.drop_index(op.f('ix_check_in_exceptions_check_in_result_id'), table_name='check_in_exceptions')
    op.drop_index(op.f('ix_check_in_exceptions_id'), table_name='check_in_exceptions')
    op.drop_table('check_in_exceptions')

    op.drop_index('ix_checkin_stats_date_branch', table_name='check_in_statistics')
    op.drop_index(op.f('ix_check_in_statistics_branch_location'), table_name='check_in_statistics')
    op.drop_index(op.f('ix_check_in_statistics_date'), table_name='check_in_statistics')
    op.drop_index(op.f('ix_check_in_statistics_id'), table_name='check_in_statistics')
    op.drop_table('check_in_statistics')

    op.drop_index('ix_checkin_results_session_status', table_name='check_in_results')
    op.drop_index(op.f('ix_check_in_results_status'), table_name='check_in_results')
    op.drop_index(op.f('ix_check_in_results_barcode'), table_name='check_in_results')
    op.drop_index(op.f('ix_check_in_results_session_id'), table_name='check_in_results')
    op.drop_index(op.f('ix_check_in_results_id'), table_name='check_in_results')
    op.drop_table('check_in_results')

    op.drop_index('ix_checkin_sessions_date_branch', table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_status'), table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_staff_id'), table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_branch_location'), table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_book_drop_id'), table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_session_code'), table_name='check_in_sessions')
    op.drop_index(op.f('ix_check_in_sessions_id'), table_name='check_in_sessions')
    op.drop_table('check_in_sessions')

    op.drop_index(op.f('ix_book_drops_status'), table_name='book_drops')
    op.drop_index(op.f('ix_book_drops_branch_location'), table_name='book_drops')
    op.drop_index(op.f('ix_book_drops_code'), table_name='book_drops')
    op.drop_index(op.f('ix_book_drops_id'), table_name='book_drops')
    op.drop_table('book_drops')

    op.drop_index(op.f('ix_sip2_devices_status'), table_name='sip2_devices')
    op.drop_index(op.f('ix_sip2_devices_device_id'), table_name='sip2_devices')
    op.drop_index(op.f('ix_sip2_devices_id'), table_name='sip2_devices')
    op.drop_table('sip2_devices')

    # Drop enum types
    op.execute("""
        DROP TYPE IF EXISTS sort_destination_enum;
        DROP TYPE IF EXISTS sip2_device_status_enum;
        DROP TYPE IF EXISTS checkin_exception_type_enum;
        DROP TYPE IF EXISTS exception_type_enum;
        DROP TYPE IF EXISTS check_in_result_status_enum;
        DROP TYPE IF EXISTS check_in_session_status_enum;
        DROP TYPE IF EXISTS backdate_mode_enum;
        DROP TYPE IF EXISTS book_drop_status_enum;
    """)
