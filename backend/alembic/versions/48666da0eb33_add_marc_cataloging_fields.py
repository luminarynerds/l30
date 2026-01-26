"""
Add MARC cataloging fields to indie_ebooks

Revision ID: 48666da0eb33
Revises: 70f70cbf1513
Create Date: 2026-01-24
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '48666da0eb33'
down_revision: Union[str, None] = '70f70cbf1513'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add MARC cataloging fields to indie_ebooks table
    op.add_column('indie_ebooks', sa.Column('marc_leader', sa.String(24), nullable=True))
    op.add_column('indie_ebooks', sa.Column('marc_008', sa.String(40), nullable=True))
    op.add_column('indie_ebooks', sa.Column('lcsh_subjects', postgresql.JSON(astext_type=sa.Text()), nullable=True, server_default='[]'))
    op.add_column('indie_ebooks', sa.Column('lc_call_number', sa.String(50), nullable=True))
    op.add_column('indie_ebooks', sa.Column('dewey_number', sa.String(20), nullable=True))
    op.add_column('indie_ebooks', sa.Column('marc_notes', postgresql.JSON(astext_type=sa.Text()), nullable=True, server_default='[]'))
    op.add_column('indie_ebooks', sa.Column('cataloged_by_id', sa.Integer(), nullable=True))
    op.add_column('indie_ebooks', sa.Column('cataloged_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('indie_ebooks', sa.Column('marc_exported', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('indie_ebooks', sa.Column('marc_exported_at', sa.DateTime(timezone=True), nullable=True))

    # Add foreign key for cataloged_by_id
    op.create_foreign_key(
        'fk_indie_ebooks_cataloged_by',
        'indie_ebooks',
        'users',
        ['cataloged_by_id'],
        ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    # Drop foreign key first
    op.drop_constraint('fk_indie_ebooks_cataloged_by', 'indie_ebooks', type_='foreignkey')

    # Drop all MARC columns
    op.drop_column('indie_ebooks', 'marc_exported_at')
    op.drop_column('indie_ebooks', 'marc_exported')
    op.drop_column('indie_ebooks', 'cataloged_at')
    op.drop_column('indie_ebooks', 'cataloged_by_id')
    op.drop_column('indie_ebooks', 'marc_notes')
    op.drop_column('indie_ebooks', 'dewey_number')
    op.drop_column('indie_ebooks', 'lc_call_number')
    op.drop_column('indie_ebooks', 'lcsh_subjects')
    op.drop_column('indie_ebooks', 'marc_008')
    op.drop_column('indie_ebooks', 'marc_leader')
