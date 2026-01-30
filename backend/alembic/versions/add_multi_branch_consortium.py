"""Add multi-branch and consortium architecture

Revision ID: mb001
Revises:
Create Date: 2026-01-29

This migration adds:
- Library system hierarchy (library_systems, regions, branches)
- Branch hours, closures, and settings
- Item branch assignments (branch_item_copies)
- Transit system (transit_requests, transit_shipments)
- Consortium management (consortiums, consortium_members)
- Reciprocal borrowing and patron linking
- Cost sharing and billing
- White-labeling configuration
- Setting definitions and overrides for governance
- Branch statistics for reporting
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = 'mb001'
down_revision = '_001_reconciliation_mark_applied'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ==========================================================================
    # LIBRARY SYSTEM HIERARCHY
    # ==========================================================================

    # Library Systems
    op.create_table(
        'library_systems',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('code', sa.String(20), unique=True, nullable=False, index=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('legal_name', sa.String(255)),
        sa.Column('website', sa.String(255)),
        sa.Column('email', sa.String(255)),
        sa.Column('phone', sa.String(20)),
        sa.Column('fax', sa.String(20)),
        sa.Column('address_line1', sa.String(100)),
        sa.Column('address_line2', sa.String(100)),
        sa.Column('city', sa.String(100)),
        sa.Column('state', sa.String(2)),
        sa.Column('zip_code', sa.String(10)),
        sa.Column('country', sa.String(50), default='USA'),
        sa.Column('tax_id', sa.String(50)),
        sa.Column('state_library_id', sa.String(50)),
        sa.Column('governance_type', sa.String(50)),
        sa.Column('fiscal_year_start_month', sa.Integer(), default=7),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('timezone', sa.String(50), default='America/New_York'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # System Settings
    op.create_table(
        'system_settings',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('default_loan_period_days', sa.Integer(), default=21),
        sa.Column('default_renewal_limit', sa.Integer(), default=2),
        sa.Column('default_hold_limit', sa.Integer(), default=10),
        sa.Column('default_checkout_limit', sa.Integer(), default=50),
        sa.Column('default_overdue_fine_per_day', sa.Numeric(10, 2), default=0.25),
        sa.Column('default_max_fine', sa.Numeric(10, 2), default=10.00),
        sa.Column('grace_period_days', sa.Integer(), default=0),
        sa.Column('fine_free_juvenile', sa.Boolean(), default=False),
        sa.Column('lost_item_threshold_days', sa.Integer(), default=30),
        sa.Column('default_replacement_cost', sa.Numeric(10, 2), default=25.00),
        sa.Column('processing_fee', sa.Numeric(10, 2), default=5.00),
        sa.Column('hold_pickup_days', sa.Integer(), default=7),
        sa.Column('allow_hold_on_available', sa.Boolean(), default=True),
        sa.Column('transit_time_estimate_days', sa.Integer(), default=2),
        sa.Column('auto_approve_transit', sa.Boolean(), default=True),
        sa.Column('require_address_verification', sa.Boolean(), default=True),
        sa.Column('allow_self_registration', sa.Boolean(), default=True),
        sa.Column('card_expiry_years', sa.Integer(), default=3),
        sa.Column('overdue_notice_days', sa.JSON()),
        sa.Column('courtesy_notice_days', sa.Integer(), default=3),
        sa.Column('enable_floating_collections', sa.Boolean(), default=False),
        sa.Column('enable_reciprocal_borrowing', sa.Boolean(), default=False),
        sa.Column('enable_self_checkout', sa.Boolean(), default=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # Regions
    op.create_table(
        'regions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('code', sa.String(20), nullable=False, index=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('manager_user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), index=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('library_system_id', 'code', name='uq_region_system_code'),
    )

    # Branches
    op.create_table(
        'branches',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('region_id', sa.Integer(), sa.ForeignKey('regions.id', ondelete='SET NULL'), index=True),
        sa.Column('code', sa.String(20), nullable=False, index=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('short_name', sa.String(50)),
        sa.Column('branch_type', sa.String(20), default='branch', nullable=False),
        sa.Column('status', sa.String(20), default='active', nullable=False),
        sa.Column('phone', sa.String(20)),
        sa.Column('fax', sa.String(20)),
        sa.Column('email', sa.String(255)),
        sa.Column('website', sa.String(255)),
        sa.Column('address_line1', sa.String(100)),
        sa.Column('address_line2', sa.String(100)),
        sa.Column('city', sa.String(100)),
        sa.Column('state', sa.String(2)),
        sa.Column('zip_code', sa.String(10)),
        sa.Column('country', sa.String(50), default='USA'),
        sa.Column('latitude', sa.Float()),
        sa.Column('longitude', sa.Float()),
        sa.Column('square_footage', sa.Integer()),
        sa.Column('parking_spaces', sa.Integer()),
        sa.Column('is_ada_accessible', sa.Boolean(), default=True),
        sa.Column('has_meeting_rooms', sa.Boolean(), default=False),
        sa.Column('has_computer_lab', sa.Boolean(), default=True),
        sa.Column('has_makerspace', sa.Boolean(), default=False),
        sa.Column('has_drive_through', sa.Boolean(), default=False),
        sa.Column('has_book_drop', sa.Boolean(), default=True),
        sa.Column('has_self_checkout', sa.Boolean(), default=True),
        sa.Column('branch_manager_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), index=True),
        sa.Column('ils_location_code', sa.String(50)),
        sa.Column('display_order', sa.Integer(), default=0),
        sa.Column('opened_date', sa.Date()),
        sa.Column('closed_date', sa.Date()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('library_system_id', 'code', name='uq_branch_system_code'),
    )
    op.create_index('ix_branch_system_status', 'branches', ['library_system_id', 'status'])

    # Branch Hours
    op.create_table(
        'branch_hours',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('day_of_week', sa.String(20), nullable=False),
        sa.Column('is_closed', sa.Boolean(), default=False),
        sa.Column('open_time', sa.Time()),
        sa.Column('close_time', sa.Time()),
        sa.Column('open_time_2', sa.Time()),
        sa.Column('close_time_2', sa.Time()),
        sa.Column('effective_from', sa.Date()),
        sa.Column('effective_until', sa.Date()),
        sa.Column('notes', sa.String(255)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_branch_hours_effective', 'branch_hours', ['branch_id', 'day_of_week', 'effective_from'])

    # Branch Closures
    op.create_table(
        'branch_closures',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.Time()),
        sa.Column('end_time', sa.Time()),
        sa.Column('reason', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('is_system_wide', sa.Boolean(), default=False),
        sa.Column('is_annual', sa.Boolean(), default=False),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_branch_closure_dates', 'branch_closures', ['branch_id', 'start_date', 'end_date'])

    # Branch Settings
    op.create_table(
        'branch_settings',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('loan_period_days', sa.Integer()),
        sa.Column('renewal_limit', sa.Integer()),
        sa.Column('hold_limit', sa.Integer()),
        sa.Column('checkout_limit', sa.Integer()),
        sa.Column('overdue_fine_per_day', sa.Numeric(10, 2)),
        sa.Column('max_fine', sa.Numeric(10, 2)),
        sa.Column('fine_free', sa.Boolean()),
        sa.Column('allow_ill_pickup', sa.Boolean(), default=True),
        sa.Column('allow_hold_pickup', sa.Boolean(), default=True),
        sa.Column('allow_returns', sa.Boolean(), default=True),
        sa.Column('floating_type', sa.String(20), default='no_float'),
        sa.Column('default_pickup_branch', sa.Boolean(), default=True),
        sa.Column('checkout_message', sa.Text()),
        sa.Column('hold_pickup_message', sa.Text()),
        sa.Column('print_receipt_header', sa.Text()),
        sa.Column('print_receipt_footer', sa.Text()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # ==========================================================================
    # BRANCH ITEM COPIES
    # ==========================================================================

    op.create_table(
        'branch_item_copies',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('item_copy_id', sa.Integer(), sa.ForeignKey('item_copies.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('home_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL'), index=True),
        sa.Column('current_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL'), nullable=False, index=True),
        sa.Column('is_floating', sa.Boolean(), default=False),
        sa.Column('float_scope', sa.String(20), default='no_float'),
        sa.Column('last_seen_at', sa.DateTime(timezone=True)),
        sa.Column('last_circulated_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL')),
        sa.Column('shelving_location', sa.String(100)),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('item_copy_id', name='uq_branch_item_copy'),
    )
    op.create_index('ix_branch_item_current', 'branch_item_copies', ['current_branch_id', 'item_copy_id'])

    # ==========================================================================
    # TRANSIT SYSTEM
    # ==========================================================================

    # Transit Requests
    op.create_table(
        'transit_requests',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('item_copy_id', sa.Integer(), sa.ForeignKey('item_copies.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('from_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('to_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('reason', sa.String(30), nullable=False),
        sa.Column('priority', sa.String(20), default='normal', nullable=False),
        sa.Column('status', sa.String(20), default='requested', nullable=False),
        sa.Column('hold_id', sa.Integer(), sa.ForeignKey('holds.id', ondelete='SET NULL'), index=True),
        sa.Column('requested_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('requested_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('approved_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('picked_up_at', sa.DateTime(timezone=True)),
        sa.Column('picked_up_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('shipped_at', sa.DateTime(timezone=True)),
        sa.Column('received_at', sa.DateTime(timezone=True)),
        sa.Column('received_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('cancelled_at', sa.DateTime(timezone=True)),
        sa.Column('cancelled_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('cancellation_reason', sa.String(255)),
        sa.Column('expected_arrival_date', sa.Date()),
        sa.Column('notes', sa.Text()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_transit_request_status', 'transit_requests', ['status', 'from_branch_id'])
    op.create_index('ix_transit_request_to_branch', 'transit_requests', ['status', 'to_branch_id'])

    # Transit Shipments
    op.create_table(
        'transit_shipments',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('shipment_number', sa.String(50), unique=True, nullable=False, index=True),
        sa.Column('from_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('to_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('item_count', sa.Integer(), default=0),
        sa.Column('container_count', sa.Integer(), default=1),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('shipped_at', sa.DateTime(timezone=True)),
        sa.Column('shipped_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('received_at', sa.DateTime(timezone=True)),
        sa.Column('received_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('carrier', sa.String(100)),
        sa.Column('tracking_number', sa.String(100)),
        sa.Column('notes', sa.Text()),
    )

    # Transit Shipment Items
    op.create_table(
        'transit_shipment_items',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('shipment_id', sa.Integer(), sa.ForeignKey('transit_shipments.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('transit_request_id', sa.Integer(), sa.ForeignKey('transit_requests.id', ondelete='CASCADE'), nullable=False),
        sa.Column('scanned_in_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('scanned_in_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('received_at', sa.DateTime(timezone=True)),
        sa.Column('received_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('notes', sa.Text()),
    )

    # ==========================================================================
    # CONSORTIUM
    # ==========================================================================

    # Consortiums
    op.create_table(
        'consortiums',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('code', sa.String(20), unique=True, nullable=False, index=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('legal_name', sa.String(255)),
        sa.Column('website', sa.String(255)),
        sa.Column('email', sa.String(255)),
        sa.Column('phone', sa.String(20)),
        sa.Column('address_line1', sa.String(100)),
        sa.Column('address_line2', sa.String(100)),
        sa.Column('city', sa.String(100)),
        sa.Column('state', sa.String(2)),
        sa.Column('zip_code', sa.String(10)),
        sa.Column('country', sa.String(50), default='USA'),
        sa.Column('established_date', sa.Date()),
        sa.Column('governing_document_url', sa.String(255)),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # Consortium Members
    op.create_table(
        'consortium_members',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('consortium_id', sa.Integer(), sa.ForeignKey('consortiums.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('member_type', sa.String(20), default='full', nullable=False),
        sa.Column('status', sa.String(20), default='active', nullable=False),
        sa.Column('joined_date', sa.Date(), nullable=False),
        sa.Column('expiry_date', sa.Date()),
        sa.Column('voting_member', sa.Boolean(), default=True),
        sa.Column('vote_weight', sa.Integer(), default=1),
        sa.Column('annual_fee', sa.Numeric(10, 2)),
        sa.Column('fee_paid_through', sa.Date()),
        sa.Column('liaison_user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('consortium_id', 'library_system_id', name='uq_consortium_member'),
    )

    # Consortium Settings
    op.create_table(
        'consortium_settings',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('consortium_id', sa.Integer(), sa.ForeignKey('consortiums.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('enable_shared_catalog', sa.Boolean(), default=True),
        sa.Column('catalog_search_all_members', sa.Boolean(), default=True),
        sa.Column('enable_reciprocal_borrowing', sa.Boolean(), default=True),
        sa.Column('reciprocal_checkout_limit', sa.Integer(), default=5),
        sa.Column('reciprocal_hold_limit', sa.Integer(), default=3),
        sa.Column('enable_ill', sa.Boolean(), default=True),
        sa.Column('ill_request_limit', sa.Integer(), default=10),
        sa.Column('ill_loan_period_days', sa.Integer(), default=21),
        sa.Column('enable_consortium_transit', sa.Boolean(), default=True),
        sa.Column('default_transit_time_days', sa.Integer(), default=3),
        sa.Column('enable_single_sign_on', sa.Boolean(), default=False),
        sa.Column('sso_provider', sa.String(50)),
        sa.Column('sso_config', sa.JSON()),
        sa.Column('cost_sharing_model', sa.String(50)),
        sa.Column('ill_fee_per_item', sa.Numeric(10, 2), default=0.00),
        sa.Column('transit_fee_per_item', sa.Numeric(10, 2), default=0.00),
        sa.Column('billing_cycle', sa.String(20), default='quarterly'),
        sa.Column('enable_consortium_float', sa.Boolean(), default=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # Reciprocal Borrowing Settings
    op.create_table(
        'reciprocal_borrowing_settings',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('allow_incoming_borrowers', sa.Boolean(), default=True),
        sa.Column('incoming_checkout_limit', sa.Integer(), default=5),
        sa.Column('incoming_hold_limit', sa.Integer(), default=3),
        sa.Column('allow_outgoing_borrowers', sa.Boolean(), default=True),
        sa.Column('require_registration', sa.Boolean(), default=True),
        sa.Column('registration_valid_days', sa.Integer(), default=365),
        sa.Column('blocked_item_types', sa.JSON()),
        sa.Column('restricted_collections', sa.JSON()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # ==========================================================================
    # CONSORTIUM BILLING
    # ==========================================================================

    # Consortium Billing
    op.create_table(
        'consortium_billing',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('consortium_id', sa.Integer(), sa.ForeignKey('consortiums.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('billing_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('billed_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('billing_period_start', sa.Date(), nullable=False),
        sa.Column('billing_period_end', sa.Date(), nullable=False),
        sa.Column('item_type', sa.String(30), nullable=False),
        sa.Column('quantity', sa.Integer(), default=1),
        sa.Column('unit_amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('total_amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('status', sa.String(20), default='pending', nullable=False),
        sa.Column('invoice_number', sa.String(50), index=True),
        sa.Column('invoiced_at', sa.DateTime(timezone=True)),
        sa.Column('due_date', sa.Date()),
        sa.Column('paid_at', sa.DateTime(timezone=True)),
        sa.Column('payment_reference', sa.String(100)),
        sa.Column('disputed_at', sa.DateTime(timezone=True)),
        sa.Column('dispute_reason', sa.Text()),
        sa.Column('dispute_resolved_at', sa.DateTime(timezone=True)),
        sa.Column('description', sa.Text()),
        sa.Column('reference_ids', sa.JSON()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    op.create_index('ix_billing_period', 'consortium_billing', ['consortium_id', 'billing_period_start', 'billing_period_end'])
    op.create_index('ix_billing_status', 'consortium_billing', ['status', 'due_date'])

    # Consortium Transactions
    op.create_table(
        'consortium_transactions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('consortium_id', sa.Integer(), sa.ForeignKey('consortiums.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('transaction_type', sa.String(50), nullable=False),
        sa.Column('lending_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id'), index=True),
        sa.Column('borrowing_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id'), index=True),
        sa.Column('item_copy_id', sa.Integer(), sa.ForeignKey('item_copies.id', ondelete='SET NULL')),
        sa.Column('patron_user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('transaction_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('fee_amount', sa.Numeric(10, 2), default=0.00),
        sa.Column('billed', sa.Boolean(), default=False),
        sa.Column('billing_record_id', sa.Integer(), sa.ForeignKey('consortium_billing.id', ondelete='SET NULL')),
        sa.Column('reference_type', sa.String(50)),
        sa.Column('reference_id', sa.Integer()),
        sa.Column('notes', sa.Text()),
    )
    op.create_index('ix_consortium_tx_date', 'consortium_transactions', ['consortium_id', 'transaction_date'])
    op.create_index('ix_consortium_tx_unbilled', 'consortium_transactions', ['billed', 'transaction_date'])

    # ==========================================================================
    # PATRON LINKING
    # ==========================================================================

    op.create_table(
        'consortium_patron_links',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('home_user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('home_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('linked_member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('linked_card_number', sa.String(50)),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True)),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('blocked', sa.Boolean(), default=False),
        sa.Column('blocked_reason', sa.String(255)),
        sa.Column('last_used_at', sa.DateTime(timezone=True)),
        sa.Column('total_checkouts', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('home_user_id', 'linked_member_id', name='uq_patron_link'),
    )
    op.create_index('ix_patron_link_linked', 'consortium_patron_links', ['linked_member_id', 'is_active'])

    # ==========================================================================
    # WHITE LABELING
    # ==========================================================================

    op.create_table(
        'consortium_white_labels',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('member_id', sa.Integer(), sa.ForeignKey('consortium_members.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('logo_url', sa.String(255)),
        sa.Column('logo_small_url', sa.String(255)),
        sa.Column('banner_url', sa.String(255)),
        sa.Column('primary_color', sa.String(7)),
        sa.Column('secondary_color', sa.String(7)),
        sa.Column('accent_color', sa.String(7)),
        sa.Column('text_color', sa.String(7)),
        sa.Column('background_color', sa.String(7)),
        sa.Column('heading_font', sa.String(100)),
        sa.Column('body_font', sa.String(100)),
        sa.Column('custom_css', sa.Text()),
        sa.Column('custom_domain', sa.String(255)),
        sa.Column('subdomain', sa.String(100)),
        sa.Column('welcome_message', sa.Text()),
        sa.Column('footer_text', sa.Text()),
        sa.Column('contact_info', sa.JSON()),
        sa.Column('facebook_url', sa.String(255)),
        sa.Column('twitter_url', sa.String(255)),
        sa.Column('instagram_url', sa.String(255)),
        sa.Column('youtube_url', sa.String(255)),
        sa.Column('show_consortium_branding', sa.Boolean(), default=True),
        sa.Column('show_member_list', sa.Boolean(), default=True),
        sa.Column('show_consortium_events', sa.Boolean(), default=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # ==========================================================================
    # GOVERNANCE - SETTING DEFINITIONS AND OVERRIDES
    # ==========================================================================

    # Setting Definitions
    op.create_table(
        'setting_definitions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('key', sa.String(100), unique=True, nullable=False, index=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('category', sa.String(50), nullable=False),
        sa.Column('min_scope_level', sa.String(20), nullable=False),
        sa.Column('allow_override', sa.Boolean(), default=True),
        sa.Column('data_type', sa.String(20), nullable=False),
        sa.Column('default_value', sa.Text()),
        sa.Column('min_value', sa.Text()),
        sa.Column('max_value', sa.Text()),
        sa.Column('allowed_values', sa.JSON()),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Setting Overrides
    op.create_table(
        'setting_overrides',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('setting_definition_id', sa.Integer(), sa.ForeignKey('setting_definitions.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('scope_level', sa.String(20), nullable=False),
        sa.Column('consortium_id', sa.Integer(), sa.ForeignKey('consortiums.id', ondelete='CASCADE'), index=True),
        sa.Column('library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='CASCADE'), index=True),
        sa.Column('region_id', sa.Integer(), sa.ForeignKey('regions.id', ondelete='CASCADE'), index=True),
        sa.Column('branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True),
        sa.Column('value', sa.Text(), nullable=False),
        sa.Column('set_by_id', sa.Integer(), sa.ForeignKey('users.id')),
        sa.Column('set_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('effective_from', sa.DateTime(timezone=True)),
        sa.Column('effective_until', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_setting_override_key', 'setting_overrides', ['setting_definition_id', 'scope_level'])

    # ==========================================================================
    # BRANCH STATISTICS
    # ==========================================================================

    op.create_table(
        'branch_statistics',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('total_checkouts', sa.Integer(), default=0),
        sa.Column('total_renewals', sa.Integer(), default=0),
        sa.Column('total_checkins', sa.Integer(), default=0),
        sa.Column('total_holds_placed', sa.Integer(), default=0),
        sa.Column('total_holds_filled', sa.Integer(), default=0),
        sa.Column('items_owned', sa.Integer(), default=0),
        sa.Column('items_added', sa.Integer(), default=0),
        sa.Column('items_withdrawn', sa.Integer(), default=0),
        sa.Column('items_sent_to_other_branches', sa.Integer(), default=0),
        sa.Column('items_received_from_other_branches', sa.Integer(), default=0),
        sa.Column('active_patrons', sa.Integer(), default=0),
        sa.Column('new_registrations', sa.Integer(), default=0),
        sa.Column('fines_assessed', sa.Numeric(10, 2), default=0),
        sa.Column('fines_collected', sa.Numeric(10, 2), default=0),
        sa.Column('fines_waived', sa.Numeric(10, 2), default=0),
        sa.Column('door_count', sa.Integer()),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint('branch_id', 'period_start', 'period_end', name='uq_branch_stats_period'),
    )
    op.create_index('ix_branch_stats_period', 'branch_statistics', ['period_start', 'period_end'])

    # ==========================================================================
    # ADD COLUMNS TO USERS TABLE
    # ==========================================================================

    op.add_column('users', sa.Column('home_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL'), index=True))
    op.add_column('users', sa.Column('home_library_system_id', sa.Integer(), sa.ForeignKey('library_systems.id', ondelete='SET NULL'), index=True))
    op.add_column('users', sa.Column('work_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL'), index=True))

    # ==========================================================================
    # ADD PICKUP BRANCH TO HOLDS
    # ==========================================================================

    op.add_column('holds', sa.Column('pickup_branch_id', sa.Integer(), sa.ForeignKey('branches.id', ondelete='SET NULL'), index=True))


def downgrade() -> None:
    # Remove columns from holds
    op.drop_column('holds', 'pickup_branch_id')

    # Remove columns from users
    op.drop_column('users', 'work_branch_id')
    op.drop_column('users', 'home_library_system_id')
    op.drop_column('users', 'home_branch_id')

    # Drop tables in reverse order
    op.drop_index('ix_branch_stats_period')
    op.drop_table('branch_statistics')

    op.drop_index('ix_setting_override_key')
    op.drop_table('setting_overrides')
    op.drop_table('setting_definitions')

    op.drop_table('consortium_white_labels')

    op.drop_index('ix_patron_link_linked')
    op.drop_table('consortium_patron_links')

    op.drop_index('ix_consortium_tx_unbilled')
    op.drop_index('ix_consortium_tx_date')
    op.drop_table('consortium_transactions')

    op.drop_index('ix_billing_status')
    op.drop_index('ix_billing_period')
    op.drop_table('consortium_billing')

    op.drop_table('reciprocal_borrowing_settings')
    op.drop_table('consortium_settings')
    op.drop_table('consortium_members')
    op.drop_table('consortiums')

    op.drop_table('transit_shipment_items')
    op.drop_table('transit_shipments')
    op.drop_index('ix_transit_request_to_branch')
    op.drop_index('ix_transit_request_status')
    op.drop_table('transit_requests')

    op.drop_index('ix_branch_item_current')
    op.drop_table('branch_item_copies')

    op.drop_table('branch_settings')
    op.drop_index('ix_branch_closure_dates')
    op.drop_table('branch_closures')
    op.drop_index('ix_branch_hours_effective')
    op.drop_table('branch_hours')
    op.drop_index('ix_branch_system_status')
    op.drop_table('branches')
    op.drop_table('regions')
    op.drop_table('system_settings')
    op.drop_table('library_systems')
