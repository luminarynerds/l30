"""
Add Family Engagement and Professional Development features for School Reading Partnerships

Revision ID: srp001_family_and_pd
Revises: ps001_add_patron_segmentation
Create Date: 2026-02-04

Adds tables for:
- Family reading challenges and registrations
- Take-home reading bundles
- Teacher training modules and completions
- Reading ambassador certifications
- Librarian consultation slots
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'srp001_family_and_pd'
down_revision: Union[str, None] = 'ps001_add_patron_segmentation'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create family_reading_challenges table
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
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_family_reading_challenges_id', 'family_reading_challenges', ['id'])
    op.create_index('ix_family_reading_challenges_program_id', 'family_reading_challenges', ['program_id'])

    # Create family_challenge_registrations table
    op.create_table(
        'family_challenge_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('challenge_id', sa.Integer(), nullable=False),
        sa.Column('parent_user_id', sa.Integer(), nullable=False),
        sa.Column('child_user_id', sa.Integer(), nullable=False),
        sa.Column('parent_goal', sa.Integer(), nullable=True),
        sa.Column('child_goal', sa.Integer(), nullable=True),
        sa.Column('parent_progress', sa.Integer(), server_default='0', nullable=False),
        sa.Column('child_progress', sa.Integer(), server_default='0', nullable=False),
        sa.Column('combined_progress', sa.Integer(), server_default='0', nullable=False),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['challenge_id'], ['family_reading_challenges.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['parent_user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['child_user_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_family_challenge_registrations_id', 'family_challenge_registrations', ['id'])
    op.create_index('ix_family_challenge_registrations_challenge_id', 'family_challenge_registrations', ['challenge_id'])
    op.create_index('ix_family_challenge_registrations_parent_user_id', 'family_challenge_registrations', ['parent_user_id'])
    op.create_index('ix_family_challenge_registrations_child_user_id', 'family_challenge_registrations', ['child_user_id'])

    # Create take_home_reading_bundles table
    op.create_table(
        'take_home_reading_bundles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('bundle_theme', sa.String(100), nullable=True),
        sa.Column('book_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('grade_levels', sa.JSON(), server_default='[]', nullable=False),
        sa.Column('reading_levels', sa.JSON(), server_default='[]', nullable=False),
        sa.Column('copies_available', sa.Integer(), server_default='1', nullable=False),
        sa.Column('copies_distributed', sa.Integer(), server_default='0', nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('last_distributed_date', sa.Date(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_take_home_reading_bundles_id', 'take_home_reading_bundles', ['id'])
    op.create_index('ix_take_home_reading_bundles_partner_id', 'take_home_reading_bundles', ['partner_id'])

    # Create bundle_distributions table
    op.create_table(
        'bundle_distributions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('bundle_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('distributed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['bundle_id'], ['take_home_reading_bundles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_bundle_distributions_id', 'bundle_distributions', ['id'])
    op.create_index('ix_bundle_distributions_bundle_id', 'bundle_distributions', ['bundle_id'])
    op.create_index('ix_bundle_distributions_user_id', 'bundle_distributions', ['user_id'])

    # Create teacher_training_modules table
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
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_teacher_training_modules_id', 'teacher_training_modules', ['id'])
    op.create_index('ix_teacher_training_modules_partner_id', 'teacher_training_modules', ['partner_id'])

    # Create training_completions table
    op.create_table(
        'training_completions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('module_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('quiz_score', sa.Integer(), nullable=True),
        sa.Column('passed_assessment', sa.Boolean(), server_default='false', nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['module_id'], ['teacher_training_modules.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_training_completions_id', 'training_completions', ['id'])
    op.create_index('ix_training_completions_module_id', 'training_completions', ['module_id'])
    op.create_index('ix_training_completions_user_id', 'training_completions', ['user_id'])

    # Create reading_ambassador_certifications table
    op.create_table(
        'reading_ambassador_certifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('certification_level', sa.String(50), nullable=False),
        sa.Column('certification_name', sa.String(200), nullable=False),
        sa.Column('required_modules_completed', sa.Integer(), server_default='0', nullable=False),
        sa.Column('total_modules_required', sa.Integer(), server_default='0', nullable=False),
        sa.Column('certified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_reading_ambassador_certifications_id', 'reading_ambassador_certifications', ['id'])
    op.create_index('ix_reading_ambassador_certifications_user_id', 'reading_ambassador_certifications', ['user_id'])
    op.create_index('ix_reading_ambassador_certifications_partner_id', 'reading_ambassador_certifications', ['partner_id'])

    # Create librarian_consultation_slots table
    op.create_table(
        'librarian_consultation_slots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('librarian_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('consultation_type', sa.String(100), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(10), nullable=False),
        sa.Column('end_time', sa.String(10), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), server_default='30', nullable=False),
        sa.Column('max_participants', sa.Integer(), server_default='10', nullable=False),
        sa.Column('current_participants', sa.Integer(), server_default='0', nullable=False),
        sa.Column('is_booked', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('is_completed', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['librarian_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_librarian_consultation_slots_id', 'librarian_consultation_slots', ['id'])
    op.create_index('ix_librarian_consultation_slots_partner_id', 'librarian_consultation_slots', ['partner_id'])
    op.create_index('ix_librarian_consultation_slots_librarian_id', 'librarian_consultation_slots', ['librarian_id'])

    # Create consultation_attendees table
    op.create_table(
        'consultation_attendees',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slot_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('attended', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['slot_id'], ['librarian_consultation_slots.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_consultation_attendees_id', 'consultation_attendees', ['id'])
    op.create_index('ix_consultation_attendees_slot_id', 'consultation_attendees', ['slot_id'])
    op.create_index('ix_consultation_attendees_user_id', 'consultation_attendees', ['user_id'])


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_table('consultation_attendees')
    op.drop_table('librarian_consultation_slots')
    op.drop_table('reading_ambassador_certifications')
    op.drop_table('training_completions')
    op.drop_table('teacher_training_modules')
    op.drop_table('bundle_distributions')
    op.drop_table('take_home_reading_bundles')
    op.drop_table('family_challenge_registrations')
    op.drop_table('family_reading_challenges')
