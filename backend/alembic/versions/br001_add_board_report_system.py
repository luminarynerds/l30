"""Add board report generation system

This migration adds comprehensive board report generation and archival system:
1. board_reports table - Stores generated board reports with stats snapshots
2. board_report_templates table - Customizable report templates with branding
3. board_report_schedules table - Automated report generation schedules

Revision ID: br001_add_board_report_system
Revises: v1_add_external_resources
Create Date: 2026-02-05 15:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'br001_add_board_report_system'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade():
    # Create board_report_templates table
    op.create_table(
        'board_report_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_default', sa.Boolean(), server_default=sa.false()),
        sa.Column('is_active', sa.Boolean(), server_default=sa.true()),
        sa.Column('include_sections', postgresql.JSONB(), nullable=False),
        sa.Column('colors', postgresql.JSONB(), nullable=True),
        sa.Column('logo_url', sa.String(1000), nullable=True),
        sa.Column('branding', postgresql.JSONB(), nullable=True),
        sa.Column('header_text', sa.Text(), nullable=True),
        sa.Column('footer_text', sa.Text(), nullable=True),
        sa.Column('custom_css', sa.Text(), nullable=True),
        sa.Column('chart_config', postgresql.JSONB(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by'], ['user.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_board_report_templates_id', 'board_report_templates', ['id'])
    op.create_index('ix_board_report_templates_name', 'board_report_templates', ['name'])
    op.create_index('ix_board_report_templates_is_active', 'board_report_templates', ['is_active'])

    # Create board_reports table
    op.create_table(
        'board_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('report_period_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('report_period_end', sa.DateTime(timezone=True), nullable=False),
        sa.Column('comparison_period_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('comparison_period_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('template_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(20), server_default='draft', nullable=False),
        sa.Column('frequency', sa.String(20), server_default='monthly'),
        sa.Column('file_powerpoint', sa.LargeBinary(), nullable=True),
        sa.Column('file_pdf', sa.LargeBinary(), nullable=True),
        sa.Column('format_generated', sa.String(10), server_default='both'),
        sa.Column('stats_snapshot', postgresql.JSONB(), nullable=True),
        sa.Column('executive_summary', sa.Text(), nullable=True),
        sa.Column('key_metrics', postgresql.JSONB(), nullable=True),
        sa.Column('narrative_prompts', postgresql.JSONB(), nullable=True),
        sa.Column('recipient_emails', postgresql.JSONB(), nullable=True),
        sa.Column('email_sent', sa.Boolean(), server_default=sa.false()),
        sa.Column('email_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('email_status', sa.String(50), nullable=True),
        sa.Column('email_error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('generated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.Column('last_updated_by', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['template_id'], ['board_report_templates.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by'], ['user.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['last_updated_by'], ['user.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_board_reports_id', 'board_reports', ['id'])
    op.create_index('ix_board_reports_status', 'board_reports', ['status'])
    op.create_index('ix_board_reports_report_period_start', 'board_reports', ['report_period_start'])
    op.create_index('ix_board_reports_report_period_end', 'board_reports', ['report_period_end'])
    op.create_index('ix_board_reports_created_at', 'board_reports', ['created_at'])

    # Create board_report_schedules table
    op.create_table(
        'board_report_schedules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default=sa.true()),
        sa.Column('frequency', sa.String(20), nullable=False),
        sa.Column('day_of_month', sa.Integer(), nullable=True),
        sa.Column('day_of_week', sa.Integer(), nullable=True),
        sa.Column('time_of_day', sa.String(5), nullable=True),
        sa.Column('template_id', sa.Integer(), nullable=True),
        sa.Column('recipient_user_ids', postgresql.JSONB(), nullable=True),
        sa.Column('recipient_emails', postgresql.JSONB(), nullable=True),
        sa.Column('report_format', sa.String(10), server_default='both'),
        sa.Column('include_comparison', sa.Boolean(), server_default=sa.true()),
        sa.Column('last_run_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_run_at', sa.DateTime(timezone=True)),
        sa.Column('last_status', sa.String(50), nullable=True),
        sa.Column('last_error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['template_id'], ['board_report_templates.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by'], ['user.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_board_report_schedules_id', 'board_report_schedules', ['id'])
    op.create_index('ix_board_report_schedules_is_active', 'board_report_schedules', ['is_active'])
    op.create_index('ix_board_report_schedules_next_run_at', 'board_report_schedules', ['next_run_at'])


def downgrade():
    # Drop indexes
    op.drop_index('ix_board_report_schedules_next_run_at')
    op.drop_index('ix_board_report_schedules_is_active')
    op.drop_index('ix_board_report_schedules_id')

    op.drop_index('ix_board_reports_created_at')
    op.drop_index('ix_board_reports_report_period_end')
    op.drop_index('ix_board_reports_report_period_start')
    op.drop_index('ix_board_reports_status')
    op.drop_index('ix_board_reports_id')

    op.drop_index('ix_board_report_templates_is_active')
    op.drop_index('ix_board_report_templates_name')
    op.drop_index('ix_board_report_templates_id')

    # Drop tables
    op.drop_table('board_report_schedules')
    op.drop_table('board_reports')
    op.drop_table('board_report_templates')
