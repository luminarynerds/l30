"""Add walk-in room management system

This migration adds support for walk-in room bookings:
1. rooms table - new columns for walk-in settings
2. room_reservations table - new columns for walk-in specific data
3. room_queues table - queue management for busy times
4. room_occupancy_sensors table - optional occupancy sensor tracking

Revision ID: wrm001
Revises: staff_safety_panic_system
Create Date: 2026-02-05 16:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'wrm001'
down_revision: Union[str, None] = 'staff_safety_panic_system'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add walk-in columns to rooms table
    op.add_column(
        'rooms',
        sa.Column('is_walkable', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'rooms',
        sa.Column('walk_in_enabled', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'rooms',
        sa.Column('walk_in_duration_minutes', sa.Integer(), nullable=False, server_default='60')
    )
    op.add_column(
        'rooms',
        sa.Column('max_concurrent_walkins', sa.Integer(), nullable=False, server_default='1')
    )
    op.add_column(
        'rooms',
        sa.Column('walkout_grace_minutes', sa.Integer(), nullable=False, server_default='15')
    )
    op.add_column(
        'rooms',
        sa.Column('enable_occupancy_sensor', sa.Boolean(), nullable=False, server_default='false')
    )

    # Create indexes for walk-in columns
    op.create_index('ix_rooms_walkable', 'rooms', ['is_walkable'])
    op.create_index('ix_rooms_walk_enabled', 'rooms', ['walk_in_enabled'])

    # Add walk-in columns to room_reservations table
    op.add_column(
        'room_reservations',
        sa.Column('is_walkin', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'room_reservations',
        sa.Column('released_early_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'room_reservations',
        sa.Column('released_early_by', sa.Integer(), nullable=True)
    )
    op.add_column(
        'room_reservations',
        sa.Column('extended_until', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'room_reservations',
        sa.Column('queue_position', sa.Integer(), nullable=True)
    )
    op.add_column(
        'room_reservations',
        sa.Column('occupancy_sensor_active', sa.Boolean(), nullable=False, server_default='false')
    )

    # Add foreign key constraint for released_early_by
    op.create_foreign_key(
        'fk_room_reservations_released_early_by',
        'room_reservations', 'users',
        ['released_early_by'], ['id'],
        ondelete='SET NULL'
    )

    # Create indexes for walk-in reservation columns
    op.create_index('ix_reservations_walkin', 'room_reservations', ['is_walkin'])
    op.create_index('ix_reservations_queue_position', 'room_reservations', ['queue_position'])

    # Create room_queues table for queue management
    op.create_table(
        'room_queues',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False),
        sa.Column('joined_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('estimated_ready_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('ready_timeout_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
    )

    # Create indexes on room_queues
    op.create_index('ix_queue_room_position', 'room_queues', ['room_id', 'position'])
    op.create_index('ix_queue_room_patron', 'room_queues', ['room_id', 'patron_id'])
    op.create_index('ix_queue_joined_at', 'room_queues', ['joined_at'])

    # Create room_occupancy_sensors table
    op.create_table(
        'room_occupancy_sensors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('reservation_id', sa.Integer(), nullable=True),
        sa.Column('is_occupied', sa.Boolean(), nullable=False),
        sa.Column('confidence', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('sensor_type', sa.String(50), nullable=True),
        sa.Column('detected_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('last_motion_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reservation_id'], ['room_reservations.id'], ondelete='SET NULL'),
    )

    # Create indexes on room_occupancy_sensors
    op.create_index('ix_sensor_room_time', 'room_occupancy_sensors', ['room_id', 'detected_at'])
    op.create_index('ix_sensor_is_occupied', 'room_occupancy_sensors', ['room_id', 'is_occupied'])


def downgrade() -> None:
    # Drop indexes on room_occupancy_sensors
    op.drop_index('ix_sensor_is_occupied', 'room_occupancy_sensors')
    op.drop_index('ix_sensor_room_time', 'room_occupancy_sensors')

    # Drop room_occupancy_sensors table
    op.drop_table('room_occupancy_sensors')

    # Drop indexes on room_queues
    op.drop_index('ix_queue_joined_at', 'room_queues')
    op.drop_index('ix_queue_room_patron', 'room_queues')
    op.drop_index('ix_queue_room_position', 'room_queues')

    # Drop room_queues table
    op.drop_table('room_queues')

    # Drop foreign key and indexes on room_reservations
    op.drop_index('ix_reservations_queue_position', 'room_reservations')
    op.drop_index('ix_reservations_walkin', 'room_reservations')
    op.drop_constraint('fk_room_reservations_released_early_by', 'room_reservations', type_='foreignkey')

    # Drop walk-in columns from room_reservations
    op.drop_column('room_reservations', 'occupancy_sensor_active')
    op.drop_column('room_reservations', 'queue_position')
    op.drop_column('room_reservations', 'extended_until')
    op.drop_column('room_reservations', 'released_early_by')
    op.drop_column('room_reservations', 'released_early_at')
    op.drop_column('room_reservations', 'is_walkin')

    # Drop indexes on rooms table
    op.drop_index('ix_rooms_walk_enabled', 'rooms')
    op.drop_index('ix_rooms_walkable', 'rooms')

    # Drop walk-in columns from rooms
    op.drop_column('rooms', 'enable_occupancy_sensor')
    op.drop_column('rooms', 'walkout_grace_minutes')
    op.drop_column('rooms', 'max_concurrent_walkins')
    op.drop_column('rooms', 'walk_in_duration_minutes')
    op.drop_column('rooms', 'walk_in_enabled')
    op.drop_column('rooms', 'is_walkable')
