"""
print001_add_print_management_system

Adds comprehensive print management system with print jobs, printers, release stations,
payment processing, quotas, and refund workflows.

Revision ID: print001_add_print_management_system
Revises: p2q3r4s5t6u7_add_comprehensive_performance_indexes
Create Date: 2026-02-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'print001_add_print_management_system'
down_revision: Union[str, None] = 'p2q3r4s5t6u7_add_comprehensive_performance_indexes'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ========================================================================
    # Create ENUM types
    # ========================================================================
    # PrintJobStatus enum
    sa.Enum('submitted', 'queued', 'printing', 'completed', 'failed', 'cancelled', 'held',
            name='printjobstatus', create_type=True).create(op.get_bind(), checkfirst=False)

    # ColorMode enum
    sa.Enum('blackwhite', 'color', name='colormode', create_type=True).create(op.get_bind(), checkfirst=False)

    # PaperSize enum
    sa.Enum('letter', 'legal', 'a4', name='papersize', create_type=True).create(op.get_bind(), checkfirst=False)

    # PrinterStatus enum
    sa.Enum('online', 'offline', 'error', 'maintenance', 'disabled',
            name='printerstatus', create_type=True).create(op.get_bind(), checkfirst=False)

    # ScanToEmailStatus enum
    sa.Enum('pending', 'sent', 'failed', 'cancelled',
            name='scantoemailstatus', create_type=True).create(op.get_bind(), checkfirst=False)

    # PrintRefundStatus enum
    sa.Enum('pending', 'approved', 'rejected', 'completed',
            name='printrefundstatus', create_type=True).create(op.get_bind(), checkfirst=False)

    # ========================================================================
    # Printers table
    # ========================================================================
    op.create_table(
        'printers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('device_id', sa.String(100), nullable=True),
        sa.Column('printer_type', sa.String(50), nullable=False),
        sa.Column('model', sa.String(255), nullable=True),
        sa.Column('status', sa.Enum('online', 'offline', 'error', 'maintenance', 'disabled',
                                    name='printerstatus', create_type=False),
                  nullable=False, server_default='online'),
        sa.Column('location', sa.String(255), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('cups_printer_name', sa.String(255), nullable=True),
        sa.Column('ipp_endpoint', sa.String(500), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('snmp_community', sa.String(100), nullable=True),
        sa.Column('supports_color', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('supports_double_sided', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('supports_paper_sizes', postgresql.JSON(), nullable=False,
                  server_default='{"letter", "legal", "a4"}'),
        sa.Column('black_toner_level', sa.Float(), nullable=True),
        sa.Column('color_toner_level', sa.Float(), nullable=True),
        sa.Column('paper_level', sa.Float(), nullable=True),
        sa.Column('low_toner_threshold', sa.Float(), nullable=False, server_default='20.0'),
        sa.Column('low_paper_threshold', sa.Float(), nullable=False, server_default='15.0'),
        sa.Column('has_low_toner_alert', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('has_low_paper_alert', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('last_alert_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_jobs', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_pages_printed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_color_pages', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_revenue', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('last_maintenance_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_maintenance_due', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_printers_name'),
        sa.UniqueConstraint('device_id', name='uq_printers_device_id'),
    )
    op.create_index('ix_printers_id', 'printers', ['id'])
    op.create_index('ix_printers_status', 'printers', ['status'])
    op.create_index('ix_printers_is_enabled', 'printers', ['is_enabled'])
    op.create_index('ix_printers_has_low_toner_alert', 'printers', ['has_low_toner_alert'])
    op.create_index('ix_printers_has_low_paper_alert', 'printers', ['has_low_paper_alert'])

    # ========================================================================
    # Print Release Stations table
    # ========================================================================
    op.create_table(
        'print_release_stations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('location', sa.String(255), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('card_reader_type', sa.String(50), nullable=False),
        sa.Column('has_display', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('has_touchscreen', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('has_cash_payment', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('has_card_payment', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_online', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('last_heartbeat', sa.DateTime(timezone=True), nullable=True),
        sa.Column('use_pin_code', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('pin_length', sa.Integer(), nullable=False, server_default='4'),
        sa.Column('pin_expiration_minutes', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('require_payment_before_release', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('total_jobs_released', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_payments_collected', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_print_release_stations_name'),
    )
    op.create_index('ix_print_release_stations_id', 'print_release_stations', ['id'])
    op.create_index('ix_print_release_stations_is_active', 'print_release_stations', ['is_active'])

    # ========================================================================
    # Print Jobs table
    # ========================================================================
    op.create_table(
        'print_jobs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('device_id', sa.String(100), nullable=True),
        sa.Column('device_name', sa.String(255), nullable=True),
        sa.Column('device_type', sa.String(50), nullable=True),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('job_uid', sa.String(100), nullable=False),
        sa.Column('status', sa.Enum('submitted', 'queued', 'printing', 'completed', 'failed', 'cancelled', 'held',
                                    name='printjobstatus', create_type=False),
                  nullable=False, server_default='submitted'),
        sa.Column('color_mode', sa.Enum('blackwhite', 'color', name='colormode', create_type=False),
                  nullable=False, server_default='blackwhite'),
        sa.Column('pages', sa.Integer(), nullable=False),
        sa.Column('copies', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('paper_size', sa.Enum('letter', 'legal', 'a4', name='papersize', create_type=False),
                  nullable=False, server_default='letter'),
        sa.Column('double_sided', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('printer_id', sa.Integer(), nullable=True),
        sa.Column('printer_name', sa.String(255), nullable=True),
        sa.Column('cost', sa.Numeric(10, 2), nullable=False),
        sa.Column('cost_breakdown', postgresql.JSON(), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=True),
        sa.Column('file_mime_type', sa.String(100), nullable=True),
        sa.Column('preview_image_path', sa.String(500), nullable=True),
        sa.Column('payment_method', sa.String(50), nullable=True),
        sa.Column('payment_processed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('payment_reference', sa.String(255), nullable=True),
        sa.Column('payment_amount_charged', sa.Numeric(10, 2), nullable=True),
        sa.Column('account_balance_used', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('release_station_id', sa.Integer(), nullable=True),
        sa.Column('release_code', sa.String(50), nullable=True),
        sa.Column('card_number_scanned', sa.String(20), nullable=True),
        sa.Column('release_timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('sent_to_printer_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('printing_started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('released_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('last_error', sa.Text(), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['printer_id'], ['printers.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['release_station_id'], ['print_release_stations.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('job_uid', name='uq_print_jobs_job_uid'),
        sa.UniqueConstraint('release_code', name='uq_print_jobs_release_code'),
    )
    op.create_index('ix_print_jobs_id', 'print_jobs', ['id'])
    op.create_index('ix_print_jobs_user_status', 'print_jobs', ['user_id', 'status'])
    op.create_index('ix_print_jobs_printer_status', 'print_jobs', ['printer_id', 'status'])
    op.create_index('ix_print_jobs_submitted_at', 'print_jobs', ['submitted_at'])
    op.create_index('ix_print_jobs_release_code', 'print_jobs', ['release_code'])
    op.create_index('ix_print_jobs_device_id', 'print_jobs', ['device_id'])
    op.create_index('ix_print_jobs_status', 'print_jobs', ['status'])

    # ========================================================================
    # Print Pricing table
    # ========================================================================
    op.create_table(
        'print_pricing',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('blackwhite_price_per_page', sa.Numeric(10, 4), nullable=False, server_default='0.1000'),
        sa.Column('color_price_per_page', sa.Numeric(10, 4), nullable=False, server_default='0.5000'),
        sa.Column('discount_percentage_for_bulk', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('bulk_threshold_pages', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('minimum_charge', sa.Numeric(10, 2), nullable=False, server_default='0.25'),
        sa.Column('double_sided_discount_percentage', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('copy_machine_surcharge_percentage', sa.Integer(), nullable=False, server_default='10'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('effective_from', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('effective_to', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_print_pricing_is_active', 'print_pricing', ['is_active'])

    # ========================================================================
    # Print Quotas table
    # ========================================================================
    op.create_table(
        'print_quotas',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('monthly_pages_limit', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('monthly_dollar_limit', sa.Numeric(10, 2), nullable=False, server_default='10.00'),
        sa.Column('pages_used_this_month', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('cost_incurred_this_month', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('month_starts_on', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('quota_override_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('quota_override_reason', sa.String(500), nullable=True),
        sa.Column('enforce_quota', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allow_overage', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', name='uq_print_quotas_user_id'),
    )
    op.create_index('ix_print_quotas_user_id', 'print_quotas', ['user_id'])

    # ========================================================================
    # Print Refunds table
    # ========================================================================
    op.create_table(
        'print_refunds',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('print_job_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('pending', 'approved', 'rejected', 'completed',
                                    name='printrefundstatus', create_type=False),
                  nullable=False, server_default='pending'),
        sa.Column('reason', sa.String(500), nullable=False),
        sa.Column('refund_amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('refund_method', sa.String(50), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('photo_evidence_path', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_by_id', sa.Integer(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['print_job_id'], ['print_jobs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['completed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('print_job_id', name='uq_print_refunds_print_job_id'),
    )
    op.create_index('ix_print_refunds_user_id', 'print_refunds', ['user_id'])
    op.create_index('ix_print_refunds_status', 'print_refunds', ['status'])
    op.create_index('ix_print_refunds_created_at', 'print_refunds', ['created_at'])

    # ========================================================================
    # Scan to Email table
    # ========================================================================
    op.create_table(
        'scan_to_emails',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('recipient_email', sa.String(255), nullable=False),
        sa.Column('scanner_device_id', sa.String(100), nullable=True),
        sa.Column('scanner_name', sa.String(255), nullable=True),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('status', sa.Enum('pending', 'sent', 'failed', 'cancelled',
                                    name='scantoemailstatus', create_type=False),
                  nullable=False, server_default='pending'),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=True),
        sa.Column('page_count', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('email_subject', sa.String(255), nullable=True),
        sa.Column('email_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_scan_to_emails_user_id', 'scan_to_emails', ['user_id'])
    op.create_index('ix_scan_to_emails_status', 'scan_to_emails', ['status'])
    op.create_index('ix_scan_to_emails_created_at', 'scan_to_emails', ['created_at'])

    # ========================================================================
    # Printer Alerts table
    # ========================================================================
    op.create_table(
        'printer_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('printer_id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(50), nullable=False),
        sa.Column('severity', sa.String(20), nullable=False),
        sa.Column('message', sa.String(500), nullable=False),
        sa.Column('resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['printer_id'], ['printers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_printer_alerts_printer_id', 'printer_alerts', ['printer_id'])
    op.create_index('ix_printer_alerts_alert_type', 'printer_alerts', ['alert_type'])
    op.create_index('ix_printer_alerts_resolved', 'printer_alerts', ['resolved'])
    op.create_index('ix_printer_alerts_created_at', 'printer_alerts', ['created_at'])


def downgrade() -> None:
    # Drop indexes first
    op.drop_index('ix_printer_alerts_created_at', table_name='printer_alerts')
    op.drop_index('ix_printer_alerts_resolved', table_name='printer_alerts')
    op.drop_index('ix_printer_alerts_alert_type', table_name='printer_alerts')
    op.drop_index('ix_printer_alerts_printer_id', table_name='printer_alerts')
    op.drop_index('ix_scan_to_emails_created_at', table_name='scan_to_emails')
    op.drop_index('ix_scan_to_emails_status', table_name='scan_to_emails')
    op.drop_index('ix_scan_to_emails_user_id', table_name='scan_to_emails')
    op.drop_index('ix_print_refunds_created_at', table_name='print_refunds')
    op.drop_index('ix_print_refunds_status', table_name='print_refunds')
    op.drop_index('ix_print_refunds_user_id', table_name='print_refunds')
    op.drop_index('ix_print_pricing_is_active', table_name='print_pricing')
    op.drop_index('ix_print_quotas_user_id', table_name='print_quotas')
    op.drop_index('ix_print_jobs_status', table_name='print_jobs')
    op.drop_index('ix_print_jobs_device_id', table_name='print_jobs')
    op.drop_index('ix_print_jobs_release_code', table_name='print_jobs')
    op.drop_index('ix_print_jobs_submitted_at', table_name='print_jobs')
    op.drop_index('ix_print_jobs_printer_status', table_name='print_jobs')
    op.drop_index('ix_print_jobs_user_status', table_name='print_jobs')
    op.drop_index('ix_print_jobs_id', table_name='print_jobs')
    op.drop_index('ix_print_release_stations_is_active', table_name='print_release_stations')
    op.drop_index('ix_print_release_stations_id', table_name='print_release_stations')
    op.drop_index('ix_printers_has_low_paper_alert', table_name='printers')
    op.drop_index('ix_printers_has_low_toner_alert', table_name='printers')
    op.drop_index('ix_printers_is_enabled', table_name='printers')
    op.drop_index('ix_printers_status', table_name='printers')
    op.drop_index('ix_printers_id', table_name='printers')

    # Drop tables in reverse order
    op.drop_table('printer_alerts')
    op.drop_table('scan_to_emails')
    op.drop_table('print_refunds')
    op.drop_table('print_quotas')
    op.drop_table('print_pricing')
    op.drop_table('print_jobs')
    op.drop_table('print_release_stations')
    op.drop_table('printers')

    # Drop ENUM types
    sa.Enum(name='printrefundstatus', create_type=False).drop(op.get_bind(), checkfirst=False)
    sa.Enum(name='scantoemailstatus', create_type=False).drop(op.get_bind(), checkfirst=False)
    sa.Enum(name='printerstatus', create_type=False).drop(op.get_bind(), checkfirst=False)
    sa.Enum(name='papersize', create_type=False).drop(op.get_bind(), checkfirst=False)
    sa.Enum(name='colormode', create_type=False).drop(op.get_bind(), checkfirst=False)
    sa.Enum(name='printjobstatus', create_type=False).drop(op.get_bind(), checkfirst=False)
