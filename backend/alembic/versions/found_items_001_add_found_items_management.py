"""Add found items management tables

This migration adds comprehensive found items management including:
1. found_items table - Core table for logging found items
2. found_item_photos table - Multiple photos per item
3. found_item_storage_locations table - Physical storage tracking
4. found_item_matches table - Auto-matching to lost reports
5. found_item_claim_verifications table - Claim verification workflow

Revision ID: found_items_001
Revises: panic_alert_001
Create Date: 2026-02-05 16:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'found_items_001'
down_revision: Union[str, None] = 'panic_alert_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create found_item_status enum
    found_item_status = sa.Enum(
        'logged', 'waiting_claim', 'claimed', 'verified', 'donated', 'disposed', 'unclaimed',
        name='found_item_status_enum',
        native_enum=False
    )
    found_item_status.create(op.get_bind())

    # Create disposal_method enum
    disposal_method = sa.Enum(
        'donated_to_charity', 'donated_to_school', 'donated_to_community',
        'recycled', 'discarded', 'staff_benefit',
        name='disposal_method_enum',
        native_enum=False
    )
    disposal_method.create(op.get_bind())

    # Create match_confidence_level enum
    match_confidence_level = sa.Enum(
        'low', 'medium', 'high', 'very_high',
        name='match_confidence_level_enum',
        native_enum=False
    )
    match_confidence_level.create(op.get_bind())

    # Create claim_verification_status enum
    claim_verification_status = sa.Enum(
        'pending', 'under_review', 'approved', 'rejected', 'awaiting_pickup',
        name='claim_verification_status_enum',
        native_enum=False
    )
    claim_verification_status.create(op.get_bind())

    # Create found_item_storage_locations table
    op.create_table(
        'found_item_storage_locations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('location_name', sa.String(200), nullable=False),
        sa.Column('location_code', sa.String(50), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch', sa.String(100), nullable=True),
        sa.Column('max_items', sa.Integer(), nullable=True),
        sa.Column('current_item_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_secure_storage', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('requires_verification', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('access_restricted', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='1'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_storage_locations_code', 'found_item_storage_locations', ['location_code'])
    op.create_index('ix_storage_locations_secure', 'found_item_storage_locations', ['is_secure_storage'])
    op.create_index('ix_storage_locations_active', 'found_item_storage_locations', ['is_active'])

    # Create found_items table
    op.create_table(
        'found_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('description', sa.String(500), nullable=False),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('color', sa.String(100), nullable=True),
        sa.Column('brand_or_label', sa.String(200), nullable=True),
        sa.Column('size', sa.String(50), nullable=True),
        sa.Column('condition', sa.String(200), nullable=True),
        sa.Column('additional_details', sa.Text(), nullable=True),
        sa.Column('location_found', sa.String(200), nullable=False),
        sa.Column('location_details', sa.Text(), nullable=True),
        sa.Column('date_found', sa.DateTime(timezone=True), nullable=False),
        sa.Column('storage_location_id', sa.Integer(), nullable=True),
        sa.Column('secure_storage_flag', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('estimated_value', sa.Numeric(10, 2), nullable=True),
        sa.Column('status', sa.Enum('logged', 'waiting_claim', 'claimed', 'verified', 'donated', 'disposed', 'unclaimed', name='found_item_status_enum', native_enum=False), nullable=False, server_default='logged'),
        sa.Column('retention_period_days', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('retention_end_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('disposal_method', sa.Enum('donated_to_charity', 'donated_to_school', 'donated_to_community', 'recycled', 'discarded', 'staff_benefit', name='disposal_method_enum', native_enum=False), nullable=True),
        sa.Column('disposed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('disposal_notes', sa.Text(), nullable=True),
        sa.Column('found_by_id', sa.Integer(), nullable=False),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('logged_by_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('storage_moved_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['storage_location_id'], ['found_item_storage_locations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['found_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['logged_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_found_items_status', 'found_items', ['status'])
    op.create_index('ix_found_items_date_found', 'found_items', ['date_found'])
    op.create_index('ix_found_items_retention_end', 'found_items', ['retention_end_date'])
    op.create_index('ix_found_items_secure_storage', 'found_items', ['secure_storage_flag'])
    op.create_index('ix_found_items_found_by', 'found_items', ['found_by_id'])
    op.create_index('ix_found_items_status_retention', 'found_items', ['status', 'retention_end_date'])

    # Create found_item_photos table
    op.create_table(
        'found_item_photos',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('found_item_id', sa.Integer(), nullable=False),
        sa.Column('photo_url', sa.String(500), nullable=False),
        sa.Column('photo_key', sa.String(200), nullable=False),
        sa.Column('upload_timestamp', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('is_primary', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('photo_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('uploaded_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['found_item_id'], ['found_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['uploaded_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_found_item_photos_found_item', 'found_item_photos', ['found_item_id'])
    op.create_index('ix_found_item_photos_primary', 'found_item_photos', ['found_item_id', 'is_primary'])

    # Create found_item_matches table
    op.create_table(
        'found_item_matches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('found_item_id', sa.Integer(), nullable=False),
        sa.Column('lost_item_record_id', sa.Integer(), nullable=False),
        sa.Column('confidence_level', sa.Enum('low', 'medium', 'high', 'very_high', name='match_confidence_level_enum', native_enum=False), nullable=False, server_default='medium'),
        sa.Column('match_score', sa.Numeric(5, 2), nullable=False),
        sa.Column('matching_factors', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('non_matching_factors', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('is_confirmed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('confirmation_notes', sa.Text(), nullable=True),
        sa.Column('patron_notified', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('patron_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('confirmed_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['found_item_id'], ['found_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['lost_item_record_id'], ['lost_item_records.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['confirmed_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_found_item_matches_found_item', 'found_item_matches', ['found_item_id'])
    op.create_index('ix_found_item_matches_lost_item', 'found_item_matches', ['lost_item_record_id'])
    op.create_index('ix_found_item_matches_confidence', 'found_item_matches', ['confidence_level'])
    op.create_index('ix_found_item_matches_confirmed', 'found_item_matches', ['is_confirmed'])

    # Create found_item_claim_verifications table
    op.create_table(
        'found_item_claim_verifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('found_item_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('claim_statement', sa.Text(), nullable=False),
        sa.Column('date_claimed', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('status', sa.Enum('pending', 'under_review', 'approved', 'rejected', 'awaiting_pickup', name='claim_verification_status_enum', native_enum=False), nullable=False, server_default='pending'),
        sa.Column('identity_verified', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('verification_method', sa.String(100), nullable=True),
        sa.Column('verification_timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('item_confirmed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('confirmation_notes', sa.Text(), nullable=True),
        sa.Column('distinctive_features_mentioned', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approval_decision', sa.Boolean(), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('picked_up_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('picked_up_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['found_item_id'], ['found_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['picked_up_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_claim_verifications_found_item', 'found_item_claim_verifications', ['found_item_id'])
    op.create_index('ix_claim_verifications_patron', 'found_item_claim_verifications', ['patron_id'])
    op.create_index('ix_claim_verifications_status', 'found_item_claim_verifications', ['status'])
    op.create_index('ix_claim_verifications_date', 'found_item_claim_verifications', ['date_claimed'])


def downgrade() -> None:
    # Drop found_item_claim_verifications table
    op.drop_index('ix_claim_verifications_date', table_name='found_item_claim_verifications')
    op.drop_index('ix_claim_verifications_status', table_name='found_item_claim_verifications')
    op.drop_index('ix_claim_verifications_patron', table_name='found_item_claim_verifications')
    op.drop_index('ix_claim_verifications_found_item', table_name='found_item_claim_verifications')
    op.drop_table('found_item_claim_verifications')

    # Drop found_item_matches table
    op.drop_index('ix_found_item_matches_confirmed', table_name='found_item_matches')
    op.drop_index('ix_found_item_matches_confidence', table_name='found_item_matches')
    op.drop_index('ix_found_item_matches_lost_item', table_name='found_item_matches')
    op.drop_index('ix_found_item_matches_found_item', table_name='found_item_matches')
    op.drop_table('found_item_matches')

    # Drop found_item_photos table
    op.drop_index('ix_found_item_photos_primary', table_name='found_item_photos')
    op.drop_index('ix_found_item_photos_found_item', table_name='found_item_photos')
    op.drop_table('found_item_photos')

    # Drop found_items table
    op.drop_index('ix_found_items_status_retention', table_name='found_items')
    op.drop_index('ix_found_items_found_by', table_name='found_items')
    op.drop_index('ix_found_items_secure_storage', table_name='found_items')
    op.drop_index('ix_found_items_retention_end', table_name='found_items')
    op.drop_index('ix_found_items_date_found', table_name='found_items')
    op.drop_index('ix_found_items_status', table_name='found_items')
    op.drop_table('found_items')

    # Drop found_item_storage_locations table
    op.drop_index('ix_storage_locations_active', table_name='found_item_storage_locations')
    op.drop_index('ix_storage_locations_secure', table_name='found_item_storage_locations')
    op.drop_index('ix_storage_locations_code', table_name='found_item_storage_locations')
    op.drop_table('found_item_storage_locations')

    # Drop enums
    sa.Enum('pending', 'under_review', 'approved', 'rejected', 'awaiting_pickup',
             name='claim_verification_status_enum', native_enum=False).drop(op.get_bind())
    sa.Enum('low', 'medium', 'high', 'very_high',
             name='match_confidence_level_enum', native_enum=False).drop(op.get_bind())
    sa.Enum('donated_to_charity', 'donated_to_school', 'donated_to_community',
             'recycled', 'discarded', 'staff_benefit',
             name='disposal_method_enum', native_enum=False).drop(op.get_bind())
    sa.Enum('logged', 'waiting_claim', 'claimed', 'verified', 'donated', 'disposed', 'unclaimed',
             name='found_item_status_enum', native_enum=False).drop(op.get_bind())
