"""Add room reservation system enhancements

This migration adds:
1. room_waitlist - Waitlist for popular room times
2. room_prep_notes - Staff preparation notes for upcoming reservations
3. Enums for waitlist status

Revision ID: rrs001_add_room_reservation_enhancements
Revises: staff_safety_001
Create Date: 2026-02-05 18:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = 'rrs001_add_room_reservation_enhancements'
down_revision = 'staff_safety_001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enum type for room waitlist status
    op.execute("""
        CREATE TYPE roomwaitliststatus AS ENUM (
            'pending',
            'notified',
            'expired'
        )
    """)

    # Create room_waitlist table
    op.create_table(
        'room_waitlist',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('desired_start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('desired_end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'notified', 'expired', name='roomwaitliststatus'), nullable=False),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for room_waitlist
    op.create_index(
        'ix_waitlist_room_status',
        'room_waitlist',
        ['room_id', 'status'],
        unique=False
    )
    op.create_index(
        'ix_waitlist_patron_status',
        'room_waitlist',
        ['patron_id', 'status'],
        unique=False
    )
    op.create_index(
        'ix_waitlist_expires',
        'room_waitlist',
        ['expires_at', 'status'],
        unique=False
    )

    # Create room_prep_notes table
    op.create_table(
        'room_prep_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reservation_id', sa.Integer(), nullable=False),
        sa.Column('setup_instructions', sa.Text(), nullable=True),
        sa.Column('equipment_to_setup', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('special_requirements', sa.Text(), nullable=True),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('completed_by', sa.Integer(), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['reservation_id'], ['room_reservations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['completed_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create index for room_prep_notes
    op.create_index(
        'ix_prep_notes_incomplete',
        'room_prep_notes',
        ['is_completed'],
        unique=False
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_prep_notes_incomplete', table_name='room_prep_notes')

    # Drop tables
    op.drop_table('room_prep_notes')
    op.drop_table('room_waitlist')

    # Drop enum type
    op.execute('DROP TYPE roomwaitliststatus')
