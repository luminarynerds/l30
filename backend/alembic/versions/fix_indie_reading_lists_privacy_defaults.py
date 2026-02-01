"""Fix indie reading lists privacy defaults

This migration addresses a privacy issue where indie reading lists were defaulting to
is_public: True. This change:

1. Changes the server default for is_public from 'true' to 'false'
2. Updates existing reading lists that have is_public=True to is_public=False
   to protect user privacy by default

Reading lists should be private by default. Users must explicitly choose to make
their reading lists public.

Revision ID: fix_indie_reading_lists_privacy
Revises: add_public_meeting_notice_compliance
Create Date: 2026-02-01
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'fix_indie_reading_lists_privacy'
down_revision: Union[str, None] = 'add_public_meeting_notice_compliance'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Update indie reading lists to default to private."""
    # Update existing reading lists that were set to public back to private
    # This protects user privacy by making them private by default
    op.execute(
        "UPDATE indie_reading_lists SET is_public = false WHERE is_public = true"
    )

    # Change the server default for is_public to false (private by default)
    op.alter_column(
        'indie_reading_lists',
        'is_public',
        existing_type=sa.Boolean(),
        server_default='false',
        nullable=False
    )


def downgrade() -> None:
    """Revert indie reading lists privacy defaults."""
    # Revert the server default back to true
    op.alter_column(
        'indie_reading_lists',
        'is_public',
        existing_type=sa.Boolean(),
        server_default='true',
        nullable=False
    )

    # Note: We don't revert the data change to false, as that was a privacy protection
    # If you absolutely need the old behavior, manually update the records
