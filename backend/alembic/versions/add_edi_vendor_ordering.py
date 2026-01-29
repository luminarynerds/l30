"""Add EDI vendor ordering tables.

Revision ID: add_edi_vendor_ordering
Revises:
Create Date: 2026-01-29

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'add_edi_vendor_ordering'
down_revision = 'add_event_tags'  # Chain after most recent migration
branch_labels = None
depends_on = None


def upgrade():
    # Create vendor_edi_profiles table
    op.create_table(
        'vendor_edi_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('vendor_id', sa.Integer(), nullable=False),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('edi_standard', sa.String(length=20), nullable=False, server_default='edifact'),
        sa.Column('sender_id', sa.String(length=35), nullable=True),
        sa.Column('sender_qualifier', sa.String(length=4), nullable=True, server_default='ZZ'),
        sa.Column('receiver_id', sa.String(length=35), nullable=True),
        sa.Column('receiver_qualifier', sa.String(length=4), nullable=True, server_default='ZZ'),
        sa.Column('transport_protocol', sa.String(length=20), nullable=False, server_default='sftp'),
        sa.Column('transport_host', sa.String(length=255), nullable=True),
        sa.Column('transport_port', sa.Integer(), nullable=True),
        sa.Column('transport_username', sa.String(length=255), nullable=True),
        sa.Column('transport_password', sa.Text(), nullable=True),
        sa.Column('transport_directory_outbound', sa.String(length=500), nullable=True, server_default='/outbound'),
        sa.Column('transport_directory_inbound', sa.String(length=500), nullable=True, server_default='/inbound'),
        sa.Column('ssh_private_key', sa.Text(), nullable=True),
        sa.Column('vendor_settings', sa.Text(), nullable=True),
        sa.Column('supports_orders', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('supports_ordrsp', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('supports_desadv', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('supports_invoic', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('max_retries', sa.Integer(), nullable=True, server_default='3'),
        sa.Column('retry_interval_minutes', sa.Integer(), nullable=True, server_default='60'),
        sa.Column('auto_send_orders', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('auto_process_responses', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_approve_invoices', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('invoice_tolerance_percent', sa.Numeric(5, 2), nullable=True, server_default='5.00'),
        sa.Column('is_test_mode', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_transmission_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_successful_transmission_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('vendor_id')
    )
    op.create_index(op.f('ix_vendor_edi_profiles_id'), 'vendor_edi_profiles', ['id'], unique=False)
    op.create_index(op.f('ix_vendor_edi_profiles_vendor_id'), 'vendor_edi_profiles', ['vendor_id'], unique=True)

    # Create edi_transactions table
    op.create_table(
        'edi_transactions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('vendor_edi_profile_id', sa.Integer(), nullable=True),
        sa.Column('purchase_order_id', sa.Integer(), nullable=True),
        sa.Column('message_type', sa.String(length=20), nullable=False),
        sa.Column('direction', sa.String(length=10), nullable=False),
        sa.Column('interchange_control_number', sa.String(length=14), nullable=True),
        sa.Column('message_reference_number', sa.String(length=14), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('raw_message', sa.Text(), nullable=True),
        sa.Column('parsed_data', sa.Text(), nullable=True),
        sa.Column('filename', sa.String(length=255), nullable=True),
        sa.Column('file_path', sa.String(length=500), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('received_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['vendor_edi_profile_id'], ['vendor_edi_profiles.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['purchase_order_id'], ['purchase_orders.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_edi_transactions_id'), 'edi_transactions', ['id'], unique=False)
    op.create_index(op.f('ix_edi_transactions_vendor_edi_profile_id'), 'edi_transactions', ['vendor_edi_profile_id'], unique=False)
    op.create_index(op.f('ix_edi_transactions_purchase_order_id'), 'edi_transactions', ['purchase_order_id'], unique=False)
    op.create_index(op.f('ix_edi_transactions_message_type'), 'edi_transactions', ['message_type'], unique=False)
    op.create_index(op.f('ix_edi_transactions_status'), 'edi_transactions', ['status'], unique=False)
    op.create_index(op.f('ix_edi_transactions_interchange_control_number'), 'edi_transactions', ['interchange_control_number'], unique=True)

    # Create edi_invoices table
    op.create_table(
        'edi_invoices',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('edi_transaction_id', sa.Integer(), nullable=True),
        sa.Column('purchase_order_id', sa.Integer(), nullable=True),
        sa.Column('vendor_id', sa.Integer(), nullable=True),
        sa.Column('invoice_number', sa.String(length=50), nullable=True),
        sa.Column('invoice_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('subtotal', sa.Numeric(12, 2), nullable=True),
        sa.Column('tax_amount', sa.Numeric(12, 2), nullable=True, server_default='0.00'),
        sa.Column('shipping_amount', sa.Numeric(12, 2), nullable=True, server_default='0.00'),
        sa.Column('discount_amount', sa.Numeric(12, 2), nullable=True, server_default='0.00'),
        sa.Column('total_amount', sa.Numeric(12, 2), nullable=True),
        sa.Column('currency_code', sa.String(length=3), nullable=True, server_default='USD'),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('po_total', sa.Numeric(12, 2), nullable=True),
        sa.Column('variance_amount', sa.Numeric(12, 2), nullable=True),
        sa.Column('variance_reason', sa.Text(), nullable=True),
        sa.Column('matched_line_items', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('total_line_items', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('line_items', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['edi_transaction_id'], ['edi_transactions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['purchase_order_id'], ['purchase_orders.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_edi_invoices_id'), 'edi_invoices', ['id'], unique=False)
    op.create_index(op.f('ix_edi_invoices_edi_transaction_id'), 'edi_invoices', ['edi_transaction_id'], unique=False)
    op.create_index(op.f('ix_edi_invoices_purchase_order_id'), 'edi_invoices', ['purchase_order_id'], unique=False)
    op.create_index(op.f('ix_edi_invoices_vendor_id'), 'edi_invoices', ['vendor_id'], unique=False)
    op.create_index(op.f('ix_edi_invoices_invoice_number'), 'edi_invoices', ['invoice_number'], unique=False)
    op.create_index(op.f('ix_edi_invoices_status'), 'edi_invoices', ['status'], unique=False)
    op.create_index(op.f('ix_edi_invoices_approved_by_id'), 'edi_invoices', ['approved_by_id'], unique=False)

    # Create edi_shipment_notices table
    op.create_table(
        'edi_shipment_notices',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('edi_transaction_id', sa.Integer(), nullable=True),
        sa.Column('purchase_order_id', sa.Integer(), nullable=True),
        sa.Column('vendor_id', sa.Integer(), nullable=True),
        sa.Column('shipment_number', sa.String(length=50), nullable=True),
        sa.Column('ship_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expected_delivery_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('carrier_name', sa.String(length=255), nullable=True),
        sa.Column('carrier_code', sa.String(length=50), nullable=True),
        sa.Column('tracking_number', sa.String(length=100), nullable=True),
        sa.Column('package_count', sa.Integer(), nullable=True, server_default='1'),
        sa.Column('total_weight', sa.Numeric(10, 2), nullable=True),
        sa.Column('weight_unit', sa.String(length=10), nullable=True, server_default='LB'),
        sa.Column('shipped_items', sa.Text(), nullable=True),
        sa.Column('total_items_shipped', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('is_processed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['edi_transaction_id'], ['edi_transactions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['purchase_order_id'], ['purchase_orders.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_edi_shipment_notices_id'), 'edi_shipment_notices', ['id'], unique=False)
    op.create_index(op.f('ix_edi_shipment_notices_edi_transaction_id'), 'edi_shipment_notices', ['edi_transaction_id'], unique=False)
    op.create_index(op.f('ix_edi_shipment_notices_purchase_order_id'), 'edi_shipment_notices', ['purchase_order_id'], unique=False)
    op.create_index(op.f('ix_edi_shipment_notices_vendor_id'), 'edi_shipment_notices', ['vendor_id'], unique=False)
    op.create_index(op.f('ix_edi_shipment_notices_shipment_number'), 'edi_shipment_notices', ['shipment_number'], unique=False)

    # Create edi_order_responses table
    op.create_table(
        'edi_order_responses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('edi_transaction_id', sa.Integer(), nullable=True),
        sa.Column('purchase_order_id', sa.Integer(), nullable=True),
        sa.Column('vendor_id', sa.Integer(), nullable=True),
        sa.Column('vendor_order_number', sa.String(length=50), nullable=True),
        sa.Column('response_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_code', sa.String(length=3), nullable=True),
        sa.Column('response_description', sa.Text(), nullable=True),
        sa.Column('items_accepted', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_rejected', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_backordered', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_substituted', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('expected_ship_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expected_delivery_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('line_items', sa.Text(), nullable=True),
        sa.Column('is_processed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['edi_transaction_id'], ['edi_transactions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['purchase_order_id'], ['purchase_orders.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_edi_order_responses_id'), 'edi_order_responses', ['id'], unique=False)
    op.create_index(op.f('ix_edi_order_responses_edi_transaction_id'), 'edi_order_responses', ['edi_transaction_id'], unique=False)
    op.create_index(op.f('ix_edi_order_responses_purchase_order_id'), 'edi_order_responses', ['purchase_order_id'], unique=False)
    op.create_index(op.f('ix_edi_order_responses_vendor_id'), 'edi_order_responses', ['vendor_id'], unique=False)


def downgrade():
    op.drop_table('edi_order_responses')
    op.drop_table('edi_shipment_notices')
    op.drop_table('edi_invoices')
    op.drop_table('edi_transactions')
    op.drop_table('vendor_edi_profiles')
