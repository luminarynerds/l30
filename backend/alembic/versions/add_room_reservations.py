"""
add_room_reservations

Revision ID: add_room_reservations
Revises: add_event_reviews
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_room_reservations'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("CREATE TYPE roomtype AS ENUM ('study_room', 'meeting_room', 'computer_lab', 'event_space')")
    op.execute("CREATE TYPE reservationstatus AS ENUM ('pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show', 'rejected')")
    op.execute("CREATE TYPE recurrencepattern AS ENUM ('daily', 'weekly', 'biweekly', 'monthly')")

    # Create rooms table
    op.create_table(
        'rooms',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('branch_name', sa.String(255), nullable=True),
        sa.Column('room_type', postgresql.ENUM('study_room', 'meeting_room', 'computer_lab', 'event_space', name='roomtype', create_type=False), nullable=False, server_default='study_room'),
        sa.Column('capacity', sa.Integer(), nullable=False, server_default='4'),
        sa.Column('floor', sa.String(50), nullable=True),
        sa.Column('room_number', sa.String(50), nullable=True),
        sa.Column('amenities', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('available_equipment', postgresql.JSONB(), nullable=True),
        sa.Column('requires_approval', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('max_duration_minutes', sa.Integer(), nullable=False, server_default='120'),
        sa.Column('min_duration_minutes', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('advance_booking_days', sa.Integer(), nullable=False, server_default='14'),
        sa.Column('min_advance_hours', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('operating_hours', postgresql.JSONB(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for rooms table
    op.create_index('ix_rooms_id', 'rooms', ['id'])
    op.create_index('ix_rooms_branch_id', 'rooms', ['branch_id'])
    op.create_index('ix_rooms_room_type', 'rooms', ['room_type'])
    op.create_index('ix_rooms_is_active', 'rooms', ['is_active'])
    op.create_index('ix_rooms_active_type', 'rooms', ['is_active', 'room_type'])
    op.create_index('ix_rooms_branch_active', 'rooms', ['branch_id', 'is_active'])

    # Create room_reservations table
    op.create_table(
        'room_reservations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show', 'rejected', name='reservationstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('purpose', sa.String(500), nullable=True),
        sa.Column('attendee_count', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('equipment_requested', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('contact_name', sa.String(255), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(50), nullable=True),
        sa.Column('is_recurring', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('recurrence_pattern', postgresql.ENUM('daily', 'weekly', 'biweekly', 'monthly', name='recurrencepattern', create_type=False), nullable=True),
        sa.Column('recurrence_end_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('parent_reservation_id', sa.Integer(), nullable=True),
        sa.Column('approved_by', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejection_reason', sa.String(500), nullable=True),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_by', sa.Integer(), nullable=True),
        sa.Column('cancellation_reason', sa.String(500), nullable=True),
        sa.Column('is_staff_override', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('override_reason', sa.String(500), nullable=True),
        sa.Column('internal_notes', sa.Text(), nullable=True),
        sa.Column('confirmation_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['parent_reservation_id'], ['room_reservations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for room_reservations table
    op.create_index('ix_room_reservations_id', 'room_reservations', ['id'])
    op.create_index('ix_room_reservations_room_id', 'room_reservations', ['room_id'])
    op.create_index('ix_room_reservations_patron_id', 'room_reservations', ['patron_id'])
    op.create_index('ix_room_reservations_start_time', 'room_reservations', ['start_time'])
    op.create_index('ix_room_reservations_end_time', 'room_reservations', ['end_time'])
    op.create_index('ix_room_reservations_status', 'room_reservations', ['status'])
    op.create_index('ix_room_reservations_contact_email', 'room_reservations', ['contact_email'])
    op.create_index('ix_room_reservations_parent_reservation_id', 'room_reservations', ['parent_reservation_id'])

    # Composite indexes for common queries
    op.create_index('ix_reservations_room_time', 'room_reservations', ['room_id', 'start_time', 'end_time'])
    op.create_index('ix_reservations_patron_status', 'room_reservations', ['patron_id', 'status'])
    op.create_index('ix_reservations_start_status', 'room_reservations', ['start_time', 'status'])

    # Partial index for no-show detection
    op.execute("""
        CREATE INDEX ix_reservations_noshow_check
        ON room_reservations (start_time, status, checked_in_at)
        WHERE status = 'confirmed' AND checked_in_at IS NULL
    """)

    # Create room_equipment table
    op.create_table(
        'room_equipment',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('equipment_code', sa.String(50), nullable=False),
        sa.Column('total_quantity', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('requires_staff_setup', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('setup_instructions', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('equipment_code')
    )

    op.create_index('ix_room_equipment_id', 'room_equipment', ['id'])

    # Create room_usage_stats table
    op.create_table(
        'room_usage_stats',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('total_reservations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('completed_reservations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('cancelled_reservations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('no_show_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_hours_booked', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_attendees', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('hourly_usage', postgresql.JSONB(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
    )

    op.create_index('ix_room_usage_stats_id', 'room_usage_stats', ['id'])
    op.create_index('ix_room_usage_stats_room_id', 'room_usage_stats', ['room_id'])
    op.create_index('ix_room_usage_stats_date', 'room_usage_stats', ['date'])
    op.create_index('ix_room_stats_room_date', 'room_usage_stats', ['room_id', 'date'], unique=True)

    # Insert default equipment
    op.execute("""
        INSERT INTO room_equipment (name, description, equipment_code, requires_staff_setup, setup_instructions)
        VALUES
            ('Projector', 'Ceiling-mounted projector with HDMI connection', 'projector', false, 'Use the wall-mounted HDMI port'),
            ('Whiteboard', 'Large wall-mounted whiteboard with markers', 'whiteboard', false, NULL),
            ('Video Conferencing', 'Zoom/Teams compatible video conferencing equipment', 'video_conf', true, 'Staff will set up the video conferencing equipment'),
            ('Conference Phone', 'Polycom conference phone for audio calls', 'conf_phone', false, 'Press the green button to start'),
            ('TV Display', 'Large screen TV for presentations', 'tv_display', false, 'Use the remote to switch inputs')
    """)


def downgrade() -> None:
    # Drop room_usage_stats table and indexes
    op.drop_index('ix_room_stats_room_date', 'room_usage_stats')
    op.drop_index('ix_room_usage_stats_date', 'room_usage_stats')
    op.drop_index('ix_room_usage_stats_room_id', 'room_usage_stats')
    op.drop_index('ix_room_usage_stats_id', 'room_usage_stats')
    op.drop_table('room_usage_stats')

    # Drop room_equipment table and indexes
    op.drop_index('ix_room_equipment_id', 'room_equipment')
    op.drop_table('room_equipment')

    # Drop room_reservations table and indexes
    op.execute("DROP INDEX IF EXISTS ix_reservations_noshow_check")
    op.drop_index('ix_reservations_start_status', 'room_reservations')
    op.drop_index('ix_reservations_patron_status', 'room_reservations')
    op.drop_index('ix_reservations_room_time', 'room_reservations')
    op.drop_index('ix_room_reservations_parent_reservation_id', 'room_reservations')
    op.drop_index('ix_room_reservations_contact_email', 'room_reservations')
    op.drop_index('ix_room_reservations_status', 'room_reservations')
    op.drop_index('ix_room_reservations_end_time', 'room_reservations')
    op.drop_index('ix_room_reservations_start_time', 'room_reservations')
    op.drop_index('ix_room_reservations_patron_id', 'room_reservations')
    op.drop_index('ix_room_reservations_room_id', 'room_reservations')
    op.drop_index('ix_room_reservations_id', 'room_reservations')
    op.drop_table('room_reservations')

    # Drop rooms table and indexes
    op.drop_index('ix_rooms_branch_active', 'rooms')
    op.drop_index('ix_rooms_active_type', 'rooms')
    op.drop_index('ix_rooms_is_active', 'rooms')
    op.drop_index('ix_rooms_room_type', 'rooms')
    op.drop_index('ix_rooms_branch_id', 'rooms')
    op.drop_index('ix_rooms_id', 'rooms')
    op.drop_table('rooms')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS recurrencepattern")
    op.execute("DROP TYPE IF EXISTS reservationstatus")
    op.execute("DROP TYPE IF EXISTS roomtype")
