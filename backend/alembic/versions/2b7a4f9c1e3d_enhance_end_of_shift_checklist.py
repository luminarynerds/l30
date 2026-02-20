"""
enhance_end_of_shift_checklist

Revision ID: 2b7a4f9c1e3d
Revises: f8e672d106cf
Create Date: 2026-02-20 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic
revision: str = '2b7a4f9c1e3d'
down_revision: Union[str, None] = 'f8e672d106cf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Modify shift_checklist_sessions table to add new columns
    op.add_column('shift_checklist_sessions', sa.Column('shift_end_time', sa.DateTime(timezone=True), nullable=True))
    op.add_column('shift_checklist_sessions', sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('shift_checklist_sessions', sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('shift_checklist_sessions', sa.Column('notes', sa.Text(), nullable=True))
    op.create_index(op.f('ix_shift_checklist_sessions_staff_date'), 'shift_checklist_sessions', ['staff_id', 'shift_date'], unique=False)

    # Create checklist_items table
    op.create_table(
        'checklist_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('category', postgresql.ENUM('wrap_up', 'handoff', 'tomorrow', 'mental', 'celebration', name='checklistcategory'), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('status', postgresql.ENUM('pending', 'completed', 'skipped', name='checklistitemstatus'), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['session_id'], ['shift_checklist_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_checklist_items_session_id'), 'checklist_items', ['session_id'], unique=False)
    op.create_index(op.f('ix_checklist_items_category'), 'checklist_items', ['category'], unique=False)

    # Modify daily_wins table to link to sessions and add emoji
    op.add_column('daily_wins', sa.Column('session_id', sa.Integer(), nullable=True))
    op.add_column('daily_wins', sa.Column('celebration_emoji', sa.String(10), nullable=False, server_default='🎉'))
    op.create_foreign_key('fk_daily_wins_session_id', 'daily_wins', 'shift_checklist_sessions', ['session_id'], ['id'], ondelete='CASCADE')

    # Create checklist_templates table for customization
    op.create_table(
        'checklist_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('items', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_checklist_templates_organization_id'), 'checklist_templates', ['organization_id'], unique=False)


def downgrade() -> None:
    # Drop indices
    op.drop_index(op.f('ix_checklist_templates_organization_id'), table_name='checklist_templates')
    op.drop_index(op.f('ix_checklist_items_category'), table_name='checklist_items')
    op.drop_index(op.f('ix_checklist_items_session_id'), table_name='checklist_items')
    op.drop_index(op.f('ix_shift_checklist_sessions_staff_date'), table_name='shift_checklist_sessions')

    # Drop tables
    op.drop_table('checklist_templates')
    op.drop_table('checklist_items')

    # Drop foreign key and column from daily_wins
    op.drop_constraint('fk_daily_wins_session_id', 'daily_wins', type_='foreignkey')
    op.drop_column('daily_wins', 'celebration_emoji')
    op.drop_column('daily_wins', 'session_id')

    # Drop columns from shift_checklist_sessions
    op.drop_column('shift_checklist_sessions', 'notes')
    op.drop_column('shift_checklist_sessions', 'completed_at')
    op.drop_column('shift_checklist_sessions', 'is_completed')
    op.drop_column('shift_checklist_sessions', 'shift_end_time')
