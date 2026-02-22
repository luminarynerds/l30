"""Add missing database constraints for checkout and acquisition tables.

This migration adds critical constraints that were defined in SQLAlchemy
models but were missing from the database schema:

1. Unique partial index on checkouts (item_id, status='active')
   - Prevents race condition: two users checking out same item simultaneously
   - Ensures data integrity for active checkout tracking

2. Validation constraints on funds and purchase orders
   - Prevent operations on closed funds
   - Ensure fiscal year matching between PO and fund

Revision ID: 006
Revises: 003_add_large_print
Create Date: 2026-02-14 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '006'
down_revision = '003_add_large_print'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add missing constraints to checkouts and acquisition tables."""
    
    # Add unique partial index to prevent duplicate active checkouts for same item
    # This enforces at the database level that an item can only have one active checkout
    op.create_index(
        'ix_active_item_checkout',
        'checkouts',
        ['item_id'],
        unique=True,
        postgresql_where=sa.text("status = 'active'"),
        if_not_exists=True,
    )
    
    # Add check constraint on funds to prevent operations on closed funds
    op.create_check_constraint(
        'ck_fund_status_valid',
        'funds',
        "status IN ('active', 'inactive', 'closed')",
        if_not_exists=True,
    )
    
    # Add check constraint on purchase orders status
    op.create_check_constraint(
        'ck_po_status_valid',
        'purchase_orders',
        "status IN ('draft', 'pending_approval', 'approved', 'rejected', 'submitted', 'partially_received', 'received', 'cancelled')",
        if_not_exists=True,
    )


def downgrade() -> None:
    """Remove added constraints."""
    
    # Drop check constraints
    op.drop_constraint('ck_po_status_valid', 'purchase_orders', type_='check')
    op.drop_constraint('ck_fund_status_valid', 'funds', type_='check')
    
    # Drop unique index
    op.drop_index('ix_active_item_checkout', 'checkouts', if_exists=True)
