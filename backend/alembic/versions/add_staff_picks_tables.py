"""Add staff picks tables

Revision ID: add_staff_picks
Revises:
Create Date: 2026-01-30

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_staff_picks'
down_revision = 'a58748924639'
branch_labels = None
depends_on = None


def upgrade():
    # Create staff_picks_lists table
    op.create_table(
        'staff_picks_lists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_staff_picks_lists_id', 'staff_picks_lists', ['id'])
    op.create_index('ix_staff_picks_lists_is_active', 'staff_picks_lists', ['is_active'])

    # Create staff_picks_items table
    op.create_table(
        'staff_picks_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('list_id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), nullable=False),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('added_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['list_id'], ['staff_picks_lists.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('list_id', 'catalog_item_id', name='uq_staff_picks_item')
    )
    op.create_index('ix_staff_picks_items_id', 'staff_picks_items', ['id'])
    op.create_index('ix_staff_picks_items_list_id', 'staff_picks_items', ['list_id'])


def downgrade():
    op.drop_table('staff_picks_items')
    op.drop_table('staff_picks_lists')
