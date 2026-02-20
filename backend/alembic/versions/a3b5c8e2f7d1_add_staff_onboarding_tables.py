"""
add_staff_onboarding_tables

Revision ID: a3b5c8e2f7d1
Revises: f8e672d106cf
Create Date: 2026-02-20 10:00:00.000000

Comprehensive Staff Onboarding System tables including:
- Staff onboarding profiles and status tracking
- Pre-arrival checklists
- Day one orientation schedules
- Training module assignments
- Policy acknowledgments
- System access provisioning
- Check-in meetings (30/60/90 day)
- Introduction announcements
- Onboarding feedback collection
- Probation period tracking
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a3b5c8e2f7d1'
down_revision: Union[str, None] = 'f8e672d106cf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create enums
    onboardingstatus = sa.Enum('pending', 'in_progress', 'completed', 'on_hold', 'terminated', name='onboardingstatus')
    onboardingstatus.create(op.get_bind())

    checklistitemstatus = sa.Enum('not_started', 'in_progress', 'completed', 'skipped', 'blocked', name='checklistitemstatus')
    checklistitemstatus.create(op.get_bind())

    trainingmodulestatus = sa.Enum('not_started', 'in_progress', 'completed', 'failed', 'overdue', name='trainingmodulestatus')
    trainingmodulestatus.create(op.get_bind())

    systemaccessstatus = sa.Enum('not_requested', 'requested', 'provisioned', 'revoked', 'pending_approval', name='systemaccessstatus')
    systemaccessstatus.create(op.get_bind())

    checkinperiod = sa.Enum('first_day', 'one_week', 'thirty_day', 'sixty_day', 'ninety_day', name='checkinperiod')
    checkinperiod.create(op.get_bind())

    probationstatus = sa.Enum('active', 'passed', 'failed', 'extended', 'exempted', name='probationstatus')
    probationstatus.create(op.get_bind())

    feedbacktype = sa.Enum('training', 'orientation', 'buddy_mentor', 'general', 'system_access', name='feedbacktype')
    feedbacktype.create(op.get_bind())

    # Create staff_onboarding table
    op.create_table(
        'staff_onboarding',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('pending', 'in_progress', 'completed', 'on_hold', 'terminated', name='onboardingstatus'), nullable=False, server_default='pending'),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('expected_completion_date', sa.Date(), nullable=False),
        sa.Column('actual_completion_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('department', sa.String(length=100), nullable=False),
        sa.Column('position', sa.String(length=100), nullable=False),
        sa.Column('manager_id', sa.Integer(), nullable=True),
        sa.Column('buddy_mentor_id', sa.Integer(), nullable=True),
        sa.Column('buddy_mentor_assigned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('probation_start_date', sa.Date(), nullable=True),
        sa.Column('probation_end_date', sa.Date(), nullable=True),
        sa.Column('probation_status', sa.Enum('active', 'passed', 'failed', 'extended', 'exempted', name='probationstatus'), nullable=False, server_default='active'),
        sa.Column('progress_percentage', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('all_policies_acknowledged', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('all_systems_provisioned', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['manager_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['buddy_mentor_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', name='uq_onboarding_user')
    )
    op.create_index('ix_onboarding_status', 'staff_onboarding', ['status'])
    op.create_index('ix_onboarding_department', 'staff_onboarding', ['department'])
    op.create_index('ix_onboarding_manager', 'staff_onboarding', ['manager_id'])
    op.create_index('ix_onboarding_user_id', 'staff_onboarding', ['user_id'])

    # Create pre_arrival_checklist_items table
    op.create_table(
        'pre_arrival_checklist_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('assigned_to_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('not_started', 'in_progress', 'completed', 'skipped', 'blocked', name='checklistitemstatus'), nullable=False, server_default='not_started'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('evidence_url', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_to_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['completed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_pre_arrival_status', 'pre_arrival_checklist_items', ['status'])
    op.create_index('ix_pre_arrival_category', 'pre_arrival_checklist_items', ['category'])
    op.create_index('ix_pre_arrival_onboarding', 'pre_arrival_checklist_items', ['onboarding_id'])

    # Create orientation_schedules table
    op.create_table(
        'orientation_schedules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('activity_title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('scheduled_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('location', sa.String(length=200), nullable=True),
        sa.Column('facilitator_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('not_started', 'in_progress', 'completed', 'skipped', 'blocked', name='checklistitemstatus'), nullable=False, server_default='not_started'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['facilitator_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_orientation_onboarding', 'orientation_schedules', ['onboarding_id'])

    # Create training_modules table
    op.create_table(
        'training_modules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('is_mandatory', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('content_url', sa.String(length=500), nullable=True),
        sa.Column('delivery_type', sa.String(length=50), nullable=False),
        sa.Column('passing_score', sa.Integer(), nullable=False, server_default='80'),
        sa.Column('order', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('title', name='uq_training_title')
    )
    op.create_index('ix_training_category', 'training_modules', ['category'])
    op.create_index('ix_training_title', 'training_modules', ['title'])

    # Create training_module_assignments table
    op.create_table(
        'training_module_assignments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('training_module_id', sa.Integer(), nullable=False),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('due_date', sa.Date(), nullable=False),
        sa.Column('status', sa.Enum('not_started', 'in_progress', 'completed', 'failed', 'overdue', name='trainingmodulestatus'), nullable=False, server_default='not_started'),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('score', sa.Integer(), nullable=True),
        sa.Column('passed', sa.Boolean(), nullable=True),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['training_module_id'], ['training_modules.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('onboarding_id', 'training_module_id', name='uq_onboarding_training')
    )
    op.create_index('ix_training_assignment_status', 'training_module_assignments', ['status'])
    op.create_index('ix_training_assignment_onboarding', 'training_module_assignments', ['onboarding_id'])

    # Create policies table
    op.create_table(
        'policies',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('version', sa.String(length=20), nullable=False, server_default='1.0'),
        sa.Column('is_mandatory', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('effective_date', sa.Date(), nullable=False),
        sa.Column('supersedes_policy_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['supersedes_policy_id'], ['policies.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('title', name='uq_policy_title')
    )
    op.create_index('ix_policy_category', 'policies', ['category'])
    op.create_index('ix_policy_title', 'policies', ['title'])

    # Create policy_acknowledgments table
    op.create_table(
        'policy_acknowledgments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('policy_id', sa.Integer(), nullable=False),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('acknowledged_by_id', sa.Integer(), nullable=False),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['policy_id'], ['policies.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['acknowledged_by_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('onboarding_id', 'policy_id', name='uq_onboarding_policy')
    )
    op.create_index('ix_policy_ack_date', 'policy_acknowledgments', ['acknowledged_at'])
    op.create_index('ix_policy_ack_onboarding', 'policy_acknowledgments', ['onboarding_id'])

    # Create system_access table
    op.create_table(
        'system_access',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('system_name', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('access_type', sa.String(length=50), nullable=False),
        sa.Column('provisioning_instructions', sa.Text(), nullable=True),
        sa.Column('deprovisioning_instructions', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('system_name', name='uq_system_name')
    )
    op.create_index('ix_system_name', 'system_access', ['system_name'])

    # Create system_access_provisioning table
    op.create_table(
        'system_access_provisioning',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('system_access_id', sa.Integer(), nullable=False),
        sa.Column('requested_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('requested_by_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('not_requested', 'requested', 'provisioned', 'revoked', 'pending_approval', name='systemaccessstatus'), nullable=False, server_default='not_requested'),
        sa.Column('provisioned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('provisioned_by_id', sa.Integer(), nullable=True),
        sa.Column('credentials_provided', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('credentials_provided_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('revoked_by_id', sa.Integer(), nullable=True),
        sa.Column('revocation_reason', sa.String(length=200), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['system_access_id'], ['system_access.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['requested_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['provisioned_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['revoked_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('onboarding_id', 'system_access_id', name='uq_onboarding_system')
    )
    op.create_index('ix_access_provisioning_status', 'system_access_provisioning', ['status'])
    op.create_index('ix_access_provisioning_onboarding', 'system_access_provisioning', ['onboarding_id'])

    # Create check_in_meetings table
    op.create_table(
        'check_in_meetings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('period', sa.Enum('first_day', 'one_week', 'thirty_day', 'sixty_day', 'ninety_day', name='checkinperiod'), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('scheduled_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('scheduled_with_id', sa.Integer(), nullable=True),
        sa.Column('topics', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('preparation_notes', sa.Text(), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('location', sa.String(length=200), nullable=True),
        sa.Column('meeting_notes', sa.Text(), nullable=True),
        sa.Column('feedback_from_new_hire', sa.Text(), nullable=True),
        sa.Column('feedback_from_manager', sa.Text(), nullable=True),
        sa.Column('action_items', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('next_steps', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scheduled_with_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_checkin_period', 'check_in_meetings', ['period'])
    op.create_index('ix_checkin_date', 'check_in_meetings', ['scheduled_date'])
    op.create_index('ix_checkin_onboarding', 'check_in_meetings', ['onboarding_id'])

    # Create introduction_announcements table
    op.create_table(
        'introduction_announcements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('announcement_type', sa.String(length=50), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('distributed_to', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('published_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['published_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_announcement_date', 'introduction_announcements', ['scheduled_date'])
    op.create_index('ix_announcement_onboarding', 'introduction_announcements', ['onboarding_id'])

    # Create onboarding_feedback table
    op.create_table(
        'onboarding_feedback',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('onboarding_id', sa.Integer(), nullable=False),
        sa.Column('feedback_type', sa.Enum('training', 'orientation', 'buddy_mentor', 'general', 'system_access', name='feedbacktype'), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('comments', sa.Text(), nullable=True),
        sa.Column('provided_by_id', sa.Integer(), nullable=False),
        sa.Column('is_anonymous', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['onboarding_id'], ['staff_onboarding.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['provided_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_feedback_type', 'onboarding_feedback', ['feedback_type'])
    op.create_index('ix_feedback_onboarding', 'onboarding_feedback', ['onboarding_id'])

def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_index('ix_feedback_onboarding', table_name='onboarding_feedback')
    op.drop_index('ix_feedback_type', table_name='onboarding_feedback')
    op.drop_table('onboarding_feedback')

    op.drop_index('ix_announcement_onboarding', table_name='introduction_announcements')
    op.drop_index('ix_announcement_date', table_name='introduction_announcements')
    op.drop_table('introduction_announcements')

    op.drop_index('ix_checkin_onboarding', table_name='check_in_meetings')
    op.drop_index('ix_checkin_date', table_name='check_in_meetings')
    op.drop_index('ix_checkin_period', table_name='check_in_meetings')
    op.drop_table('check_in_meetings')

    op.drop_index('ix_access_provisioning_onboarding', table_name='system_access_provisioning')
    op.drop_index('ix_access_provisioning_status', table_name='system_access_provisioning')
    op.drop_table('system_access_provisioning')

    op.drop_index('ix_system_name', table_name='system_access')
    op.drop_table('system_access')

    op.drop_index('ix_policy_ack_onboarding', table_name='policy_acknowledgments')
    op.drop_index('ix_policy_ack_date', table_name='policy_acknowledgments')
    op.drop_table('policy_acknowledgments')

    op.drop_index('ix_policy_title', table_name='policies')
    op.drop_index('ix_policy_category', table_name='policies')
    op.drop_table('policies')

    op.drop_index('ix_training_assignment_onboarding', table_name='training_module_assignments')
    op.drop_index('ix_training_assignment_status', table_name='training_module_assignments')
    op.drop_table('training_module_assignments')

    op.drop_index('ix_training_title', table_name='training_modules')
    op.drop_index('ix_training_category', table_name='training_modules')
    op.drop_table('training_modules')

    op.drop_index('ix_orientation_onboarding', table_name='orientation_schedules')
    op.drop_table('orientation_schedules')

    op.drop_index('ix_pre_arrival_onboarding', table_name='pre_arrival_checklist_items')
    op.drop_index('ix_pre_arrival_category', table_name='pre_arrival_checklist_items')
    op.drop_index('ix_pre_arrival_status', table_name='pre_arrival_checklist_items')
    op.drop_table('pre_arrival_checklist_items')

    op.drop_index('ix_onboarding_user_id', table_name='staff_onboarding')
    op.drop_index('ix_onboarding_manager', table_name='staff_onboarding')
    op.drop_index('ix_onboarding_department', table_name='staff_onboarding')
    op.drop_index('ix_onboarding_status', table_name='staff_onboarding')
    op.drop_table('staff_onboarding')

    # Drop enums
    sa.Enum('pending', 'in_progress', 'completed', 'on_hold', 'terminated', name='onboardingstatus').drop(op.get_bind())
    sa.Enum('not_started', 'in_progress', 'completed', 'skipped', 'blocked', name='checklistitemstatus').drop(op.get_bind())
    sa.Enum('not_started', 'in_progress', 'completed', 'failed', 'overdue', name='trainingmodulestatus').drop(op.get_bind())
    sa.Enum('not_requested', 'requested', 'provisioned', 'revoked', 'pending_approval', name='systemaccessstatus').drop(op.get_bind())
    sa.Enum('first_day', 'one_week', 'thirty_day', 'sixty_day', 'ninety_day', name='checkinperiod').drop(op.get_bind())
    sa.Enum('active', 'passed', 'failed', 'extended', 'exempted', name='probationstatus').drop(op.get_bind())
    sa.Enum('training', 'orientation', 'buddy_mentor', 'general', 'system_access', name='feedbacktype').drop(op.get_bind())
