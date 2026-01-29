"""Add lost and damaged item workflow tables.

Revision ID: add_lost_damaged_workflows
Revises: add_library_agents
Create Date: 2026-01-29

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_lost_damaged_workflows'
down_revision = 'add_library_agents'
branch_labels = None
depends_on = None


def upgrade():
    # Create lost_item_records table
    op.create_table(
        'lost_item_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='reported'),
        sa.Column('lost_type', sa.String(length=50), nullable=False),
        sa.Column('item_price', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('processing_fee', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('replacement_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('fine_id', sa.Integer(), nullable=True),
        sa.Column('credit_amount', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('credit_fine_id', sa.Integer(), nullable=True),
        sa.Column('days_overdue_at_loss', sa.Integer(), nullable=True),
        sa.Column('report_notes', sa.Text(), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('reported_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('charged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('found_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('written_off_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reported_by_id', sa.Integer(), nullable=True),
        sa.Column('confirmed_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('last_known_location', sa.String(length=100), nullable=True),
        sa.Column('search_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['credit_fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['confirmed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_lost_item_records_id', 'lost_item_records', ['id'], unique=False)
    op.create_index('ix_lost_item_records_item_copy_id', 'lost_item_records', ['item_copy_id'], unique=False)
    op.create_index('ix_lost_item_records_checkout_id', 'lost_item_records', ['checkout_id'], unique=False)
    op.create_index('ix_lost_item_records_catalog_item_id', 'lost_item_records', ['catalog_item_id'], unique=False)
    op.create_index('ix_lost_item_records_patron_id', 'lost_item_records', ['patron_id'], unique=False)
    op.create_index('ix_lost_item_records_status', 'lost_item_records', ['status'], unique=False)
    op.create_index('ix_lost_item_records_lost_type', 'lost_item_records', ['lost_type'], unique=False)
    op.create_index('ix_lost_item_records_fine_id', 'lost_item_records', ['fine_id'], unique=False)
    op.create_index('ix_lost_item_records_status_type', 'lost_item_records', ['status', 'lost_type'], unique=False)
    op.create_index('ix_lost_item_records_patron_status', 'lost_item_records', ['patron_id', 'status'], unique=False)
    op.create_index('ix_lost_item_records_reported_at', 'lost_item_records', ['reported_at'], unique=False)

    # Create damaged_item_records table
    op.create_table(
        'damaged_item_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='reported'),
        sa.Column('severity', sa.String(length=50), nullable=False),
        sa.Column('damage_types', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('damage_description', sa.Text(), nullable=False),
        sa.Column('photo_urls', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('assessment_notes', sa.Text(), nullable=True),
        sa.Column('is_patron_responsible', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('patron_responsibility_reason', sa.Text(), nullable=True),
        sa.Column('estimated_repair_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('actual_repair_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('replacement_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('charge_amount', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('fine_id', sa.Integer(), nullable=True),
        sa.Column('repair_priority', sa.Integer(), nullable=True, server_default='3'),
        sa.Column('repair_notes', sa.Text(), nullable=True),
        sa.Column('sent_to_mending_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('repair_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('withdrawal_reason', sa.Text(), nullable=True),
        sa.Column('withdrawn_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reported_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('assessed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reported_by_id', sa.Integer(), nullable=True),
        sa.Column('assessed_by_id', sa.Integer(), nullable=True),
        sa.Column('repaired_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assessed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['repaired_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_damaged_item_records_id', 'damaged_item_records', ['id'], unique=False)
    op.create_index('ix_damaged_item_records_item_copy_id', 'damaged_item_records', ['item_copy_id'], unique=False)
    op.create_index('ix_damaged_item_records_checkout_id', 'damaged_item_records', ['checkout_id'], unique=False)
    op.create_index('ix_damaged_item_records_catalog_item_id', 'damaged_item_records', ['catalog_item_id'], unique=False)
    op.create_index('ix_damaged_item_records_patron_id', 'damaged_item_records', ['patron_id'], unique=False)
    op.create_index('ix_damaged_item_records_status', 'damaged_item_records', ['status'], unique=False)
    op.create_index('ix_damaged_item_records_fine_id', 'damaged_item_records', ['fine_id'], unique=False)
    op.create_index('ix_damaged_item_records_status_severity', 'damaged_item_records', ['status', 'severity'], unique=False)
    op.create_index('ix_damaged_item_records_patron_status', 'damaged_item_records', ['patron_id', 'status'], unique=False)
    op.create_index('ix_damaged_item_records_reported_at', 'damaged_item_records', ['reported_at'], unique=False)

    # Create claims_returned_disputes table
    op.create_table(
        'claims_returned_disputes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('lost_item_record_id', sa.Integer(), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='pending'),
        sa.Column('patron_statement', sa.Text(), nullable=False),
        sa.Column('claimed_return_date', sa.Date(), nullable=True),
        sa.Column('claimed_return_location', sa.String(length=100), nullable=True),
        sa.Column('investigation_notes', sa.Text(), nullable=True),
        sa.Column('search_locations', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('witnesses_contacted', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('resolution', sa.Text(), nullable=True),
        sa.Column('resolution_reason', sa.Text(), nullable=True),
        sa.Column('credit_amount', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('credit_fine_id', sa.Integer(), nullable=True),
        sa.Column('patron_previous_claims_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('patron_checkout_history_reviewed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('filed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('filed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['lost_item_record_id'], ['lost_item_records.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['credit_fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['filed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_claims_returned_disputes_id', 'claims_returned_disputes', ['id'], unique=False)
    op.create_index('ix_claims_returned_disputes_lost_item_record_id', 'claims_returned_disputes', ['lost_item_record_id'], unique=False)
    op.create_index('ix_claims_returned_disputes_item_copy_id', 'claims_returned_disputes', ['item_copy_id'], unique=False)
    op.create_index('ix_claims_returned_disputes_checkout_id', 'claims_returned_disputes', ['checkout_id'], unique=False)
    op.create_index('ix_claims_returned_disputes_patron_id', 'claims_returned_disputes', ['patron_id'], unique=False)
    op.create_index('ix_claims_returned_disputes_status', 'claims_returned_disputes', ['status'], unique=False)
    op.create_index('ix_claims_disputes_patron_status', 'claims_returned_disputes', ['patron_id', 'status'], unique=False)
    op.create_index('ix_claims_disputes_filed_at', 'claims_returned_disputes', ['filed_at'], unique=False)

    # Create mending_queue table
    op.create_table(
        'mending_queue',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('damaged_item_record_id', sa.Integer(), nullable=False),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('priority', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('queue_position', sa.Integer(), nullable=True),
        sa.Column('repair_type', sa.String(length=100), nullable=True),
        sa.Column('repair_instructions', sa.Text(), nullable=True),
        sa.Column('materials_needed', sa.Text(), nullable=True),
        sa.Column('estimated_time_hours', sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column('is_in_progress', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('added_by_id', sa.Integer(), nullable=True),
        sa.Column('assigned_to_id', sa.Integer(), nullable=True),
        sa.Column('completed_by_id', sa.Integer(), nullable=True),
        sa.Column('estimated_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('actual_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('completion_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['damaged_item_record_id'], ['damaged_item_records.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_to_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['completed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_mending_queue_id', 'mending_queue', ['id'], unique=False)
    op.create_index('ix_mending_queue_damaged_item_record_id', 'mending_queue', ['damaged_item_record_id'], unique=False)
    op.create_index('ix_mending_queue_item_copy_id', 'mending_queue', ['item_copy_id'], unique=False)
    op.create_index('ix_mending_queue_priority_position', 'mending_queue', ['priority', 'queue_position'], unique=False)
    op.create_index('ix_mending_queue_in_progress', 'mending_queue', ['is_in_progress'], unique=False)

    # Create lost_damaged_settings table
    op.create_table(
        'lost_damaged_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_location', sa.String(length=100), nullable=True),
        sa.Column('lost_item_processing_fee', sa.Numeric(precision=10, scale=2), nullable=False, server_default='5.00'),
        sa.Column('default_replacement_cost', sa.Numeric(precision=10, scale=2), nullable=False, server_default='25.00'),
        sa.Column('overdue_to_lost_days', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('auto_convert_overdue_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('found_item_full_credit', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('found_item_credit_percentage', sa.Numeric(precision=5, scale=2), nullable=True, server_default='100.00'),
        sa.Column('found_item_grace_period_days', sa.Integer(), nullable=True, server_default='365'),
        sa.Column('minor_damage_charge_percentage', sa.Numeric(precision=5, scale=2), nullable=True, server_default='0.00'),
        sa.Column('moderate_damage_charge_percentage', sa.Numeric(precision=5, scale=2), nullable=True, server_default='25.00'),
        sa.Column('severe_damage_charge_percentage', sa.Numeric(precision=5, scale=2), nullable=True, server_default='50.00'),
        sa.Column('total_loss_charge_percentage', sa.Numeric(precision=5, scale=2), nullable=True, server_default='100.00'),
        sa.Column('claims_returned_review_days', sa.Integer(), nullable=True, server_default='30'),
        sa.Column('max_claims_per_patron_year', sa.Integer(), nullable=True, server_default='3'),
        sa.Column('notify_patron_on_lost', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notify_patron_on_damaged_charge', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notify_patron_on_found', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notify_staff_on_claims', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_lost_damaged_settings_id', 'lost_damaged_settings', ['id'], unique=False)
    op.create_index('ix_lost_damaged_settings_branch_location', 'lost_damaged_settings', ['branch_location'], unique=False)


def downgrade():
    # Drop lost_damaged_settings table
    op.drop_index('ix_lost_damaged_settings_branch_location', table_name='lost_damaged_settings')
    op.drop_index('ix_lost_damaged_settings_id', table_name='lost_damaged_settings')
    op.drop_table('lost_damaged_settings')

    # Drop mending_queue table
    op.drop_index('ix_mending_queue_in_progress', table_name='mending_queue')
    op.drop_index('ix_mending_queue_priority_position', table_name='mending_queue')
    op.drop_index('ix_mending_queue_item_copy_id', table_name='mending_queue')
    op.drop_index('ix_mending_queue_damaged_item_record_id', table_name='mending_queue')
    op.drop_index('ix_mending_queue_id', table_name='mending_queue')
    op.drop_table('mending_queue')

    # Drop claims_returned_disputes table
    op.drop_index('ix_claims_disputes_filed_at', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_disputes_patron_status', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_status', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_patron_id', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_checkout_id', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_item_copy_id', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_lost_item_record_id', table_name='claims_returned_disputes')
    op.drop_index('ix_claims_returned_disputes_id', table_name='claims_returned_disputes')
    op.drop_table('claims_returned_disputes')

    # Drop damaged_item_records table
    op.drop_index('ix_damaged_item_records_reported_at', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_patron_status', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_status_severity', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_fine_id', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_status', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_patron_id', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_catalog_item_id', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_checkout_id', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_item_copy_id', table_name='damaged_item_records')
    op.drop_index('ix_damaged_item_records_id', table_name='damaged_item_records')
    op.drop_table('damaged_item_records')

    # Drop lost_item_records table
    op.drop_index('ix_lost_item_records_reported_at', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_patron_status', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_status_type', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_fine_id', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_lost_type', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_status', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_patron_id', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_catalog_item_id', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_checkout_id', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_item_copy_id', table_name='lost_item_records')
    op.drop_index('ix_lost_item_records_id', table_name='lost_item_records')
    op.drop_table('lost_item_records')
