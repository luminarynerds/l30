"""Add genealogy training courses tables.

Revision ID: genealogy_001
Revises: d1e2f3g4h5i6
Create Date: 2026-02-08 09:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'genealogy_001'
down_revision = 'd1e2f3g4h5i6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # CourseLevel enum should already exist, just reference it

    # Create genealogy_training_courses table
    op.create_table('genealogy_training_courses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('difficulty_level', postgresql.ENUM('beginner', 'intermediate', 'advanced', name='courselevel'), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('next_session_day', sa.String(50), nullable=True),
        sa.Column('next_session_time', sa.String(50), nullable=True),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('modules', sa.String(500), nullable=True),
        sa.Column('prerequisites', sa.String(255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('max_enrollment', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_genealogy_training_courses_id', 'genealogy_training_courses', ['id'])
    op.create_index('ix_genealogy_training_courses_title', 'genealogy_training_courses', ['title'])
    op.create_index('ix_genealogy_training_courses_difficulty_level', 'genealogy_training_courses', ['difficulty_level'])
    op.create_index('ix_genealogy_training_courses_is_active', 'genealogy_training_courses', ['is_active'])

    # Create course_enrollments table
    op.create_table('course_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('course_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='registered'),
        sa.Column('completion_percentage', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('enrolled_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('attended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['course_id'], ['genealogy_training_courses.id'], ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'course_id', name='unique_enrollment')
    )
    op.create_index('ix_course_enrollments_id', 'course_enrollments', ['id'])
    op.create_index('ix_course_enrollments_user_id', 'course_enrollments', ['user_id'])
    op.create_index('ix_course_enrollments_course_id', 'course_enrollments', ['course_id'])
    op.create_index('ix_course_enrollments_status', 'course_enrollments', ['status'])


def downgrade() -> None:
    op.drop_index('ix_course_enrollments_status', 'course_enrollments')
    op.drop_index('ix_course_enrollments_course_id', 'course_enrollments')
    op.drop_index('ix_course_enrollments_user_id', 'course_enrollments')
    op.drop_index('ix_course_enrollments_id', 'course_enrollments')
    op.drop_table('course_enrollments')

    op.drop_index('ix_genealogy_training_courses_is_active', 'genealogy_training_courses')
    op.drop_index('ix_genealogy_training_courses_difficulty_level', 'genealogy_training_courses')
    op.drop_index('ix_genealogy_training_courses_title', 'genealogy_training_courses')
    op.drop_index('ix_genealogy_training_courses_id', 'genealogy_training_courses')
    op.drop_table('genealogy_training_courses')
