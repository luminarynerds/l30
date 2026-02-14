"""create_reading_programs_tables

Revision ID: 3bea107cb857
Revises: 002_create_critical_tables
Create Date: 2026-02-14 18:18:54.659241

This migration creates tables for the reading programs and challenges feature:
- reading_programs: Main program metadata (summer reading, year-round programs)
- reading_registrations: User enrollments in programs
- reading_log_entries: Reading activity logs for program participants
- reading_achievements: Unlocked achievements/badges
- shared_reading_lists: Curated reading lists for school partnerships
- shared_reading_list_items: Individual books in reading lists
- school_badges: School-specific achievement badges
- school_badges_earned: Tracking of earned school badges
- family_reading_challenges: Family engagement challenges
- family_challenge_registrations: Family unit registrations
- take_home_reading_bundles: Curated take-home bundles
- bundle_distributions: Bundle distribution tracking
- teacher_training_modules: Professional development modules
- training_completions: Teacher training completion tracking
- reading_ambassador_certifications: Teacher reading ambassador certifications
- librarian_consultation_slots: Scheduling for librarian consultations
- consultation_attendees: Consultation attendance tracking
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '3bea107cb857'
down_revision: Union[str, None] = '002_create_critical_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create reading programs tables."""

    # ===== ENUM TYPES =====
    # Create enum types for reading programs
    op.execute("CREATE TYPE readingprogramtype AS ENUM ('summer', 'winter', 'year_round', 'special')")

    # ===== READING PROGRAMS =====
    # Main reading programs table
    op.create_table(
        'reading_programs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('program_type', sa.Enum('summer', 'winter', 'year_round', 'special',
                                         name='readingprogramtype', create_type=False),
                 nullable=False, server_default='year_round'),
        sa.Column('age_group', sa.String(50), nullable=True),
        sa.Column('target_age_min', sa.Integer(), nullable=True),
        sa.Column('target_age_max', sa.Integer(), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('reading_goal_type', sa.String(20), nullable=True),
        sa.Column('reading_goal_value', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_school_program', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('partner_id', sa.Integer(), nullable=True),
        sa.Column('curriculum_alignment', sa.String(100), nullable=True),
        sa.Column('grade_levels', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('reading_levels', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_reading_programs_partner_id', 'partner_id'),
        sa.Index('ix_reading_programs_created_by_id', 'created_by_id'),
        sa.Index('ix_reading_programs_is_active', 'is_active'),
        sa.Index('ix_reading_programs_start_date', 'start_date'),
        sa.Index('ix_reading_programs_end_date', 'end_date'),
    )

    # Reading program registrations
    op.create_table(
        'reading_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('goal_target', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.Index('ix_reading_registrations_user_id', 'user_id'),
        sa.Index('ix_reading_registrations_program_id', 'program_id'),
    )

    # Reading log entries for programs
    op.create_table(
        'reading_log_entries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('registration_id', sa.Integer(), nullable=False),
        sa.Column('logged_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('books_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('minutes_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('pages_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('author', sa.String(200), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('book_cover_url', sa.String(500), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['registration_id'], ['reading_registrations.id'], ondelete='CASCADE'),
        sa.Index('ix_reading_log_entries_registration_id', 'registration_id'),
        sa.Index('ix_reading_log_entries_logged_at', 'logged_at'),
    )

    # Reading achievements
    op.create_table(
        'reading_achievements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('badge_id', sa.String(100), nullable=False),
        sa.Column('badge_name', sa.String(200), nullable=False),
        sa.Column('badge_description', sa.Text(), nullable=True),
        sa.Column('unlocked_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.Index('ix_reading_achievements_user_id', 'user_id'),
        sa.Index('ix_reading_achievements_program_id', 'program_id'),
    )

    # ===== SCHOOL PARTNERSHIP TABLES =====
    # Shared reading lists
    op.create_table(
        'shared_reading_lists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=True),
        sa.Column('curriculum_alignment', sa.String(100), nullable=True),
        sa.Column('grade_levels', sa.JSON(), server_default='[]'),
        sa.Column('reading_levels', sa.JSON(), server_default='[]'),
        sa.Column('topics', sa.JSON(), server_default='[]'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_shared_reading_lists_partner_id', 'partner_id'),
        sa.Index('ix_shared_reading_lists_program_id', 'program_id'),
        sa.Index('ix_shared_reading_lists_created_by_id', 'created_by_id'),
    )

    # Shared reading list items
    op.create_table(
        'shared_reading_list_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reading_list_id', sa.Integer(), nullable=False),
        sa.Column('isbn', sa.String(20), nullable=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(200), nullable=True),
        sa.Column('reading_level', sa.String(20), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('book_cover_url', sa.String(500), nullable=True),
        sa.Column('tags', sa.JSON(), server_default='[]'),
        sa.Column('librarian_notes', sa.Text(), nullable=True),
        sa.Column('teacher_notes', sa.Text(), nullable=True),
        sa.Column('suggested_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['reading_list_id'], ['shared_reading_lists.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['suggested_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_shared_reading_list_items_reading_list_id', 'reading_list_id'),
    )

    # School badges
    op.create_table(
        'school_badges',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('badge_name', sa.String(200), nullable=False),
        sa.Column('badge_description', sa.Text(), nullable=True),
        sa.Column('badge_icon_url', sa.String(500), nullable=True),
        sa.Column('threshold_type', sa.String(20), nullable=False),
        sa.Column('threshold_value', sa.Integer(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.Index('ix_school_badges_partner_id', 'partner_id'),
    )

    # School badges earned
    op.create_table(
        'school_badges_earned',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('badge_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('earned_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['badge_id'], ['school_badges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_school_badges_earned_badge_id', 'badge_id'),
        sa.Index('ix_school_badges_earned_user_id', 'user_id'),
    )

    # ===== FAMILY ENGAGEMENT TABLES =====
    # Family reading challenges
    op.create_table(
        'family_reading_challenges',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('challenge_type', sa.String(50), nullable=False),
        sa.Column('goal_type', sa.String(20), nullable=False),
        sa.Column('goal_value', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('parent_reward_description', sa.Text(), nullable=True),
        sa.Column('child_reward_description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.Index('ix_family_reading_challenges_program_id', 'program_id'),
    )

    # Family challenge registrations
    op.create_table(
        'family_challenge_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('challenge_id', sa.Integer(), nullable=False),
        sa.Column('parent_user_id', sa.Integer(), nullable=False),
        sa.Column('child_user_id', sa.Integer(), nullable=False),
        sa.Column('parent_goal', sa.Integer(), nullable=True),
        sa.Column('child_goal', sa.Integer(), nullable=True),
        sa.Column('parent_progress', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('child_progress', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('combined_progress', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['challenge_id'], ['family_reading_challenges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['parent_user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['child_user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_family_challenge_registrations_challenge_id', 'challenge_id'),
        sa.Index('ix_family_challenge_registrations_parent_user_id', 'parent_user_id'),
        sa.Index('ix_family_challenge_registrations_child_user_id', 'child_user_id'),
    )

    # Take-home reading bundles
    op.create_table(
        'take_home_reading_bundles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('bundle_theme', sa.String(100), nullable=True),
        sa.Column('book_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('grade_levels', sa.JSON(), server_default='[]'),
        sa.Column('reading_levels', sa.JSON(), server_default='[]'),
        sa.Column('copies_available', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('copies_distributed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_distributed_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.Index('ix_take_home_reading_bundles_partner_id', 'partner_id'),
    )

    # Bundle distributions
    op.create_table(
        'bundle_distributions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('bundle_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('distributed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(50), server_default='distributed'),
        sa.Column('family_feedback', sa.Text(), nullable=True),
        sa.Column('reading_minutes_logged', sa.Integer(), nullable=False, server_default='0'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['bundle_id'], ['take_home_reading_bundles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_bundle_distributions_bundle_id', 'bundle_id'),
        sa.Index('ix_bundle_distributions_user_id', 'user_id'),
    )

    # ===== PROFESSIONAL DEVELOPMENT TABLES =====
    # Teacher training modules
    op.create_table(
        'teacher_training_modules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content_url', sa.String(500), nullable=True),
        sa.Column('duration_minutes', sa.Integer(), nullable=True),
        sa.Column('category', sa.String(50), nullable=False),
        sa.Column('level', sa.String(50), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.Index('ix_teacher_training_modules_partner_id', 'partner_id'),
    )

    # Training completions
    op.create_table(
        'training_completions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('module_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(50), server_default='pending'),
        sa.Column('quiz_score', sa.Integer(), nullable=True),
        sa.Column('passed_assessment', sa.Boolean(), nullable=False, server_default='false'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['module_id'], ['teacher_training_modules.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_training_completions_module_id', 'module_id'),
        sa.Index('ix_training_completions_user_id', 'user_id'),
    )

    # Reading ambassador certifications
    op.create_table(
        'reading_ambassador_certifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('certification_level', sa.String(50), nullable=False),
        sa.Column('certification_name', sa.String(200), nullable=False),
        sa.Column('required_modules_completed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_modules_required', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('certified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('renewal_eligible_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('user_id', name='ix_reading_ambassador_certifications_user_id_unique'),
        sa.Index('ix_reading_ambassador_certifications_partner_id', 'partner_id'),
    )

    # Librarian consultation slots
    op.create_table(
        'librarian_consultation_slots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('librarian_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('consultation_type', sa.String(50), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(10), nullable=False),
        sa.Column('end_time', sa.String(10), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('max_participants', sa.Integer(), nullable=False, server_default='10'),
        sa.Column('current_participants', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_booked', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['librarian_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_librarian_consultation_slots_partner_id', 'partner_id'),
        sa.Index('ix_librarian_consultation_slots_librarian_id', 'librarian_id'),
        sa.Index('ix_librarian_consultation_slots_scheduled_date', 'scheduled_date'),
    )

    # Consultation attendees
    op.create_table(
        'consultation_attendees',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slot_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('attended', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['slot_id'], ['librarian_consultation_slots.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_consultation_attendees_slot_id', 'slot_id'),
        sa.Index('ix_consultation_attendees_user_id', 'user_id'),
    )


def downgrade() -> None:
    """Drop reading programs tables in reverse order."""

    # Drop tables in reverse order of creation (respecting foreign key constraints)
    op.drop_table('consultation_attendees')
    op.drop_table('librarian_consultation_slots')
    op.drop_table('reading_ambassador_certifications')
    op.drop_table('training_completions')
    op.drop_table('teacher_training_modules')
    op.drop_table('bundle_distributions')
    op.drop_table('take_home_reading_bundles')
    op.drop_table('family_challenge_registrations')
    op.drop_table('family_reading_challenges')
    op.drop_table('school_badges_earned')
    op.drop_table('school_badges')
    op.drop_table('shared_reading_list_items')
    op.drop_table('shared_reading_lists')
    op.drop_table('reading_achievements')
    op.drop_table('reading_log_entries')
    op.drop_table('reading_registrations')
    op.drop_table('reading_programs')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS readingprogramtype")
