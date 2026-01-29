"""Add deleted_emails table for GDPR fraud prevention

This migration adds the deleted_emails table to track hashed emails
of deleted accounts for 90-day re-registration blocking (fraud prevention).

Revision ID: add_deleted_emails
Revises: add_event_reviews
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'add_deleted_emails'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create deleted_emails table for 90-day re-registration blocking
    op.create_table(
        'deleted_emails',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email_hash', sa.String(255), nullable=False),
        sa.Column('deleted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('block_expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('deletion_type', sa.String(50), nullable=False),
        sa.Column('processed_by_staff_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for efficient lookups
    op.create_index('ix_deleted_emails_id', 'deleted_emails', ['id'])
    op.create_index('ix_deleted_emails_email_hash', 'deleted_emails', ['email_hash'], unique=True)
    op.create_index('ix_deleted_emails_block_expires_at', 'deleted_emails', ['block_expires_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_deleted_emails_block_expires_at', 'deleted_emails')
    op.drop_index('ix_deleted_emails_email_hash', 'deleted_emails')
    op.drop_index('ix_deleted_emails_id', 'deleted_emails')

    # Drop table
    op.drop_table('deleted_emails')
