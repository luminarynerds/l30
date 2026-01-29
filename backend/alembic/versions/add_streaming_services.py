"""Add streaming services tables for Hoopla and Kanopy integration.

Revision ID: add_streaming_services
Revises: a58748924639
Create Date: 2026-01-29

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_streaming_services'
down_revision = 'a58748924639'
branch_labels = None
depends_on = None


def upgrade():
    # Create streaming_service_configs table
    op.create_table(
        'streaming_service_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service', sa.Enum('hoopla', 'kanopy', name='streamingservice'), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('api_base_url', sa.String(length=500), nullable=False),
        sa.Column('api_key', sa.String(length=500), nullable=True),
        sa.Column('api_secret', sa.String(length=500), nullable=True),
        sa.Column('library_id', sa.String(length=100), nullable=True),
        sa.Column('cost_per_checkout', sa.Numeric(precision=10, scale=2), nullable=False, server_default='0.00'),
        sa.Column('app_deep_link_template', sa.String(length=500), nullable=True),
        sa.Column('web_deep_link_template', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('service')
    )
    op.create_index(op.f('ix_streaming_service_configs_id'), 'streaming_service_configs', ['id'], unique=False)

    # Create streaming_budgets table
    op.create_table(
        'streaming_budgets',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('fiscal_year', sa.Integer(), nullable=False),
        sa.Column('fiscal_month', sa.Integer(), nullable=True),
        sa.Column('allocated_amount', sa.Numeric(precision=12, scale=2), nullable=False, server_default='0.00'),
        sa.Column('spent_amount', sa.Numeric(precision=12, scale=2), nullable=False, server_default='0.00'),
        sa.Column('max_checkouts', sa.Integer(), nullable=True),
        sa.Column('current_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('service_config_id', 'fiscal_year', 'fiscal_month', name='uq_streaming_budget_period')
    )
    op.create_index(op.f('ix_streaming_budgets_id'), 'streaming_budgets', ['id'], unique=False)
    op.create_index('ix_streaming_budgets_service_year', 'streaming_budgets', ['service_config_id', 'fiscal_year'], unique=False)

    # Create default_patron_streaming_limits table
    op.create_table(
        'default_patron_streaming_limits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('user_role', sa.String(length=50), nullable=False),
        sa.Column('monthly_limit', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('service_config_id', 'user_role', name='uq_default_streaming_limit_role')
    )
    op.create_index(op.f('ix_default_patron_streaming_limits_id'), 'default_patron_streaming_limits', ['id'], unique=False)

    # Create patron_streaming_limits table
    op.create_table(
        'patron_streaming_limits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('monthly_limit', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('current_month_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('limit_reset_date', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'service_config_id', name='uq_patron_streaming_limit')
    )
    op.create_index(op.f('ix_patron_streaming_limits_id'), 'patron_streaming_limits', ['id'], unique=False)
    op.create_index('ix_patron_streaming_limits_user', 'patron_streaming_limits', ['user_id'], unique=False)
    op.create_index('ix_patron_streaming_limits_reset', 'patron_streaming_limits', ['limit_reset_date'], unique=False)

    # Create streaming_catalog_items table
    op.create_table(
        'streaming_catalog_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('external_id', sa.String(length=100), nullable=False),
        sa.Column('title', sa.String(length=500), nullable=False),
        sa.Column('author', sa.String(length=500), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content_type', sa.Enum(
            'movie', 'tv_series', 'tv_episode', 'audiobook', 'ebook',
            'music_album', 'comic', 'documentary',
            name='streamingcontenttype'
        ), nullable=False),
        sa.Column('isbn', sa.String(length=20), nullable=True),
        sa.Column('duration_minutes', sa.Integer(), nullable=True),
        sa.Column('release_year', sa.Integer(), nullable=True),
        sa.Column('genres', sa.Text(), nullable=True),
        sa.Column('cover_url', sa.String(length=1000), nullable=True),
        sa.Column('rating', sa.String(length=20), nullable=True),
        sa.Column('is_available', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('available_until', sa.DateTime(), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('last_synced_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('service_config_id', 'external_id', name='uq_streaming_catalog_item')
    )
    op.create_index(op.f('ix_streaming_catalog_items_id'), 'streaming_catalog_items', ['id'], unique=False)
    op.create_index('ix_streaming_catalog_items_title', 'streaming_catalog_items', ['title'], unique=False)
    op.create_index('ix_streaming_catalog_items_isbn', 'streaming_catalog_items', ['isbn'], unique=False)
    op.create_index('ix_streaming_catalog_items_type', 'streaming_catalog_items', ['content_type'], unique=False)
    op.create_index('ix_streaming_catalog_items_catalog', 'streaming_catalog_items', ['catalog_item_id'], unique=False)

    # Create streaming_checkouts table
    op.create_table(
        'streaming_checkouts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('streaming_item_id', sa.Integer(), nullable=True),
        sa.Column('external_checkout_id', sa.String(length=100), nullable=True),
        sa.Column('status', sa.Enum('active', 'expired', 'returned', name='streamingcheckoutstatus'), nullable=False, server_default='active'),
        sa.Column('checked_out_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=True),
        sa.Column('returned_at', sa.DateTime(), nullable=True),
        sa.Column('cost', sa.Numeric(precision=10, scale=2), nullable=False, server_default='0.00'),
        sa.Column('item_title', sa.String(length=500), nullable=True),
        sa.Column('item_content_type', sa.Enum(
            'movie', 'tv_series', 'tv_episode', 'audiobook', 'ebook',
            'music_album', 'comic', 'documentary',
            name='streamingcontenttype', create_type=False
        ), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['streaming_item_id'], ['streaming_catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_streaming_checkouts_id'), 'streaming_checkouts', ['id'], unique=False)
    op.create_index('ix_streaming_checkouts_user_status', 'streaming_checkouts', ['user_id', 'status'], unique=False)
    op.create_index('ix_streaming_checkouts_service', 'streaming_checkouts', ['service_config_id', 'checked_out_at'], unique=False)
    op.create_index('ix_streaming_checkouts_expires', 'streaming_checkouts', ['expires_at', 'status'], unique=False)

    # Create streaming_usage_stats table
    op.create_table(
        'streaming_usage_stats',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service_config_id', sa.Integer(), nullable=False),
        sa.Column('stat_date', sa.DateTime(), nullable=False),
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_patrons', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_cost', sa.Numeric(precision=12, scale=2), nullable=False, server_default='0.00'),
        sa.Column('checkouts_by_type', sa.Text(), nullable=True),
        sa.Column('top_items', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['service_config_id'], ['streaming_service_configs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('service_config_id', 'stat_date', name='uq_streaming_usage_stats_period')
    )
    op.create_index(op.f('ix_streaming_usage_stats_id'), 'streaming_usage_stats', ['id'], unique=False)
    op.create_index('ix_streaming_usage_stats_date', 'streaming_usage_stats', ['stat_date'], unique=False)


def downgrade():
    # Drop tables in reverse order of creation
    op.drop_index('ix_streaming_usage_stats_date', table_name='streaming_usage_stats')
    op.drop_index(op.f('ix_streaming_usage_stats_id'), table_name='streaming_usage_stats')
    op.drop_table('streaming_usage_stats')

    op.drop_index('ix_streaming_checkouts_expires', table_name='streaming_checkouts')
    op.drop_index('ix_streaming_checkouts_service', table_name='streaming_checkouts')
    op.drop_index('ix_streaming_checkouts_user_status', table_name='streaming_checkouts')
    op.drop_index(op.f('ix_streaming_checkouts_id'), table_name='streaming_checkouts')
    op.drop_table('streaming_checkouts')

    op.drop_index('ix_streaming_catalog_items_catalog', table_name='streaming_catalog_items')
    op.drop_index('ix_streaming_catalog_items_type', table_name='streaming_catalog_items')
    op.drop_index('ix_streaming_catalog_items_isbn', table_name='streaming_catalog_items')
    op.drop_index('ix_streaming_catalog_items_title', table_name='streaming_catalog_items')
    op.drop_index(op.f('ix_streaming_catalog_items_id'), table_name='streaming_catalog_items')
    op.drop_table('streaming_catalog_items')

    op.drop_index('ix_patron_streaming_limits_reset', table_name='patron_streaming_limits')
    op.drop_index('ix_patron_streaming_limits_user', table_name='patron_streaming_limits')
    op.drop_index(op.f('ix_patron_streaming_limits_id'), table_name='patron_streaming_limits')
    op.drop_table('patron_streaming_limits')

    op.drop_index(op.f('ix_default_patron_streaming_limits_id'), table_name='default_patron_streaming_limits')
    op.drop_table('default_patron_streaming_limits')

    op.drop_index('ix_streaming_budgets_service_year', table_name='streaming_budgets')
    op.drop_index(op.f('ix_streaming_budgets_id'), table_name='streaming_budgets')
    op.drop_table('streaming_budgets')

    op.drop_index(op.f('ix_streaming_service_configs_id'), table_name='streaming_service_configs')
    op.drop_table('streaming_service_configs')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS streamingcheckoutstatus')
    op.execute('DROP TYPE IF EXISTS streamingcontenttype')
    op.execute('DROP TYPE IF EXISTS streamingservice')
