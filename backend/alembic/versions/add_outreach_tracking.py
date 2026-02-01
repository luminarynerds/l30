"""
add_outreach_tracking

Revision ID: add_outreach_tracking
Revises: add_rubrics_tables
Create Date: 2026-02-01

Adds tables for outreach program tracking:
- outreach_partners: School/organization partnerships
- outreach_partner_contacts: Additional contacts for partners
- outreach_deposits: Deposit collection management
- deposit_applications: Deposit application to fines/fees
- outreach_visits: Visit scheduling and tracking
- institutional_cards: Organization library cards
- institutional_checkouts: Checkouts via institutional cards
- bulk_checkouts: Classroom/bulk checkout management
- bulk_checkout_items: Individual items in bulk checkouts
- outreach_statistics: Aggregated outreach statistics
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_outreach_tracking'
down_revision: Union[str, None] = 'add_rubrics_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums
    op.execute("""
        CREATE TYPE partnertype AS ENUM (
            'school', 'daycare', 'senior_center', 'community_center',
            'nonprofit', 'correctional', 'healthcare', 'business', 'government', 'other'
        )
    """)
    op.execute("""
        CREATE TYPE partnerstatus AS ENUM (
            'prospect', 'active', 'inactive', 'suspended', 'terminated'
        )
    """)
    op.execute("""
        CREATE TYPE schoollevel AS ENUM (
            'preschool', 'elementary', 'middle', 'high', 'college', 'vocational', 'other'
        )
    """)
    op.execute("""
        CREATE TYPE depositstatus AS ENUM (
            'held', 'partially_applied', 'fully_applied', 'refunded', 'forfeited'
        )
    """)
    op.execute("""
        CREATE TYPE deposittype AS ENUM (
            'classroom_checkout', 'bulk_checkout', 'institutional_card', 'equipment', 'special_collection'
        )
    """)
    op.execute("""
        CREATE TYPE visitstatus AS ENUM (
            'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled'
        )
    """)
    op.execute("""
        CREATE TYPE visittype AS ENUM (
            'storytime', 'library_tour', 'book_delivery', 'card_signup', 'classroom_visit',
            'presentation', 'workshop', 'collection_delivery', 'collection_pickup', 'assessment', 'other'
        )
    """)
    op.execute("""
        CREATE TYPE institutionalcardstatus AS ENUM (
            'active', 'suspended', 'expired', 'cancelled'
        )
    """)
    op.execute("""
        CREATE TYPE bulkcheckoutstatus AS ENUM (
            'active', 'returned', 'partially_returned', 'overdue', 'lost'
        )
    """)

    # Create outreach_partners table
    op.create_table(
        'outreach_partners',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('partner_type', sa.String(50), nullable=False, server_default='school'),
        sa.Column('status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('address_line1', sa.String(255), nullable=True),
        sa.Column('address_line2', sa.String(255), nullable=True),
        sa.Column('city', sa.String(100), nullable=True),
        sa.Column('state', sa.String(50), nullable=True),
        sa.Column('zip_code', sa.String(20), nullable=True),
        sa.Column('primary_contact_name', sa.String(200), nullable=True),
        sa.Column('primary_contact_title', sa.String(100), nullable=True),
        sa.Column('primary_contact_email', sa.String(255), nullable=True),
        sa.Column('primary_contact_phone', sa.String(30), nullable=True),
        sa.Column('secondary_contact_name', sa.String(200), nullable=True),
        sa.Column('secondary_contact_email', sa.String(255), nullable=True),
        sa.Column('secondary_contact_phone', sa.String(30), nullable=True),
        sa.Column('school_level', sa.String(50), nullable=True),
        sa.Column('school_district', sa.String(200), nullable=True),
        sa.Column('student_count', sa.Integer(), nullable=True),
        sa.Column('teacher_count', sa.Integer(), nullable=True),
        sa.Column('partnership_start_date', sa.Date(), nullable=True),
        sa.Column('partnership_end_date', sa.Date(), nullable=True),
        sa.Column('agreement_document_url', sa.String(500), nullable=True),
        sa.Column('service_area', sa.String(200), nullable=True),
        sa.Column('allows_bulk_checkout', sa.Boolean(), default=True),
        sa.Column('allows_institutional_card', sa.Boolean(), default=True),
        sa.Column('requires_deposit', sa.Boolean(), default=False),
        sa.Column('default_deposit_amount', sa.Float(), default=0.0),
        sa.Column('checkout_limit', sa.Integer(), default=100),
        sa.Column('loan_period_days', sa.Integer(), default=28),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('tags', postgresql.JSONB(), server_default='[]'),
        sa.Column('custom_fields', postgresql.JSONB(), server_default='{}'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_outreach_partners_id', 'outreach_partners', ['id'])
    op.create_index('ix_outreach_partners_type_status', 'outreach_partners', ['partner_type', 'status'])
    op.create_index('ix_outreach_partners_name', 'outreach_partners', ['name'])

    # Create outreach_partner_contacts table
    op.create_table(
        'outreach_partner_contacts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('title', sa.String(100), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('phone', sa.String(30), nullable=True),
        sa.Column('role', sa.String(100), nullable=True),
        sa.Column('is_primary', sa.Boolean(), default=False),
        sa.Column('receives_notifications', sa.Boolean(), default=True),
        sa.Column('preferred_contact_method', sa.String(50), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE')
    )
    op.create_index('ix_outreach_partner_contacts_id', 'outreach_partner_contacts', ['id'])

    # Create institutional_cards table (before deposits for FK reference)
    op.create_table(
        'institutional_cards',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('card_number', sa.String(50), unique=True, nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('card_name', sa.String(200), nullable=False),
        sa.Column('authorized_users', postgresql.JSONB(), server_default='[]'),
        sa.Column('requires_pin', sa.Boolean(), default=False),
        sa.Column('pin_hash', sa.String(255), nullable=True),
        sa.Column('checkout_limit', sa.Integer(), default=100),
        sa.Column('hold_limit', sa.Integer(), default=25),
        sa.Column('loan_period_days', sa.Integer(), default=28),
        sa.Column('renewal_limit', sa.Integer(), default=2),
        sa.Column('exempt_from_fines', sa.Boolean(), default=False),
        sa.Column('fine_cap', sa.Float(), nullable=True),
        sa.Column('deposit_required', sa.Boolean(), default=False),
        sa.Column('deposit_amount', sa.Float(), default=0.0),
        sa.Column('current_deposit_id', sa.Integer(), nullable=True),
        sa.Column('issued_date', sa.Date(), nullable=False),
        sa.Column('expiry_date', sa.Date(), nullable=True),
        sa.Column('last_renewal_date', sa.Date(), nullable=True),
        sa.Column('total_checkouts', sa.Integer(), default=0),
        sa.Column('current_checkouts', sa.Integer(), default=0),
        sa.Column('current_holds', sa.Integer(), default=0),
        sa.Column('current_fines', sa.Float(), default=0.0),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('issued_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['issued_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_institutional_cards_id', 'institutional_cards', ['id'])
    op.create_index('ix_institutional_cards_partner', 'institutional_cards', ['partner_id'])
    op.create_index('ix_institutional_cards_status', 'institutional_cards', ['status'])

    # Create bulk_checkouts table (before deposits for FK reference)
    op.create_table(
        'bulk_checkouts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('checkout_name', sa.String(300), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('requestor_name', sa.String(200), nullable=False),
        sa.Column('requestor_email', sa.String(255), nullable=True),
        sa.Column('requestor_phone', sa.String(30), nullable=True),
        sa.Column('classroom_name', sa.String(200), nullable=True),
        sa.Column('grade_level', sa.String(50), nullable=True),
        sa.Column('checkout_date', sa.Date(), nullable=False),
        sa.Column('due_date', sa.Date(), nullable=False),
        sa.Column('returned_date', sa.Date(), nullable=True),
        sa.Column('total_items', sa.Integer(), default=0),
        sa.Column('items_returned', sa.Integer(), default=0),
        sa.Column('items_lost', sa.Integer(), default=0),
        sa.Column('items_damaged', sa.Integer(), default=0),
        sa.Column('deposit_required', sa.Boolean(), default=False),
        sa.Column('deposit_amount', sa.Float(), default=0.0),
        sa.Column('deposit_collected', sa.Boolean(), default=False),
        sa.Column('topic_requests', postgresql.JSONB(), server_default='[]'),
        sa.Column('reading_level_min', sa.String(20), nullable=True),
        sa.Column('reading_level_max', sa.String(20), nullable=True),
        sa.Column('format_preferences', postgresql.JSONB(), server_default='[]'),
        sa.Column('delivery_method', sa.String(50), nullable=True),
        sa.Column('delivery_address', sa.String(500), nullable=True),
        sa.Column('pickup_location', sa.String(200), nullable=True),
        sa.Column('outreach_visit_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('return_notes', sa.Text(), nullable=True),
        sa.Column('processed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['processed_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_bulk_checkouts_id', 'bulk_checkouts', ['id'])
    op.create_index('ix_bulk_checkouts_partner_status', 'bulk_checkouts', ['partner_id', 'status'])
    op.create_index('ix_bulk_checkouts_due_date', 'bulk_checkouts', ['due_date'])

    # Create outreach_deposits table
    op.create_table(
        'outreach_deposits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('deposit_type', sa.String(50), nullable=False, server_default='classroom_checkout'),
        sa.Column('status', sa.String(50), nullable=False, server_default='held'),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('amount_applied', sa.Float(), default=0.0),
        sa.Column('amount_refunded', sa.Float(), default=0.0),
        sa.Column('payment_method', sa.String(50), nullable=True),
        sa.Column('payment_reference', sa.String(100), nullable=True),
        sa.Column('receipt_number', sa.String(100), nullable=True),
        sa.Column('institutional_card_id', sa.Integer(), nullable=True),
        sa.Column('bulk_checkout_id', sa.Integer(), nullable=True),
        sa.Column('collected_date', sa.Date(), nullable=False),
        sa.Column('refund_date', sa.Date(), nullable=True),
        sa.Column('expiry_date', sa.Date(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('refund_reason', sa.String(500), nullable=True),
        sa.Column('collected_by_id', sa.Integer(), nullable=True),
        sa.Column('refunded_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['institutional_card_id'], ['institutional_cards.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['bulk_checkout_id'], ['bulk_checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['collected_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['refunded_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_outreach_deposits_id', 'outreach_deposits', ['id'])
    op.create_index('ix_outreach_deposits_partner_status', 'outreach_deposits', ['partner_id', 'status'])

    # Add FK from institutional_cards to deposits (circular reference)
    op.create_foreign_key(
        'fk_institutional_cards_current_deposit',
        'institutional_cards', 'outreach_deposits',
        ['current_deposit_id'], ['id'],
        ondelete='SET NULL'
    )

    # Create deposit_applications table
    op.create_table(
        'deposit_applications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('deposit_id', sa.Integer(), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('reason', sa.String(500), nullable=False),
        sa.Column('fine_id', sa.Integer(), nullable=True),
        sa.Column('bulk_checkout_id', sa.Integer(), nullable=True),
        sa.Column('applied_by_id', sa.Integer(), nullable=True),
        sa.Column('applied_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['deposit_id'], ['outreach_deposits.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['bulk_checkout_id'], ['bulk_checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['applied_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_deposit_applications_id', 'deposit_applications', ['id'])

    # Create outreach_visits table
    op.create_table(
        'outreach_visits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('visit_type', sa.String(50), nullable=False, server_default='classroom_visit'),
        sa.Column('status', sa.String(50), nullable=False, server_default='scheduled'),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('scheduled_start_time', sa.String(10), nullable=True),
        sa.Column('scheduled_end_time', sa.String(10), nullable=True),
        sa.Column('actual_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('location_name', sa.String(200), nullable=True),
        sa.Column('location_room', sa.String(100), nullable=True),
        sa.Column('location_address', sa.String(500), nullable=True),
        sa.Column('expected_attendees', sa.Integer(), nullable=True),
        sa.Column('actual_attendees', sa.Integer(), nullable=True),
        sa.Column('age_group', sa.String(50), nullable=True),
        sa.Column('grade_levels', postgresql.JSONB(), server_default='[]'),
        sa.Column('lead_staff_id', sa.Integer(), nullable=True),
        sa.Column('additional_staff_ids', postgresql.JSONB(), server_default='[]'),
        sa.Column('materials_needed', postgresql.JSONB(), server_default='[]'),
        sa.Column('items_to_deliver', sa.Integer(), default=0),
        sa.Column('items_delivered', sa.Integer(), default=0),
        sa.Column('items_to_pickup', sa.Integer(), default=0),
        sa.Column('items_picked_up', sa.Integer(), default=0),
        sa.Column('outcome_notes', sa.Text(), nullable=True),
        sa.Column('new_cards_issued', sa.Integer(), default=0),
        sa.Column('books_checked_out', sa.Integer(), default=0),
        sa.Column('follow_up_needed', sa.Boolean(), default=False),
        sa.Column('follow_up_notes', sa.Text(), nullable=True),
        sa.Column('next_visit_date', sa.Date(), nullable=True),
        sa.Column('partner_feedback', sa.Text(), nullable=True),
        sa.Column('partner_rating', sa.Integer(), nullable=True),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('cancellation_reason', sa.String(500), nullable=True),
        sa.Column('cancelled_by_id', sa.Integer(), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_recurring', sa.Boolean(), default=False),
        sa.Column('recurrence_pattern', sa.String(50), nullable=True),
        sa.Column('parent_visit_id', sa.Integer(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['lead_staff_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['parent_visit_id'], ['outreach_visits.id'], ondelete='SET NULL')
    )
    op.create_index('ix_outreach_visits_id', 'outreach_visits', ['id'])
    op.create_index('ix_outreach_visits_partner_date', 'outreach_visits', ['partner_id', 'scheduled_date'])
    op.create_index('ix_outreach_visits_status_date', 'outreach_visits', ['status', 'scheduled_date'])
    op.create_index('ix_outreach_visits_staff_date', 'outreach_visits', ['lead_staff_id', 'scheduled_date'])

    # Add FK from bulk_checkouts to outreach_visits
    op.create_foreign_key(
        'fk_bulk_checkouts_outreach_visit',
        'bulk_checkouts', 'outreach_visits',
        ['outreach_visit_id'], ['id'],
        ondelete='SET NULL'
    )

    # Create institutional_checkouts table
    op.create_table(
        'institutional_checkouts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('card_id', sa.Integer(), nullable=False),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('barcode', sa.String(50), nullable=True),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('checked_out_by_name', sa.String(200), nullable=True),
        sa.Column('checked_out_by_id', sa.Integer(), nullable=True),
        sa.Column('checked_out_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(50), default='active'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['card_id'], ['institutional_cards.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checked_out_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_institutional_checkouts_id', 'institutional_checkouts', ['id'])
    op.create_index('ix_institutional_checkouts_card_status', 'institutional_checkouts', ['card_id', 'status'])

    # Create bulk_checkout_items table
    op.create_table(
        'bulk_checkout_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('bulk_checkout_id', sa.Integer(), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('barcode', sa.String(50), nullable=False),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('call_number', sa.String(100), nullable=True),
        sa.Column('status', sa.String(50), default='checked_out'),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('condition_out', sa.String(50), nullable=True),
        sa.Column('condition_in', sa.String(50), nullable=True),
        sa.Column('damage_notes', sa.Text(), nullable=True),
        sa.Column('replacement_cost', sa.Float(), nullable=True),
        sa.Column('fine_amount', sa.Float(), default=0.0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['bulk_checkout_id'], ['bulk_checkouts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL')
    )
    op.create_index('ix_bulk_checkout_items_id', 'bulk_checkout_items', ['id'])
    op.create_index('ix_bulk_checkout_items_bulk_status', 'bulk_checkout_items', ['bulk_checkout_id', 'status'])
    op.create_index('ix_bulk_checkout_items_barcode', 'bulk_checkout_items', ['barcode'])

    # Create outreach_statistics table
    op.create_table(
        'outreach_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('total_partners', sa.Integer(), default=0),
        sa.Column('active_partners', sa.Integer(), default=0),
        sa.Column('new_partners', sa.Integer(), default=0),
        sa.Column('partners_by_type', postgresql.JSONB(), server_default='{}'),
        sa.Column('total_visits', sa.Integer(), default=0),
        sa.Column('visits_completed', sa.Integer(), default=0),
        sa.Column('visits_cancelled', sa.Integer(), default=0),
        sa.Column('total_attendees', sa.Integer(), default=0),
        sa.Column('visits_by_type', postgresql.JSONB(), server_default='{}'),
        sa.Column('bulk_checkouts_created', sa.Integer(), default=0),
        sa.Column('bulk_checkouts_returned', sa.Integer(), default=0),
        sa.Column('bulk_items_checked_out', sa.Integer(), default=0),
        sa.Column('bulk_items_returned', sa.Integer(), default=0),
        sa.Column('bulk_items_lost', sa.Integer(), default=0),
        sa.Column('institutional_cards_active', sa.Integer(), default=0),
        sa.Column('institutional_cards_issued', sa.Integer(), default=0),
        sa.Column('institutional_checkouts', sa.Integer(), default=0),
        sa.Column('deposits_collected', sa.Float(), default=0.0),
        sa.Column('deposits_refunded', sa.Float(), default=0.0),
        sa.Column('deposits_applied_to_fines', sa.Float(), default=0.0),
        sa.Column('new_cards_from_outreach', sa.Integer(), default=0),
        sa.Column('reading_program_signups', sa.Integer(), default=0),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('generated_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('period_start', 'period_end', 'branch_id', name='uq_outreach_stats_period_branch')
    )
    op.create_index('ix_outreach_statistics_id', 'outreach_statistics', ['id'])
    op.create_index('ix_outreach_statistics_period', 'outreach_statistics', ['period_start', 'period_end'])

    # Create outreach_notification_templates table
    op.create_table(
        'outreach_notification_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('notification_type', sa.String(50), nullable=False),
        sa.Column('channel', sa.String(20), nullable=False),
        sa.Column('subject', sa.String(500), nullable=True),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('html_body', sa.Text(), nullable=True),
        sa.Column('available_variables', postgresql.JSONB(), server_default='[]'),
        sa.Column('days_before_event', sa.Integer(), nullable=True),
        sa.Column('send_time', sa.String(10), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('is_default', sa.Boolean(), default=False),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_outreach_notification_templates_id', 'outreach_notification_templates', ['id'])
    op.create_index('ix_notification_templates_type_channel', 'outreach_notification_templates', ['notification_type', 'channel'])

    # Create outreach_notification_logs table
    op.create_table(
        'outreach_notification_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('template_id', sa.Integer(), nullable=True),
        sa.Column('notification_type', sa.String(50), nullable=False),
        sa.Column('channel', sa.String(20), nullable=False),
        sa.Column('recipient_type', sa.String(50), nullable=True),
        sa.Column('recipient_id', sa.Integer(), nullable=True),
        sa.Column('recipient_email', sa.String(255), nullable=True),
        sa.Column('recipient_phone', sa.String(30), nullable=True),
        sa.Column('recipient_name', sa.String(200), nullable=True),
        sa.Column('partner_id', sa.Integer(), nullable=True),
        sa.Column('visit_id', sa.Integer(), nullable=True),
        sa.Column('bulk_checkout_id', sa.Integer(), nullable=True),
        sa.Column('deposit_id', sa.Integer(), nullable=True),
        sa.Column('institutional_card_id', sa.Integer(), nullable=True),
        sa.Column('subject', sa.String(500), nullable=True),
        sa.Column('body', sa.Text(), nullable=True),
        sa.Column('status', sa.String(50), default='pending'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('external_message_id', sa.String(255), nullable=True),
        sa.Column('triggered_by', sa.String(50), nullable=True),
        sa.Column('triggered_by_user_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['template_id'], ['outreach_notification_templates.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['visit_id'], ['outreach_visits.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['bulk_checkout_id'], ['bulk_checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['deposit_id'], ['outreach_deposits.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['institutional_card_id'], ['institutional_cards.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['triggered_by_user_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_outreach_notification_logs_id', 'outreach_notification_logs', ['id'])
    op.create_index('ix_notification_logs_partner', 'outreach_notification_logs', ['partner_id'])
    op.create_index('ix_notification_logs_type_status', 'outreach_notification_logs', ['notification_type', 'status'])
    op.create_index('ix_notification_logs_created', 'outreach_notification_logs', ['created_at'])


def downgrade() -> None:
    # Drop notification tables first (they reference other outreach tables)
    op.drop_table('outreach_notification_logs')
    op.drop_table('outreach_notification_templates')

    # Drop tables in reverse order (respecting FK dependencies)
    op.drop_table('outreach_statistics')
    op.drop_table('bulk_checkout_items')
    op.drop_table('institutional_checkouts')

    # Drop FK constraints before dropping tables
    op.drop_constraint('fk_bulk_checkouts_outreach_visit', 'bulk_checkouts', type_='foreignkey')
    op.drop_table('outreach_visits')

    op.drop_table('deposit_applications')

    op.drop_constraint('fk_institutional_cards_current_deposit', 'institutional_cards', type_='foreignkey')
    op.drop_table('outreach_deposits')

    op.drop_table('bulk_checkouts')
    op.drop_table('institutional_cards')
    op.drop_table('outreach_partner_contacts')
    op.drop_table('outreach_partners')

    # Drop enums
    op.execute("DROP TYPE IF EXISTS bulkcheckoutstatus")
    op.execute("DROP TYPE IF EXISTS institutionalcardstatus")
    op.execute("DROP TYPE IF EXISTS visittype")
    op.execute("DROP TYPE IF EXISTS visitstatus")
    op.execute("DROP TYPE IF EXISTS deposittype")
    op.execute("DROP TYPE IF EXISTS depositstatus")
    op.execute("DROP TYPE IF EXISTS schoollevel")
    op.execute("DROP TYPE IF EXISTS partnerstatus")
    op.execute("DROP TYPE IF EXISTS partnertype")
