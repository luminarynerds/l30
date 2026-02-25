"""Add smart hold shelf columns to holds table.

New columns for smart hold shelf management:
- shelf_slot: Assigned shelf slot label (e.g., "A-03")
- patron_on_way: Flag when patron says they are coming
- patron_on_way_at: Timestamp of on-way notification
- no_show_count: Running total of no-show pickups by this patron-hold
- qr_pickup_code: Unique QR code for patron self-pickup

Revision ID: 20260225_smart_hold_shelf
Revises: 20260224_merge_heads
Create Date: 2026-02-25 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20260225_smart_hold_shelf'
down_revision: Union[str, None] = '20260224_merge_heads'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('holds', sa.Column('shelf_slot', sa.String(20), nullable=True))
    op.add_column('holds', sa.Column('patron_on_way', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('holds', sa.Column('patron_on_way_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('holds', sa.Column('no_show_count', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('holds', sa.Column('qr_pickup_code', sa.String(64), nullable=True))

    op.create_unique_constraint('uq_holds_qr_pickup_code', 'holds', ['qr_pickup_code'])

    op.create_index(
        'ix_holds_shelf_slot_ready',
        'holds',
        ['pickup_location_id', 'shelf_slot'],
        postgresql_where=sa.text("status = 'ready' AND shelf_slot IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index('ix_holds_shelf_slot_ready', table_name='holds')
    op.drop_constraint('uq_holds_qr_pickup_code', 'holds', type_='unique')
    op.drop_column('holds', 'qr_pickup_code')
    op.drop_column('holds', 'no_show_count')
    op.drop_column('holds', 'patron_on_way_at')
    op.drop_column('holds', 'patron_on_way')
    op.drop_column('holds', 'shelf_slot')
