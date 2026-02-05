"""Add PTO Management system

This migration adds comprehensive PTO management:
1. pto_requests table - PTO requests with approval workflow
2. pto_approvals table - Approval history and audit trail
3. pto_balance table - PTO accrual and usage tracking
4. pto_reminders table - Balance reminders and notifications
5. pto_vacation_celebrations table - Celebration messages

Revision ID: pto001
Revises: wrm001
Create Date: 2026-02-05 17:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'pto001'
down_revision: Union[str, None] = 'wrm001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create PTO request status enum
    pto_request_status = postgresql.ENUM(
        'draft', 'submitted', 'approved', 'denied', 'cancelled',
        name='pto_request_status'
    )
    pto_request_status.create(op.get_bind())

    # Create PTO type enum
    pto_type_enum = postgresql.ENUM(
        'vacation', 'sick', 'personal', 'bereavement', 'medical',
        name='pto_type'
    )
    pto_type_enum.create(op.get_bind())

    # Create pto_requests table
    op.create_table(
        'pto_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('pto_type', pto_type_enum, nullable=False),
        sa.Column('status', pto_request_status, nullable=False),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('coverage_notes', sa.Text(), nullable=True),
        sa.Column('coverage_manager_assigned', sa.Integer(), nullable=True),
        sa.Column('delegation_notes', sa.Text(), nullable=True),
        sa.Column('auto_delegate', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('approved_by', sa.Integer(), nullable=True),
        sa.Column('approval_date', sa.DateTime(), nullable=True),
        sa.Column('denial_reason', sa.Text(), nullable=True),
        sa.Column('gradual_return_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('return_inbox_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ),
        sa.ForeignKeyConstraint(['coverage_manager_assigned'], ['user.id'], ),
        sa.ForeignKeyConstraint(['approved_by'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_pto_requests_user_id'), 'pto_requests', ['user_id'], unique=False)
    op.create_index(op.f('ix_pto_requests_status'), 'pto_requests', ['status'], unique=False)

    # Create pto_approvals table
    op.create_table(
        'pto_approvals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('approver_id', sa.Integer(), nullable=False),
        sa.Column('status', pto_request_status, nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('coverage_assessment', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ),
        sa.ForeignKeyConstraint(['approver_id'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

    # Create pto_balance table
    op.create_table(
        'pto_balance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('pto_type', pto_type_enum, nullable=False),
        sa.Column('annual_allotment', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('accrued_days', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('used_days', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('pending_days', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('carryover_days', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('carryover_limit', sa.Float(), nullable=False, server_default='5.0'),
        sa.Column('year', sa.Integer(), nullable=False),
        sa.Column('last_accrual_date', sa.DateTime(), nullable=True),
        sa.Column('last_updated', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_pto_balance_user_id'), 'pto_balance', ['user_id'], unique=False)

    # Create pto_reminders table
    op.create_table(
        'pto_reminders',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('pto_type', pto_type_enum, nullable=False),
        sa.Column('days_available', sa.Float(), nullable=False),
        sa.Column('reminder_type', sa.String(50), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('sent_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('read_at', sa.DateTime(), nullable=True),
        sa.Column('dismissed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_pto_reminders_user_id'), 'pto_reminders', ['user_id'], unique=False)

    # Create pto_vacation_celebrations table
    op.create_table(
        'pto_vacation_celebrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('celebration_message', sa.Text(), nullable=False),
        sa.Column('celebration_sent_at', sa.DateTime(), nullable=True),
        sa.Column('team_notified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('welcome_back_message', sa.Text(), nullable=True),
        sa.Column('welcome_back_sent_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('pto_request_id')
    )


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('pto_vacation_celebrations')
    op.drop_index(op.f('ix_pto_reminders_user_id'), table_name='pto_reminders')
    op.drop_table('pto_reminders')
    op.drop_index(op.f('ix_pto_balance_user_id'), table_name='pto_balance')
    op.drop_table('pto_balance')
    op.drop_table('pto_approvals')
    op.drop_index(op.f('ix_pto_requests_status'), table_name='pto_requests')
    op.drop_index(op.f('ix_pto_requests_user_id'), table_name='pto_requests')
    op.drop_table('pto_requests')

    # Drop enums
    pto_type_enum = postgresql.ENUM('vacation', 'sick', 'personal', 'bereavement', 'medical', name='pto_type')
    pto_type_enum.drop(op.get_bind())

    pto_request_status = postgresql.ENUM('draft', 'submitted', 'approved', 'denied', 'cancelled', name='pto_request_status')
    pto_request_status.drop(op.get_bind())
