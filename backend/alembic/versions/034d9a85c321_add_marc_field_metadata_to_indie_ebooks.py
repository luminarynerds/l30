"""add marc_field_metadata to indie_ebooks

Revision ID: 034d9a85c321
Revises: cac407a9437b
Create Date: 2026-02-06 11:55:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '034d9a85c321'
down_revision = 'cac407a9437b'
branch_labels = None
depends_on = None


def upgrade():
    # Add marc_field_metadata column to indie_ebooks
    op.add_column('indie_ebooks', sa.Column('marc_field_metadata', postgresql.JSON(astext_type=sa.Text()), nullable=True, server_default='{}'))


def downgrade():
    # Remove marc_field_metadata column from indie_ebooks
    op.drop_column('indie_ebooks', 'marc_field_metadata')
