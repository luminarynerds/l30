"""
Create literacy resources, partnerships, outcomes, and confidentiality tables.

Creates tables for:
- Literacy resources and recommendations
- Curated collections
- Partner organization coordination
- Learner referrals
- Learner outcomes and impact metrics
- Cohorts and impact tracking
- Confidentiality and audit logging
- Consent management

Revision ID: 012_create_literacy_resources_and_partnerships_tables
Revises: 011_create_literacy_tutor_and_matching_tables
Create Date: 2026-02-20 15:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '012_create_literacy_resources_and_partnerships_tables'
down_revision: Union[str, None] = '011_create_literacy_tutor_and_matching_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create resource, partnership, outcome, and confidentiality tables."""

    # Create enums for resources
    op.execute(sa.text("CREATE TYPE resource_type_enum AS ENUM ('book', 'audiobook', 'digital_material', 'worksheet', 'assessment_tool', 'learning_video', 'interactive_tool', 'article', 'guide', 'exercise_set')"))
    op.execute(sa.text("CREATE TYPE resource_format_enum AS ENUM ('print', 'digital', 'audio', 'video', 'interactive', 'hybrid')"))
    op.execute(sa.text("CREATE TYPE assessment_level_enum AS ENUM ('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient')"))
    op.execute(sa.text("CREATE TYPE resource_theme_enum AS ENUM ('fiction_general', 'mystery', 'romance', 'science_fiction', 'fantasy', 'biography', 'history', 'science', 'nature', 'cooking', 'travel', 'business', 'self_help', 'poetry', 'graphic_novel')"))

    # Create enums for partnerships
    op.execute(sa.text("CREATE TYPE partner_type_enum AS ENUM ('school', 'school_district', 'social_service', 'community_center', 'corporate', 'nonprofit', 'government_agency', 'community_college', 'adult_education_program', 'esl_program', 'ged_program', 'job_training')"))
    op.execute(sa.text("CREATE TYPE partnership_type_enum AS ENUM ('referral', 'co_instruction', 'facility_share', 'resource_share', 'volunteer_recruitment', 'ged_pathway', 'family_literacy', 'employer_program')"))
    op.execute(sa.text("CREATE TYPE referral_status_enum AS ENUM ('referred', 'accepted', 'enrolled', 'completed', 'unsuccessful', 'withdrawn')"))

    # Create enums for outcomes
    op.execute(sa.text("CREATE TYPE outcome_type_enum AS ENUM ('ged_passed', 'ged_failed', 'high_school_equivalent', 'employment_gained', 'employment_promoted', 'college_acceptance', 'certification_earned', 'level_advancement', 'goal_completed', 'program_completion', 'family_literacy')"))
    op.execute(sa.text("CREATE TYPE outcome_category_enum AS ENUM ('educational', 'employment', 'personal_development', 'family', 'community')"))
    op.execute(sa.text("CREATE TYPE reporting_period_enum AS ENUM ('monthly', 'quarterly', 'semi_annual', 'annual')"))

    # Create enums for confidentiality
    op.execute(sa.text("CREATE TYPE audit_action_enum AS ENUM ('data_accessed', 'assessment_viewed', 'notes_viewed', 'contact_info_accessed', 'confidential_field_accessed', 'session_notes_viewed', 'goal_viewed', 'record_created', 'record_updated', 'record_deleted', 'data_exported')"))
    op.execute(sa.text("CREATE TYPE consent_type_enum AS ENUM ('data_collection', 'outcome_reporting', 'partner_sharing', 'photo_video', 'research_use', 'communication', 'referral')"))
    op.execute(sa.text("CREATE TYPE consent_status_enum AS ENUM ('pending', 'accepted', 'declined', 'revoked', 'expired')"))

    # Create literacy_resources table
    op.create_table(
        'literacy_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('isbn', sa.String(20), nullable=True, unique=True),
        sa.Column('resource_type', sa.Enum('book', 'audiobook', 'digital_material', 'worksheet', 'assessment_tool', 'learning_video', 'interactive_tool', 'article', 'guide', 'exercise_set', name='resource_type_enum', native_enum=False), nullable=False),
        sa.Column('format', sa.Enum('print', 'digital', 'audio', 'video', 'interactive', 'hybrid', name='resource_format_enum', native_enum=False), nullable=False),
        sa.Column('min_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('max_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('theme', sa.Enum('fiction_general', 'mystery', 'romance', 'science_fiction', 'fantasy', 'biography', 'history', 'science', 'nature', 'cooking', 'travel', 'business', 'self_help', 'poetry', 'graphic_novel', name='resource_theme_enum', native_enum=False), nullable=True),
        sa.Column('keywords', sa.Text(), nullable=True),
        sa.Column('subject_area', sa.String(100), nullable=True),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('publisher', sa.String(255), nullable=True),
        sa.Column('publication_year', sa.Integer(), nullable=True),
        sa.Column('page_count', sa.Integer(), nullable=True),
        sa.Column('duration_minutes', sa.Integer(), nullable=True),
        sa.Column('estimated_reading_level', sa.Integer(), nullable=True),
        sa.Column('resource_url', sa.Text(), nullable=True),
        sa.Column('url_type', sa.String(50), nullable=True),
        sa.Column('is_digital', sa.Boolean(), default=False, nullable=False),
        sa.Column('digital_file_url', sa.Text(), nullable=True),
        sa.Column('library_copy_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('is_featured', sa.Boolean(), default=False, nullable=False),
        sa.Column('difficulty_rating', sa.Integer(), nullable=True),
        sa.Column('learner_reviews', sa.Integer(), default=0, nullable=False),
        sa.Column('average_rating', sa.Numeric(3, 2), nullable=True),
        sa.Column('accessibility_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_resource_type_level', 'literacy_resources', ['resource_type', 'min_level', 'max_level'])
    op.create_index('idx_literacy_resource_active', 'literacy_resources', ['is_active'])
    op.create_index('idx_literacy_resource_title', 'literacy_resources', ['title'])

    # Create literacy_resource_recommendations table
    op.create_table(
        'literacy_resource_recommendations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('resource_id', sa.Integer(), nullable=False),
        sa.Column('recommended_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('recommendation_score', sa.Numeric(3, 2), nullable=True),
        sa.Column('order_rank', sa.Integer(), nullable=False),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('was_accessed', sa.Boolean(), default=False, nullable=False),
        sa.Column('was_borrowed', sa.Boolean(), default=False, nullable=False),
        sa.Column('learner_feedback', sa.Text(), nullable=True),
        sa.Column('learner_rating', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resource_id'], ['literacy_resources.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_recommendation_learner_rank', 'literacy_resource_recommendations', ['learner_id', 'order_rank'])

    # Create literacy_collections table
    op.create_table(
        'literacy_collections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('curator_id', sa.Integer(), nullable=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('collection_type', sa.String(50), nullable=True),
        sa.Column('min_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('max_level', sa.Enum('pre_literacy', 'emergent', 'beginning', 'intermediate', 'advanced', 'proficient', name='assessment_level_enum', native_enum=False), nullable=True),
        sa.Column('theme', sa.Enum('fiction_general', 'mystery', 'romance', 'science_fiction', 'fantasy', 'biography', 'history', 'science', 'nature', 'cooking', 'travel', 'business', 'self_help', 'poetry', 'graphic_novel', name='resource_theme_enum', native_enum=False), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('is_featured', sa.Boolean(), default=False, nullable=False),
        sa.Column('item_count', sa.Integer(), default=0, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['curator_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_collection_active', 'literacy_collections', ['is_active'])

    # Create literacy_collection_items table
    op.create_table(
        'literacy_collection_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('collection_id', sa.Integer(), nullable=False),
        sa.Column('resource_id', sa.Integer(), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['collection_id'], ['literacy_collections.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resource_id'], ['literacy_resources.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_collection_item_collection_pos', 'literacy_collection_items', ['collection_id', 'position'])

    # Create literacy_partner_organizations table
    op.create_table(
        'literacy_partner_organizations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_name', sa.String(255), nullable=False, unique=True),
        sa.Column('organization_type', sa.Enum('school', 'school_district', 'social_service', 'community_center', 'corporate', 'nonprofit', 'government_agency', 'community_college', 'adult_education_program', 'esl_program', 'ged_program', 'job_training', name='partner_type_enum', native_enum=False), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('contact_person_name', sa.String(255), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('website', sa.String(500), nullable=True),
        sa.Column('address_line1', sa.String(100), nullable=True),
        sa.Column('address_line2', sa.String(100), nullable=True),
        sa.Column('city', sa.String(100), nullable=True),
        sa.Column('state', sa.String(2), nullable=True),
        sa.Column('zip_code', sa.String(10), nullable=True),
        sa.Column('partnership_types', sa.Text(), nullable=True),
        sa.Column('partnership_start_date', sa.Date(), nullable=True),
        sa.Column('partnership_end_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('contact_frequency', sa.String(50), nullable=True),
        sa.Column('last_contact_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_partner_active', 'literacy_partner_organizations', ['is_active'])
    op.create_index('idx_literacy_partner_type', 'literacy_partner_organizations', ['organization_type'])

    # Create literacy_partnership_program_links table
    op.create_table(
        'literacy_partnership_program_links',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('partnership_type', sa.Enum('referral', 'co_instruction', 'facility_share', 'resource_share', 'volunteer_recruitment', 'ged_pathway', 'family_literacy', 'employer_program', name='partnership_type_enum', native_enum=False), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('contact_frequency', sa.String(50), nullable=True),
        sa.Column('data_sharing_allowed', sa.Boolean(), default=False, nullable=False),
        sa.Column('data_sharing_type', sa.String(255), nullable=True),
        sa.Column('shared_resources', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['partner_id'], ['literacy_partner_organizations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_program_link_partner_program', 'literacy_partnership_program_links', ['partner_id', 'program_id'])

    # Create literacy_learner_referrals table
    op.create_table(
        'literacy_learner_referrals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('program_link_id', sa.Integer(), nullable=True),
        sa.Column('referred_by_user_id', sa.Integer(), nullable=True),
        sa.Column('referral_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('referral_reason', sa.Text(), nullable=False),
        sa.Column('status', sa.Enum('referred', 'accepted', 'enrolled', 'completed', 'unsuccessful', 'withdrawn', name='referral_status_enum', native_enum=False), nullable=False),
        sa.Column('enrollment_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completion_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('partner_confirmation_received', sa.Boolean(), default=False, nullable=False),
        sa.Column('learner_completed_partner_program', sa.Boolean(), default=False, nullable=False),
        sa.Column('ged_passed', sa.Boolean(), nullable=True),
        sa.Column('partner_notes', sa.Text(), nullable=True),
        sa.Column('learner_feedback', sa.Text(), nullable=True),
        sa.Column('follow_up_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['partner_id'], ['literacy_partner_organizations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_link_id'], ['literacy_partnership_program_links.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['referred_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_referral_learner_partner', 'literacy_learner_referrals', ['learner_id', 'partner_id'])
    op.create_index('idx_literacy_referral_status', 'literacy_learner_referrals', ['status'])

    # Create literacy_outcomes table
    op.create_table(
        'literacy_outcomes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('outcome_type', sa.Enum('ged_passed', 'ged_failed', 'high_school_equivalent', 'employment_gained', 'employment_promoted', 'college_acceptance', 'certification_earned', 'level_advancement', 'goal_completed', 'program_completion', 'family_literacy', name='outcome_type_enum', native_enum=False), nullable=False),
        sa.Column('outcome_category', sa.Enum('educational', 'employment', 'personal_development', 'family', 'community', name='outcome_category_enum', native_enum=False), nullable=True),
        sa.Column('outcome_date', sa.Date(), nullable=False),
        sa.Column('ged_score', sa.Integer(), nullable=True),
        sa.Column('ged_passed', sa.Boolean(), nullable=True),
        sa.Column('ged_subject_scores', sa.Text(), nullable=True),
        sa.Column('employment_job_title', sa.String(255), nullable=True),
        sa.Column('employment_employer', sa.String(255), nullable=True),
        sa.Column('employment_start_date', sa.Date(), nullable=True),
        sa.Column('education_institution', sa.String(255), nullable=True),
        sa.Column('education_program', sa.String(255), nullable=True),
        sa.Column('education_expected_completion', sa.Date(), nullable=True),
        sa.Column('certification_name', sa.String(255), nullable=True),
        sa.Column('certification_issuer', sa.String(255), nullable=True),
        sa.Column('is_verified', sa.Boolean(), default=False, nullable=False),
        sa.Column('verification_method', sa.String(100), nullable=True),
        sa.Column('verification_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('verified_by_user_id', sa.Integer(), nullable=True),
        sa.Column('details', sa.Text(), nullable=True),
        sa.Column('evidence_url', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['verified_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_outcome_learner_type', 'literacy_outcomes', ['learner_id', 'outcome_type'])
    op.create_index('idx_literacy_outcome_date', 'literacy_outcomes', ['outcome_date'])
    op.create_index('idx_literacy_outcome_type', 'literacy_outcomes', ['outcome_type'])

    # Create literacy_impact_metrics table
    op.create_table(
        'literacy_impact_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('period_type', sa.Enum('monthly', 'quarterly', 'semi_annual', 'annual', name='reporting_period_enum', native_enum=False), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('learners_served', sa.Integer(), default=0, nullable=False),
        sa.Column('new_learners_enrolled', sa.Integer(), default=0, nullable=False),
        sa.Column('learners_completed_program', sa.Integer(), default=0, nullable=False),
        sa.Column('total_sessions_offered', sa.Integer(), default=0, nullable=False),
        sa.Column('total_sessions_completed', sa.Integer(), default=0, nullable=False),
        sa.Column('total_tutor_hours', sa.Numeric(10, 2), default=0, nullable=False),
        sa.Column('average_hours_per_learner', sa.Numeric(8, 2), nullable=True),
        sa.Column('ged_completions', sa.Integer(), default=0, nullable=False),
        sa.Column('level_advancements', sa.Integer(), default=0, nullable=False),
        sa.Column('employment_outcomes', sa.Integer(), default=0, nullable=False),
        sa.Column('college_acceptances', sa.Integer(), default=0, nullable=False),
        sa.Column('certifications_earned', sa.Integer(), default=0, nullable=False),
        sa.Column('average_improvement', sa.Numeric(5, 2), nullable=True),
        sa.Column('retention_rate', sa.Numeric(5, 2), nullable=True),
        sa.Column('goal_achievement_rate', sa.Numeric(5, 2), nullable=True),
        sa.Column('satisfaction_rating', sa.Numeric(3, 2), nullable=True),
        sa.Column('avg_learner_age', sa.Integer(), nullable=True),
        sa.Column('percent_first_generation', sa.Numeric(5, 2), nullable=True),
        sa.Column('percent_esl', sa.Numeric(5, 2), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('data_quality_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_metrics_program_period', 'literacy_impact_metrics', ['program_id', 'period_start', 'period_end'])

    # Create literacy_cohorts table
    op.create_table(
        'literacy_cohorts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('cohort_name', sa.String(255), nullable=False),
        sa.Column('cohort_code', sa.String(50), nullable=True, unique=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('target_enrollment', sa.Integer(), nullable=True),
        sa.Column('actual_enrollment', sa.Integer(), default=0, nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_cohort_program_start', 'literacy_cohorts', ['program_id', 'start_date'])

    # Create literacy_learner_cohorts table
    op.create_table(
        'literacy_learner_cohorts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('cohort_id', sa.Integer(), nullable=False),
        sa.Column('enrollment_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['cohort_id'], ['literacy_cohorts.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('learner_id', 'cohort_id', name='idx_literacy_learner_cohort'),
    )

    # Create literacy_audit_logs table
    op.create_table(
        'literacy_audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('learner_id', sa.Integer(), nullable=True),
        sa.Column('action', sa.Enum('data_accessed', 'assessment_viewed', 'notes_viewed', 'contact_info_accessed', 'confidential_field_accessed', 'session_notes_viewed', 'goal_viewed', 'record_created', 'record_updated', 'record_deleted', 'data_exported', name='audit_action_enum', native_enum=False), nullable=False),
        sa.Column('action_date', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('resource_id', sa.Integer(), nullable=True),
        sa.Column('field_accessed', sa.String(255), nullable=True),
        sa.Column('ip_address', sa.String(50), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('access_reason', sa.String(255), nullable=True),
        sa.Column('access_purpose', sa.String(255), nullable=True),
        sa.Column('access_granted', sa.Boolean(), default=True, nullable=False),
        sa.Column('denial_reason', sa.String(255), nullable=True),
        sa.Column('details', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_audit_learner_date', 'literacy_audit_logs', ['learner_id', 'action_date'])
    op.create_index('idx_literacy_audit_user_date', 'literacy_audit_logs', ['user_id', 'action_date'])
    op.create_index('idx_literacy_audit_action_date', 'literacy_audit_logs', ['action', 'action_date'])

    # Create literacy_consent_records table
    op.create_table(
        'literacy_consent_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('learner_id', sa.Integer(), nullable=False),
        sa.Column('guardian_id', sa.Integer(), nullable=True),
        sa.Column('consent_type', sa.Enum('data_collection', 'outcome_reporting', 'partner_sharing', 'photo_video', 'research_use', 'communication', 'referral', name='consent_type_enum', native_enum=False), nullable=False),
        sa.Column('status', sa.Enum('pending', 'accepted', 'declined', 'revoked', 'expired', name='consent_status_enum', native_enum=False), nullable=False),
        sa.Column('requested_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('response_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expiration_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('consent_text', sa.Text(), nullable=True),
        sa.Column('consent_document_url', sa.Text(), nullable=True),
        sa.Column('consent_method', sa.String(50), nullable=True),
        sa.Column('ip_address', sa.String(50), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['learner_id'], ['literacy_learners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['guardian_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_literacy_consent_learner_type', 'literacy_consent_records', ['learner_id', 'consent_type'])
    op.create_index('idx_literacy_consent_status', 'literacy_consent_records', ['status'])


def downgrade() -> None:
    """Downgrade resource, partnership, outcome, and confidentiality tables."""

    # Drop indexes and tables
    op.drop_index('idx_literacy_consent_learner_type', table_name='literacy_consent_records')
    op.drop_index('idx_literacy_consent_status', table_name='literacy_consent_records')
    op.drop_table('literacy_consent_records')

    op.drop_index('idx_literacy_audit_learner_date', table_name='literacy_audit_logs')
    op.drop_index('idx_literacy_audit_user_date', table_name='literacy_audit_logs')
    op.drop_index('idx_literacy_audit_action_date', table_name='literacy_audit_logs')
    op.drop_table('literacy_audit_logs')

    op.drop_table('literacy_learner_cohorts')
    op.drop_index('idx_literacy_cohort_program_start', table_name='literacy_cohorts')
    op.drop_table('literacy_cohorts')

    op.drop_index('idx_literacy_metrics_program_period', table_name='literacy_impact_metrics')
    op.drop_table('literacy_impact_metrics')

    op.drop_index('idx_literacy_outcome_learner_type', table_name='literacy_outcomes')
    op.drop_index('idx_literacy_outcome_date', table_name='literacy_outcomes')
    op.drop_index('idx_literacy_outcome_type', table_name='literacy_outcomes')
    op.drop_table('literacy_outcomes')

    op.drop_index('idx_literacy_referral_learner_partner', table_name='literacy_learner_referrals')
    op.drop_index('idx_literacy_referral_status', table_name='literacy_learner_referrals')
    op.drop_table('literacy_learner_referrals')

    op.drop_index('idx_literacy_program_link_partner_program', table_name='literacy_partnership_program_links')
    op.drop_table('literacy_partnership_program_links')

    op.drop_index('idx_literacy_partner_active', table_name='literacy_partner_organizations')
    op.drop_index('idx_literacy_partner_type', table_name='literacy_partner_organizations')
    op.drop_table('literacy_partner_organizations')

    op.drop_index('idx_literacy_collection_item_collection_pos', table_name='literacy_collection_items')
    op.drop_table('literacy_collection_items')

    op.drop_index('idx_literacy_collection_active', table_name='literacy_collections')
    op.drop_table('literacy_collections')

    op.drop_index('idx_literacy_recommendation_learner_rank', table_name='literacy_resource_recommendations')
    op.drop_table('literacy_resource_recommendations')

    op.drop_index('idx_literacy_resource_type_level', table_name='literacy_resources')
    op.drop_index('idx_literacy_resource_active', table_name='literacy_resources')
    op.drop_index('idx_literacy_resource_title', table_name='literacy_resources')
    op.drop_table('literacy_resources')

    # Drop enums
    op.execute(sa.text("DROP TYPE IF EXISTS consent_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS consent_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS audit_action_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS reporting_period_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS outcome_category_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS outcome_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS referral_status_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS partnership_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS partner_type_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS resource_theme_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS assessment_level_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS resource_format_enum"))
    op.execute(sa.text("DROP TYPE IF EXISTS resource_type_enum"))
