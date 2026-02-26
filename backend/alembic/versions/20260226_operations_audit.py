"""
Add operations audit logging tables for long-term forensic analysis

Revision ID: 20260226_operations_audit
Revises: merge_all_heads_20260221
Create Date: 2026-02-26 00:00:00.000000

Creates:
- operations_audit_log: append-only log for all operationally significant events
- policy_change_log: dedicated table for tracking configuration changes

These tables are designed to answer future questions about library operations
without relying on foreign keys that might be nulled by cascading deletes.
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = '20260226_operations_audit'
down_revision: Union[str, None] = 'merge_all_heads_20260221'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create operations_audit_log table
    op.create_table(
        'operations_audit_log',
        sa.Column('id', sa.Integer(), nullable=False, autoincrement=True),

        # What happened
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('operation_type', sa.String(length=80), nullable=False),

        # Who was involved (denormalized snapshots)
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('patron_identifier', sa.String(length=255), nullable=True),
        sa.Column('staff_id', sa.Integer(), nullable=True),
        sa.Column('staff_identifier', sa.String(length=255), nullable=True),

        # What was affected
        sa.Column('item_id', sa.Integer(), nullable=True),
        sa.Column('item_identifier', sa.String(length=255), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('fine_id', sa.Integer(), nullable=True),
        sa.Column('hold_id', sa.Integer(), nullable=True),

        # Financial impact
        sa.Column('amount_cents', sa.Integer(), nullable=True),

        # State snapshots
        sa.Column('before_state', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('after_state', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Context
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('correlation_id', sa.String(length=36), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('user_agent', sa.String(length=500), nullable=True),

        # When
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),

        sa.PrimaryKeyConstraint('id'),
    )

    # Create indexes for common access patterns
    op.create_index('ix_ops_audit_category_ts', 'operations_audit_log', ['category', 'created_at'])
    op.create_index('ix_ops_audit_operation_ts', 'operations_audit_log', ['operation_type', 'created_at'])
    op.create_index('ix_ops_audit_patron', 'operations_audit_log', ['patron_id', 'created_at'])
    op.create_index('ix_ops_audit_staff', 'operations_audit_log', ['staff_id', 'created_at'])
    op.create_index('ix_ops_audit_item', 'operations_audit_log', ['item_id', 'created_at'])
    op.create_index('ix_ops_audit_correlation', 'operations_audit_log', ['correlation_id'])
    op.create_index('ix_ops_audit_created_at', 'operations_audit_log', ['created_at'])
    # For financial auditing: all fine operations by staff
    op.create_index(
        'ix_ops_audit_fine_staff',
        'operations_audit_log',
        ['staff_id', 'created_at'],
        postgresql_where="category = 'FINE'"
    )

    # Create policy_change_log table
    op.create_table(
        'policy_change_log',
        sa.Column('id', sa.Integer(), nullable=False, autoincrement=True),

        # What policy changed
        sa.Column('policy_type', sa.String(length=80), nullable=False),
        sa.Column('policy_name', sa.String(length=255), nullable=False),

        # Who changed it
        sa.Column('changed_by_staff_id', sa.Integer(), nullable=True),
        sa.Column('changed_by_identifier', sa.String(length=255), nullable=True),

        # What changed
        sa.Column('before_value', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('after_value', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('fields_changed', postgresql.JSONB(astext_type=sa.Text()), nullable=True),

        # Context
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),

        # When
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),

        sa.PrimaryKeyConstraint('id'),
    )

    # Create indexes
    op.create_index('ix_policy_change_ts', 'policy_change_log', ['created_at'])
    op.create_index('ix_policy_change_type', 'policy_change_log', ['policy_type', 'created_at'])
    op.create_index('ix_policy_change_staff', 'policy_change_log', ['changed_by_staff_id', 'created_at'])


def downgrade() -> None:
    op.drop_index('ix_policy_change_staff', table_name='policy_change_log')
    op.drop_index('ix_policy_change_type', table_name='policy_change_log')
    op.drop_index('ix_policy_change_ts', table_name='policy_change_log')
    op.drop_table('policy_change_log')

    op.drop_index('ix_ops_audit_fine_staff', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_created_at', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_correlation', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_item', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_staff', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_patron', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_operation_ts', table_name='operations_audit_log')
    op.drop_index('ix_ops_audit_category_ts', table_name='operations_audit_log')
    op.drop_table('operations_audit_log')
