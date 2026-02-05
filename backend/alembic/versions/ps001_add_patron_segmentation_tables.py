"""
Add patron segmentation tables for tags and groups

Revision ID: ps001_add_patron_segmentation
Revises: 00_000_merge_all_branches_consolidate
Create Date: 2026-02-03

Adds tables for patron tagging and grouping:
- patron_tags_definitions: Tag definitions (Senior, Student, VIP, etc.)
- patron_tags: Junction table linking patrons to tags
- patron_groups: Group definitions (Book Club, Summer Reading, etc.)
- patron_group_members: Junction table linking patrons to groups
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'ps001_add_patron_segmentation'
down_revision: Union[str, None] = '00_000_merge_all_branches_consolidate'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create patron_tags_definitions table
    op.create_table(
        'patron_tags_definitions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('color', sa.String(20), nullable=False, server_default='blue'),
        sa.Column('description', sa.String(255), nullable=True),
        sa.Column('is_custom', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('name', name='uq_patron_tags_definitions_name')
    )
    op.create_index('ix_patron_tags_definitions_id', 'patron_tags_definitions', ['id'])
    op.create_index('ix_patron_tags_definitions_name', 'patron_tags_definitions', ['name'])

    # Create patron_tags junction table
    op.create_table(
        'patron_tags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('tag_id', sa.Integer(), nullable=False),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('assigned_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.String(255), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tag_id'], ['patron_tags_definitions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('patron_id', 'tag_id', name='uq_patron_tag')
    )
    op.create_index('ix_patron_tags_id', 'patron_tags', ['id'])
    op.create_index('ix_patron_tags_patron_id', 'patron_tags', ['patron_id'])
    op.create_index('ix_patron_tags_tag_id', 'patron_tags', ['tag_id'])

    # Create patron_groups table
    op.create_table(
        'patron_groups',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(150), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('allow_self_join', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('max_members', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_patron_groups_id', 'patron_groups', ['id'])
    op.create_index('ix_patron_groups_name', 'patron_groups', ['name'])

    # Create patron_group_members junction table
    op.create_table(
        'patron_group_members',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('group_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('joined_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('added_by_id', sa.Integer(), nullable=True),
        sa.Column('role', sa.String(50), nullable=True),
        sa.Column('notes', sa.String(255), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['group_id'], ['patron_groups.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('group_id', 'patron_id', name='uq_group_patron')
    )
    op.create_index('ix_patron_group_members_id', 'patron_group_members', ['id'])
    op.create_index('ix_patron_group_members_group_id', 'patron_group_members', ['group_id'])
    op.create_index('ix_patron_group_members_patron_id', 'patron_group_members', ['patron_id'])

    # Seed default system tags
    op.execute("""
        INSERT INTO patron_tags_definitions (name, color, description, is_custom, is_active)
        VALUES
            ('Senior', 'purple', 'Senior citizen patron (65+)', false, true),
            ('Student', 'blue', 'Student patron', false, true),
            ('Staff', 'green', 'Library staff member', false, true),
            ('Teacher', 'teal', 'Teacher or educator', false, true),
            ('Volunteer', 'orange', 'Library volunteer', false, true),
            ('VIP', 'yellow', 'VIP patron', false, true),
            ('New Member', 'pink', 'Recently joined patron', false, true)
    """)


def downgrade() -> None:
    # Drop indexes and tables in reverse order
    op.drop_index('ix_patron_group_members_patron_id', table_name='patron_group_members')
    op.drop_index('ix_patron_group_members_group_id', table_name='patron_group_members')
    op.drop_index('ix_patron_group_members_id', table_name='patron_group_members')
    op.drop_table('patron_group_members')

    op.drop_index('ix_patron_groups_name', table_name='patron_groups')
    op.drop_index('ix_patron_groups_id', table_name='patron_groups')
    op.drop_table('patron_groups')

    op.drop_index('ix_patron_tags_tag_id', table_name='patron_tags')
    op.drop_index('ix_patron_tags_patron_id', table_name='patron_tags')
    op.drop_index('ix_patron_tags_id', table_name='patron_tags')
    op.drop_table('patron_tags')

    op.drop_index('ix_patron_tags_definitions_name', table_name='patron_tags_definitions')
    op.drop_index('ix_patron_tags_definitions_id', table_name='patron_tags_definitions')
    op.drop_table('patron_tags_definitions')
