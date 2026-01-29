"""
Add OverDrive integration tables

This migration creates tables for OverDrive/Libby ebook integration:

1. overdrive_checkouts - Tracks digital loans synced from OverDrive
2. overdrive_holds - Tracks digital content holds
3. overdrive_availability_cache - Caches availability data to reduce API calls
4. overdrive_patron_tokens - Stores patron auth tokens (encrypted)
5. overdrive_circulation_stats - Daily circulation statistics
6. overdrive_catalog_links - Links local catalog items to OverDrive products

Revision ID: od001
Revises: m1n2o3p4q5r6
Create Date: 2026-01-29
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision: str = 'od001'
down_revision: Union[str, None] = 'm1n2o3p4q5r6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create OverDrive integration tables and enums."""

    # Create enums first
    op.execute("""
        CREATE TYPE overdrivecheckoutstatus AS ENUM ('active', 'returned', 'expired')
    """)

    op.execute("""
        CREATE TYPE overdriveholdstatus AS ENUM (
            'pending', 'ready', 'suspended', 'cancelled', 'fulfilled', 'expired'
        )
    """)

    op.execute("""
        CREATE TYPE overdriveformat AS ENUM (
            'ebook-epub-adobe', 'ebook-epub-open', 'ebook-kindle',
            'ebook-pdf-adobe', 'ebook-pdf-open', 'audiobook-mp3',
            'audiobook-overdrive', 'magazine-overdrive', 'video-streaming'
        )
    """)

    # Create overdrive_checkouts table
    op.create_table(
        'overdrive_checkouts',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('overdrive_checkout_id', sa.String(100), nullable=False, unique=True, index=True),
        sa.Column('overdrive_product_id', sa.String(100), nullable=False, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('cover_url', sa.String(500), nullable=True),
        sa.Column('format', sa.Enum('ebook-epub-adobe', 'ebook-epub-open', 'ebook-kindle',
                                     'ebook-pdf-adobe', 'ebook-pdf-open', 'audiobook-mp3',
                                     'audiobook-overdrive', 'magazine-overdrive', 'video-streaming',
                                     name='overdriveformat', create_type=False), nullable=False),
        sa.Column('status', sa.Enum('active', 'returned', 'expired',
                                     name='overdrivecheckoutstatus', create_type=False),
                  default='active', nullable=False, index=True),
        sa.Column('checked_out_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('download_url', sa.Text(), nullable=True),
        sa.Column('fulfillment_id', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('synced_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create composite index for user active checkouts
    op.create_index(
        'ix_overdrive_checkouts_user_active',
        'overdrive_checkouts',
        ['user_id', 'status']
    )

    # Create index for expiration queries
    op.create_index(
        'ix_overdrive_checkouts_expires',
        'overdrive_checkouts',
        ['expires_at', 'status']
    )

    # Create overdrive_holds table
    op.create_table(
        'overdrive_holds',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('overdrive_hold_id', sa.String(100), nullable=False, unique=True, index=True),
        sa.Column('overdrive_product_id', sa.String(100), nullable=False, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('cover_url', sa.String(500), nullable=True),
        sa.Column('format', sa.Enum('ebook-epub-adobe', 'ebook-epub-open', 'ebook-kindle',
                                     'ebook-pdf-adobe', 'ebook-pdf-open', 'audiobook-mp3',
                                     'audiobook-overdrive', 'magazine-overdrive', 'video-streaming',
                                     name='overdriveformat', create_type=False), nullable=True),
        sa.Column('status', sa.Enum('pending', 'ready', 'suspended', 'cancelled', 'fulfilled', 'expired',
                                     name='overdriveholdstatus', create_type=False),
                  default='pending', nullable=False, index=True),
        sa.Column('position', sa.Integer(), nullable=True),
        sa.Column('total_holds', sa.Integer(), nullable=True),
        sa.Column('estimated_wait_days', sa.Integer(), nullable=True),
        sa.Column('notification_email', sa.String(255), nullable=True),
        sa.Column('is_suspended', sa.Boolean(), default=False, nullable=False),
        sa.Column('suspended_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('ready_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('synced_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create composite index for user active holds
    op.create_index(
        'ix_overdrive_holds_user_active',
        'overdrive_holds',
        ['user_id', 'status']
    )

    # Create index for position queries
    op.create_index(
        'ix_overdrive_holds_product_position',
        'overdrive_holds',
        ['overdrive_product_id', 'position']
    )

    # Create overdrive_availability_cache table
    op.create_table(
        'overdrive_availability_cache',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('overdrive_product_id', sa.String(100), nullable=False, unique=True, index=True),
        sa.Column('copies_owned', sa.Integer(), default=0, nullable=False),
        sa.Column('copies_available', sa.Integer(), default=0, nullable=False),
        sa.Column('number_of_holds', sa.Integer(), default=0, nullable=False),
        sa.Column('estimated_wait_days', sa.Integer(), nullable=True),
        sa.Column('cached_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False, index=True),
    )

    # Create overdrive_patron_tokens table
    op.create_table(
        'overdrive_patron_tokens',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('access_token', sa.Text(), nullable=False),
        sa.Column('token_type', sa.String(50), default='bearer', nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('refreshed_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create overdrive_circulation_stats table
    op.create_table(
        'overdrive_circulation_stats',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('stat_date', sa.Date(), nullable=False, index=True),
        sa.Column('total_checkouts', sa.Integer(), default=0, nullable=False),
        sa.Column('unique_users', sa.Integer(), default=0, nullable=False),
        sa.Column('total_holds_placed', sa.Integer(), default=0, nullable=False),
        sa.Column('total_holds_filled', sa.Integer(), default=0, nullable=False),
        sa.Column('checkouts_by_format', JSONB, nullable=True),
        sa.Column('holds_by_format', JSONB, nullable=True),
        sa.Column('top_checkouts', JSONB, nullable=True),
        sa.Column('top_holds', JSONB, nullable=True),
        sa.Column('total_titles', sa.Integer(), nullable=True),
        sa.Column('total_copies', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('stat_date', name='uq_overdrive_stats_date'),
    )

    # Create overdrive_catalog_links table
    op.create_table(
        'overdrive_catalog_links',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('catalog_item_id', sa.Integer(), sa.ForeignKey('catalog_items.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('overdrive_product_id', sa.String(100), nullable=False, unique=True, index=True),
        sa.Column('isbn', sa.String(20), nullable=True, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('cover_url', sa.String(500), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('formats', JSONB, nullable=True),
        sa.Column('publisher', sa.String(255), nullable=True),
        sa.Column('publication_date', sa.Date(), nullable=True),
        sa.Column('subjects', JSONB, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('synced_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    """Drop OverDrive integration tables and enums."""

    # Drop tables in reverse order of creation
    op.drop_table('overdrive_catalog_links')
    op.drop_table('overdrive_circulation_stats')
    op.drop_table('overdrive_patron_tokens')
    op.drop_table('overdrive_availability_cache')
    op.drop_table('overdrive_holds')
    op.drop_table('overdrive_checkouts')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS overdriveformat')
    op.execute('DROP TYPE IF EXISTS overdriveholdstatus')
    op.execute('DROP TYPE IF EXISTS overdrivecheckoutstatus')
