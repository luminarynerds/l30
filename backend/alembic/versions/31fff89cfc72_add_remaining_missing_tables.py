"""
add_remaining_missing_tables

Revision ID: 31fff89cfc72
Revises: da92e59bfe12
Create Date: 2026-02-18 17:40:40.026598
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '31fff89cfc72'
down_revision: Union[str, None] = 'da92e59bfe12'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _create_enum_safe(name: str, values: list[str]) -> str:
    val_str = ", ".join(f"'{v}'" for v in values)
    return (
        f"DO $$ BEGIN "
        f"CREATE TYPE {name} AS ENUM ({val_str}); "
        f"EXCEPTION WHEN duplicate_object THEN NULL; "
        f"END $$;"
    )


def upgrade() -> None:
    # Enums
    op.execute(_create_enum_safe("systemstatus", [
        "operational", "degraded", "slow", "partial_outage", "major_outage", "maintenance"
    ]))
    op.execute(_create_enum_safe("issuecomponent", [
        "database", "cache", "search", "circulation", "catalog",
        "authentication", "api", "frontend", "payment_gateway",
        "email", "sms", "printing", "rfid", "network"
    ]))

    # 1. library_agents
    op.execute("""
        CREATE TABLE IF NOT EXISTS library_agents (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL UNIQUE,
            nickname VARCHAR(100),
            role VARCHAR(200) NOT NULL,
            department VARCHAR(50) NOT NULL,
            bio TEXT NOT NULL,
            personality VARCHAR(50) DEFAULT 'friendly',
            tone VARCHAR(50),
            specialties JSONB DEFAULT '[]'::jsonb,
            can_help_with JSONB DEFAULT '[]'::jsonb,
            typical_responses JSONB DEFAULT '{}'::jsonb,
            avatar_color VARCHAR(50),
            initials VARCHAR(5),
            emoji VARCHAR(10),
            system_prompt TEXT NOT NULL,
            greeting_message TEXT,
            out_of_scope_message TEXT,
            is_active BOOLEAN DEFAULT true,
            available_hours JSONB,
            email VARCHAR(255)
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_library_agents_id ON library_agents (id);")

    # 2. agent_conversations
    op.execute("""
        CREATE TABLE IF NOT EXISTS agent_conversations (
            id SERIAL PRIMARY KEY,
            agent_id INTEGER NOT NULL REFERENCES library_agents(id),
            user_id INTEGER REFERENCES users(id),
            session_id VARCHAR(100) NOT NULL,
            user_message TEXT NOT NULL,
            agent_response TEXT NOT NULL,
            conversation_context JSONB,
            detected_intent VARCHAR(100),
            helpful BOOLEAN,
            feedback_note TEXT,
            response_time_ms INTEGER,
            created_at TIMESTAMPTZ DEFAULT now()
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_agent_conversations_id ON agent_conversations (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_agent_conversations_session_id ON agent_conversations (session_id);")

    # 3. agent_knowledge_base
    op.execute("""
        CREATE TABLE IF NOT EXISTS agent_knowledge_base (
            id SERIAL PRIMARY KEY,
            category VARCHAR(100) NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            tags JSONB DEFAULT '[]'::jsonb,
            department VARCHAR(50),
            is_active BOOLEAN DEFAULT true,
            last_used_at TIMESTAMPTZ,
            use_count INTEGER DEFAULT 0
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_agent_knowledge_base_id ON agent_knowledge_base (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_agent_knowledge_base_category ON agent_knowledge_base (category);")

    # 4. system_status_logs
    op.execute("""
        CREATE TABLE IF NOT EXISTS system_status_logs (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            status systemstatus NOT NULL,
            component issuecomponent,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            patron_message TEXT,
            technical_details TEXT,
            started_at TIMESTAMPTZ DEFAULT now() NOT NULL,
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
            available_features JSON,
            degraded_features JSON,
            offline_alternatives JSON,
            reported_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            resolved_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            resolution_notes TEXT
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_id ON system_status_logs (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_organization_id ON system_status_logs (organization_id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_status ON system_status_logs (status);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_component ON system_status_logs (component);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_status_logs_started_at ON system_status_logs (started_at);")

    # 5. system_health_metrics
    op.execute("""
        CREATE TABLE IF NOT EXISTS system_health_metrics (
            id SERIAL PRIMARY KEY,
            organization_id INTEGER NOT NULL,
            recorded_at TIMESTAMPTZ DEFAULT now() NOT NULL,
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
            slow_reason VARCHAR(255)
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_id ON system_health_metrics (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_organization_id ON system_health_metrics (organization_id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_recorded_at ON system_health_metrics (recorded_at);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_is_degraded ON system_health_metrics (is_degraded);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_is_slow ON system_health_metrics (is_slow);")

    # 6. eod_templates
    op.execute("""
        CREATE TABLE IF NOT EXISTS eod_templates (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description TEXT,
            branch_location VARCHAR(100) NOT NULL,
            is_active BOOLEAN DEFAULT true NOT NULL,
            estimated_duration_minutes INTEGER DEFAULT 20 NOT NULL,
            task_configs JSON DEFAULT '[]'::json,
            created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT uq_eod_templates_name_branch UNIQUE (name, branch_location)
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_templates_id ON eod_templates (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_templates_branch_location ON eod_templates (branch_location);")

    # 7. eod_sessions
    op.execute("""
        CREATE TABLE IF NOT EXISTS eod_sessions (
            id SERIAL PRIMARY KEY,
            session_code VARCHAR(50) NOT NULL,
            template_id INTEGER NOT NULL REFERENCES eod_templates(id),
            branch_location VARCHAR(100) NOT NULL,
            closing_date DATE NOT NULL,
            staff_id INTEGER NOT NULL REFERENCES users(id),
            assisted_by_ids JSON DEFAULT '[]'::json,
            status VARCHAR(64) DEFAULT 'started' NOT NULL,
            started_at TIMESTAMPTZ DEFAULT now() NOT NULL,
            completed_at TIMESTAMPTZ,
            total_duration_seconds INTEGER DEFAULT 0,
            total_tasks INTEGER DEFAULT 0,
            completed_tasks INTEGER DEFAULT 0,
            failed_tasks INTEGER DEFAULT 0,
            skipped_tasks INTEGER DEFAULT 0,
            backup_status VARCHAR(50),
            backup_completed_at TIMESTAMPTZ,
            backup_error_message TEXT,
            security_checks JSON DEFAULT '[]'::json,
            statistics_summary JSON,
            issues JSON DEFAULT '[]'::json,
            notes TEXT,
            auto_logout_at TIMESTAMPTZ,
            auto_logout_performed BOOLEAN DEFAULT false,
            CONSTRAINT uq_eod_sessions_session_code UNIQUE (session_code)
        );
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_id ON eod_sessions (id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_session_code ON eod_sessions (session_code);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_branch_location ON eod_sessions (branch_location);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_closing_date ON eod_sessions (closing_date);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_staff_id ON eod_sessions (staff_id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_status ON eod_sessions (status);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_date_branch ON eod_sessions (closing_date, branch_location);")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS eod_sessions CASCADE;")
    op.execute("DROP TABLE IF EXISTS eod_templates CASCADE;")
    op.execute("DROP TABLE IF EXISTS system_health_metrics CASCADE;")
    op.execute("DROP TABLE IF EXISTS system_status_logs CASCADE;")
    op.execute("DROP TABLE IF EXISTS agent_knowledge_base CASCADE;")
    op.execute("DROP TABLE IF EXISTS agent_conversations CASCADE;")
    op.execute("DROP TABLE IF EXISTS library_agents CASCADE;")
    op.execute("DROP TYPE IF EXISTS issuecomponent;")
    op.execute("DROP TYPE IF EXISTS systemstatus;")
