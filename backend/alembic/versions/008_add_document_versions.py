"""Add board_document_versions table for document version history.

Revision ID: 008_add_document_versions
Revises: 007_create_board_audit_logs
Create Date: 2026-02-18 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '008_add_document_versions'
down_revision = '007_create_board_audit_logs'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create board_document_versions table."""
    op.create_table(
        'board_document_versions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('document_id', sa.Integer(), nullable=False),
        sa.Column('version_number', sa.Integer(), nullable=False),
        sa.Column('file_url', sa.String(length=1000), nullable=False),
        sa.Column('file_size', sa.Integer(), nullable=True),
        sa.Column('file_type', sa.String(length=100), nullable=True),
        sa.Column('change_notes', sa.Text(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ['document_id'],
            ['board_documents.id'],
            ondelete='CASCADE',
        ),
        sa.ForeignKeyConstraint(
            ['created_by_id'],
            ['users.id'],
            ondelete='SET NULL',
        ),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_index(
        op.f('ix_board_document_versions_id'),
        'board_document_versions',
        ['id'],
        unique=False,
    )
    op.create_index(
        op.f('ix_board_document_versions_document_id'),
        'board_document_versions',
        ['document_id'],
        unique=False,
    )
    op.create_index(
        op.f('ix_board_document_versions_created_by_id'),
        'board_document_versions',
        ['created_by_id'],
        unique=False,
    )


def downgrade() -> None:
    """Drop board_document_versions table."""
    op.drop_index(
        op.f('ix_board_document_versions_created_by_id'),
        table_name='board_document_versions',
    )
    op.drop_index(
        op.f('ix_board_document_versions_document_id'),
        table_name='board_document_versions',
    )
    op.drop_index(
        op.f('ix_board_document_versions_id'),
        table_name='board_document_versions',
    )
    op.drop_table('board_document_versions')
