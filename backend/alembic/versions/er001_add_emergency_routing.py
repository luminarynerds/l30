"""Add emergency routing models for after-hours incident management

This migration adds comprehensive after-hours emergency incident management:
1. building_status_logs - Track building open/closed status
2. emergency_contacts - Emergency contact configuration (security, police, manager)
3. oncall_schedules - Manager on-call schedule for emergency notifications
4. emergency_incidents - After-hours emergency incidents with routing
5. emergency_notifications - Notifications sent during incidents
6. incident_followups - Next-day follow-up tasks
7. system_security_checks - Door locks, cameras, and alarm system status

Revision ID: er001_add_emergency_routing
Revises: v1_add_external_resources
Create Date: 2026-02-05 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'er001_add_emergency_routing'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade():
    # Create building_status_logs table
    op.create_table(
        'building_status_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False),
        sa.Column('changed_by_id', sa.Integer(), nullable=True),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_building_status_logs_status', 'building_status_logs', ['status'])
    op.create_index('ix_building_status_logs_status_created', 'building_status_logs', ['status', 'created_at'])

    # Create emergency_contacts table
    op.create_table(
        'emergency_contacts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('contact_type', sa.String(50), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('phone_number', sa.String(20), nullable=False),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('title', sa.String(100), nullable=True),
        sa.Column('organization', sa.String(255), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=sa.true()),
        sa.Column('available_24h', sa.Boolean(), server_default=sa.false()),
        sa.Column('escalation_level', sa.Integer(), server_default=1),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('external_system_id', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_emergency_contacts_contact_type', 'emergency_contacts', ['contact_type'])
    op.create_index('ix_emergency_contacts_is_active', 'emergency_contacts', ['is_active'])

    # Create oncall_schedules table
    op.create_table(
        'oncall_schedules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('manager_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('escalation_level', sa.Integer(), server_default=1),
        sa.Column('phone_override', sa.String(20), nullable=True),
        sa.Column('email_override', sa.String(255), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['manager_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_oncall_schedules_manager_id', 'oncall_schedules', ['manager_id'])
    op.create_index('ix_oncall_schedules_dates', 'oncall_schedules', ['start_date', 'end_date'])

    # Create emergency_incidents table
    op.create_table(
        'emergency_incidents',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_type', sa.String(50), nullable=False),
        sa.Column('severity', sa.String(50), nullable=False),
        sa.Column('response_type', sa.String(50), nullable=False),
        sa.Column('location_description', sa.String(255), nullable=True),
        sa.Column('building_status_at_incident', sa.String(50), server_default='closed'),
        sa.Column('reported_by_id', sa.Integer(), nullable=True),
        sa.Column('reporter_name', sa.String(255), nullable=True),
        sa.Column('reporter_contact', sa.String(255), nullable=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('additional_details', postgresql.JSONB(), server_default='{}'),
        sa.Column('camera_footage_available', sa.Boolean(), server_default=sa.false()),
        sa.Column('camera_footage_urls', postgresql.JSONB(), server_default='[]'),
        sa.Column('alarm_triggered', sa.Boolean(), server_default=sa.false()),
        sa.Column('alarm_panel_id', sa.String(100), nullable=True),
        sa.Column('doors_unlocked_count', sa.Integer(), server_default=0),
        sa.Column('door_status_details', postgresql.JSONB(), server_default='{}'),
        sa.Column('response_initiated', sa.Boolean(), server_default=sa.false()),
        sa.Column('response_initiated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved', sa.Boolean(), server_default=sa.false()),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['reported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_emergency_incidents_incident_type', 'emergency_incidents', ['incident_type'])
    op.create_index('ix_emergency_incidents_severity', 'emergency_incidents', ['severity'])
    op.create_index('ix_emergency_incidents_response_type', 'emergency_incidents', ['response_type'])
    op.create_index('ix_emergency_incidents_severity_resolved', 'emergency_incidents', ['severity', 'resolved'])
    op.create_index('ix_emergency_incidents_created', 'emergency_incidents', ['created_at'])

    # Create emergency_notifications table
    op.create_table(
        'emergency_notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_id', sa.Integer(), nullable=False),
        sa.Column('contact_id', sa.Integer(), nullable=True),
        sa.Column('recipient_name', sa.String(255), nullable=False),
        sa.Column('recipient_phone', sa.String(20), nullable=True),
        sa.Column('recipient_email', sa.String(255), nullable=True),
        sa.Column('notification_type', sa.String(50), nullable=True),
        sa.Column('notification_body', sa.Text(), nullable=True),
        sa.Column('sent_successfully', sa.Boolean(), server_default=sa.false()),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivery_error', sa.Text(), nullable=True),
        sa.Column('acknowledged', sa.Boolean(), server_default=sa.false()),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_notes', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), server_default=0),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['incident_id'], ['emergency_incidents.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['contact_id'], ['emergency_contacts.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_emergency_notifications_incident_id', 'emergency_notifications', ['incident_id'])
    op.create_index('ix_emergency_notifications_incident_sent', 'emergency_notifications', ['incident_id', 'sent_successfully'])

    # Create incident_followups table
    op.create_table(
        'incident_followups',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_id', sa.Integer(), nullable=False),
        sa.Column('task_description', sa.Text(), nullable=False),
        sa.Column('task_category', sa.String(50), nullable=True),
        sa.Column('assigned_to_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completion_notes', sa.Text(), nullable=True),
        sa.Column('priority', sa.Integer(), server_default=1),
        sa.Column('estimated_hours', sa.Float(), nullable=True),
        sa.Column('actual_hours', sa.Float(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['incident_id'], ['emergency_incidents.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_to_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_incident_followups_incident_id', 'incident_followups', ['incident_id'])
    op.create_index('ix_incident_followups_status', 'incident_followups', ['status'])
    op.create_index('ix_incident_followups_status_due', 'incident_followups', ['status', 'due_date'])

    # Create system_security_checks table
    op.create_table(
        'system_security_checks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_id', sa.Integer(), nullable=True),
        sa.Column('all_doors_locked', sa.Boolean(), server_default=sa.true()),
        sa.Column('cameras_operational', sa.Boolean(), server_default=sa.true()),
        sa.Column('alarm_armed', sa.Boolean(), server_default=sa.true()),
        sa.Column('alarm_triggered', sa.Boolean(), server_default=sa.false()),
        sa.Column('door_status', postgresql.JSONB(), server_default='{}'),
        sa.Column('camera_status', postgresql.JSONB(), server_default='{}'),
        sa.Column('alarm_status_details', postgresql.JSONB(), server_default='{}'),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('remote_access_available', sa.Boolean(), server_default=sa.false()),
        sa.Column('camera_review_url', sa.String(500), nullable=True),
        sa.Column('access_log_url', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['incident_id'], ['emergency_incidents.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_system_security_checks_incident_id', 'system_security_checks', ['incident_id'])
    op.create_index('ix_system_security_checks_created', 'system_security_checks', ['created_at'])


def downgrade():
    # Drop all tables and indexes
    op.drop_index('ix_system_security_checks_created')
    op.drop_index('ix_system_security_checks_incident_id')
    op.drop_table('system_security_checks')

    op.drop_index('ix_incident_followups_status_due')
    op.drop_index('ix_incident_followups_status')
    op.drop_index('ix_incident_followups_incident_id')
    op.drop_table('incident_followups')

    op.drop_index('ix_emergency_notifications_incident_sent')
    op.drop_index('ix_emergency_notifications_incident_id')
    op.drop_table('emergency_notifications')

    op.drop_index('ix_emergency_incidents_created')
    op.drop_index('ix_emergency_incidents_severity_resolved')
    op.drop_index('ix_emergency_incidents_response_type')
    op.drop_index('ix_emergency_incidents_severity')
    op.drop_index('ix_emergency_incidents_incident_type')
    op.drop_table('emergency_incidents')

    op.drop_index('ix_oncall_schedules_dates')
    op.drop_index('ix_oncall_schedules_manager_id')
    op.drop_table('oncall_schedules')

    op.drop_index('ix_emergency_contacts_is_active')
    op.drop_index('ix_emergency_contacts_contact_type')
    op.drop_table('emergency_contacts')

    op.drop_index('ix_building_status_logs_status_created')
    op.drop_index('ix_building_status_logs_status')
    op.drop_table('building_status_logs')
