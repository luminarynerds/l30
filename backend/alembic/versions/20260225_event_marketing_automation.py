"""Event Marketing Automation tables

Revision ID: 20260225_event_marketing_automation
Revises:
Create Date: 2026-02-25 09:30:04.000000

This migration creates tables for Event Marketing Automation:
- event_marketing_campaigns: Central campaign management
- event_distributions: Multi-channel distribution tracking
- event_flyers: Print flyer generation with QR codes
- event_graphics: Shareable graphics for social media
- event_registration_sources: Registration source tracking (UTM-style)
- event_feedback: Post-event feedback collection
- social_media_configs: Social media platform credentials

Enables one-event-everywhere distribution across:
- Website
- Facebook, Instagram, Nextdoor
- Community calendars
- Email to patrons
- Print flyers with QR codes
- Auto-generated shareable graphics
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = '20260225_event_marketing_automation'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create event marketing automation tables."""

    # ===== SOCIAL_MEDIA_CONFIGS TABLE =====
    op.create_table(
        'social_media_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('platform', sa.String(50), nullable=False, unique=True),
        sa.Column('display_name', sa.String(200), nullable=True),
        sa.Column('api_key', sa.String(500), nullable=True),
        sa.Column('api_secret', sa.String(500), nullable=True),
        sa.Column('access_token', sa.String(1000), nullable=True),
        sa.Column('refresh_token', sa.String(1000), nullable=True),
        sa.Column('token_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('page_id', sa.String(255), nullable=True),
        sa.Column('account_id', sa.String(255), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('auto_post_enabled', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('default_hashtags', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('last_post_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_error', sa.Text(), nullable=True),
        sa.Column('configured_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['configured_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_social_media_configs_platform', 'platform'),
    )

    # ===== EVENT_MARKETING_CAMPAIGNS TABLE =====
    op.create_table(
        'event_marketing_campaigns',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('campaign_name', sa.String(300), nullable=False),
        sa.Column('short_description', sa.String(500), nullable=True),
        sa.Column('marketing_copy', sa.Text(), nullable=True),
        sa.Column('hashtags', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('target_audience_tags', postgresql.ARRAY(sa.String(100)), nullable=True),
        sa.Column('channels', postgresql.JSONB(), server_default='[]', nullable=False),
        sa.Column('distribute_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('auto_distribute', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('registration_base_url', sa.String(500), nullable=True),
        sa.Column('archive_status', sa.String(30), server_default='active', nullable=False),
        sa.Column('archived_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('feedback_requested_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('feedback_deadline', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['event_id'], ['events.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_marketing_campaigns_event_id', 'event_id'),
        sa.Index('ix_event_marketing_campaigns_archive', 'archive_status'),
    )

    # ===== EVENT_DISTRIBUTIONS TABLE =====
    op.create_table(
        'event_distributions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('campaign_id', sa.Integer(), nullable=False),
        sa.Column('channel', sa.String(50), nullable=False),
        sa.Column('status', sa.String(30), server_default='pending', nullable=False),
        sa.Column('platform_post_id', sa.String(255), nullable=True),
        sa.Column('platform_url', sa.String(500), nullable=True),
        sa.Column('platform_response', postgresql.JSONB(), nullable=True),
        sa.Column('scheduled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('posted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('max_retries', sa.Integer(), server_default='3', nullable=False),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('impressions', sa.Integer(), server_default='0', nullable=False),
        sa.Column('clicks', sa.Integer(), server_default='0', nullable=False),
        sa.Column('likes', sa.Integer(), server_default='0', nullable=False),
        sa.Column('shares', sa.Integer(), server_default='0', nullable=False),
        sa.Column('comments', sa.Integer(), server_default='0', nullable=False),
        sa.Column('calendar_provider', sa.String(50), nullable=True),
        sa.Column('submission_reference', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['event_marketing_campaigns.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_distributions_campaign_id', 'campaign_id'),
        sa.Index('ix_event_distributions_status_channel', 'status', 'channel'),
        sa.UniqueConstraint('campaign_id', 'channel', 'calendar_provider', name='uq_distribution_channel'),
    )

    # ===== EVENT_FLYERS TABLE =====
    op.create_table(
        'event_flyers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('campaign_id', sa.Integer(), nullable=False),
        sa.Column('size', sa.String(30), server_default='letter', nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('subtitle', sa.String(500), nullable=True),
        sa.Column('body_text', sa.Text(), nullable=True),
        sa.Column('qr_code_url', sa.String(500), nullable=True),
        sa.Column('qr_code_data', sa.Text(), nullable=True),
        sa.Column('pdf_url', sa.String(500), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('template_name', sa.String(100), nullable=True),
        sa.Column('color_scheme', postgresql.JSONB(), nullable=True),
        sa.Column('include_logo', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('include_map', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('print_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('last_printed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['event_marketing_campaigns.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_flyers_campaign_id', 'campaign_id'),
    )

    # ===== EVENT_GRAPHICS TABLE =====
    op.create_table(
        'event_graphics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('campaign_id', sa.Integer(), nullable=False),
        sa.Column('format', sa.String(50), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('width', sa.Integer(), nullable=False),
        sa.Column('height', sa.Integer(), nullable=False),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('thumbnail_url', sa.String(500), nullable=True),
        sa.Column('template_name', sa.String(100), nullable=True),
        sa.Column('color_scheme', postgresql.JSONB(), nullable=True),
        sa.Column('background_image_url', sa.String(500), nullable=True),
        sa.Column('download_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('share_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['event_marketing_campaigns.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_graphics_campaign_id', 'campaign_id'),
    )

    # ===== EVENT_REGISTRATION_SOURCES TABLE =====
    op.create_table(
        'event_registration_sources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('campaign_id', sa.Integer(), nullable=False),
        sa.Column('registration_id', sa.Integer(), nullable=True),
        sa.Column('source', sa.String(100), nullable=False),
        sa.Column('medium', sa.String(100), nullable=True),
        sa.Column('campaign_tag', sa.String(200), nullable=True),
        sa.Column('content', sa.String(200), nullable=True),
        sa.Column('tracking_token', sa.String(64), nullable=False, unique=True),
        sa.Column('click_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('first_clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('converted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('referrer_url', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['event_marketing_campaigns.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['registration_id'], ['event_registrations.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_registration_sources_campaign_id', 'campaign_id'),
        sa.Index('ix_event_registration_sources_registration_id', 'registration_id'),
        sa.Index('ix_event_registration_sources_tracking_token', 'tracking_token'),
        sa.Index('ix_event_registration_sources_campaign_source', 'campaign_id', 'source'),
    )

    # ===== EVENT_FEEDBACK TABLE =====
    op.create_table(
        'event_feedback',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('campaign_id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('patron_email', sa.String(255), nullable=True),
        sa.Column('patron_name', sa.String(255), nullable=True),
        sa.Column('is_anonymous', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('overall_rating', sa.Integer(), nullable=False),
        sa.Column('would_attend_again', sa.Boolean(), nullable=True),
        sa.Column('would_recommend', sa.Boolean(), nullable=True),
        sa.Column('what_liked', sa.Text(), nullable=True),
        sa.Column('what_improve', sa.Text(), nullable=True),
        sa.Column('suggestions', sa.Text(), nullable=True),
        sa.Column('heard_from_source', sa.String(100), nullable=True),
        sa.Column('feedback_token', sa.String(64), nullable=True, unique=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['event_marketing_campaigns.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['event_id'], ['events.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_event_feedback_campaign_id', 'campaign_id'),
        sa.Index('ix_event_feedback_event_id', 'event_id'),
        sa.Index('ix_event_feedback_patron_email', 'patron_email'),
        sa.Index('ix_event_feedback_token', 'feedback_token'),
    )


def downgrade() -> None:
    """Drop event marketing automation tables."""
    op.drop_table('event_feedback')
    op.drop_table('event_registration_sources')
    op.drop_table('event_graphics')
    op.drop_table('event_flyers')
    op.drop_table('event_distributions')
    op.drop_table('event_marketing_campaigns')
    op.drop_table('social_media_configs')
