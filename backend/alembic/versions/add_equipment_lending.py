"""
add_equipment_lending

Revision ID: add_equipment_lending
Revises: add_event_reviews
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_equipment_lending'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ========================================================================
    # Equipment table
    # ========================================================================
    op.create_table(
        'equipment',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('equipment_type', sa.String(50), nullable=False),
        sa.Column('serial_number', sa.String(100), nullable=True),
        sa.Column('barcode', sa.String(50), nullable=False),
        sa.Column('asset_tag', sa.String(50), nullable=True),
        sa.Column('manufacturer', sa.String(100), nullable=True),
        sa.Column('model', sa.String(100), nullable=True),
        sa.Column('model_year', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='available'),
        sa.Column('condition', sa.String(50), nullable=False, server_default='good'),
        sa.Column('requires_agreement', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('max_checkout_days', sa.Integer(), nullable=False, server_default='7'),
        sa.Column('fine_per_day', sa.Numeric(10, 2), nullable=False, server_default='5.00'),
        sa.Column('max_renewals', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('replacement_cost', sa.Numeric(10, 2), nullable=True),
        sa.Column('purchase_price', sa.Numeric(10, 2), nullable=True),
        sa.Column('purchase_date', sa.Date(), nullable=True),
        sa.Column('warranty_expires', sa.Date(), nullable=True),
        sa.Column('maintenance_schedule_days', sa.Integer(), nullable=True, server_default='90'),
        sa.Column('last_maintenance_date', sa.Date(), nullable=True),
        sa.Column('next_maintenance_date', sa.Date(), nullable=True),
        sa.Column('location', sa.String(100), nullable=True),
        sa.Column('home_location', sa.String(100), nullable=True),
        sa.Column('included_accessories', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_high_demand', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('retired_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('serial_number', name='uq_equipment_serial_number'),
        sa.UniqueConstraint('barcode', name='uq_equipment_barcode')
    )

    # Equipment indexes
    op.create_index('ix_equipment_id', 'equipment', ['id'])
    op.create_index('ix_equipment_name', 'equipment', ['name'])
    op.create_index('ix_equipment_barcode', 'equipment', ['barcode'])
    op.create_index('ix_equipment_serial_number', 'equipment', ['serial_number'])
    op.create_index('ix_equipment_asset_tag', 'equipment', ['asset_tag'])
    op.create_index('ix_equipment_equipment_type', 'equipment', ['equipment_type'])
    op.create_index('ix_equipment_status', 'equipment', ['status'])
    op.create_index('ix_equipment_location', 'equipment', ['location'])

    # ========================================================================
    # Equipment Agreements table
    # ========================================================================
    op.create_table(
        'equipment_agreements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('agreement_version', sa.String(20), nullable=False, server_default='1.0'),
        sa.Column('status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('agreement_text', sa.Text(), nullable=False),
        sa.Column('signature', sa.String(255), nullable=True),
        sa.Column('signed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('valid_from', sa.DateTime(timezone=True), nullable=True),
        sa.Column('valid_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('equipment_types_covered', sa.String(500), nullable=True),
        sa.Column('processed_by_id', sa.Integer(), nullable=True),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('revoked_by_id', sa.Integer(), nullable=True),
        sa.Column('revocation_reason', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['processed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['revoked_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_agreements_id', 'equipment_agreements', ['id'])
    op.create_index('ix_equipment_agreements_user_id', 'equipment_agreements', ['user_id'])
    op.create_index('ix_equipment_agreements_status', 'equipment_agreements', ['status'])
    op.create_index('ix_equipment_agreements_user_status', 'equipment_agreements', ['user_id', 'status'])

    # ========================================================================
    # Equipment Checkouts table
    # ========================================================================
    op.create_table(
        'equipment_checkouts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('equipment_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('checked_out_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('renewal_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_renewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('condition_at_checkout', sa.String(50), nullable=True),
        sa.Column('condition_at_return', sa.String(50), nullable=True),
        sa.Column('checkout_notes', sa.Text(), nullable=True),
        sa.Column('return_notes', sa.Text(), nullable=True),
        sa.Column('checked_out_by_id', sa.Integer(), nullable=True),
        sa.Column('returned_to_id', sa.Integer(), nullable=True),
        sa.Column('agreement_id', sa.Integer(), nullable=True),
        sa.Column('fine_amount', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('fine_paid', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['equipment_id'], ['equipment.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checked_out_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['returned_to_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['agreement_id'], ['equipment_agreements.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_checkouts_id', 'equipment_checkouts', ['id'])
    op.create_index('ix_equipment_checkouts_equipment_id', 'equipment_checkouts', ['equipment_id'])
    op.create_index('ix_equipment_checkouts_user_id', 'equipment_checkouts', ['user_id'])
    op.create_index('ix_equipment_checkouts_status', 'equipment_checkouts', ['status'])
    op.create_index('ix_equipment_checkouts_due_date', 'equipment_checkouts', ['due_date'])
    op.create_index('ix_equipment_checkouts_user_status', 'equipment_checkouts', ['user_id', 'status'])
    op.create_index('ix_equipment_checkouts_due_status', 'equipment_checkouts', ['due_date', 'status'])

    # Partial unique index for active checkouts
    op.execute("""
        CREATE UNIQUE INDEX ix_active_equipment_checkout
        ON equipment_checkouts (equipment_id)
        WHERE status = 'active'
    """)

    # ========================================================================
    # Equipment Maintenance table
    # ========================================================================
    op.create_table(
        'equipment_maintenance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('equipment_id', sa.Integer(), nullable=False),
        sa.Column('maintenance_type', sa.String(50), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='scheduled'),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('issues_found', sa.Text(), nullable=True),
        sa.Column('work_performed', sa.Text(), nullable=True),
        sa.Column('scheduled_date', sa.Date(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('condition_before', sa.String(50), nullable=True),
        sa.Column('condition_after', sa.String(50), nullable=True),
        sa.Column('parts_cost', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('labor_cost', sa.Numeric(10, 2), nullable=False, server_default='0.00'),
        sa.Column('external_vendor', sa.String(255), nullable=True),
        sa.Column('vendor_invoice', sa.String(100), nullable=True),
        sa.Column('performed_by_id', sa.Integer(), nullable=True),
        sa.Column('requires_followup', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('followup_notes', sa.Text(), nullable=True),
        sa.Column('followup_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['equipment_id'], ['equipment.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['performed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_maintenance_id', 'equipment_maintenance', ['id'])
    op.create_index('ix_equipment_maintenance_equipment_id', 'equipment_maintenance', ['equipment_id'])
    op.create_index('ix_equipment_maintenance_status', 'equipment_maintenance', ['status'])
    op.create_index('ix_equipment_maintenance_scheduled_date', 'equipment_maintenance', ['scheduled_date'])
    op.create_index('ix_equipment_maintenance_equipment_status', 'equipment_maintenance', ['equipment_id', 'status'])

    # ========================================================================
    # Equipment Reservations table
    # ========================================================================
    op.create_table(
        'equipment_reservations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('equipment_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('pickup_deadline', sa.DateTime(timezone=True), nullable=True),
        sa.Column('purpose', sa.Text(), nullable=True),
        sa.Column('confirmed_by_id', sa.Integer(), nullable=True),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_by_id', sa.Integer(), nullable=True),
        sa.Column('cancellation_reason', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['equipment_id'], ['equipment.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['confirmed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_reservations_id', 'equipment_reservations', ['id'])
    op.create_index('ix_equipment_reservations_equipment_id', 'equipment_reservations', ['equipment_id'])
    op.create_index('ix_equipment_reservations_user_id', 'equipment_reservations', ['user_id'])
    op.create_index('ix_equipment_reservations_status', 'equipment_reservations', ['status'])
    op.create_index('ix_equipment_reservations_start_date', 'equipment_reservations', ['start_date'])
    op.create_index('ix_equipment_reservations_user_status', 'equipment_reservations', ['user_id', 'status'])
    op.create_index('ix_equipment_reservations_equipment_dates', 'equipment_reservations', ['equipment_id', 'start_date', 'end_date'])

    # Partial unique index for active reservations per user per equipment
    op.execute("""
        CREATE UNIQUE INDEX ix_active_equipment_reservation
        ON equipment_reservations (equipment_id, user_id)
        WHERE status IN ('pending', 'confirmed', 'ready_for_pickup')
    """)

    # ========================================================================
    # Equipment Condition Logs table
    # ========================================================================
    op.create_table(
        'equipment_condition_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('equipment_id', sa.Integer(), nullable=False),
        sa.Column('previous_condition', sa.String(50), nullable=False),
        sa.Column('new_condition', sa.String(50), nullable=False),
        sa.Column('change_reason', sa.String(100), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('maintenance_id', sa.Integer(), nullable=True),
        sa.Column('photo_url', sa.Text(), nullable=True),
        sa.Column('recorded_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['equipment_id'], ['equipment.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['checkout_id'], ['equipment_checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['maintenance_id'], ['equipment_maintenance.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['recorded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_condition_logs_id', 'equipment_condition_logs', ['id'])
    op.create_index('ix_equipment_condition_logs_equipment_id', 'equipment_condition_logs', ['equipment_id'])

    # ========================================================================
    # Equipment Alerts table
    # ========================================================================
    op.create_table(
        'equipment_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(50), nullable=False),
        sa.Column('priority', sa.String(20), nullable=False, server_default='medium'),
        sa.Column('status', sa.String(20), nullable=False, server_default='active'),
        sa.Column('equipment_id', sa.Integer(), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('reservation_id', sa.Integer(), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('days_overdue', sa.Integer(), nullable=True),
        sa.Column('escalation_level', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_escalated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('acknowledged_by_id', sa.Integer(), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['equipment_id'], ['equipment.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['checkout_id'], ['equipment_checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reservation_id'], ['equipment_reservations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['acknowledged_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_equipment_alerts_id', 'equipment_alerts', ['id'])
    op.create_index('ix_equipment_alerts_equipment_id', 'equipment_alerts', ['equipment_id'])
    op.create_index('ix_equipment_alerts_user_id', 'equipment_alerts', ['user_id'])
    op.create_index('ix_equipment_alerts_alert_type', 'equipment_alerts', ['alert_type'])
    op.create_index('ix_equipment_alerts_status', 'equipment_alerts', ['status'])
    op.create_index('ix_equipment_alerts_status_priority', 'equipment_alerts', ['status', 'priority'])


def downgrade() -> None:
    # Drop alerts table
    op.drop_index('ix_equipment_alerts_status_priority', 'equipment_alerts')
    op.drop_index('ix_equipment_alerts_status', 'equipment_alerts')
    op.drop_index('ix_equipment_alerts_alert_type', 'equipment_alerts')
    op.drop_index('ix_equipment_alerts_user_id', 'equipment_alerts')
    op.drop_index('ix_equipment_alerts_equipment_id', 'equipment_alerts')
    op.drop_index('ix_equipment_alerts_id', 'equipment_alerts')
    op.drop_table('equipment_alerts')

    # Drop condition logs table
    op.drop_index('ix_equipment_condition_logs_equipment_id', 'equipment_condition_logs')
    op.drop_index('ix_equipment_condition_logs_id', 'equipment_condition_logs')
    op.drop_table('equipment_condition_logs')

    # Drop reservations table
    op.execute('DROP INDEX IF EXISTS ix_active_equipment_reservation')
    op.drop_index('ix_equipment_reservations_equipment_dates', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_user_status', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_start_date', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_status', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_user_id', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_equipment_id', 'equipment_reservations')
    op.drop_index('ix_equipment_reservations_id', 'equipment_reservations')
    op.drop_table('equipment_reservations')

    # Drop maintenance table
    op.drop_index('ix_equipment_maintenance_equipment_status', 'equipment_maintenance')
    op.drop_index('ix_equipment_maintenance_scheduled_date', 'equipment_maintenance')
    op.drop_index('ix_equipment_maintenance_status', 'equipment_maintenance')
    op.drop_index('ix_equipment_maintenance_equipment_id', 'equipment_maintenance')
    op.drop_index('ix_equipment_maintenance_id', 'equipment_maintenance')
    op.drop_table('equipment_maintenance')

    # Drop checkouts table
    op.execute('DROP INDEX IF EXISTS ix_active_equipment_checkout')
    op.drop_index('ix_equipment_checkouts_due_status', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_user_status', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_due_date', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_status', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_user_id', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_equipment_id', 'equipment_checkouts')
    op.drop_index('ix_equipment_checkouts_id', 'equipment_checkouts')
    op.drop_table('equipment_checkouts')

    # Drop agreements table
    op.drop_index('ix_equipment_agreements_user_status', 'equipment_agreements')
    op.drop_index('ix_equipment_agreements_status', 'equipment_agreements')
    op.drop_index('ix_equipment_agreements_user_id', 'equipment_agreements')
    op.drop_index('ix_equipment_agreements_id', 'equipment_agreements')
    op.drop_table('equipment_agreements')

    # Drop equipment table
    op.drop_index('ix_equipment_location', 'equipment')
    op.drop_index('ix_equipment_status', 'equipment')
    op.drop_index('ix_equipment_equipment_type', 'equipment')
    op.drop_index('ix_equipment_asset_tag', 'equipment')
    op.drop_index('ix_equipment_serial_number', 'equipment')
    op.drop_index('ix_equipment_barcode', 'equipment')
    op.drop_index('ix_equipment_name', 'equipment')
    op.drop_index('ix_equipment_id', 'equipment')
    op.drop_table('equipment')
