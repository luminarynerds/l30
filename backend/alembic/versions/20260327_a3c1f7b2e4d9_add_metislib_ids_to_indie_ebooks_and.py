"""add metislib IDs to indie ebooks and borrows

Revision ID: a3c1f7b2e4d9
Revises: 99648f88810f
Create Date: 2026-03-27

Adds metislib_ebook_id to indie_ebooks and metislib_borrow_id to
indie_ebook_borrows so L30 can track MetisLib-side records for
borrow/return sync.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'a3c1f7b2e4d9'
down_revision: Union[str, None] = '4165f54a8ba3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('indie_ebooks', sa.Column('metislib_ebook_id', sa.Integer(), nullable=True))
    op.create_unique_constraint('uq_indie_ebooks_metislib_ebook_id', 'indie_ebooks', ['metislib_ebook_id'])
    op.create_index('ix_indie_ebooks_metislib_ebook_id', 'indie_ebooks', ['metislib_ebook_id'])

    op.add_column('indie_ebook_borrows', sa.Column('metislib_borrow_id', sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column('indie_ebook_borrows', 'metislib_borrow_id')

    op.drop_index('ix_indie_ebooks_metislib_ebook_id', table_name='indie_ebooks')
    op.drop_constraint('uq_indie_ebooks_metislib_ebook_id', 'indie_ebooks', type_='unique')
    op.drop_column('indie_ebooks', 'metislib_ebook_id')
