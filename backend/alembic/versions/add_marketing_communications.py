"""
add_marketing_communications

Revision ID: add_marketing_communications
Revises: _000_master_merge_all_heads
Create Date: 2026-02-01

This migration adds:
- Newsletter subscription table (integrates with patron accounts)
- Interest categories for targeted mailing lists
- Subscriber interests junction table
- New arrival alerts by category
- Email unsubscribe tokens (CAN-SPAM compliance)
- Marketing campaigns tracking
- Campaign recipients tracking
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_marketing_communications'
down_revision: Union[str, None] = '_000_master_merge_all_heads'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types for marketing
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE newsletterfrequency AS ENUM (
                'weekly',
                'biweekly',
                'monthly'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE subscriptionstatus AS ENUM (
                'active',
                'paused',
                'unsubscribed',
                'bounced',
                'complained'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE unsubscribereason AS ENUM (
                'too_frequent',
                'not_relevant',
                'never_signed_up',
                'privacy_concerns',
                'other',
                'one_click'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE marketingconsentsource AS ENUM (
                'registration',
                'account_settings',
                'newsletter_form',
                'event_registration',
                'staff_assisted',
                'imported'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE mailchimpsyncstatus AS ENUM (
                'pending',
                'synced',
                'failed',
                'not_applicable'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Create interest_categories table
    op.create_table('interest_categories',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('name', sa.String(100), nullable=False, unique=True),
        sa.Column('slug', sa.String(100), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('icon', sa.String(50), nullable=True),
        sa.Column('color', sa.String(7), nullable=True),
        sa.Column('parent_id', sa.Integer(), sa.ForeignKey('interest_categories.id', ondelete='SET NULL'), nullable=True),
        sa.Column('dewey_range_start', sa.String(10), nullable=True),
        sa.Column('dewey_range_end', sa.String(10), nullable=True),
        sa.Column('bisac_codes', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('mailchimp_interest_id', sa.String(100), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_interest_categories_id', 'interest_categories', ['id'])
    op.create_index('ix_interest_categories_slug', 'interest_categories', ['slug'])
    op.create_index('ix_interest_categories_is_active', 'interest_categories', ['is_active'])
    op.create_index('ix_interest_categories_parent_id', 'interest_categories', ['parent_id'])

    # Create newsletter_subscriptions table
    op.create_table('newsletter_subscriptions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=True),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('first_name', sa.String(100), nullable=True),
        sa.Column('last_name', sa.String(100), nullable=True),
        sa.Column('status', postgresql.ENUM('active', 'paused', 'unsubscribed', 'bounced', 'complained', name='subscriptionstatus', create_type=False), nullable=False, server_default='active'),
        sa.Column('frequency', postgresql.ENUM('weekly', 'biweekly', 'monthly', name='newsletterfrequency', create_type=False), nullable=False, server_default='weekly'),
        sa.Column('consent_given', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('consent_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('consent_source', postgresql.ENUM('registration', 'account_settings', 'newsletter_form', 'event_registration', 'staff_assisted', 'imported', name='marketingconsentsource', create_type=False), nullable=True),
        sa.Column('consent_ip_address', sa.String(45), nullable=True),
        sa.Column('double_optin_token', sa.String(64), nullable=True, unique=True),
        sa.Column('double_optin_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('double_optin_confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('unsubscribe_token', sa.String(64), nullable=False, unique=True),
        sa.Column('unsubscribed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('unsubscribe_reason', postgresql.ENUM('too_frequent', 'not_relevant', 'never_signed_up', 'privacy_concerns', 'other', 'one_click', name='unsubscribereason', create_type=False), nullable=True),
        sa.Column('unsubscribe_feedback', sa.Text(), nullable=True),
        sa.Column('mailchimp_member_id', sa.String(100), nullable=True),
        sa.Column('mailchimp_sync_status', postgresql.ENUM('pending', 'synced', 'failed', 'not_applicable', name='mailchimpsyncstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('mailchimp_last_synced', sa.DateTime(timezone=True), nullable=True),
        sa.Column('mailchimp_error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('email', name='uq_newsletter_email'),
    )
    op.create_index('ix_newsletter_subscriptions_id', 'newsletter_subscriptions', ['id'])
    op.create_index('ix_newsletter_subscriptions_user_id', 'newsletter_subscriptions', ['user_id'])
    op.create_index('ix_newsletter_subscriptions_email', 'newsletter_subscriptions', ['email'])
    op.create_index('ix_newsletter_subscriptions_status', 'newsletter_subscriptions', ['status'])
    op.create_index('ix_newsletter_status_email', 'newsletter_subscriptions', ['status', 'email'])
    op.create_index('ix_newsletter_double_optin_token', 'newsletter_subscriptions', ['double_optin_token'])
    op.create_index('ix_newsletter_unsubscribe_token', 'newsletter_subscriptions', ['unsubscribe_token'])
    op.create_index('ix_newsletter_mailchimp_member_id', 'newsletter_subscriptions', ['mailchimp_member_id'])

    # Create subscriber_interests junction table
    op.create_table('subscriber_interests',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('subscription_id', sa.Integer(), sa.ForeignKey('newsletter_subscriptions.id', ondelete='CASCADE'), nullable=False),
        sa.Column('category_id', sa.Integer(), sa.ForeignKey('interest_categories.id', ondelete='CASCADE'), nullable=False),
        sa.Column('subscribed_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint('subscription_id', 'category_id', name='uq_subscriber_interest'),
    )
    op.create_index('ix_subscriber_interests_id', 'subscriber_interests', ['id'])
    op.create_index('ix_subscriber_interests_subscription_id', 'subscriber_interests', ['subscription_id'])
    op.create_index('ix_subscriber_interests_category_id', 'subscriber_interests', ['category_id'])

    # Create new_arrival_alerts table
    op.create_table('new_arrival_alerts',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('category_id', sa.Integer(), sa.ForeignKey('interest_categories.id', ondelete='CASCADE'), nullable=True),
        sa.Column('search_query', sa.String(500), nullable=True),
        sa.Column('author_name', sa.String(255), nullable=True),
        sa.Column('series_name', sa.String(255), nullable=True),
        sa.Column('delivery_method', sa.String(20), nullable=False, server_default='email'),
        sa.Column('frequency', postgresql.ENUM('weekly', 'biweekly', 'monthly', name='newsletterfrequency', create_type=False), nullable=False, server_default='weekly'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('last_alert_sent', sa.DateTime(timezone=True), nullable=True),
        sa.Column('items_alerted_ids', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('unsubscribe_token', sa.String(64), nullable=False, unique=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_new_arrival_alerts_id', 'new_arrival_alerts', ['id'])
    op.create_index('ix_new_arrival_alerts_user_id', 'new_arrival_alerts', ['user_id'])
    op.create_index('ix_new_arrival_alerts_category_id', 'new_arrival_alerts', ['category_id'])
    op.create_index('ix_new_arrival_alerts_is_active', 'new_arrival_alerts', ['is_active'])
    op.create_index('ix_arrival_alerts_user_active', 'new_arrival_alerts', ['user_id', 'is_active'])
    op.create_index('ix_new_arrival_alerts_unsubscribe_token', 'new_arrival_alerts', ['unsubscribe_token'])

    # Create email_unsubscribe_tokens table
    op.create_table('email_unsubscribe_tokens',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('token', sa.String(64), nullable=False, unique=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=True),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('email_type', sa.String(50), nullable=False),
        sa.Column('email_category', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('used_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_email_unsubscribe_tokens_id', 'email_unsubscribe_tokens', ['id'])
    op.create_index('ix_email_unsubscribe_tokens_token', 'email_unsubscribe_tokens', ['token'])
    op.create_index('ix_email_unsubscribe_tokens_user_id', 'email_unsubscribe_tokens', ['user_id'])
    op.create_index('ix_email_unsubscribe_tokens_email', 'email_unsubscribe_tokens', ['email'])

    # Create marketing_campaigns table
    op.create_table('marketing_campaigns',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(200), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('campaign_type', sa.String(50), nullable=False),
        sa.Column('target_interests', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('target_all_subscribers', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('subject', sa.String(200), nullable=True),
        sa.Column('preview_text', sa.String(200), nullable=True),
        sa.Column('html_content', sa.Text(), nullable=True),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(20), nullable=False, server_default='draft'),
        sa.Column('mailchimp_campaign_id', sa.String(100), nullable=True),
        sa.Column('recipients_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('opens_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('clicks_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unsubscribes_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('bounces_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_marketing_campaigns_id', 'marketing_campaigns', ['id'])
    op.create_index('ix_marketing_campaigns_slug', 'marketing_campaigns', ['slug'])

    # Create campaign_recipients table
    op.create_table('campaign_recipients',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('campaign_id', sa.Integer(), sa.ForeignKey('marketing_campaigns.id', ondelete='CASCADE'), nullable=False),
        sa.Column('subscription_id', sa.Integer(), sa.ForeignKey('newsletter_subscriptions.id', ondelete='SET NULL'), nullable=True),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('opened_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('unsubscribe_token', sa.String(64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint('campaign_id', 'email', name='uq_campaign_recipient'),
    )
    op.create_index('ix_campaign_recipients_id', 'campaign_recipients', ['id'])
    op.create_index('ix_campaign_recipients_campaign_id', 'campaign_recipients', ['campaign_id'])
    op.create_index('ix_campaign_recipients_subscription_id', 'campaign_recipients', ['subscription_id'])
    op.create_index('ix_campaign_recipients_status', 'campaign_recipients', ['campaign_id', 'status'])
    op.create_index('ix_campaign_recipients_unsubscribe_token', 'campaign_recipients', ['unsubscribe_token'])

    # Seed default interest categories
    op.execute("""
        INSERT INTO interest_categories (name, slug, description, display_order) VALUES
        ('Fiction', 'fiction', 'Novels, short stories, and other fictional works', 1),
        ('Non-Fiction', 'non-fiction', 'Informational and educational books', 2),
        ('Mystery & Thriller', 'mystery-thriller', 'Crime fiction, detective stories, and suspense', 3),
        ('Romance', 'romance', 'Love stories and romantic fiction', 4),
        ('Science Fiction & Fantasy', 'sci-fi-fantasy', 'Speculative fiction and imaginative worlds', 5),
        ('Biography & Memoir', 'biography-memoir', 'Life stories and autobiographies', 6),
        ('History', 'history', 'Historical events, periods, and figures', 7),
        ('Children''s Books', 'childrens', 'Books for young readers', 8),
        ('Young Adult', 'young-adult', 'Books for teenagers and young adults', 9),
        ('Local Interest', 'local-interest', 'Books about our community and region', 10),
        ('New Releases', 'new-releases', 'Recently published titles', 11),
        ('Bestsellers', 'bestsellers', 'Popular and bestselling books', 12)
        ON CONFLICT (slug) DO NOTHING;
    """)


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('campaign_recipients')
    op.drop_table('marketing_campaigns')
    op.drop_table('email_unsubscribe_tokens')
    op.drop_table('new_arrival_alerts')
    op.drop_table('subscriber_interests')
    op.drop_table('newsletter_subscriptions')
    op.drop_table('interest_categories')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS mailchimpsyncstatus CASCADE;")
    op.execute("DROP TYPE IF EXISTS marketingconsentsource CASCADE;")
    op.execute("DROP TYPE IF EXISTS unsubscribereason CASCADE;")
    op.execute("DROP TYPE IF EXISTS subscriptionstatus CASCADE;")
    op.execute("DROP TYPE IF EXISTS newsletterfrequency CASCADE;")
