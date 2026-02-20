"""
Create positivity entries table for staff morale tracking.

Creates table for:
- Positivity entries tracking positive patron interactions
- Staff celebrations and wins
- Thank-you notes and compliments

Revision ID: 013_create_positivity_entries_table
Revises: 012_create_literacy_resources_and_partnerships_tables
Create Date: 2026-02-20 17:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '013_create_positivity_entries_table'
down_revision: Union[str, None] = '012_create_literacy_resources_and_partnerships_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create positivity_entries table
    op.create_table(
        'positivity_entries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False, index=True),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('entry_type', sa.String(length=50), nullable=False, index=True),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False, index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    # Create compound indexes for common queries
    op.create_index('ix_positivity_entries_org_created', 'positivity_entries', ['organization_id', 'created_at'])
    op.create_index('ix_positivity_entries_user_created', 'positivity_entries', ['user_id', 'created_at'])

def downgrade() -> None:
    op.drop_index('ix_positivity_entries_user_created', table_name='positivity_entries')
    op.drop_index('ix_positivity_entries_org_created', table_name='positivity_entries')
    op.drop_table('positivity_entries')
