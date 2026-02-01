"""Add agenda published tracking columns to board_meetings

This migration adds fields for tracking when and by whom meeting agendas were published:
- agenda_published_at: DateTime when the agenda was published
- agenda_published_by_id: Foreign key to user who published the agenda

Revision ID: bm_add_agenda_published
Revises: add_suspension_tracking_fields
Create Date: 2026-02-01
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'bm_add_agenda_published'
down_revision = 'add_suspension_tracking_fields'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add agenda_published_at column
    op.add_column(
        'board_meetings',
        sa.Column('agenda_published_at', sa.DateTime(timezone=True), nullable=True)
    )

    # Add agenda_published_by_id column
    op.add_column(
        'board_meetings',
        sa.Column('agenda_published_by_id', sa.Integer(), nullable=True)
    )

    # Create foreign key constraint for agenda_published_by_id
    op.create_foreign_key(
        'fk_board_meetings_agenda_published_by_id',
        'board_meetings',
        'users',
        ['agenda_published_by_id'],
        ['id']
    )


def downgrade() -> None:
    # Drop foreign key constraint
    op.drop_constraint(
        'fk_board_meetings_agenda_published_by_id',
        'board_meetings',
        type_='foreignkey'
    )

    # Drop columns
    op.drop_column('board_meetings', 'agenda_published_by_id')
    op.drop_column('board_meetings', 'agenda_published_at')
