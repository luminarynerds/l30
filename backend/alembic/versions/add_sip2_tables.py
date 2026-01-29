"""
add_sip2_tables

Revision ID: add_sip2_tables
Revises: add_event_reviews
Create Date: 2026-01-29

Add tables for SIP2 self-checkout kiosk integration:
- sip2_transactions: Audit log for all SIP2 protocol transactions
- sip2_terminals: Registered terminal configuration and credentials
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_sip2_tables'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create SIP2 command type enum
    sip2_command_type = postgresql.ENUM(
        'PATRON_STATUS_REQUEST', 'CHECKOUT_REQUEST', 'CHECKIN_REQUEST',
        'BLOCK_PATRON_REQUEST', 'SC_STATUS_REQUEST', 'LOGIN_REQUEST',
        'PATRON_INFO_REQUEST', 'END_PATRON_SESSION', 'FEE_PAID',
        'ITEM_INFO_REQUEST', 'ITEM_STATUS_UPDATE', 'PATRON_ENABLE',
        'HOLD_REQUEST', 'RENEW_REQUEST', 'RENEW_ALL_REQUEST',
        'PATRON_STATUS_RESPONSE', 'CHECKOUT_RESPONSE', 'CHECKIN_RESPONSE',
        'ACS_STATUS_RESPONSE', 'LOGIN_RESPONSE', 'PATRON_INFO_RESPONSE',
        'END_SESSION_RESPONSE', 'FEE_PAID_RESPONSE', 'ITEM_INFO_RESPONSE',
        'ITEM_STATUS_UPDATE_RESPONSE', 'PATRON_ENABLE_RESPONSE',
        'HOLD_RESPONSE', 'RENEW_RESPONSE', 'RENEW_ALL_RESPONSE',
        name='sip2commandtype',
        create_type=True
    )

    # Create sip2_terminals table
    op.create_table(
        'sip2_terminals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('terminal_id', sa.String(100), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('institution_id', sa.String(100), nullable=True),
        sa.Column('password_hash', sa.String(255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allow_checkout', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allow_checkin', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allow_renewal', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allow_patron_info', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('settings', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('last_seen_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_ip', sa.String(45), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for sip2_terminals
    op.create_index('ix_sip2_terminals_id', 'sip2_terminals', ['id'])
    op.create_index('ix_sip2_terminals_terminal_id', 'sip2_terminals', ['terminal_id'], unique=True)

    # Create sip2_transactions table
    op.create_table(
        'sip2_transactions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.String(64), nullable=False),
        sa.Column('terminal_id', sa.String(100), nullable=True),
        sa.Column('institution_id', sa.String(100), nullable=True),
        sa.Column('request_id', sa.String(32), nullable=True),
        sa.Column('command', sip2_command_type, nullable=False),
        sa.Column('patron_id', sa.String(100), nullable=True),
        sa.Column('item_id', sa.String(100), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('error_message', sa.String(500), nullable=True),
        sa.Column('request_message', sa.Text(), nullable=True),
        sa.Column('response_message', sa.Text(), nullable=True),
        sa.Column('transaction_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('client_ip', sa.String(45), nullable=True),
        sa.Column('client_port', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('response_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('processing_time_ms', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for sip2_transactions
    op.create_index('ix_sip2_transactions_id', 'sip2_transactions', ['id'])
    op.create_index('ix_sip2_transactions_session_id', 'sip2_transactions', ['session_id'])
    op.create_index('ix_sip2_transactions_terminal_id', 'sip2_transactions', ['terminal_id'])
    op.create_index('ix_sip2_transactions_request_id', 'sip2_transactions', ['request_id'])
    op.create_index('ix_sip2_transactions_command', 'sip2_transactions', ['command'])
    op.create_index('ix_sip2_transactions_patron_id', 'sip2_transactions', ['patron_id'])
    op.create_index('ix_sip2_transactions_item_id', 'sip2_transactions', ['item_id'])
    op.create_index('ix_sip2_transactions_user_id', 'sip2_transactions', ['user_id'])
    op.create_index('ix_sip2_transactions_catalog_item_id', 'sip2_transactions', ['catalog_item_id'])
    op.create_index('ix_sip2_transactions_checkout_id', 'sip2_transactions', ['checkout_id'])
    op.create_index('ix_sip2_transactions_created_at', 'sip2_transactions', ['created_at'])

    # Composite indexes for common query patterns
    op.create_index('ix_sip2_session_created', 'sip2_transactions', ['session_id', 'created_at'])
    op.create_index('ix_sip2_terminal_created', 'sip2_transactions', ['terminal_id', 'created_at'])
    op.create_index('ix_sip2_patron_created', 'sip2_transactions', ['patron_id', 'created_at'])
    op.create_index('ix_sip2_command_success', 'sip2_transactions', ['command', 'success'])
    op.create_index('ix_sip2_created_command', 'sip2_transactions', ['created_at', 'command'])


def downgrade() -> None:
    # Drop sip2_transactions indexes
    op.drop_index('ix_sip2_created_command', 'sip2_transactions')
    op.drop_index('ix_sip2_command_success', 'sip2_transactions')
    op.drop_index('ix_sip2_patron_created', 'sip2_transactions')
    op.drop_index('ix_sip2_terminal_created', 'sip2_transactions')
    op.drop_index('ix_sip2_session_created', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_created_at', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_checkout_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_catalog_item_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_user_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_item_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_patron_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_command', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_request_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_terminal_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_session_id', 'sip2_transactions')
    op.drop_index('ix_sip2_transactions_id', 'sip2_transactions')

    # Drop sip2_transactions table
    op.drop_table('sip2_transactions')

    # Drop sip2_terminals indexes
    op.drop_index('ix_sip2_terminals_terminal_id', 'sip2_terminals')
    op.drop_index('ix_sip2_terminals_id', 'sip2_terminals')

    # Drop sip2_terminals table
    op.drop_table('sip2_terminals')

    # Drop enum type
    op.execute('DROP TYPE IF EXISTS sip2commandtype')
