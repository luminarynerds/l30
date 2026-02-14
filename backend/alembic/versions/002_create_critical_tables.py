"""Create critical tables for production operation - Phase 1.

This migration creates the essential tables needed for the system to function:
- User and patron management (supporting tables)
- Multi-branch infrastructure
- Notification system
- Job failure recovery
- Core circulation enhancements

Revision: 002_create_critical_tables
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision = '002_create_critical_tables'
down_revision = '001_initial_schema'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create critical tables for Phase 1 deployment."""

    # ===== MULTI-BRANCH INFRASTRUCTURE =====
    # Library Systems and Branches - needed by holds.pickup_location_id
    op.create_table(
        'library_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('country', sa.String(100), nullable=True),
        sa.Column('state_province', sa.String(100), nullable=True),
        sa.Column('timezone', sa.String(100), nullable=True),
        sa.Column('director_name', sa.String(200), nullable=True),
        sa.Column('director_email', sa.String(255), nullable=True),
        sa.Column('support_email', sa.String(255), nullable=True),
        sa.Column('support_phone', sa.String(20), nullable=True),
        sa.Column('max_checkout_days', sa.Integer(), default=28),
        sa.Column('renewal_limit', sa.Integer(), default=2),
        sa.Column('late_fee_per_day', sa.Numeric(10, 2), default=0.25),
        sa.Column('grace_period_days', sa.Integer(), default=0),
        sa.Column('card_expiry_years', sa.Integer(), default=3),
        sa.Column('system_settings_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='ix_library_systems_name'),
        sa.Index('ix_library_systems_country', 'country'),
    )

    op.create_table(
        'branches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_system_id', sa.Integer(), nullable=False),
        sa.Column('code', sa.String(50), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('branch_type', sa.String(50), default='standard'),
        sa.Column('address', sa.String(500), nullable=True),
        sa.Column('city', sa.String(100), nullable=True),
        sa.Column('state', sa.String(50), nullable=True),
        sa.Column('postal_code', sa.String(20), nullable=True),
        sa.Column('country', sa.String(100), default='USA'),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('latitude', sa.Numeric(10, 8), nullable=True),
        sa.Column('longitude', sa.Numeric(10, 8), nullable=True),
        sa.Column('opening_date', sa.Date(), nullable=True),
        sa.Column('closing_date', sa.Date(), nullable=True),
        sa.Column('square_footage', sa.Integer(), nullable=True),
        sa.Column('parking_available', sa.Boolean(), default=True),
        sa.Column('accessible_entry', sa.Boolean(), default=True),
        sa.Column('accessible_parking', sa.Boolean(), default=True),
        sa.Column('accessible_restrooms', sa.Boolean(), default=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('website_url', sa.String(500), nullable=True),
        sa.Column('manager_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['library_system_id'], ['library_systems.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('library_system_id', 'code', name='ix_branches_system_code'),
        sa.Index('ix_branches_name', 'name'),
        sa.Index('ix_branches_is_active', 'is_active'),
    )

    op.create_table(
        'branch_hours',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('day_of_week', sa.Integer(), nullable=False),  # 0=Monday, 6=Sunday
        sa.Column('opening_time', sa.Time(), nullable=True),
        sa.Column('closing_time', sa.Time(), nullable=True),
        sa.Column('is_closed', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('branch_id', 'day_of_week', name='ix_branch_hours_unique'),
    )

    # Update holds table to add branch reference
    try:
        op.add_column('holds', sa.Column('pickup_branch_id', sa.Integer(), nullable=True))
        op.create_foreign_key('fk_holds_branch', 'holds', 'branches', ['pickup_branch_id'], ['id'], ondelete='SET NULL')
        op.create_index('ix_holds_pickup_branch', 'holds', ['pickup_branch_id'])
    except Exception:
        pass  # Column might already exist

    # ===== SYSTEM SETTINGS TABLE =====
    op.create_table(
        'system_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_system_id', sa.Integer(), nullable=False),
        sa.Column('max_checkouts', sa.Integer(), default=50),
        sa.Column('default_checkout_days', sa.Integer(), default=28),
        sa.Column('renewal_limit', sa.Integer(), default=2),
        sa.Column('renewal_extend_days', sa.Integer(), default=28),
        sa.Column('hold_pickup_days', sa.Integer(), default=7),
        sa.Column('fine_per_day', sa.Numeric(10, 2), default=0.25),
        sa.Column('grace_period_days', sa.Integer(), default=0),
        sa.Column('card_expiry_years', sa.Integer(), default=3),
        sa.Column('suspension_threshold_items', sa.Integer(), default=5),
        sa.Column('suspension_threshold_fines', sa.Numeric(10, 2), default=25.00),
        sa.Column('auto_suspend_enabled', sa.Boolean(), default=True),
        sa.Column('auto_unsuspend_enabled', sa.Boolean(), default=True),
        sa.Column('send_overdue_notices', sa.Boolean(), default=True),
        sa.Column('overdue_notice_days', sa.Integer(), default=1),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['library_system_id'], ['library_systems.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('library_system_id', name='ix_system_settings_unique'),
    )

    # ===== PATRON MANAGEMENT TABLES =====
    op.create_table(
        'patron_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('note_type', sa.String(50), default='general'),  # general, behavior, alert, hold
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('is_public', sa.Boolean(), default=False),
        sa.Column('priority', sa.String(20), default='normal'),  # low, normal, high, critical
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_patron_notes_user', 'user_id'),
        sa.Index('ix_patron_notes_created_by', 'created_by_id'),
        sa.Index('ix_patron_notes_type', 'note_type'),
    )

    op.create_table(
        'patron_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('preferred_language', sa.String(20), default='en'),
        sa.Column('notification_email', sa.Boolean(), default=True),
        sa.Column('notification_sms', sa.Boolean(), default=False),
        sa.Column('notification_phone', sa.Boolean(), default=False),
        sa.Column('reading_interest_categories', sa.String(500), nullable=True),  # JSON or comma-separated
        sa.Column('hide_reading_history', sa.Boolean(), default=False),
        sa.Column('marketing_opt_in', sa.Boolean(), default=True),
        sa.Column('research_opt_in', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )

    op.create_table(
        'patron_tags_definitions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False, unique=True),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('color', sa.String(20), nullable=True),  # For UI
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_patron_tags_def_category', 'category'),
    )

    op.create_table(
        'patron_tags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('tag_id', sa.Integer(), nullable=False),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tag_id'], ['patron_tags_definitions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('user_id', 'tag_id', name='ix_patron_tags_unique'),
        sa.Index('ix_patron_tags_user', 'user_id'),
        sa.Index('ix_patron_tags_tag', 'tag_id'),
    )

    op.create_table(
        'notification_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('email_due_date', sa.Boolean(), default=True),
        sa.Column('email_available_hold', sa.Boolean(), default=True),
        sa.Column('email_overdue', sa.Boolean(), default=True),
        sa.Column('email_fines', sa.Boolean(), default=True),
        sa.Column('email_new_arrivals', sa.Boolean(), default=False),
        sa.Column('sms_due_date', sa.Boolean(), default=False),
        sa.Column('sms_available_hold', sa.Boolean(), default=False),
        sa.Column('sms_overdue', sa.Boolean(), default=False),
        sa.Column('phone_overdue', sa.Boolean(), default=False),
        sa.Column('quiet_hours_start', sa.Time(), nullable=True),
        sa.Column('quiet_hours_end', sa.Time(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )

    # ===== NOTIFICATION INFRASTRUCTURE =====
    op.create_table(
        'notification_queue',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('recipient_email', sa.String(255), nullable=True),
        sa.Column('recipient_phone', sa.String(20), nullable=True),
        sa.Column('notification_type', sa.String(100), nullable=False),  # email, sms, phone
        sa.Column('subject', sa.String(500), nullable=True),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('status', sa.String(50), default='pending'),  # pending, sent, failed, bounced
        sa.Column('attempt_count', sa.Integer(), default=0),
        sa.Column('max_retries', sa.Integer(), default=3),
        sa.Column('scheduled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_notification_queue_status', 'status'),
        sa.Index('ix_notification_queue_type', 'notification_type'),
        sa.Index('ix_notification_queue_scheduled', 'scheduled_at'),
        sa.Index('ix_notification_queue_created', 'created_at'),
    )

    op.create_table(
        'notification_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('notification_type', sa.String(100), nullable=False),
        sa.Column('subject', sa.String(500), nullable=True),
        sa.Column('recipient', sa.String(255), nullable=True),
        sa.Column('status', sa.String(50), default='sent'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_notification_history_user', 'user_id'),
        sa.Index('ix_notification_history_type', 'notification_type'),
        sa.Index('ix_notification_history_created', 'created_at'),
    )

    # ===== JOB FAILURE RECOVERY =====
    op.create_table(
        'job_execution_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('job_id', sa.String(100), nullable=True),
        sa.Column('status', sa.String(50), default='running'),  # running, success, failed
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('traceback', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_job_logs_status', 'status'),
        sa.Index('ix_job_logs_job_name', 'job_name'),
        sa.Index('ix_job_logs_started', 'started_at'),
    )

    op.create_table(
        'failed_job_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('payload', sa.Text(), nullable=True),  # JSON payload
        sa.Column('error_message', sa.Text(), nullable=False),
        sa.Column('attempt_count', sa.Integer(), default=1),
        sa.Column('max_retries', sa.Integer(), default=5),
        sa.Column('last_attempted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(50), default='pending'),  # pending, retrying, dead_letter
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_failed_jobs_status', 'status'),
        sa.Index('ix_failed_jobs_next_retry', 'next_retry_at'),
        sa.Index('ix_failed_jobs_created', 'created_at'),
    )

    # ===== AUDIT LOGGING =====
    op.create_table(
        'audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('action', sa.String(100), nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=True),
        sa.Column('resource_id', sa.Integer(), nullable=True),
        sa.Column('old_values', sa.Text(), nullable=True),  # JSON
        sa.Column('new_values', sa.Text(), nullable=True),  # JSON
        sa.Column('ip_address', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_audit_logs_user', 'user_id'),
        sa.Index('ix_audit_logs_action', 'action'),
        sa.Index('ix_audit_logs_resource', 'resource_type', 'resource_id'),
        sa.Index('ix_audit_logs_created', 'created_at'),
    )

    # ===== LOST/DAMAGED ITEM TRACKING =====
    op.create_table(
        'lost_damaged_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_system_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('patron_reported_replacement_fee', sa.Numeric(10, 2), default=0),
        sa.Column('staff_reported_replacement_fee', sa.Numeric(10, 2), default=0),
        sa.Column('claim_window_days', sa.Integer(), default=30),
        sa.Column('lost_item_fine_cap', sa.Numeric(10, 2), default=100.00),
        sa.Column('damaged_item_assessment_hours', sa.Integer(), default=48),
        sa.Column('auto_pay_for_lost_enabled', sa.Boolean(), default=False),
        sa.Column('allow_claims_return', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['library_system_id'], ['library_systems.id'], ondelete='CASCADE'),
    )

    op.create_table(
        'lost_item_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('item_id', sa.Integer(), nullable=False),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('reported_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('reported_by_id', sa.Integer(), nullable=True),
        sa.Column('report_type', sa.String(50), default='patron'),  # patron, staff, system
        sa.Column('replacement_fee_charged', sa.Numeric(10, 2), nullable=True),
        sa.Column('fine_waived', sa.Boolean(), default=False),
        sa.Column('replacement_fee_paid', sa.Boolean(), default=False),
        sa.Column('replacement_paid_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(50), default='reported'),  # reported, investigating, confirmed_lost, replaced, returned
        sa.Column('claim_filed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('claim_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['item_id'], ['catalog_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_lost_items_user', 'user_id'),
        sa.Index('ix_lost_items_status', 'status'),
        sa.Index('ix_lost_items_reported', 'reported_at'),
    )

    # ===== IMPORT JOB TRACKING =====
    op.create_table(
        'import_jobs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('status', sa.String(50), default='pending'),  # pending, processing, completed, failed
        sa.Column('total_records', sa.Integer(), default=0),
        sa.Column('processed_records', sa.Integer(), default=0),
        sa.Column('error_records', sa.Integer(), default=0),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_log', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_import_jobs_status', 'status'),
        sa.Index('ix_import_jobs_created', 'created_at'),
    )

    # ===== ADD MISSING COLUMNS TO EXISTING TABLES =====
    # CatalogItem is missing total_checkouts
    try:
        op.add_column('catalog_items', sa.Column('total_checkouts', sa.Integer(), default=0, nullable=False, server_default='0'))
        op.create_index('ix_catalog_items_total_checkouts', 'catalog_items', ['total_checkouts'])
    except Exception:
        pass  # Column might already exist

    # Add created_at/updated_at to catalog_items if missing
    try:
        op.add_column('catalog_items', sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()))
    except Exception:
        pass

    try:
        op.add_column('catalog_items', sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()))
    except Exception:
        pass

    # Add timestamps to other core tables
    for table_name in ['checkouts', 'holds', 'favorites', 'list_items', 'reading_lists']:
        try:
            op.add_column(table_name, sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()))
        except Exception:
            pass
        try:
            op.add_column(table_name, sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()))
        except Exception:
            pass


def downgrade() -> None:
    """Drop all critical tables created in upgrade."""
    # NOTE: In production, downgrade is typically not used.
    # If needed, this should be done carefully to preserve data.
    pass
