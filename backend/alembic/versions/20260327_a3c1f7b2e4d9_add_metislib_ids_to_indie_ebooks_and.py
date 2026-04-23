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
from sqlalchemy.exc import ProgrammingError

# revision identifiers, used by Alembic.
revision: str = 'a3c1f7b2e4d9'
down_revision: Union[str, None] = '4165f54a8ba3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None






def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise



def upgrade() -> None:
    _safe_op(op.add_column, 'indie_ebooks', sa.Column('metislib_ebook_id', sa.Integer(), nullable=True))
    _safe_op(op.create_unique_constraint, 'uq_indie_ebooks_metislib_ebook_id', 'indie_ebooks', ['metislib_ebook_id'])
    _safe_op(op.create_index, 'ix_indie_ebooks_metislib_ebook_id', 'indie_ebooks', ['metislib_ebook_id'])

    _safe_op(op.add_column, 'indie_ebook_borrows', sa.Column('metislib_borrow_id', sa.Integer(), nullable=True))


def downgrade() -> None:
    _safe_op(op.drop_column, 'indie_ebook_borrows', 'metislib_borrow_id')

    _safe_op(op.drop_index, 'ix_indie_ebooks_metislib_ebook_id', table_name='indie_ebooks')
    _safe_op(op.drop_constraint, 'uq_indie_ebooks_metislib_ebook_id', 'indie_ebooks', type_='unique')
    _safe_op(op.drop_column, 'indie_ebooks', 'metislib_ebook_id')
