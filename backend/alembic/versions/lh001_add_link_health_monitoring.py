"""Add link health monitoring tables.

Revision ID: lh001
Revises:
Create Date: 2026-02-01

Tables added:
- link_health_checks: Individual check results for URLs
- link_health_summaries: Aggregated health summary per URL
- link_health_config: Global configuration for link monitoring
- link_health_alerts: Alerts generated for broken/degraded links
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'lh001'
down_revision = '_001_reconciliation_mark_applied'
branch_labels = ('link_health',)
depends_on = None


def upgrade() -> None:
    # Create enum types
    op.execute("CREATE TYPE linksource AS ENUM ('overdrive', 'hoopla', 'kanopy', 'external_resource', 'catalog_link', 'lesson_resource', 'digital_collection', 'vendor', 'other')")
    op.execute("CREATE TYPE linkstatus AS ENUM ('healthy', 'degraded', 'broken', 'timeout', 'dns_error', 'ssl_error', 'redirect_loop', 'unknown')")

    # Create link_health_checks table
    op.create_table(
        'link_health_checks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('url', sa.String(length=2000), nullable=False),
        sa.Column('url_hash', sa.String(length=64), nullable=False),
        sa.Column('source', sa.Enum('overdrive', 'hoopla', 'kanopy', 'external_resource', 'catalog_link', 'lesson_resource', 'digital_collection', 'vendor', 'other', name='linksource', create_type=False), nullable=False),
        sa.Column('source_id', sa.Integer(), nullable=True),
        sa.Column('source_name', sa.String(length=255), nullable=True),
        sa.Column('status', sa.Enum('healthy', 'degraded', 'broken', 'timeout', 'dns_error', 'ssl_error', 'redirect_loop', 'unknown', name='linkstatus', create_type=False), nullable=False),
        sa.Column('http_status_code', sa.Integer(), nullable=True),
        sa.Column('response_time_ms', sa.Float(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('final_url', sa.String(length=2000), nullable=True),
        sa.Column('redirect_count', sa.Integer(), default=0),
        sa.Column('ssl_valid', sa.Boolean(), nullable=True),
        sa.Column('ssl_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('checked_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('check_duration_ms', sa.Float(), nullable=True),
        sa.Column('content_type', sa.String(length=100), nullable=True),
        sa.Column('content_length', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_link_health_checks_url', 'link_health_checks', ['url'], unique=False)
    op.create_index('ix_link_health_checks_url_hash', 'link_health_checks', ['url_hash'], unique=False)
    op.create_index('ix_link_health_checks_source', 'link_health_checks', ['source'], unique=False)
    op.create_index('ix_link_health_checks_status', 'link_health_checks', ['status'], unique=False)
    op.create_index('ix_link_health_checks_url_hash_checked', 'link_health_checks', ['url_hash', 'checked_at'], unique=False)
    op.create_index('ix_link_health_checks_status_checked', 'link_health_checks', ['status', 'checked_at'], unique=False)
    op.create_index('ix_link_health_checks_source_status', 'link_health_checks', ['source', 'status'], unique=False)

    # Create link_health_summaries table
    op.create_table(
        'link_health_summaries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('url', sa.String(length=2000), nullable=False),
        sa.Column('url_hash', sa.String(length=64), nullable=False),
        sa.Column('source', sa.Enum('overdrive', 'hoopla', 'kanopy', 'external_resource', 'catalog_link', 'lesson_resource', 'digital_collection', 'vendor', 'other', name='linksource', create_type=False), nullable=False),
        sa.Column('source_id', sa.Integer(), nullable=True),
        sa.Column('source_name', sa.String(length=255), nullable=True),
        sa.Column('current_status', sa.Enum('healthy', 'degraded', 'broken', 'timeout', 'dns_error', 'ssl_error', 'redirect_loop', 'unknown', name='linkstatus', create_type=False), nullable=False),
        sa.Column('last_http_status', sa.Integer(), nullable=True),
        sa.Column('last_error_message', sa.Text(), nullable=True),
        sa.Column('avg_response_time_ms', sa.Float(), nullable=True),
        sa.Column('last_response_time_ms', sa.Float(), nullable=True),
        sa.Column('total_checks', sa.Integer(), default=0),
        sa.Column('successful_checks', sa.Integer(), default=0),
        sa.Column('failed_checks', sa.Integer(), default=0),
        sa.Column('uptime_percentage', sa.Float(), nullable=True),
        sa.Column('consecutive_failures', sa.Integer(), default=0),
        sa.Column('last_successful_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('alert_sent', sa.Boolean(), default=False),
        sa.Column('alert_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('alert_acknowledged', sa.Boolean(), default=False),
        sa.Column('alert_acknowledged_by', sa.Integer(), nullable=True),
        sa.Column('first_checked_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('last_checked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_monitored', sa.Boolean(), default=True),
        sa.Column('check_interval_minutes', sa.Integer(), default=60),
        sa.Column('priority', sa.Integer(), default=5),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('url_hash', name='uq_link_health_summaries_url_hash')
    )
    op.create_index('ix_link_health_summaries_url_hash', 'link_health_summaries', ['url_hash'], unique=True)
    op.create_index('ix_link_health_summaries_source', 'link_health_summaries', ['source'], unique=False)
    op.create_index('ix_link_health_summaries_current_status', 'link_health_summaries', ['current_status'], unique=False)
    op.create_index('ix_link_health_summaries_monitored_status', 'link_health_summaries', ['is_monitored', 'current_status'], unique=False)
    op.create_index('ix_link_health_summaries_alert', 'link_health_summaries', ['alert_sent', 'consecutive_failures'], unique=False)

    # Create link_health_config table
    op.create_table(
        'link_health_config',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('default_timeout_seconds', sa.Integer(), default=30),
        sa.Column('default_check_interval_minutes', sa.Integer(), default=60),
        sa.Column('max_redirects', sa.Integer(), default=10),
        sa.Column('user_agent', sa.String(length=255), default='LSCLibrary-LinkChecker/1.0'),
        sa.Column('alert_on_consecutive_failures', sa.Integer(), default=3),
        sa.Column('alert_on_response_time_ms', sa.Integer(), default=5000),
        sa.Column('degraded_response_time_ms', sa.Integer(), default=2000),
        sa.Column('keep_history_days', sa.Integer(), default=90),
        sa.Column('monitoring_enabled', sa.Boolean(), default=True),
        sa.Column('ssl_check_enabled', sa.Boolean(), default=True),
        sa.Column('auto_disable_broken_links', sa.Boolean(), default=False),
        sa.Column('notify_on_broken', sa.Boolean(), default=True),
        sa.Column('notify_on_recovered', sa.Boolean(), default=True),
        sa.Column('notification_emails', postgresql.JSONB(astext_type=sa.Text()), default=[]),
        sa.Column('max_concurrent_checks', sa.Integer(), default=10),
        sa.Column('delay_between_checks_ms', sa.Integer(), default=100),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Create link_health_alerts table
    op.create_table(
        'link_health_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('url_hash', sa.String(length=64), nullable=False),
        sa.Column('url', sa.String(length=2000), nullable=False),
        sa.Column('source', sa.Enum('overdrive', 'hoopla', 'kanopy', 'external_resource', 'catalog_link', 'lesson_resource', 'digital_collection', 'vendor', 'other', name='linksource', create_type=False), nullable=False),
        sa.Column('alert_type', sa.String(length=50), nullable=False),
        sa.Column('severity', sa.String(length=20), default='warning'),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('status', sa.String(length=20), default='open'),
        sa.Column('acknowledged_by', sa.Integer(), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_link_health_alerts_url_hash', 'link_health_alerts', ['url_hash'], unique=False)
    op.create_index('ix_link_health_alerts_status', 'link_health_alerts', ['status'], unique=False)
    op.create_index('ix_link_health_alerts_status_created', 'link_health_alerts', ['status', 'created_at'], unique=False)


def downgrade() -> None:
    # Drop tables
    op.drop_table('link_health_alerts')
    op.drop_table('link_health_config')
    op.drop_table('link_health_summaries')
    op.drop_table('link_health_checks')

    # Drop enum types
    op.execute("DROP TYPE linkstatus")
    op.execute("DROP TYPE linksource")
