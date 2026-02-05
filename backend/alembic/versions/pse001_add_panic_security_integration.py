"""Add panic alert and security integration tables

Revision ID: pse001
Revises: col001
Create Date: 2026-02-05 00:00:00.000000

Comprehensive panic alert and building security system integration:
- Panic alert management with responders
- Emergency notifications (911, security company, staff, occupants)
- Camera recording and live feed integration
- Door lock/unlock control
- Alarm system integration
- Emergency lighting and PA system integration
- HVAC emergency controls
- Visitor management lockout
- Security system logging and monitoring
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'pse001'
down_revision = 'col001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enums for panic alerts
    alert_type_enum = sa.Enum(
        'panic_button',
        'medical_emergency',
        'security_threat',
        'fire_alarm',
        'lockdown',
        'environmental_hazard',
        'active_shooter',
        'bomb_threat',
        'suspicious_activity',
        name='panic_alert_type_enum',
        native_enum=False
    )
    alert_type_enum.create(op.get_bind(), checkfirst=True)

    alert_severity_enum = sa.Enum(
        'low',
        'medium',
        'high',
        'critical',
        name='panic_alert_severity_enum',
        native_enum=False
    )
    alert_severity_enum.create(op.get_bind(), checkfirst=True)

    alert_status_enum = sa.Enum(
        'triggered',
        'acknowledged',
        'in_progress',
        'resolved',
        'cancelled',
        name='panic_alert_status_enum',
        native_enum=False
    )
    alert_status_enum.create(op.get_bind(), checkfirst=True)

    # Create enums for emergency notifications
    emergency_notif_type_enum = sa.Enum(
        'security_company',
        'police_911',
        'fire_department',
        'medical_services',
        'building_staff',
        'all_occupants',
        name='emergency_notif_type_enum',
        native_enum=False
    )
    emergency_notif_type_enum.create(op.get_bind(), checkfirst=True)

    emergency_notif_status_enum = sa.Enum(
        'queued',
        'sent',
        'failed',
        'acknowledged',
        name='emergency_notif_status_enum',
        native_enum=False
    )
    emergency_notif_status_enum.create(op.get_bind(), checkfirst=True)

    # Create enums for security systems
    system_type_enum = sa.Enum(
        'camera',
        'door_lock',
        'alarm',
        'emergency_lighting',
        'pa_system',
        'hvac',
        'visitor_management',
        name='system_type_enum',
        native_enum=False
    )
    system_type_enum.create(op.get_bind(), checkfirst=True)

    integration_status_enum = sa.Enum(
        'active',
        'inactive',
        'error',
        'maintenance',
        name='integration_status_enum',
        native_enum=False
    )
    integration_status_enum.create(op.get_bind(), checkfirst=True)

    # =====================================================================
    # PANIC ALERTS TABLE
    # =====================================================================
    op.create_table(
        'panic_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('alert_number', sa.String(20), nullable=False, unique=True),
        sa.Column('alert_type', sa.Enum('panic_button', 'medical_emergency', 'security_threat',
                                        'fire_alarm', 'lockdown', 'environmental_hazard',
                                        'active_shooter', 'bomb_threat', 'suspicious_activity',
                                        name='panic_alert_type_enum', native_enum=False), nullable=False),
        sa.Column('severity', sa.Enum('low', 'medium', 'high', 'critical',
                                     name='panic_alert_severity_enum', native_enum=False),
                  nullable=False, server_default='high'),
        sa.Column('status', sa.Enum('triggered', 'acknowledged', 'in_progress', 'resolved', 'cancelled',
                                   name='panic_alert_status_enum', native_enum=False),
                  nullable=False, server_default='triggered'),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=True),
        sa.Column('longitude', sa.Float(), nullable=True),
        sa.Column('triggered_by_id', sa.Integer(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('acknowledged_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('triggered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_drill', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('affected_areas', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['triggered_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['acknowledged_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_panic_alerts_alert_number', 'alert_number'),
        sa.Index('ix_panic_alerts_alert_type', 'alert_type'),
        sa.Index('ix_panic_alerts_status', 'status'),
        sa.Index('ix_panic_alerts_triggered_at', 'triggered_at'),
    )

    # =====================================================================
    # EMERGENCY NOTIFICATIONS TABLE
    # =====================================================================
    op.create_table(
        'emergency_notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('panic_alert_id', sa.Integer(), nullable=False),
        sa.Column('notification_type', sa.Enum('security_company', 'police_911', 'fire_department',
                                               'medical_services', 'building_staff', 'all_occupants',
                                               name='emergency_notif_type_enum', native_enum=False), nullable=False),
        sa.Column('status', sa.Enum('queued', 'sent', 'failed', 'acknowledged',
                                   name='emergency_notif_status_enum', native_enum=False),
                  nullable=False, server_default='queued'),
        sa.Column('recipient_name', sa.String(200), nullable=True),
        sa.Column('recipient_phone', sa.String(20), nullable=True),
        sa.Column('recipient_email', sa.String(200), nullable=True),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('reference_number', sa.String(50), nullable=True),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['panic_alert_id'], ['panic_alerts.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_emergency_notifications_panic_alert_id', 'panic_alert_id'),
    )

    # =====================================================================
    # ALERT RESPONDERS TABLE
    # =====================================================================
    op.create_table(
        'alert_responders',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('panic_alert_id', sa.Integer(), nullable=False),
        sa.Column('responder_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(100), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='assigned'),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('arrived_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['panic_alert_id'], ['panic_alerts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['responder_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_alert_responders_panic_alert_id', 'panic_alert_id'),
    )

    # =====================================================================
    # SECURITY SYSTEMS TABLE
    # =====================================================================
    op.create_table(
        'security_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('system_type', sa.Enum('camera', 'door_lock', 'alarm', 'emergency_lighting',
                                        'pa_system', 'hvac', 'visitor_management',
                                        name='system_type_enum', native_enum=False), nullable=False),
        sa.Column('system_name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('zone', sa.String(100), nullable=True),
        sa.Column('area', sa.String(100), nullable=True),
        sa.Column('status', sa.Enum('active', 'inactive', 'error', 'maintenance',
                                   name='integration_status_enum', native_enum=False),
                  nullable=False, server_default='active'),
        sa.Column('api_endpoint', sa.String(500), nullable=True),
        sa.Column('api_key', sa.String(500), nullable=True),
        sa.Column('webhook_url', sa.String(500), nullable=True),
        sa.Column('is_connected', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('last_heartbeat', sa.DateTime(timezone=True), nullable=True),
        sa.Column('connection_timeout_seconds', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('config', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_security_systems_system_type', 'system_type'),
    )

    # =====================================================================
    # CAMERA SYSTEMS TABLE
    # =====================================================================
    op.create_table(
        'camera_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False),
        sa.Column('camera_id', sa.String(100), nullable=False, unique=True),
        sa.Column('camera_name', sa.String(200), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('angle', sa.String(100), nullable=True),
        sa.Column('stream_url', sa.String(500), nullable=True),
        sa.Column('recording_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('recording_storage', sa.String(200), nullable=True),
        sa.Column('auto_record_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('retention_days', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # CAMERA RECORDINGS TABLE
    # =====================================================================
    op.create_table(
        'camera_recordings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('camera_system_id', sa.Integer(), nullable=False),
        sa.Column('recording_id', sa.String(100), nullable=False),
        sa.Column('panic_alert_id', sa.Integer(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('file_size_mb', sa.Float(), nullable=True),
        sa.Column('storage_location', sa.String(200), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['camera_system_id'], ['camera_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_camera_recordings_camera_system_id', 'camera_system_id'),
        sa.Index('ix_camera_recordings_panic_alert_id', 'panic_alert_id'),
    )

    # =====================================================================
    # DOOR LOCKS TABLE
    # =====================================================================
    op.create_table(
        'door_locks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False),
        sa.Column('lock_id', sa.String(100), nullable=False, unique=True),
        sa.Column('lock_name', sa.String(200), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('door_name', sa.String(200), nullable=True),
        sa.Column('is_locked', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_accessible', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('last_state_change', sa.DateTime(timezone=True), nullable=True),
        sa.Column('can_control_remotely', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('lock_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('unlock_on_alert', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # DOOR LOCK EVENTS TABLE
    # =====================================================================
    op.create_table(
        'door_lock_events',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('door_lock_id', sa.Integer(), nullable=False),
        sa.Column('event_type', sa.String(50), nullable=False),
        sa.Column('action_reason', sa.String(200), nullable=True),
        sa.Column('panic_alert_id', sa.Integer(), nullable=True),
        sa.Column('triggered_by_id', sa.Integer(), nullable=True),
        sa.Column('succeeded', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['door_lock_id'], ['door_locks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['triggered_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_door_lock_events_door_lock_id', 'door_lock_id'),
        sa.Index('ix_door_lock_events_panic_alert_id', 'panic_alert_id'),
    )

    # =====================================================================
    # ALARM SYSTEM INTEGRATIONS TABLE
    # =====================================================================
    op.create_table(
        'alarm_system_integrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('provider_name', sa.String(200), nullable=True),
        sa.Column('account_id', sa.String(200), nullable=True),
        sa.Column('account_number', sa.String(100), nullable=True),
        sa.Column('auto_arm_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('arm_delay_seconds', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('disarm_code', sa.String(50), nullable=True),
        sa.Column('zones', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # EMERGENCY LIGHTS TABLE
    # =====================================================================
    op.create_table(
        'emergency_lights',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False),
        sa.Column('light_id', sa.String(100), nullable=False, unique=True),
        sa.Column('light_name', sa.String(200), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('zone', sa.String(100), nullable=True),
        sa.Column('is_on', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('brightness_percent', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('activate_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('strobe_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # PA SYSTEMS TABLE
    # =====================================================================
    op.create_table(
        'pa_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('system_id', sa.String(100), nullable=False),
        sa.Column('system_name', sa.String(200), nullable=False),
        sa.Column('zones', sa.JSON(), nullable=True),
        sa.Column('announcement_templates', sa.JSON(), nullable=True),
        sa.Column('auto_broadcast_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('broadcast_zones', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # HVAC CONTROLS TABLE
    # =====================================================================
    op.create_table(
        'hvac_controls',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('system_id', sa.String(100), nullable=False),
        sa.Column('system_name', sa.String(200), nullable=False),
        sa.Column('zones', sa.JSON(), nullable=True),
        sa.Column('activate_smoke_extraction_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('smoke_detection_threshold', sa.Float(), nullable=True),
        sa.Column('emergency_temperature_override', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('emergency_temperature_celsius', sa.Float(), nullable=True),
        sa.Column('close_intake_dampers_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # VISITOR MANAGEMENT SYSTEMS TABLE
    # =====================================================================
    op.create_table(
        'visitor_management_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('system_id', sa.String(100), nullable=False),
        sa.Column('system_name', sa.String(200), nullable=False),
        sa.Column('api_endpoint', sa.String(500), nullable=True),
        sa.Column('lockout_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('lockout_duration_minutes', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('quarantine_check_in_on_alert', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    # =====================================================================
    # SECURITY SYSTEM LOGS TABLE
    # =====================================================================
    op.create_table(
        'security_system_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=False),
        sa.Column('event_type', sa.String(100), nullable=False),
        sa.Column('event_data', sa.JSON(), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_security_system_logs_security_system_id', 'security_system_id'),
    )

    # =====================================================================
    # SECURITY INTEGRATION LOGS TABLE
    # =====================================================================
    op.create_table(
        'security_integration_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('panic_alert_id', sa.Integer(), nullable=False),
        sa.Column('security_system_id', sa.Integer(), nullable=True),
        sa.Column('action_type', sa.String(100), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('response_data', sa.JSON(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['panic_alert_id'], ['panic_alerts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['security_system_id'], ['security_systems.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_security_integration_logs_panic_alert_id', 'panic_alert_id'),
    )


def downgrade() -> None:
    # Drop tables in reverse order (respecting foreign keys)
    op.drop_table('security_integration_logs')
    op.drop_table('security_system_logs')
    op.drop_table('visitor_management_systems')
    op.drop_table('hvac_controls')
    op.drop_table('pa_systems')
    op.drop_table('emergency_lights')
    op.drop_table('alarm_system_integrations')
    op.drop_table('door_lock_events')
    op.drop_table('door_locks')
    op.drop_table('camera_recordings')
    op.drop_table('camera_systems')
    op.drop_table('security_systems')
    op.drop_table('alert_responders')
    op.drop_table('emergency_notifications')
    op.drop_table('panic_alerts')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS panic_alert_type_enum')
    op.execute('DROP TYPE IF EXISTS panic_alert_severity_enum')
    op.execute('DROP TYPE IF EXISTS panic_alert_status_enum')
    op.execute('DROP TYPE IF EXISTS emergency_notif_type_enum')
    op.execute('DROP TYPE IF EXISTS emergency_notif_status_enum')
    op.execute('DROP TYPE IF EXISTS system_type_enum')
    op.execute('DROP TYPE IF EXISTS integration_status_enum')
