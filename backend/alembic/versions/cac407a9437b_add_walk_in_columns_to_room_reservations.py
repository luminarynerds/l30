"""
add_walk_in_columns_to_room_reservations

Revision ID: cac407a9437b
Revises: 02db58c0b2f5
Create Date: 2026-02-06 10:50:56.596705
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'cac407a9437b'
down_revision: Union[str, None] = '02db58c0b2f5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add walk-in specific columns to room_reservations table
    op.add_column('room_reservations', sa.Column('is_walkin', sa.Boolean(), nullable=True, server_default='false'))
    op.add_column('room_reservations', sa.Column('released_early_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('room_reservations', sa.Column('released_early_by', sa.Integer(), nullable=True))
    op.add_column('room_reservations', sa.Column('extended_until', sa.DateTime(timezone=True), nullable=True))
    op.add_column('room_reservations', sa.Column('queue_position', sa.Integer(), nullable=True))
    op.add_column('room_reservations', sa.Column('occupancy_sensor_active', sa.Boolean(), nullable=True, server_default='false'))
    
    # Add foreign key constraint for released_early_by
    op.create_foreign_key(
        'room_reservations_released_early_by_fkey',
        'room_reservations', 'users',
        ['released_early_by'], ['id'],
        ondelete='SET NULL'
    )

def downgrade() -> None:
    # Drop foreign key constraint first
    op.drop_constraint('room_reservations_released_early_by_fkey', 'room_reservations', type_='foreignkey')
    
    # Drop columns in reverse order
    op.drop_column('room_reservations', 'occupancy_sensor_active')
    op.drop_column('room_reservations', 'queue_position')
    op.drop_column('room_reservations', 'extended_until')
    op.drop_column('room_reservations', 'released_early_by')
    op.drop_column('room_reservations', 'released_early_at')
    op.drop_column('room_reservations', 'is_walkin')
