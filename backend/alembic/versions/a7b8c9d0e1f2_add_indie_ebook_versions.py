"""
Add indie_ebook_versions table for edit history tracking

Revision ID: a7b8c9d0e1f2
Revises: c1d2e3f4a5b6
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a7b8c9d0e1f2'
down_revision: Union[str, None] = 'c1d2e3f4a5b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create indie_ebook_versions table
    op.create_table(
        'indie_ebook_versions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('version_number', sa.Integer(), nullable=False),
        sa.Column('snapshot', postgresql.JSON(astext_type=sa.Text()), nullable=False),
        sa.Column('changed_fields', postgresql.JSON(astext_type=sa.Text()), nullable=False),
        sa.Column('changed_by_id', sa.Integer(), nullable=True),
        sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('change_reason', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebooks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='SET NULL'),
    )

    # Create indexes for efficient querying
    op.create_index('ix_indie_ebook_versions_id', 'indie_ebook_versions', ['id'])
    op.create_index('ix_indie_ebook_versions_ebook_id', 'indie_ebook_versions', ['ebook_id'])
    op.create_index('ix_indie_ebook_versions_changed_by_id', 'indie_ebook_versions', ['changed_by_id'])

    # Create unique constraint on ebook_id + version_number to ensure version numbers are unique per ebook
    op.create_unique_constraint(
        'uq_indie_ebook_versions_ebook_version',
        'indie_ebook_versions',
        ['ebook_id', 'version_number']
    )


def downgrade() -> None:
    # Drop unique constraint
    op.drop_constraint('uq_indie_ebook_versions_ebook_version', 'indie_ebook_versions', type_='unique')

    # Drop indexes
    op.drop_index('ix_indie_ebook_versions_changed_by_id', table_name='indie_ebook_versions')
    op.drop_index('ix_indie_ebook_versions_ebook_id', table_name='indie_ebook_versions')
    op.drop_index('ix_indie_ebook_versions_id', table_name='indie_ebook_versions')

    # Drop table
    op.drop_table('indie_ebook_versions')
