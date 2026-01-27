"""
Add production readiness fixes for database layer

This migration addresses several production readiness concerns:

1. Missing cascade delete on circulation models (checkouts, holds, fines)
   - Adds ON DELETE SET NULL for checkouts/holds to preserve audit trail
   - Prevents orphaned records when users or items are deleted

2. Missing index on holds.status for efficient status queries

3. Missing index on fines.status for efficient fine queries

4. Missing composite index on holds (user_id, status) for patron hold queries

Revision ID: g5h6i7j8k9l0
Revises: f4a5b6c7d8e9
Create Date: 2026-01-27
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'g5h6i7j8k9l0'
down_revision: Union[str, None] = 'f4a5b6c7d8e9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ==========================================================================
    # ADD MISSING SINGLE-COLUMN INDEXES
    # ==========================================================================

    # holds.status - for efficient status filtering queries
    op.create_index('ix_holds_status', 'holds', ['status'])

    # fines.status - for efficient fine status queries (individual index)
    op.create_index('ix_fines_status', 'fines', ['status'])

    # ==========================================================================
    # ADD MISSING COMPOSITE INDEXES
    # ==========================================================================

    # holds: user + status for patron hold queries
    op.create_index(
        'ix_holds_user_id_status',
        'holds',
        ['user_id', 'status']
    )

    # ==========================================================================
    # UPDATE FOREIGN KEY CONSTRAINTS WITH ON DELETE BEHAVIOR
    # These prevent orphaned records while preserving audit trails
    # ==========================================================================

    # checkouts.user_id - SET NULL to preserve checkout history
    op.drop_constraint('checkouts_user_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_user_id_fkey',
        'checkouts', 'users',
        ['user_id'], ['id'],
        ondelete='SET NULL'
    )
    # Need to make user_id nullable for SET NULL to work
    op.alter_column('checkouts', 'user_id', nullable=True)

    # checkouts.item_id - SET NULL (already nullable, just update FK constraint)
    op.drop_constraint('checkouts_item_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_item_id_fkey',
        'checkouts', 'catalog_items',
        ['item_id'], ['id'],
        ondelete='SET NULL'
    )

    # checkouts.item_copy_id - SET NULL (already nullable, just update FK constraint)
    op.drop_constraint('checkouts_item_copy_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_item_copy_id_fkey',
        'checkouts', 'item_copies',
        ['item_copy_id'], ['id'],
        ondelete='SET NULL'
    )

    # holds.user_id - SET NULL to preserve hold history
    op.drop_constraint('holds_user_id_fkey', 'holds', type_='foreignkey')
    op.create_foreign_key(
        'holds_user_id_fkey',
        'holds', 'users',
        ['user_id'], ['id'],
        ondelete='SET NULL'
    )
    # Need to make user_id nullable for SET NULL to work
    op.alter_column('holds', 'user_id', nullable=True)

    # holds.item_id - SET NULL to preserve hold history
    op.drop_constraint('holds_item_id_fkey', 'holds', type_='foreignkey')
    op.create_foreign_key(
        'holds_item_id_fkey',
        'holds', 'catalog_items',
        ['item_id'], ['id'],
        ondelete='SET NULL'
    )
    # Need to make item_id nullable for SET NULL to work
    op.alter_column('holds', 'item_id', nullable=True)

    # fines.user_id - SET NULL to preserve fine history for accounting
    op.drop_constraint('fines_user_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_user_id_fkey',
        'fines', 'users',
        ['user_id'], ['id'],
        ondelete='SET NULL'
    )
    # Need to make user_id nullable for SET NULL to work
    op.alter_column('fines', 'user_id', nullable=True)

    # fines.checkout_id - SET NULL (already nullable, just update FK constraint)
    op.drop_constraint('fines_checkout_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_checkout_id_fkey',
        'fines', 'checkouts',
        ['checkout_id'], ['id'],
        ondelete='SET NULL'
    )

    # fines.waived_by_id - SET NULL (already nullable, just update FK constraint)
    op.drop_constraint('fines_waived_by_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_waived_by_id_fkey',
        'fines', 'users',
        ['waived_by_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    # ==========================================================================
    # RESTORE ORIGINAL FOREIGN KEY CONSTRAINTS (NO ON DELETE)
    # ==========================================================================

    # fines.waived_by_id
    op.drop_constraint('fines_waived_by_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_waived_by_id_fkey',
        'fines', 'users',
        ['waived_by_id'], ['id']
    )

    # fines.checkout_id
    op.drop_constraint('fines_checkout_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_checkout_id_fkey',
        'fines', 'checkouts',
        ['checkout_id'], ['id']
    )

    # fines.user_id
    op.alter_column('fines', 'user_id', nullable=False)
    op.drop_constraint('fines_user_id_fkey', 'fines', type_='foreignkey')
    op.create_foreign_key(
        'fines_user_id_fkey',
        'fines', 'users',
        ['user_id'], ['id']
    )

    # holds.item_id
    op.alter_column('holds', 'item_id', nullable=False)
    op.drop_constraint('holds_item_id_fkey', 'holds', type_='foreignkey')
    op.create_foreign_key(
        'holds_item_id_fkey',
        'holds', 'catalog_items',
        ['item_id'], ['id']
    )

    # holds.user_id
    op.alter_column('holds', 'user_id', nullable=False)
    op.drop_constraint('holds_user_id_fkey', 'holds', type_='foreignkey')
    op.create_foreign_key(
        'holds_user_id_fkey',
        'holds', 'users',
        ['user_id'], ['id']
    )

    # checkouts.item_copy_id
    op.drop_constraint('checkouts_item_copy_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_item_copy_id_fkey',
        'checkouts', 'item_copies',
        ['item_copy_id'], ['id']
    )

    # checkouts.item_id
    op.drop_constraint('checkouts_item_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_item_id_fkey',
        'checkouts', 'catalog_items',
        ['item_id'], ['id']
    )

    # checkouts.user_id
    op.alter_column('checkouts', 'user_id', nullable=False)
    op.drop_constraint('checkouts_user_id_fkey', 'checkouts', type_='foreignkey')
    op.create_foreign_key(
        'checkouts_user_id_fkey',
        'checkouts', 'users',
        ['user_id'], ['id']
    )

    # ==========================================================================
    # DROP INDEXES
    # ==========================================================================

    op.drop_index('ix_holds_user_id_status', table_name='holds')
    op.drop_index('ix_fines_status', table_name='fines')
    op.drop_index('ix_holds_status', table_name='holds')
