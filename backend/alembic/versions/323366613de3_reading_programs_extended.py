"""Add reading program prize, certificate, and leaderboard models

Revision ID: 323366613de3
Revises: f8e672d106cf
Create Date: 2026-02-20 05:05:12.802990

This migration creates the following tables for extended reading program features:
- reading_prizes: Prize/reward definitions for reading programs
- prize_redemptions: Track prize claims and delivery
- certificate_templates: Certificate design templates
- completion_certificates: Issued completion certificates
- leaderboards: Leaderboard configurations
- leaderboard_entries: Individual ranking entries
- leaderboard_history: Historical snapshots of rankings
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '323366613de3'
down_revision: Union[str, None] = 'f8e672d106cf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create reading_prizes table
    # Prizes/rewards available for reading program completion or milestones
    op.create_table(
        'reading_prizes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('prize_type', sa.String(length=50), nullable=False),
        sa.Column('prize_value', sa.String(length=500), nullable=True),
        sa.Column('image_url', sa.String(length=500), nullable=True),
        sa.Column('threshold_type', sa.String(length=20), nullable=False),
        sa.Column('threshold_value', sa.Integer(), nullable=False),
        sa.Column('quantity_available', sa.Integer(), nullable=True),
        sa.Column('quantity_redeemed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('available_from', sa.Date(), nullable=False),
        sa.Column('available_until', sa.Date(), nullable=False),
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_reading_prizes_program', 'reading_prizes', ['program_id'])
    op.create_index('ix_reading_prizes_active', 'reading_prizes', ['is_active', 'available_from', 'available_until'])
    op.create_index('ix_reading_prizes_threshold', 'reading_prizes', ['threshold_type', 'threshold_value'])

    # Create prize_redemptions table
    # Track prize redemptions by users participating in reading programs
    op.create_table(
        'prize_redemptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('prize_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('registration_id', sa.Integer(), nullable=True),
        sa.Column('verification_code', sa.String(length=50), nullable=False, unique=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='pending'),
        sa.Column('claimed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approval_notes', sa.Text(), nullable=True),
        sa.Column('delivery_method', sa.String(length=50), nullable=True),
        sa.Column('delivery_address', sa.Text(), nullable=True),
        sa.Column('tracking_info', sa.String(length=500), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancellation_reason', sa.String(length=255), nullable=True),
        sa.Column('cancelled_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['prize_id'], ['reading_prizes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['registration_id'], ['reading_registrations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_prize_redemptions_user_prize', 'prize_redemptions', ['user_id', 'prize_id'])
    op.create_index('ix_prize_redemptions_status', 'prize_redemptions', ['status'])
    op.create_index('ix_prize_redemptions_dates', 'prize_redemptions', ['claimed_at', 'delivered_at'])
    op.create_index('ix_prize_redemptions_verification_code', 'prize_redemptions', ['verification_code'], unique=True)

    # Create certificate_templates table
    # Template for generating reading program completion certificates
    op.create_table(
        'certificate_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('program_id', sa.Integer(), nullable=True),
        sa.Column('title_text', sa.String(length=500), nullable=False),
        sa.Column('congratulations_text', sa.Text(), nullable=False),
        sa.Column('recognition_text', sa.Text(), nullable=False),
        sa.Column('background_color', sa.String(length=7), nullable=False, server_default='#FFFFFF'),
        sa.Column('accent_color', sa.String(length=7), nullable=False, server_default='#0066CC'),
        sa.Column('border_style', sa.String(length=50), nullable=True),
        sa.Column('include_logo', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('include_seal', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('template_file_url', sa.String(length=500), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_default', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_certificate_templates_program', 'certificate_templates', ['program_id'])
    op.create_index('ix_certificate_templates_active', 'certificate_templates', ['is_active'])

    # Create completion_certificates table
    # Issued completion certificates for reading program participants
    op.create_table(
        'completion_certificates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('certificate_code', sa.String(length=50), nullable=False, unique=True),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('registration_id', sa.Integer(), nullable=True),
        sa.Column('template_id', sa.Integer(), nullable=True),
        sa.Column('completion_date', sa.Date(), nullable=False),
        sa.Column('reading_goal_achieved', sa.Integer(), nullable=False),
        sa.Column('reading_goal_target', sa.Integer(), nullable=False),
        sa.Column('issued_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('certificate_pdf_url', sa.String(length=500), nullable=True),
        sa.Column('digital_badge_url', sa.String(length=500), nullable=True),
        sa.Column('is_verified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('emailed_to', sa.String(length=255), nullable=True),
        sa.Column('email_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['registration_id'], ['reading_registrations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['template_id'], ['certificate_templates.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_completion_certs_user_program', 'completion_certificates', ['user_id', 'program_id'])
    op.create_index('ix_completion_certs_verified', 'completion_certificates', ['is_verified'])
    op.create_index('ix_completion_certs_issued', 'completion_certificates', ['issued_at'])
    op.create_index('ix_completion_certs_certificate_code', 'completion_certificates', ['certificate_code'], unique=True)

    # Create leaderboards table
    # Leaderboard configuration for reading programs and competition tracking
    op.create_table(
        'leaderboards',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('leaderboard_type', sa.String(length=50), nullable=False),
        sa.Column('period', sa.String(length=50), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=True),
        sa.Column('region_id', sa.Integer(), nullable=True),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('age_group', sa.String(length=50), nullable=True),
        sa.Column('school_partner_id', sa.Integer(), nullable=True),
        sa.Column('metric', sa.String(length=50), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('min_entries_to_rank', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('show_top_n', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['program_id'], ['reading_programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['region_id'], ['regions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['school_partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_leaderboards_program_period', 'leaderboards', ['program_id', 'period'])
    op.create_index('ix_leaderboards_type_active', 'leaderboards', ['leaderboard_type', 'is_active'])
    op.create_index('ix_leaderboards_dates', 'leaderboards', ['period_start', 'period_end'])

    # Create leaderboard_entries table
    # Individual leaderboard ranking entry
    op.create_table(
        'leaderboard_entries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('leaderboard_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('rank', sa.Integer(), nullable=False),
        sa.Column('score', sa.Integer(), nullable=False),
        sa.Column('percentile', sa.Integer(), nullable=True),
        sa.Column('is_tied', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_new_entry', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('previous_rank', sa.Integer(), nullable=True),
        sa.Column('rank_change', sa.Integer(), nullable=True),
        sa.Column('is_top_10', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_top_50', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_top_100', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_champion', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('entries_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_entry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['leaderboard_id'], ['leaderboards.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('leaderboard_id', 'user_id', name='uq_leaderboard_user')
    )
    op.create_index('ix_leaderboard_entries_leaderboard_rank', 'leaderboard_entries', ['leaderboard_id', 'rank'])
    op.create_index('ix_leaderboard_entries_user', 'leaderboard_entries', ['user_id'])
    op.create_index('ix_leaderboard_entries_score', 'leaderboard_entries', ['leaderboard_id', 'score', 'rank'])

    # Create leaderboard_history table
    # Historical snapshots of leaderboard entries for trend analysis
    op.create_table(
        'leaderboard_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('leaderboard_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('rank', sa.Integer(), nullable=False),
        sa.Column('score', sa.Integer(), nullable=False),
        sa.Column('snapshot_date', sa.Date(), nullable=False),
        sa.Column('snapshot_time', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['leaderboard_id'], ['leaderboards.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_leaderboard_history_user_date', 'leaderboard_history', ['user_id', 'snapshot_date'])
    op.create_index('ix_leaderboard_history_leaderboard_date', 'leaderboard_history', ['leaderboard_id', 'snapshot_date'])


def downgrade() -> None:
    # Drop leaderboard_history table
    op.drop_index('ix_leaderboard_history_leaderboard_date', table_name='leaderboard_history')
    op.drop_index('ix_leaderboard_history_user_date', table_name='leaderboard_history')
    op.drop_table('leaderboard_history')

    # Drop leaderboard_entries table
    op.drop_index('ix_leaderboard_entries_score', table_name='leaderboard_entries')
    op.drop_index('ix_leaderboard_entries_user', table_name='leaderboard_entries')
    op.drop_index('ix_leaderboard_entries_leaderboard_rank', table_name='leaderboard_entries')
    op.drop_table('leaderboard_entries')

    # Drop leaderboards table
    op.drop_index('ix_leaderboards_dates', table_name='leaderboards')
    op.drop_index('ix_leaderboards_type_active', table_name='leaderboards')
    op.drop_index('ix_leaderboards_program_period', table_name='leaderboards')
    op.drop_table('leaderboards')

    # Drop completion_certificates table
    op.drop_index('ix_completion_certs_certificate_code', table_name='completion_certificates')
    op.drop_index('ix_completion_certs_issued', table_name='completion_certificates')
    op.drop_index('ix_completion_certs_verified', table_name='completion_certificates')
    op.drop_index('ix_completion_certs_user_program', table_name='completion_certificates')
    op.drop_table('completion_certificates')

    # Drop certificate_templates table
    op.drop_index('ix_certificate_templates_active', table_name='certificate_templates')
    op.drop_index('ix_certificate_templates_program', table_name='certificate_templates')
    op.drop_table('certificate_templates')

    # Drop prize_redemptions table
    op.drop_index('ix_prize_redemptions_verification_code', table_name='prize_redemptions')
    op.drop_index('ix_prize_redemptions_dates', table_name='prize_redemptions')
    op.drop_index('ix_prize_redemptions_status', table_name='prize_redemptions')
    op.drop_index('ix_prize_redemptions_user_prize', table_name='prize_redemptions')
    op.drop_table('prize_redemptions')

    # Drop reading_prizes table
    op.drop_index('ix_reading_prizes_threshold', table_name='reading_prizes')
    op.drop_index('ix_reading_prizes_active', table_name='reading_prizes')
    op.drop_index('ix_reading_prizes_program', table_name='reading_prizes')
    op.drop_table('reading_prizes')
