"""
add_royalty_tracking_tables

Revision ID: royalty_001
Revises: 50d3b285a946
Create Date: 2026-02-04 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'royalty_001'
down_revision: Union[str, None] = '50d3b285a946'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create royalty_transactions table
    op.create_table(
        'royalty_transactions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('borrow_id', sa.Integer(), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('royalty_rate', sa.Float(), nullable=False),
        sa.Column('status', sa.Enum('pending', 'earned', 'paid', name='royaltytransactionstatus', create_type=False), nullable=False),
        sa.Column('transaction_date', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('paid_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['author_id'], ['indie_authors.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebooks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['borrow_id'], ['indie_ebook_borrows.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('borrow_id', name='uq_borrow_royalty_transaction')
    )

    # Create indexes for royalty_transactions
    op.create_index('ix_royalty_transactions_author_id', 'royalty_transactions', ['author_id'])
    op.create_index('ix_royalty_transactions_ebook_id', 'royalty_transactions', ['ebook_id'])
    op.create_index('ix_royalty_transactions_borrow_id', 'royalty_transactions', ['borrow_id'])
    op.create_index('ix_royalty_transactions_status', 'royalty_transactions', ['status'])
    op.create_index('ix_royalty_transactions_transaction_date', 'royalty_transactions', ['transaction_date'])

    # Create author_balances table
    op.create_table(
        'author_balances',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('available_balance', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('paid_balance', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('pending_payout_amount', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('total_transactions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.text('now()'), nullable=True),
        sa.Column('last_payout_date', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['author_id'], ['indie_authors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('author_id', name='uq_author_balance')
    )

    # Create indexes for author_balances
    op.create_index('ix_author_balances_author_id', 'author_balances', ['author_id'])


def downgrade() -> None:
    # Drop indexes for author_balances
    op.drop_index('ix_author_balances_author_id', table_name='author_balances')

    # Drop tables
    op.drop_table('author_balances')

    # Drop indexes for royalty_transactions
    op.drop_index('ix_royalty_transactions_transaction_date', table_name='royalty_transactions')
    op.drop_index('ix_royalty_transactions_status', table_name='royalty_transactions')
    op.drop_index('ix_royalty_transactions_borrow_id', table_name='royalty_transactions')
    op.drop_index('ix_royalty_transactions_ebook_id', table_name='royalty_transactions')
    op.drop_index('ix_royalty_transactions_author_id', table_name='royalty_transactions')

    # Drop tables
    op.drop_table('royalty_transactions')
