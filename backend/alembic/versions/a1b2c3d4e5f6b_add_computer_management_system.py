"""
add_computer_management_system

Revision ID: a1b2c3d4e5f6b
Revises: f8e672d106cf
Create Date: 2026-02-20 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a1b2c3d4e5f6b'
down_revision: Union[str, None] = 'f8e672d106cf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create computertype enum
    computertype = postgresql.ENUM('kids', 'teen', 'adult', 'accessible', name='computertype', create_type=True)
    computertype.create(op.get_bind())

    # Create computerstatus enum
    computerstatus = postgresql.ENUM('available', 'in_use', 'maintenance', 'offline', 'reserved', name='computerstatus', create_type=True)
    computerstatus.create(op.get_bind())

    # Create computationreservationstatus enum
    computationreservationstatus = postgresql.ENUM('pending', 'confirmed', 'in_session', 'completed', 'cancelled', 'no_show', 'extended', name='computationreservationstatus', create_type=True)
    computationreservationstatus.create(op.get_bind())

    # Create computerwaitliststatus enum
    computerwaitliststatus = postgresql.ENUM('pending', 'notified', 'expired', 'fulfilled', name='computerwaitliststatus', create_type=True)
    computerwaitliststatus.create(op.get_bind())

    # Create extensionstatus enum
    extensionstatus = postgresql.ENUM('pending', 'approved', 'denied', 'expired', name='extensionstatus', create_type=True)
    extensionstatus.create(op.get_bind())

    # Create computers table
    op.create_table(
        'computers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('computer_number', sa.String(length=50), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('branch_name', sa.String(length=255), nullable=True),
        sa.Column('location', sa.String(length=255), nullable=True),
        sa.Column('computer_type', computertype, nullable=False),
        sa.Column('os_type', sa.String(length=50), nullable=True),
        sa.Column('os_version', sa.String(length=50), nullable=True),
        sa.Column('processor', sa.String(length=100), nullable=True),
        sa.Column('ram_gb', sa.Integer(), nullable=True),
        sa.Column('storage_gb', sa.Integer(), nullable=True),
        sa.Column('installed_software', postgresql.ARRAY(sa.String(length=100)), nullable=True),
        sa.Column('has_internet', sa.Boolean(), nullable=False),
        sa.Column('internet_type', sa.String(length=50), nullable=True),
        sa.Column('has_screen_reader', sa.Boolean(), nullable=False),
        sa.Column('has_magnifier', sa.Boolean(), nullable=False),
        sa.Column('has_keyboard_options', sa.Boolean(), nullable=False),
        sa.Column('accessibility_features', postgresql.ARRAY(sa.String(length=100)), nullable=True),
        sa.Column('has_print_release', sa.Boolean(), nullable=False),
        sa.Column('print_balance_required', sa.Boolean(), nullable=False),
        sa.Column('max_session_minutes', sa.Integer(), nullable=False),
        sa.Column('is_extendable', sa.Boolean(), nullable=False),
        sa.Column('max_extension_minutes', sa.Integer(), nullable=False),
        sa.Column('max_extensions_per_day', sa.Integer(), nullable=False),
        sa.Column('status', computerstatus, nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('last_maintenance_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('maintenance_notes', sa.Text(), nullable=True),
        sa.Column('operating_hours', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('image_url', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
        sa.UniqueConstraint('computer_number'),
    )
    op.create_index('ix_computers_active_type', 'computers', ['is_active', 'computer_type'], unique=False)
    op.create_index('ix_computers_status_branch', 'computers', ['status', 'branch_id'], unique=False)
    op.create_index('ix_computers_type_status', 'computers', ['computer_type', 'status'], unique=False)
    op.create_index('ix_computers_id', 'computers', ['id'], unique=False)

    # Create computer_reservations table
    op.create_table(
        'computer_reservations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('computer_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('reserved_start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('reserved_end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', computationreservationstatus, nullable=False),
        sa.Column('session_duration_minutes', sa.Integer(), nullable=False),
        sa.Column('is_guest_pass', sa.Boolean(), nullable=False),
        sa.Column('guest_pass_code', sa.String(length=50), nullable=True),
        sa.Column('guest_name', sa.String(length=255), nullable=True),
        sa.Column('guest_email', sa.String(length=255), nullable=True),
        sa.Column('guest_phone', sa.String(length=50), nullable=True),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('extension_requested', sa.Boolean(), nullable=False),
        sa.Column('extended_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('extensions_used', sa.Integer(), nullable=False),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_by', sa.Integer(), nullable=True),
        sa.Column('cancellation_reason', sa.String(length=500), nullable=True),
        sa.Column('confirmation_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('five_min_warning_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expiration_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('internal_notes', sa.Text(), nullable=True),
        sa.Column('print_jobs_count', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['cancelled_by'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['computer_id'], ['computers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('guest_pass_code'),
    )
    op.create_index('ix_guest_pass_code', 'computer_reservations', ['guest_pass_code'], unique=False)
    op.create_index('ix_reservations_computer_time', 'computer_reservations', ['computer_id', 'reserved_start_time', 'reserved_end_time'], unique=False)
    op.create_index('ix_reservations_patron_status', 'computer_reservations', ['patron_id', 'status'], unique=False)
    op.create_index('ix_reservations_start_status', 'computer_reservations', ['reserved_start_time', 'status'], unique=False)
    op.create_index('ix_computer_reservations_computer_id', 'computer_reservations', ['computer_id'], unique=False)
    op.create_index('ix_computer_reservations_patron_id', 'computer_reservations', ['patron_id'], unique=False)
    op.create_index('ix_computer_reservations_status', 'computer_reservations', ['status'], unique=False)

    # Create computer_sessions table
    op.create_table(
        'computer_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reservation_id', sa.Integer(), nullable=False),
        sa.Column('computer_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('session_start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('session_end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('was_extended', sa.Boolean(), nullable=False),
        sa.Column('extension_count', sa.Integer(), nullable=False),
        sa.Column('warning_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('auto_logout_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('user_initiated_logout', sa.Boolean(), nullable=False),
        sa.Column('auto_logout_executed', sa.Boolean(), nullable=False),
        sa.Column('logoff_reason', sa.String(length=100), nullable=True),
        sa.Column('print_jobs_count', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['computer_id'], ['computers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reservation_id'], ['computer_reservations.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('reservation_id'),
    )
    op.create_index('ix_sessions_computer_active', 'computer_sessions', ['computer_id', 'is_active'], unique=False)
    op.create_index('ix_sessions_end_time', 'computer_sessions', ['session_end_time'], unique=False)
    op.create_index('ix_sessions_patron_active', 'computer_sessions', ['patron_id', 'is_active'], unique=False)

    # Create computer_waitlist table
    op.create_table(
        'computer_waitlist',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('computer_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('is_guest', sa.Boolean(), nullable=False),
        sa.Column('guest_phone', sa.String(length=50), nullable=True),
        sa.Column('desired_start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('desired_duration_minutes', sa.Integer(), nullable=False),
        sa.Column('status', computerwaitliststatus, nullable=False),
        sa.Column('queue_position', sa.Integer(), nullable=False),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_method', sa.String(length=50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['computer_id'], ['computers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_waitlist_computer_status', 'computer_waitlist', ['computer_id', 'status'], unique=False)
    op.create_index('ix_waitlist_expires', 'computer_waitlist', ['expires_at', 'status'], unique=False)
    op.create_index('ix_waitlist_patron_status', 'computer_waitlist', ['patron_id', 'status'], unique=False)

    # Create guest_passes table
    op.create_table(
        'guest_passes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('guest_name', sa.String(length=255), nullable=False),
        sa.Column('guest_email', sa.String(length=255), nullable=True),
        sa.Column('guest_phone', sa.String(length=50), nullable=True),
        sa.Column('pass_code', sa.String(length=50), nullable=False),
        sa.Column('max_sessions', sa.Integer(), nullable=False),
        sa.Column('sessions_used', sa.Integer(), nullable=False),
        sa.Column('max_duration_minutes_per_session', sa.Integer(), nullable=False),
        sa.Column('issued_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('valid_until', sa.DateTime(timezone=True), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('issued_by_staff_id', sa.Integer(), nullable=True),
        sa.Column('allowed_computer_types', postgresql.ARRAY(sa.String(length=50)), nullable=True),
        sa.Column('first_used_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_used_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['issued_by_staff_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('pass_code'),
    )
    op.create_index('ix_guest_pass_active', 'guest_passes', ['is_active', 'valid_until'], unique=False)
    op.create_index('ix_guest_pass_code', 'guest_passes', ['pass_code'], unique=False)
    op.create_index('ix_guest_pass_phone', 'guest_passes', ['guest_phone'], unique=False)

    # Create session_extension_requests table
    op.create_table(
        'session_extension_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reservation_id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('extension_minutes', sa.Integer(), nullable=False),
        sa.Column('status', extensionstatus, nullable=False),
        sa.Column('requested_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by', sa.Integer(), nullable=True),
        sa.Column('denial_reason', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['approved_by'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reservation_id'], ['computer_reservations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_id'], ['computer_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_extension_request_session', 'session_extension_requests', ['session_id'], unique=False)
    op.create_index('ix_extension_request_status', 'session_extension_requests', ['status'], unique=False)

    # Create computer_usage_stats table
    op.create_table(
        'computer_usage_stats',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('computer_id', sa.Integer(), nullable=False),
        sa.Column('date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('total_reservations', sa.Integer(), nullable=False),
        sa.Column('completed_sessions', sa.Integer(), nullable=False),
        sa.Column('cancelled_reservations', sa.Integer(), nullable=False),
        sa.Column('no_show_count', sa.Integer(), nullable=False),
        sa.Column('total_minutes_used', sa.Integer(), nullable=False),
        sa.Column('total_extension_minutes', sa.Integer(), nullable=False),
        sa.Column('guest_sessions', sa.Integer(), nullable=False),
        sa.Column('cardholders_sessions', sa.Integer(), nullable=False),
        sa.Column('extension_requests', sa.Integer(), nullable=False),
        sa.Column('extension_requests_granted', sa.Integer(), nullable=False),
        sa.Column('extension_requests_denied', sa.Integer(), nullable=False),
        sa.Column('hourly_usage', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('downtime_minutes', sa.Integer(), nullable=False),
        sa.Column('maintenance_events', sa.Integer(), nullable=False),
        sa.Column('print_jobs_count', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['computer_id'], ['computers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('computer_id', 'date', name='ix_computer_stats_date'),
    )
    op.create_index('ix_computer_stats_period', 'computer_usage_stats', ['date'], unique=False)

    # Create computer_system_logs table
    op.create_table(
        'computer_system_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_type', sa.String(length=100), nullable=False),
        sa.Column('description', sa.String(length=500), nullable=False),
        sa.Column('computer_id', sa.Integer(), nullable=True),
        sa.Column('reservation_id', sa.Integer(), nullable=True),
        sa.Column('session_id', sa.Integer(), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('severity', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['computer_id'], ['computers.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reservation_id'], ['computer_reservations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['session_id'], ['computer_sessions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_log_computer', 'computer_system_logs', ['computer_id'], unique=False)
    op.create_index('ix_log_created', 'computer_system_logs', ['created_at'], unique=False)
    op.create_index('ix_log_event_type', 'computer_system_logs', ['event_type'], unique=False)


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_table('computer_system_logs')
    op.drop_table('computer_usage_stats')
    op.drop_table('session_extension_requests')
    op.drop_table('guest_passes')
    op.drop_table('computer_waitlist')
    op.drop_table('computer_sessions')
    op.drop_table('computer_reservations')
    op.drop_table('computers')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS extensionstatus')
    op.execute('DROP TYPE IF EXISTS computerwaitliststatus')
    op.execute('DROP TYPE IF EXISTS computationreservationstatus')
    op.execute('DROP TYPE IF EXISTS computerstatus')
    op.execute('DROP TYPE IF EXISTS computertype')
