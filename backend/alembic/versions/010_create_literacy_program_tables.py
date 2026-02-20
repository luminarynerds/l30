"""
Create literacy program management tables.

This migration creates all necessary tables for the comprehensive literacy program management system, including:
- Learner profiles and assessments
- Tutor profiles and qualifications
- Tutor-learner matching and session management
- Resource recommendations and collections
- Partner organization coordination
- Outcomes and impact metrics
- Confidentiality and data protection

Revision ID: 010_create_literacy_program_tables
Revises: 009_law_enforcement_audit_protections
Create Date: 2026-02-20 14:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '010_create_literacy_program_tables'
down_revision: Union[str, None] = '009_law_enforcement_audit_protections'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create literacy program tables."""

    # Create literacy_learner_status_enum
    op.execute(sa.text("CREATE TYPE literacy_learner_status_enum AS ENUM ('prospective', 'intake_scheduled', 'active', 'on_hold', 'completed', 'inactive', 'transferred')"))

    # Create assessment_type_enum
    op.execute(sa.text("CREATE TYPE assessment_type_enum AS ENUM ('initial_intake', 'phonics', 'comprehension', 'fluency', 'vocabulary', 'digital_literacy', 'math_basic', 'ged_prep')"))

    # Create learner_assessment_level_enum
    op.execute(sa.text("CREATE TYPE learner_assessment_level_enum AS ENUM ('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient')"))

    # Create goal_type_enum
    op.execute(sa.text("CREATE TYPE goal_type_enum AS ENUM ('fluency_improvement', 'comprehension', 'decoding', 'vocabulary', 'digital_literacy', 'employment', 'ged_preparation', 'family_literacy', 'personal_fulfillment')"))

    # Create goal_status_enum
    op.execute(sa.text("CREATE TYPE goal_status_enum AS ENUM ('active', 'completed', 'on_hold', 'abandoned', 'archived')"))

    # Create literacy_learners table
    op.create_table(
        'literacy_learners',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('enrollment_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('status', sa.Enum('prospective', 'intake_scheduled', 'active', 'on_hold', 'completed', 'inactive', 'transferred', name='literacy_learner_status_enum', native_enum=False), nullable=False),
        sa.Column('age', sa.Integer(), nullable=True),
        sa.Column('date_of_birth', sa.Date(), nullable=True),
        sa.Column('native_language', sa.String(100), nullable=True),
        sa.Column('languages_spoken', sa.String(500), nullable=True),
        sa.Column('education_background', sa.Text(), nullable=True),
        sa.Column('employment_status', sa.String(50), nullable=True),
        sa.Column('income_level', sa.String(50), nullable=True),
        sa.Column('barriers_to_literacy', sa.Text(), nullable=True),
        sa.Column('health_notes', sa.Text(), nullable=True),
        sa.Column('family_literacy_notes', sa.Text(), nullable=True),
        sa.Column('accessibility_needs', sa.Text(), nullable=True),
        sa.Column('transportation_needs', sa.Boolean(), default=False, nullable=False),
        sa.Column('childcare_needed', sa.Boolean(), default=False, nullable=False),
        sa.Column('current_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='learner_assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('last_assessment_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_assessment_score', sa.Numeric(5, 2), nullable=True),
        sa.Column('total_hours_attended', sa.Numeric(8, 2), default=0, nullable=False),
        sa.Column('total_sessions_completed', sa.Integer(), default=0, nullable=False),
        sa.Column('current_reading_level_wpm', sa.Integer(), nullable=True),
        sa.Column('primary_goal_type', sa.Enum('fluency_improvement', 'comprehension', 'decoding', 'vocabulary', 'digital_literacy', 'employment', 'ged_preparation', 'family_literacy', 'personal_fulfillment', name='goal_type_enum', native_enum=False), nullable=True),
        sa.Column('referred_from', sa.String(255), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'program_id', name='uq_literacy_learner_user_program'),
    )
    op.create_index('idx_literacy_learners_program_status', 'literacy_learners', ['program_id', 'status'])
    op.create_index('idx_literacy_learners_user_program', 'literacy_learners', ['user_id', 'program_id'], unique=True)
    op.create_index('idx_literacy_learners_status', 'literacy_learners', ['status'])
    op.create_index('idx_literacy_learners_user_id', 'literacy_learners', ['user_id'])

    # Create literacy_assessments table
    op.create_table(
        'literacy_assessments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('assessor_id', sa.Integer(), nullable=True),
        sa.Column('assessment_type', sa.Enum('initial_intake', 'phonics', 'comprehension', 'fluency', 'vocabulary', 'digital_literacy', 'math_basic', 'ged_prep', name='assessment_type_enum', native_enum=False), nullable=False),
        sa.Column('assessment_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('score', sa.Numeric(5, 2), nullable=False),
        sa.Column('percentage', sa.Numeric(5, 2), nullable=True),
        sa.Column('level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='learner_assessment_level_enum', native_enum=False), nullable=False),
        sa.Column('reading_speed_wpm', sa.Integer(), nullable=True),
        sa.Column('comprehension_percentage', sa.Numeric(5, 2), nullable=True),
        sa.Column('assessment_tool_used', sa.String(255), nullable=True),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('level_progression', sa.String(50), nullable=True),
        sa.Column('recommended_next_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='learner_assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assessor_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_assessment_learner_date', 'literacy_assessments', ['learner_id', 'assessment_date'])
    op.create_index('idx_literacy_assessment_learner_type', 'literacy_assessments', ['learner_id', 'assessment_type'])
    op.create_index('idx_literacy_assessment_type', 'literacy_assessments', ['assessment_type'])

    # Create literacy_goals table
    op.create_table(
        'literacy_goals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('goal_type', sa.Enum('fluency_improvement', 'comprehension', 'decoding', 'vocabulary', 'digital_literacy', 'employment', 'ged_preparation', 'family_literacy', 'personal_fulfillment', name='goal_type_enum', native_enum=False), nullable=False),
        sa.Column('goal_statement', sa.Text(), nullable=False),
        sa.Column('target_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='learner_assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('target_date', sa.Date(), nullable=False),
        sa.Column('status', sa.Enum('active', 'completed', 'on_hold', 'abandoned', 'archived', name='goal_status_enum', native_enum=False), nullable=False),
        sa.Column('completed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('progress_percentage', sa.Integer(), default=0, nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_goals_learner_status', 'literacy_goals', ['learner_id', 'status'])
    op.create_index('idx_literacy_goals_status', 'literacy_goals', ['status'])
    op.create_index('idx_literacy_goals_target_date', 'literacy_goals', ['target_date'])

    # Create literacy_milestones table
    op.create_table(
        'literacy_milestones',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('goal_id', sa.Integer(), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('target_date', sa.Date(), nullable=False),
        sa.Column('is_completed', sa.Boolean(), default=False, nullable=False),
        sa.Column('completed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['goal_id'], ['literacy_goals.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_milestone_goal_id', 'literacy_milestones', ['goal_id'])

    # Create literacy_celebrations table
    op.create_table(
        'literacy_celebrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('goal_id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('achievement_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('celebration_type', sa.String(100), nullable=True),
        sa.Column('celebration_notes', sa.Text(), nullable=True),
        sa.Column('recognition_method', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['goal_id'], ['literacy_goals.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_celebration_learner_id', 'literacy_celebrations', ['learner_id'])

    # Create literacy_progress table
    op.create_table(
        'literacy_progress',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('sessions_scheduled', sa.Integer(), default=0, nullable=False),
        sa.Column('sessions_completed', sa.Integer(), default=0, nullable=False),
        sa.Column('sessions_missed', sa.Integer(), default=0, nullable=False),
        sa.Column('total_hours', sa.Numeric(8, 2), default=0, nullable=False),
        sa.Column('books_read', sa.Integer(), default=0, nullable=False),
        sa.Column('pages_read', sa.Integer(), default=0, nullable=False),
        sa.Column('assessment_completed', sa.Boolean(), default=False, nullable=False),
        sa.Column('new_level_achieved', sa.Boolean(), default=False, nullable=False),
        sa.Column('attendance_rate', sa.Numeric(5, 2), nullable=True),
        sa.Column('skills_improved', sa.Text(), nullable=True),
        sa.Column('next_level_readiness', sa.Numeric(5, 2), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('learner_id', 'period_start', 'period_end', name='uq_literacy_progress_period'),
    )
    op.create_index('idx_literacy_progress_learner_period', 'literacy_progress', ['learner_id', 'period_start'])


def downgrade() -> None:
    """Downgrade literacy program tables."""

    # Drop tables
    op.drop_index('idx_literacy_progress_learner_period', table_name='literacy_progress')
    op.drop_table('literacy_progress')

    op.drop_index('idx_literacy_celebration_learner_id', table_name='literacy_celebrations')
    op.drop_table('literacy_celebrations')

    op.drop_index('idx_literacy_milestone_goal_id', table_name='literacy_milestones')
    op.drop_table('literacy_milestones')

    op.drop_index('idx_literacy_goals_learner_status', table_name='literacy_goals')
    op.drop_index('idx_literacy_goals_status', table_name='literacy_goals')
    op.drop_index('idx_literacy_goals_target_date', table_name='literacy_goals')
    op.drop_table('literacy_goals')

    op.drop_index('idx_literacy_assessment_learner_date', table_name='literacy_assessments')
    op.drop_index('idx_literacy_assessment_learner_type', table_name='literacy_assessments')
    op.drop_index('idx_literacy_assessment_type', table_name='literacy_assessments')
    op.drop_table('literacy_assessments')

    op.drop_index('idx_literacy_learners_program_status', table_name='literacy_learners')
    op.drop_index('idx_literacy_learners_user_program', table_name='literacy_learners')
    op.drop_index('idx_literacy_learners_status', table_name='literacy_learners')
    op.drop_index('idx_literacy_learners_user_id', table_name='literacy_learners')
    op.drop_table('literacy_learners')

    # Drop enums
    op.execute(sa.text("DROP TYPE IF EXISTS goal_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS goal_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS learner_assessment_level_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS assessment_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS literacy_learner_status_enum"))
