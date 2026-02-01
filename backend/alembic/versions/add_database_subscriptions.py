"""Add database subscription management tables

Revision ID: add_database_subscriptions
Revises: add_deleted_emails_table
Create Date: 2026-02-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_database_subscriptions'
down_revision = 'add_deleted_emails_table'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create proxy_configurations table
    op.create_table(
        'proxy_configurations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('proxy_type', sa.String(length=20), nullable=False, server_default='ezproxy'),
        sa.Column('ezproxy_base_url', sa.String(length=500), nullable=True),
        sa.Column('ezproxy_login_path', sa.String(length=100), nullable=True, server_default='/login'),
        sa.Column('ezproxy_url_param', sa.String(length=50), nullable=True, server_default='url'),
        sa.Column('openathens_org_id', sa.String(length=100), nullable=True),
        sa.Column('openathens_entity_id', sa.String(length=500), nullable=True),
        sa.Column('openathens_wayfless_url', sa.String(length=500), nullable=True),
        sa.Column('shibboleth_entity_id', sa.String(length=500), nullable=True),
        sa.Column('shibboleth_discovery_url', sa.String(length=500), nullable=True),
        sa.Column('onsite_ip_ranges', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('requires_library_card', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('allows_guest_access', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_default', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_proxy_configurations_id'), 'proxy_configurations', ['id'], unique=False)

    # Create database_vendors table
    op.create_table(
        'database_vendors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('short_name', sa.String(length=50), nullable=True),
        sa.Column('website', sa.String(length=500), nullable=True),
        sa.Column('support_url', sa.String(length=500), nullable=True),
        sa.Column('support_email', sa.String(length=255), nullable=True),
        sa.Column('support_phone', sa.String(length=50), nullable=True),
        sa.Column('account_number', sa.String(length=100), nullable=True),
        sa.Column('account_rep_name', sa.String(length=200), nullable=True),
        sa.Column('account_rep_email', sa.String(length=255), nullable=True),
        sa.Column('account_rep_phone', sa.String(length=50), nullable=True),
        sa.Column('admin_portal_url', sa.String(length=500), nullable=True),
        sa.Column('admin_username', sa.String(length=100), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name')
    )
    op.create_index(op.f('ix_database_vendors_id'), 'database_vendors', ['id'], unique=False)

    # Create database_subscriptions table
    op.create_table(
        'database_subscriptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=300), nullable=False),
        sa.Column('short_name', sa.String(length=100), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=50), nullable=True, server_default='general_reference'),
        sa.Column('subjects', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('keywords', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('vendor_id', sa.Integer(), nullable=True),
        sa.Column('access_url', sa.String(length=1000), nullable=False),
        sa.Column('mobile_url', sa.String(length=1000), nullable=True),
        sa.Column('admin_url', sa.String(length=1000), nullable=True),
        sa.Column('help_url', sa.String(length=1000), nullable=True),
        sa.Column('proxy_config_id', sa.Integer(), nullable=True),
        sa.Column('proxy_type', sa.String(length=20), nullable=True, server_default='ezproxy'),
        sa.Column('custom_proxy_url', sa.String(length=1000), nullable=True),
        sa.Column('requires_proxy', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('auth_method', sa.String(length=50), nullable=True),
        sa.Column('auth_notes', sa.Text(), nullable=True),
        sa.Column('subscription_start', sa.Date(), nullable=False),
        sa.Column('subscription_end', sa.Date(), nullable=False),
        sa.Column('trial_end', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=True, server_default='active'),
        sa.Column('auto_renew', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('renewal_reminder_days', sa.Integer(), nullable=True, server_default='60'),
        sa.Column('last_renewal_reminder', sa.DateTime(timezone=True), nullable=True),
        sa.Column('renewal_contact_email', sa.String(length=255), nullable=True),
        sa.Column('renewal_notes', sa.Text(), nullable=True),
        sa.Column('annual_cost', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('cost_per_use', sa.Numeric(precision=10, scale=4), nullable=True),
        sa.Column('payment_frequency', sa.String(length=20), nullable=True, server_default='annual'),
        sa.Column('contract_number', sa.String(length=100), nullable=True),
        sa.Column('purchase_order', sa.String(length=100), nullable=True),
        sa.Column('invoice_number', sa.String(length=100), nullable=True),
        sa.Column('simultaneous_users', sa.Integer(), nullable=True),
        sa.Column('patron_types_allowed', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('branch_restrictions', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('display_order', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('logo_url', sa.String(length=500), nullable=True),
        sa.Column('usage_stats_url', sa.String(length=500), nullable=True),
        sa.Column('last_usage_sync', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('internal_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['proxy_config_id'], ['proxy_configurations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['vendor_id'], ['database_vendors.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_database_subscriptions_id'), 'database_subscriptions', ['id'], unique=False)
    op.create_index('ix_database_subscriptions_dates', 'database_subscriptions', ['subscription_start', 'subscription_end'], unique=False)
    op.create_index('ix_database_subscriptions_category', 'database_subscriptions', ['category', 'is_active'], unique=False)
    op.create_index('ix_database_subscriptions_status_end', 'database_subscriptions', ['status', 'subscription_end'], unique=False)
    op.create_index(op.f('ix_database_subscriptions_is_active'), 'database_subscriptions', ['is_active'], unique=False)
    op.create_index(op.f('ix_database_subscriptions_is_featured'), 'database_subscriptions', ['is_featured'], unique=False)

    # Create database_usage_stats table
    op.create_table(
        'database_usage_stats',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('subscription_id', sa.Integer(), nullable=False),
        sa.Column('stat_year', sa.Integer(), nullable=False),
        sa.Column('stat_month', sa.Integer(), nullable=False),
        sa.Column('total_item_requests', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_item_requests', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_item_investigations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_item_investigations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('searches_regular', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('searches_federated', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('searches_automated', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_users', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('no_license', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('onsite_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('offsite_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('data_source', sa.String(length=50), nullable=True),
        sa.Column('imported_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['subscription_id'], ['database_subscriptions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('subscription_id', 'stat_year', 'stat_month', name='uq_database_usage_period')
    )
    op.create_index(op.f('ix_database_usage_stats_id'), 'database_usage_stats', ['id'], unique=False)
    op.create_index('ix_database_usage_stats_period', 'database_usage_stats', ['stat_year', 'stat_month'], unique=False)

    # Create database_access_logs table
    op.create_table(
        'database_access_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('subscription_id', sa.Integer(), nullable=False),
        sa.Column('accessed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('patron_type', sa.String(length=50), nullable=True),
        sa.Column('user_role', sa.String(length=50), nullable=True),
        sa.Column('is_onsite', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('ip_hash', sa.String(length=64), nullable=True),
        sa.Column('branch_location', sa.String(length=100), nullable=True),
        sa.Column('access_method', sa.String(length=50), nullable=True),
        sa.Column('referrer_type', sa.String(length=50), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('error_type', sa.String(length=50), nullable=True),
        sa.ForeignKeyConstraint(['subscription_id'], ['database_subscriptions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_database_access_logs_id'), 'database_access_logs', ['id'], unique=False)
    op.create_index('ix_database_access_logs_time', 'database_access_logs', ['accessed_at'], unique=False)
    op.create_index('ix_database_access_logs_subscription', 'database_access_logs', ['subscription_id', 'accessed_at'], unique=False)

    # Create database_renewal_notifications table
    op.create_table(
        'database_renewal_notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('subscription_id', sa.Integer(), nullable=False),
        sa.Column('sent_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('notification_type', sa.String(length=50), nullable=False),
        sa.Column('sent_to', sa.String(length=255), nullable=False),
        sa.Column('delivered', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_action', sa.String(length=50), nullable=True),
        sa.ForeignKeyConstraint(['subscription_id'], ['database_subscriptions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_database_renewal_notifications_id'), 'database_renewal_notifications', ['id'], unique=False)
    op.create_index('ix_renewal_notifications_subscription', 'database_renewal_notifications', ['subscription_id', 'sent_at'], unique=False)


def downgrade() -> None:
    op.drop_table('database_renewal_notifications')
    op.drop_table('database_access_logs')
    op.drop_table('database_usage_stats')
    op.drop_table('database_subscriptions')
    op.drop_table('database_vendors')
    op.drop_table('proxy_configurations')
