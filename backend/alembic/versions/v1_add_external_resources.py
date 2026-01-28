"""Add external resources support for curated content

This migration adds support for external learning resources from providers like data.org.
It includes:
1. external_resources table - Stores metadata about external courses, toolkits, articles
2. external_resource_enrollments table - Tracks user engagement with external resources

Revision ID: v1_add_external_resources
Revises: perf001
Create Date: 2026-01-28 18:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'v1_add_external_resources'
down_revision = 'perf001'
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
        sa.Column('provider', sa.String(100), server_default='data.org'),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('difficulty', sa.String(20), server_default='beginner'),
        sa.Column('topics', postgresql.JSONB(), server_default='[]'),
        sa.Column('access_level', sa.String(20), server_default='patron'),
        sa.Column('estimated_minutes', sa.Integer(), nullable=True),
        sa.Column('is_featured', sa.Boolean(), server_default=sa.false()),
        sa.Column('source_organization', sa.String(200), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )

    # Add indexes for external_resources
    op.create_index('ix_external_resources_id', 'external_resources', ['id'])
    op.create_index('ix_external_resources_source_url', 'external_resources', ['source_url'], unique=True)
    op.create_index('ix_external_resources_provider', 'external_resources', ['provider'])
    op.create_index('ix_external_resources_is_featured', 'external_resources', ['is_featured'])
    op.create_index('ix_external_resources_difficulty', 'external_resources', ['difficulty'])

    # Create external_resource_enrollments table
    op.create_table(
        'external_resource_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('external_resource_id', sa.Integer(), nullable=False),
        sa.Column('clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed', sa.Boolean(), server_default=sa.false()),
        sa.Column('completion_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['external_resource_id'], ['external_resources.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'external_resource_id', name='uq_external_resource_enrollment')
    )

    # Add indexes for external_resource_enrollments
    op.create_index('ix_external_resource_enrollments_id', 'external_resource_enrollments', ['id'])
    op.create_index('ix_external_resource_enrollments_user_id', 'external_resource_enrollments', ['user_id'])
    op.create_index('ix_external_resource_enrollments_external_resource_id', 'external_resource_enrollments', ['external_resource_id'])
    op.create_index('ix_external_resource_enrollments_completed', 'external_resource_enrollments', ['completed'])
    op.create_index('ix_external_resource_enrollments_user_completed', 'external_resource_enrollments', ['user_id', 'completed'])


def downgrade():
    # Drop tables and indexes
    op.drop_index('ix_external_resource_enrollments_user_completed')
    op.drop_index('ix_external_resource_enrollments_completed')
    op.drop_index('ix_external_resource_enrollments_external_resource_id')
    op.drop_index('ix_external_resource_enrollments_user_id')
    op.drop_index('ix_external_resource_enrollments_id')
    op.drop_table('external_resource_enrollments')

    op.drop_index('ix_external_resources_difficulty')
    op.drop_index('ix_external_resources_is_featured')
    op.drop_index('ix_external_resources_provider')
    op.drop_index('ix_external_resources_source_url')
    op.drop_index('ix_external_resources_id')
    op.drop_table('external_resources')
