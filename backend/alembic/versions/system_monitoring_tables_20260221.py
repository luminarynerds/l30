"""Create system monitoring and organization features tables

Revision ID: system_monitoring_20260221
Revises: eod_sessions_cleanup_20260221
Create Date: 2026-02-21 17:25:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'system_monitoring_20260221'
down_revision: Union[str, None] = 'eod_sessions_cleanup_20260221'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create system_status_logs table
    op.execute("""
        CREATE TABLE IF NOT EXISTS system_status_logs (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            status VARCHAR(50) NOT NULL,
            component VARCHAR(50),
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            patron_message TEXT,
            technical_details TEXT,
            started_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            estimated_fix_time TIMESTAMP,
            resolved_at TIMESTAMP,
            is_public BOOLEAN DEFAULT true,
            is_scheduled BOOLEAN DEFAULT false,
            notified_staff BOOLEAN DEFAULT false,
            notified_patrons BOOLEAN DEFAULT false,
            staff_notified_at TIMESTAMP,
            patrons_notified_at TIMESTAMP,
            recovery_alert_sent BOOLEAN DEFAULT false,
            recovery_alert_sent_at TIMESTAMP,
            available_features JSONB,
            degraded_features JSONB,
            offline_alternatives JSONB,
            reported_by_id INTEGER,
            resolved_by_id INTEGER,
            resolution_notes TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for system_status_logs
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_id ON system_status_logs(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_organization_id ON system_status_logs(organization_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_status ON system_status_logs(status)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_component ON system_status_logs(component)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_started_at ON system_status_logs(started_at)")

    # Create system_health_metrics table
    op.execute("""
        CREATE TABLE IF NOT EXISTS system_health_metrics (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            response_time_p50_ms FLOAT,
            response_time_p95_ms FLOAT,
            response_time_p99_ms FLOAT,
            cpu_usage_percent FLOAT,
            memory_usage_percent FLOAT,
            disk_usage_percent FLOAT,
            db_connection_pool_used INTEGER,
            db_connection_pool_available INTEGER,
            db_query_latency_ms FLOAT,
            cache_hit_rate_percent FLOAT,
            cache_latency_ms FLOAT,
            error_rate_percent FLOAT,
            error_count INTEGER DEFAULT 0,
            is_degraded BOOLEAN DEFAULT false,
            is_slow BOOLEAN DEFAULT false,
            slow_reason VARCHAR(255),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for system_health_metrics
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_id ON system_health_metrics(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_organization_id ON system_health_metrics(organization_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_recorded_at ON system_health_metrics(recorded_at)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_is_degraded ON system_health_metrics(is_degraded)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_is_slow ON system_health_metrics(is_slow)")

    # Create organization_features table
    op.execute("""
        CREATE TABLE IF NOT EXISTS organization_features (
            id SERIAL PRIMARY KEY,
            gamification_enabled BOOLEAN DEFAULT true,
            reading_programs_enabled BOOLEAN DEFAULT true,
            board_features_enabled BOOLEAN DEFAULT true,
            training_modules_enabled BOOLEAN DEFAULT true,
            community_features_enabled BOOLEAN DEFAULT true,
            email_notifications_enabled BOOLEAN DEFAULT true,
            ernie_sightings_enabled BOOLEAN DEFAULT true,
            cookie_of_week_enabled BOOLEAN DEFAULT true,
            banned_books_tracking_enabled BOOLEAN DEFAULT true,
            patron_portal_enabled BOOLEAN DEFAULT true,
            self_checkout_enabled BOOLEAN DEFAULT true,
            seed_library_enabled BOOLEAN DEFAULT false,
            enabled_focus_modes JSONB DEFAULT '[]'::jsonb,
            enabled_themes JSONB DEFAULT '[]'::jsonb,
            enabled_fonts JSONB DEFAULT '[]'::jsonb,
            default_daily_goal_minutes INTEGER DEFAULT 30,
            max_holds_per_patron INTEGER DEFAULT 10,
            max_checkouts_per_patron INTEGER DEFAULT 5,
            configuration JSONB DEFAULT '{}'::jsonb,
            updated_by_id INTEGER,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create index for organization_features
    op.execute("CREATE INDEX IF NOT EXISTS ix_organization_features_id ON organization_features(id)")

    # Create staff_status_notifications table
    op.execute("""
        CREATE TABLE IF NOT EXISTS staff_status_notifications (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            issue_id INTEGER,
            notification_type VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            patron_talking_points TEXT,
            workaround_instructions TEXT,
            sent_at TIMESTAMP,
            channels JSONB,
            acknowledged_by JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for staff_status_notifications
    op.execute("CREATE INDEX IF NOT EXISTS ix_staff_status_notifications_id ON staff_status_notifications(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_staff_status_notifications_organization_id ON staff_status_notifications(organization_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_staff_status_notifications_issue_id ON staff_status_notifications(issue_id)")

    # Create paper_backup_procedures table
    op.execute("""
        CREATE TABLE IF NOT EXISTS paper_backup_procedures (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            backup_type VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            instructions TEXT NOT NULL,
            form_template TEXT,
            trigger_conditions TEXT,
            applicable_components JSONB,
            is_active BOOLEAN DEFAULT true,
            last_reviewed_at TIMESTAMP,
            reviewed_by_id INTEGER,
            version INTEGER DEFAULT 1,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for paper_backup_procedures
    op.execute("CREATE INDEX IF NOT EXISTS ix_paper_backup_procedures_id ON paper_backup_procedures(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_paper_backup_procedures_organization_id ON paper_backup_procedures(organization_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_paper_backup_procedures_backup_type ON paper_backup_procedures(backup_type)")

    # Create offline_mode_sessions table
    op.execute("""
        CREATE TABLE IF NOT EXISTS offline_mode_sessions (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            started_at TIMESTAMP DEFAULT now() NOT NULL,
            ended_at TIMESTAMP,
            started_by_id INTEGER,
            trigger_issue_id INTEGER,
            trigger_reason VARCHAR(255),
            pending_transactions INTEGER DEFAULT 0,
            synced_transactions INTEGER DEFAULT 0,
            failed_transactions INTEGER DEFAULT 0,
            sync_completed_at TIMESTAMP,
            sync_errors JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for offline_mode_sessions
    op.execute("CREATE INDEX IF NOT EXISTS ix_offline_mode_sessions_id ON offline_mode_sessions(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_offline_mode_sessions_organization_id ON offline_mode_sessions(organization_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_offline_mode_sessions_started_by_id ON offline_mode_sessions(started_by_id)")

    # Create auto_save_entries table
    op.execute("""
        CREATE TABLE IF NOT EXISTS auto_save_entries (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            context_type VARCHAR(100) NOT NULL,
            context_id VARCHAR(255),
            saved_data JSONB NOT NULL,
            saved_at TIMESTAMP DEFAULT now() NOT NULL,
            recovered BOOLEAN DEFAULT false,
            recovered_at TIMESTAMP,
            expired BOOLEAN DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        )
    """)

    # Create indexes for auto_save_entries
    op.execute("CREATE INDEX IF NOT EXISTS ix_auto_save_entries_id ON auto_save_entries(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_auto_save_entries_user_id ON auto_save_entries(user_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_auto_save_entries_saved_at ON auto_save_entries(saved_at)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS auto_save_entries CASCADE")
    op.execute("DROP TABLE IF EXISTS offline_mode_sessions CASCADE")
    op.execute("DROP TABLE IF EXISTS paper_backup_procedures CASCADE")
    op.execute("DROP TABLE IF EXISTS staff_status_notifications CASCADE")
    op.execute("DROP TABLE IF EXISTS organization_features CASCADE")
    op.execute("DROP TABLE IF EXISTS system_health_metrics CASCADE")
    op.execute("DROP TABLE IF EXISTS system_status_logs CASCADE")
