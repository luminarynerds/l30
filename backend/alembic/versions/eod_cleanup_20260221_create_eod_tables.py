"""Create eod tables

Revision ID: eod_sessions_cleanup_20260221
Revises: d6e4f8a2b3c5
Create Date: 2026-02-21 17:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'eod_sessions_cleanup_20260221'
down_revision: Union[str, None] = 'd6e4f8a2b3c5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create eod_templates if it doesn't exist
    op.execute("""
        CREATE TABLE IF NOT EXISTS eod_templates (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description TEXT,
            branch_location VARCHAR(100) NOT NULL,
            is_active BOOLEAN DEFAULT true,
            estimated_duration_minutes INTEGER DEFAULT 20,
            task_configs JSONB DEFAULT '[]',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            created_by_id INTEGER,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            UNIQUE(name, branch_location)
        )
    """)

    # Create eod_sessions if it doesn't exist
    op.execute("""
        CREATE TABLE IF NOT EXISTS eod_sessions (
            id SERIAL PRIMARY KEY,
            session_code VARCHAR(50) NOT NULL,
            template_id INTEGER,
            branch_location VARCHAR(100) NOT NULL,
            closing_date DATE NOT NULL,
            staff_id INTEGER,
            assisted_by_ids INTEGER[] DEFAULT ARRAY[]::INTEGER[],
            status VARCHAR(50) DEFAULT 'IN_PROGRESS',
            started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            completed_at TIMESTAMP WITH TIME ZONE,
            total_duration_seconds INTEGER,
            total_tasks INTEGER DEFAULT 0,
            completed_tasks INTEGER DEFAULT 0,
            failed_tasks INTEGER DEFAULT 0,
            skipped_tasks INTEGER DEFAULT 0,
            backup_status VARCHAR(50),
            backup_completed_at TIMESTAMP WITH TIME ZONE,
            backup_error_message TEXT,
            security_checks JSONB DEFAULT '{}',
            statistics_summary JSONB DEFAULT '{}',
            issues JSONB DEFAULT '[]',
            notes TEXT,
            auto_logout_at TIMESTAMP WITH TIME ZONE,
            auto_logout_performed BOOLEAN DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            UNIQUE(session_code, closing_date, branch_location)
        )
    """)

    # Create indexes
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_templates_id ON eod_templates(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_templates_branch_location ON eod_templates(branch_location)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_id ON eod_sessions(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_session_code ON eod_sessions(session_code)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_branch_location ON eod_sessions(branch_location)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_closing_date ON eod_sessions(closing_date)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_eod_sessions_date_branch ON eod_sessions(closing_date, branch_location)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS eod_sessions CASCADE")
    op.execute("DROP TABLE IF EXISTS eod_templates CASCADE")
