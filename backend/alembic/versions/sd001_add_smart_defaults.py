"""Add smart defaults to reduce clicks in LSC

Revision ID: sd001_add_smart_defaults
Revises: v1_add_external_resources
Create Date: 2026-02-04 14:35:00.000000

This migration adds:
1. pickup_location_id column to holds table
2. Relationship to branches table for holds
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'sd001_add_smart_defaults'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add pickup_location_id column to holds table
    op.add_column(
        'holds',
        sa.Column(
            'pickup_location_id',
            sa.Integer(),
            sa.ForeignKey('branches.id', ondelete='SET NULL'),
            nullable=True
        )
    )

    # Create index for better query performance
    op.create_index(
        op.f('ix_holds_pickup_location_id'),
        'holds',
        ['pickup_location_id'],
        unique=False
    )


def downgrade() -> None:
    # Drop index
    op.drop_index(op.f('ix_holds_pickup_location_id'), table_name='holds')

    # Remove pickup_location_id column
    op.drop_column('holds', 'pickup_location_id')
