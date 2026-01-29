"""
add_event_tags

Revision ID: add_event_tags
Revises: 74ca20767d2a
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_event_tags'
down_revision: Union[str, None] = '74ca20767d2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add tags column to events table
    op.add_column(
        'events',
        sa.Column('tags', postgresql.ARRAY(sa.String(50)), nullable=True)
    )
    # Create GIN index for efficient array queries
    op.create_index(
        'ix_events_tags',
        'events',
        ['tags'],
        postgresql_using='gin'
    )


def downgrade() -> None:
    op.drop_index('ix_events_tags', 'events')
    op.drop_column('events', 'tags')
