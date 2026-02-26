"""Add magic link token columns to users table for passwordless login

Revision ID: 20260226_magic_link
Revises: 20260225_purchase_requests
Create Date: 2026-02-26 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '20260226_magic_link'
down_revision: Union[str, None] = '20260225_purchase_requests'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('magic_link_token', sa.String(255), nullable=True))
    op.add_column('users', sa.Column('magic_link_token_expires', sa.DateTime(timezone=True), nullable=True))
    op.create_index('ix_users_magic_link_token', 'users', ['magic_link_token'])


def downgrade() -> None:
    op.drop_index('ix_users_magic_link_token', table_name='users')
    op.drop_column('users', 'magic_link_token_expires')
    op.drop_column('users', 'magic_link_token')
