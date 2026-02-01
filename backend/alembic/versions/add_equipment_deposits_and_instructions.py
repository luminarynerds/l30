"""Add deposit and return instructions fields to equipment

Revision ID: e3f4a5b6c7d8
Revises: add_equipment_lending
Create Date: 2026-02-01

Adds:
- deposit_required, deposit_amount, deposit_refundable, return_instructions to equipment table
- Deposit tracking fields to equipment_checkouts table
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_equipment_deposits_instructions'
down_revision = 'add_equipment_lending'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add deposit and return instructions columns to equipment table
    op.add_column('equipment', sa.Column('deposit_required', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('equipment', sa.Column('deposit_amount', sa.Numeric(10, 2), nullable=True))
    op.add_column('equipment', sa.Column('deposit_refundable', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('equipment', sa.Column('return_instructions', sa.Text(), nullable=True))

    # Add deposit tracking columns to equipment_checkouts table
    op.add_column('equipment_checkouts', sa.Column('deposit_amount', sa.Numeric(10, 2), nullable=False, server_default='0.00'))
    op.add_column('equipment_checkouts', sa.Column('deposit_collected', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('equipment_checkouts', sa.Column('deposit_collected_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('equipment_checkouts', sa.Column('deposit_refunded', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('equipment_checkouts', sa.Column('deposit_refunded_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('equipment_checkouts', sa.Column('deposit_refund_amount', sa.Numeric(10, 2), nullable=True))
    op.add_column('equipment_checkouts', sa.Column('deposit_deduction_reason', sa.Text(), nullable=True))


def downgrade() -> None:
    # Remove deposit tracking columns from equipment_checkouts table
    op.drop_column('equipment_checkouts', 'deposit_deduction_reason')
    op.drop_column('equipment_checkouts', 'deposit_refund_amount')
    op.drop_column('equipment_checkouts', 'deposit_refunded_at')
    op.drop_column('equipment_checkouts', 'deposit_refunded')
    op.drop_column('equipment_checkouts', 'deposit_collected_at')
    op.drop_column('equipment_checkouts', 'deposit_collected')
    op.drop_column('equipment_checkouts', 'deposit_amount')

    # Remove deposit and return instructions columns from equipment table
    op.drop_column('equipment', 'return_instructions')
    op.drop_column('equipment', 'deposit_refundable')
    op.drop_column('equipment', 'deposit_amount')
    op.drop_column('equipment', 'deposit_required')
