"""
Create literacy tutor, matching, and session management tables.

Creates tables for:
- Tutor profiles and qualifications
- Tutor training records
- Tutor availability scheduling
- Tutor-learner matching
- Session scheduling and logging
- Session notes and documentation

Revision ID: 011_create_literacy_tutor_and_matching_tables
Revises: 010_create_literacy_program_tables
Create Date: 2026-02-20 14:30:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '011_create_literacy_tutor_and_matching_tables'
down_revision: Union[str, None] = '010_create_literacy_program_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create tutor and matching tables."""

    # Create enums
    op.execute(sa.text("CREATE TYPE tutor_status_enum AS ENUM ('prospective', 'in_training', 'active', 'on_leave', 'inactive', 'retired')"))
    op.execute(sa.text("CREATE TYPE qualification_type_enum AS ENUM ('high_school_diploma', 'associate_degree', 'bachelor_degree', 'master_degree', 'teaching_certificate', 'esol_certification', 'literacy_specialist', 'ged_instructor', 'special_needs_training', 'volunteer_tutor_training')"))
    op.execute(sa.text("CREATE TYPE training_topic_enum AS ENUM ('adult_learning_principles', 'phonics_instruction', 'comprehension_strategies', 'fluency_building', 'vocabulary_instruction', 'digital_literacy', 'special_needs_support', 'cultural_competency', 'classroom_management', 'assessment_basics', 'ged_curriculum', 'technology_tools', 'confidentiality_compliance')"))
    op.execute(sa.text("CREATE TYPE match_status_enum AS ENUM ('proposed', 'active', 'paused', 'ended', 'transferred')"))
    op.execute(sa.text("CREATE TYPE match_reason_enum AS ENUM ('availability', 'specialization', 'location', 'learner_preference', 'language', 'experience_level', 'personality_fit')"))
    op.execute(sa.text("CREATE TYPE session_status_enum AS ENUM ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled', 'no_show')"))
    op.execute(sa.text("CREATE TYPE attendance_status_enum AS ENUM ('attended', 'partially_attended', 'not_attended', 'cancelled_by_tutor', 'cancelled_by_learner')"))

    # Create literacy_tutors table
    op.create_table(
        'literacy_tutors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('prospective', 'in_training', 'active', 'on_leave', 'inactive', 'retired', name='tutor_status_enum', native_enum=False), nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('primary_focus', sa.String(255), nullable=True),
        sa.Column('languages_spoken', sa.String(500), nullable=True),
        sa.Column('specializations', sa.Text(), nullable=True),
        sa.Column('can_teach_ged', sa.Boolean(), default=False, nullable=False),
        sa.Column('can_teach_esol', sa.Boolean(), default=False, nullable=False),
        sa.Column('can_work_with_special_needs', sa.Boolean(), default=False, nullable=False),
        sa.Column('years_experience', sa.Integer(), nullable=True),
        sa.Column('previous_teaching_experience', sa.Text(), nullable=True),
        sa.Column('preferred_learner_level', sa.String(100), nullable=True),
        sa.Column('learner_age_preference', sa.String(100), nullable=True),
        sa.Column('primary_qualification', sa.Enum('high_school_diploma', 'associate_degree', 'bachelor_degree', 'master_degree', 'teaching_certificate', 'esol_certification', 'literacy_specialist', 'ged_instructor', 'special_needs_training', 'volunteer_tutor_training', name='qualification_type_enum', native_enum=False), nullable=True),
        sa.Column('is_certified', sa.Boolean(), default=False, nullable=False),
        sa.Column('certification_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('preferred_location', sa.String(255), nullable=True),
        sa.Column('can_teach_remote', sa.Boolean(), default=False, nullable=False),
        sa.Column('can_teach_in_person', sa.Boolean(), default=True, nullable=False),
        sa.Column('total_learners_taught', sa.Integer(), default=0, nullable=False),
        sa.Column('total_hours_taught', sa.Numeric(8, 2), default=0, nullable=False),
        sa.Column('average_learner_satisfaction', sa.Numeric(3, 2), nullable=True),
        sa.Column('learner_success_rate', sa.Numeric(5, 2), nullable=True),
        sa.Column('has_completed_mandatory_training', sa.Boolean(), default=False, nullable=False),
        sa.Column('background_check_completed', sa.Boolean(), default=False, nullable=False),
        sa.Column('background_check_date', sa.Date(), nullable=True),
        sa.Column('confidentiality_agreement_signed', sa.Boolean(), default=False, nullable=False),
        sa.Column('confidentiality_agreement_date', sa.Date(), nullable=True),
        sa.Column('bio', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id'),
    )
    op.create_index('idx_literacy_tutors_status_active', 'literacy_tutors', ['status', 'is_active'])
    op.create_index('idx_literacy_tutors_user_id', 'literacy_tutors', ['user_id'])

    # Create literacy_tutor_qualifications table
    op.create_table(
        'literacy_tutor_qualifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tutor_id', sa.Integer(), nullable=False),
        sa.Column('qualification_type', sa.Enum('high_school_diploma', 'associate_degree', 'bachelor_degree', 'master_degree', 'teaching_certificate', 'esol_certification', 'literacy_specialist', 'ged_instructor', 'special_needs_training', 'volunteer_tutor_training', name='qualification_type_enum', native_enum=False), nullable=False),
        sa.Column('issuer', sa.String(255), nullable=True),
        sa.Column('issue_date', sa.Date(), nullable=False),
        sa.Column('expiry_date', sa.Date(), nullable=True),
        sa.Column('credential_url', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['tutor_id'], ['literacy_tutors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_qual_tutor_type', 'literacy_tutor_qualifications', ['tutor_id', 'qualification_type'])

    # Create literacy_tutor_training_records table
    op.create_table(
        'literacy_tutor_training_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tutor_id', sa.Integer(), nullable=False),
        sa.Column('trainer_id', sa.Integer(), nullable=True),
        sa.Column('training_topic', sa.Enum('adult_learning_principles', 'phonics_instruction', 'comprehension_strategies', 'fluency_building', 'vocabulary_instruction', 'digital_literacy', 'special_needs_support', 'cultural_competency', 'classroom_management', 'assessment_basics', 'ged_curriculum', 'technology_tools', 'confidentiality_compliance', name='training_topic_enum', native_enum=False), nullable=False),
        sa.Column('training_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('hours_completed', sa.Numeric(4, 1), nullable=False),
        sa.Column('training_type', sa.String(50), nullable=True),
        sa.Column('training_provider', sa.String(255), nullable=True),
        sa.Column('materials_url', sa.Text(), nullable=True),
        sa.Column('certificate_url', sa.Text(), nullable=True),
        sa.Column('is_completed', sa.Boolean(), default=True, nullable=False),
        sa.Column('completion_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['tutor_id'], ['literacy_tutors.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trainer_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_training_tutor_date', 'literacy_tutor_training_records', ['tutor_id', 'training_date'])
    op.create_index('idx_literacy_training_topic', 'literacy_tutor_training_records', ['training_topic'])

    # Create literacy_tutor_availability table
    op.create_table(
        'literacy_tutor_availability',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tutor_id', sa.Integer(), nullable=False),
        sa.Column('day_of_week', sa.Integer(), nullable=False),
        sa.Column('start_time', sa.String(5), nullable=False),
        sa.Column('end_time', sa.String(5), nullable=False),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['tutor_id'], ['literacy_tutors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_availability_tutor_day', 'literacy_tutor_availability', ['tutor_id', 'day_of_week'])

    # Create literacy_tutor_matches table
    op.create_table(
        'literacy_tutor_matches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('tutor_id', sa.Integer(), nullable=False),
        sa.Column('match_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('status', sa.Enum('proposed', 'active', 'paused', 'ended', 'transferred', name='match_status_enum', native_enum=False), nullable=False),
        sa.Column('reason', sa.Enum('availability', 'specialization', 'location', 'learner_preference', 'language', 'experience_level', 'personality_fit', name='match_reason_enum', native_enum=False), nullable=True),
        sa.Column('compatibility_score', sa.Numeric(3, 2), nullable=True),
        sa.Column('score_breakdown', sa.Text(), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=True),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('end_reason', sa.String(255), nullable=True),
        sa.Column('sessions_completed', sa.Integer(), default=0, nullable=False),
        sa.Column('total_hours', sa.Numeric(8, 2), default=0, nullable=False),
        sa.Column('match_notes', sa.Text(), nullable=True),
        sa.Column('learner_feedback', sa.Text(), nullable=True),
        sa.Column('tutor_feedback', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tutor_id'], ['literacy_tutors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_match_learner_status', 'literacy_tutor_matches', ['learner_id', 'status'])
    op.create_index('idx_literacy_match_tutor_status', 'literacy_tutor_matches', ['tutor_id', 'status'])
    op.create_index('idx_literacy_match_dates', 'literacy_tutor_matches', ['start_date', 'end_date'])

    # Create literacy_session_schedules table
    op.create_table(
        'literacy_session_schedules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('match_id', sa.Integer(), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled', 'no_show', name='session_status_enum', native_enum=False), nullable=False),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('is_remote', sa.Boolean(), default=False, nullable=False),
        sa.Column('meeting_url', sa.String(500), nullable=True),
        sa.Column('learner_confirmed', sa.Boolean(), default=False, nullable=False),
        sa.Column('tutor_confirmed', sa.Boolean(), default=False, nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('session_log_id', sa.Integer(), nullable=True),
        sa.Column('rescheduled_from_id', sa.Integer(), nullable=True),
        sa.Column('reschedule_reason', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['match_id'], ['literacy_tutor_matches.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_log_id'], ['literacy_session_logs.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['rescheduled_from_id'], ['literacy_session_schedules.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_session_match_date', 'literacy_session_schedules', ['match_id', 'scheduled_date'])
    op.create_index('idx_literacy_session_scheduled_date', 'literacy_session_schedules', ['scheduled_date', 'status'])

    # Create literacy_session_logs table
    op.create_table(
        'literacy_session_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('match_id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('tutor_id', sa.Integer(), nullable=False),
        sa.Column('session_date', sa.Date(), nullable=False),
        sa.Column('actual_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_duration_minutes', sa.Integer(), nullable=True),
        sa.Column('attendance_status', sa.Enum('attended', 'partially_attended', 'not_attended', 'cancelled_by_tutor', 'cancelled_by_learner', name='attendance_status_enum', native_enum=False), nullable=False),
        sa.Column('learner_present', sa.Boolean(), default=True, nullable=False),
        sa.Column('tutor_present', sa.Boolean(), default=True, nullable=False),
        sa.Column('learner_engagement', sa.Integer(), nullable=True),
        sa.Column('learner_focus', sa.Integer(), nullable=True),
        sa.Column('progress_observed', sa.Integer(), nullable=True),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('is_remote', sa.Boolean(), default=False, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['match_id'], ['literacy_tutor_matches.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tutor_id'], ['literacy_tutors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_session_log_learner_date', 'literacy_session_logs', ['learner_id', 'session_date'])
    op.create_index('idx_literacy_session_log_tutor_date', 'literacy_session_logs', ['tutor_id', 'session_date'])
    op.create_index('idx_literacy_session_log_match_date', 'literacy_session_logs', ['match_id', 'session_date'])

    # Create literacy_session_notes table
    op.create_table(
        'literacy_session_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('topics_covered', sa.Text(), nullable=True),
        sa.Column('activities_conducted', sa.Text(), nullable=True),
        sa.Column('skills_practiced', sa.Text(), nullable=True),
        sa.Column('progress_notes', sa.Text(), nullable=True),
        sa.Column('homework_assigned', sa.Text(), nullable=True),
        sa.Column('homework_from_previous', sa.Text(), nullable=True),
        sa.Column('next_lesson_focus', sa.Text(), nullable=True),
        sa.Column('learner_mood', sa.String(50), nullable=True),
        sa.Column('learner_feedback', sa.Text(), nullable=True),
        sa.Column('behavioral_notes', sa.Text(), nullable=True),
        sa.Column('resources_used', sa.Text(), nullable=True),
        sa.Column('tutor_notes', sa.Text(), nullable=True),
        sa.Column('recommended_adjustments', sa.Text(), nullable=True),
        sa.Column('concerns', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['literacy_session_logs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id'),
    )


def downgrade() -> None:
    """Downgrade tutor and matching tables."""

    # Drop tables
    op.drop_table('literacy_session_notes')
    op.drop_index('idx_literacy_session_log_learner_date', table_name='literacy_session_logs')
    op.drop_index('idx_literacy_session_log_tutor_date', table_name='literacy_session_logs')
    op.drop_index('idx_literacy_session_log_match_date', table_name='literacy_session_logs')
    op.drop_table('literacy_session_logs')
    op.drop_index('idx_literacy_session_match_date', table_name='literacy_session_schedules')
    op.drop_index('idx_literacy_session_scheduled_date', table_name='literacy_session_schedules')
    op.drop_table('literacy_session_schedules')
    op.drop_index('idx_literacy_match_learner_status', table_name='literacy_tutor_matches')
    op.drop_index('idx_literacy_match_tutor_status', table_name='literacy_tutor_matches')
    op.drop_index('idx_literacy_match_dates', table_name='literacy_tutor_matches')
    op.drop_table('literacy_tutor_matches')
    op.drop_index('idx_literacy_availability_tutor_day', table_name='literacy_tutor_availability')
    op.drop_table('literacy_tutor_availability')
    op.drop_index('idx_literacy_training_tutor_date', table_name='literacy_tutor_training_records')
    op.drop_index('idx_literacy_training_topic', table_name='literacy_tutor_training_records')
    op.drop_table('literacy_tutor_training_records')
    op.drop_index('idx_literacy_qual_tutor_type', table_name='literacy_tutor_qualifications')
    op.drop_table('literacy_tutor_qualifications')
    op.drop_index('idx_literacy_tutors_status_active', table_name='literacy_tutors')
    op.drop_index('idx_literacy_tutors_user_id', table_name='literacy_tutors')
    op.drop_table('literacy_tutors')

    # Drop enums
    op.execute(sa.text("DROP TYPE IF EXISTS attendance_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS session_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS match_reason_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS match_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS training_topic_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS qualification_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS tutor_status_enum"))
