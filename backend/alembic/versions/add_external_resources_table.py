"""Add external resources tables

Revision ID: add_external_resources_001
Revises: add_rubrics
Create Date: 2026-02-01 16:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_external_resources_001'
down_revision = 'add_rubrics'
branch_labels = None
depends_on = None


def upgrade():
    # Create external_resources table
    op.create_table(
        'external_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('source_url', sa.String(500), nullable=False),
        sa.Column('thumbnail_url', sa.String(500), nullable=True),
        sa.Column('provider', sa.String(100), nullable=True),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('difficulty', sa.String(20), nullable=True),
        sa.Column('topics', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('access_level', sa.String(20), nullable=True),
        sa.Column('estimated_minutes', sa.Integer(), nullable=True),
        sa.Column('is_featured', sa.Boolean(), nullable=True),
        sa.Column('source_organization', sa.String(200), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_external_resources_id'), 'external_resources', ['id'], unique=False)
    op.create_index(op.f('ix_external_resources_is_featured'), 'external_resources', ['is_featured'], unique=False)
    op.create_index(op.f('ix_external_resources_provider'), 'external_resources', ['provider'], unique=False)
    op.create_index(op.f('ix_external_resources_source_url'), 'external_resources', ['source_url'], unique=True)

    # Create external_resource_enrollments table
    op.create_table(
        'external_resource_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('external_resource_id', sa.Integer(), nullable=False),
        sa.Column('clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed', sa.Boolean(), nullable=True),
        sa.Column('completion_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['external_resource_id'], ['external_resources.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'external_resource_id', name='uq_external_resource_enrollment')
    )
    op.create_index(op.f('ix_external_resource_enrollments_external_resource_id'), 'external_resource_enrollments', ['external_resource_id'], unique=False)
    op.create_index(op.f('ix_external_resource_enrollments_user_id'), 'external_resource_enrollments', ['user_id'], unique=False)


def downgrade():
    # Drop indexes
    op.drop_index(op.f('ix_external_resource_enrollments_user_id'), table_name='external_resource_enrollments')
    op.drop_index(op.f('ix_external_resource_enrollments_external_resource_id'), table_name='external_resource_enrollments')

    # Drop tables
    op.drop_table('external_resource_enrollments')
    op.drop_index(op.f('ix_external_resources_source_url'), table_name='external_resources')
    op.drop_index(op.f('ix_external_resources_provider'), table_name='external_resources')
    op.drop_index(op.f('ix_external_resources_is_featured'), table_name='external_resources')
    op.drop_index(op.f('ix_external_resources_id'), table_name='external_resources')
    op.drop_table('external_resources')
