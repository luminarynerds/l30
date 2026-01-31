"""Add rubrics tables for reusable assessment rubrics

Revision ID: add_rubrics
Revises:
Create Date: 2026-01-31

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'add_rubrics'
down_revision = 'cc60c5169bbe'
branch_labels = None
depends_on = None


def upgrade():
    # Create rubrics table
    op.create_table(
        'rubrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('source_url', sa.String(500), nullable=True),
        sa.Column('source_attribution', sa.Text(), nullable=True),
        sa.Column('max_score', sa.Integer(), nullable=False, server_default='4'),
        sa.Column('min_score', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('level_labels', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('tags', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('access_level', sa.String(20), nullable=False, server_default='patron'),
        sa.Column('is_published', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('course_id', sa.Integer(), nullable=True),
        sa.Column('lesson_id', sa.Integer(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_rubrics_id', 'rubrics', ['id'])
    op.create_index('ix_rubrics_category', 'rubrics', ['category'])
    op.create_index('ix_rubrics_is_published', 'rubrics', ['is_published'])
    op.create_index('ix_rubrics_is_featured', 'rubrics', ['is_featured'])
    op.create_index('ix_rubrics_course_id', 'rubrics', ['course_id'])
    op.create_index('ix_rubrics_lesson_id', 'rubrics', ['lesson_id'])

    # Create rubric_criteria table
    op.create_table(
        'rubric_criteria',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('rubric_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('levels', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('weight', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        sa.ForeignKeyConstraint(['rubric_id'], ['rubrics.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_rubric_criteria_id', 'rubric_criteria', ['id'])
    op.create_index('ix_rubric_criteria_rubric_id', 'rubric_criteria', ['rubric_id'])

    # Create rubric_assessments table
    op.create_table(
        'rubric_assessments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('rubric_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('target_identifier', sa.String(255), nullable=False),
        sa.Column('target_description', sa.Text(), nullable=True),
        sa.Column('scores', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='{}'),
        sa.Column('notes', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('overall_notes', sa.Text(), nullable=True),
        sa.Column('total_score', sa.Integer(), nullable=True),
        sa.Column('max_possible_score', sa.Integer(), nullable=True),
        sa.Column('percentage', sa.Integer(), nullable=True),
        sa.Column('is_complete', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['rubric_id'], ['rubrics.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('rubric_id', 'user_id', 'target_identifier', name='uq_rubric_assessment_target')
    )
    op.create_index('ix_rubric_assessments_id', 'rubric_assessments', ['id'])
    op.create_index('ix_rubric_assessments_rubric_id', 'rubric_assessments', ['rubric_id'])
    op.create_index('ix_rubric_assessments_user_id', 'rubric_assessments', ['user_id'])


def downgrade():
    op.drop_table('rubric_assessments')
    op.drop_table('rubric_criteria')
    op.drop_table('rubrics')
