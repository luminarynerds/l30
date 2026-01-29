"""
add_makerspace_management

Revision ID: add_makerspace_management
Revises: add_event_reviews
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_makerspace_management'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums
    op.execute("""
        CREATE TYPE resourcetype AS ENUM (
            '3d_printer', 'laser_cutter', 'cnc_router', 'vinyl_cutter',
            'embroidery_machine', 'sewing_machine', 'soldering_station',
            'electronics_workbench', 'woodworking_station', 'recording_studio',
            'video_editing_station', 'vr_station', 'other'
        )
    """)

    op.execute("""
        CREATE TYPE resourcestatus AS ENUM (
            'available', 'in_use', 'maintenance', 'out_of_order', 'reserved', 'retired'
        )
    """)

    op.execute("""
        CREATE TYPE reservationstatus AS ENUM (
            'pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show', 'expired'
        )
    """)

    op.execute("""
        CREATE TYPE jobstatus AS ENUM (
            'submitted', 'pending_review', 'rejected', 'approved', 'queued',
            'in_progress', 'paused', 'failed', 'completed', 'ready_pickup',
            'picked_up', 'cancelled'
        )
    """)

    op.execute("""
        CREATE TYPE jobpriority AS ENUM ('low', 'normal', 'high', 'urgent')
    """)

    op.execute("""
        CREATE TYPE certificationstatus AS ENUM (
            'pending', 'active', 'expired', 'suspended', 'revoked'
        )
    """)

    op.execute("""
        CREATE TYPE incidentseverity AS ENUM ('minor', 'moderate', 'serious', 'critical')
    """)

    op.execute("""
        CREATE TYPE maintenancetype AS ENUM (
            'preventive', 'corrective', 'emergency', 'calibration', 'cleaning', 'upgrade'
        )
    """)

    op.execute("""
        CREATE TYPE maintenancestatus AS ENUM (
            'scheduled', 'in_progress', 'completed', 'cancelled', 'overdue'
        )
    """)

    op.execute("""
        CREATE TYPE consumableunit AS ENUM (
            'grams', 'kilograms', 'meters', 'feet', 'sheets', 'pieces', 'liters', 'milliliters'
        )
    """)

    op.execute("""
        CREATE TYPE makerspacepaystatus AS ENUM (
            'pending', 'paid', 'waived', 'refunded', 'failed'
        )
    """)

    # Create makerspace_certification_types table
    op.create_table(
        'makerspace_certification_types',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('training_duration_hours', sa.Numeric(5, 2), default=1.00, nullable=False),
        sa.Column('requires_safety_quiz', sa.Boolean(), default=True, nullable=False),
        sa.Column('passing_score', sa.Integer(), default=80, nullable=False),
        sa.Column('validity_months', sa.Integer(), default=12, nullable=False),
        sa.Column('renewal_training_hours', sa.Numeric(5, 2), default=0.50, nullable=False),
        sa.Column('certification_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('renewal_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('prerequisites', sa.Text(), nullable=True),
        sa.Column('training_materials_url', sa.String(500), nullable=True),
        sa.Column('safety_video_url', sa.String(500), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_certification_types_id', 'makerspace_certification_types', ['id'])
    op.create_index('ix_makerspace_certification_types_name', 'makerspace_certification_types', ['name'], unique=True)
    op.create_index('ix_makerspace_certification_types_active', 'makerspace_certification_types', ['is_active'])

    # Create makerspace_resources table
    op.create_table(
        'makerspace_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('resource_type', postgresql.ENUM('3d_printer', 'laser_cutter', 'cnc_router', 'vinyl_cutter', 'embroidery_machine', 'sewing_machine', 'soldering_station', 'electronics_workbench', 'woodworking_station', 'recording_studio', 'video_editing_station', 'vr_station', 'other', name='resourcetype', create_type=False), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('asset_tag', sa.String(50), nullable=True),
        sa.Column('serial_number', sa.String(100), nullable=True),
        sa.Column('manufacturer', sa.String(200), nullable=True),
        sa.Column('model', sa.String(200), nullable=True),
        sa.Column('status', postgresql.ENUM('available', 'in_use', 'maintenance', 'out_of_order', 'reserved', 'retired', name='resourcestatus', create_type=False), default='available', nullable=False),
        sa.Column('status_notes', sa.Text(), nullable=True),
        sa.Column('requires_certification', sa.Boolean(), default=True, nullable=False),
        sa.Column('certification_type_id', sa.Integer(), nullable=True),
        sa.Column('minimum_age', sa.Integer(), default=0, nullable=False),
        sa.Column('hourly_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('setup_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('max_reservation_hours', sa.Integer(), default=4, nullable=False),
        sa.Column('min_reservation_hours', sa.Integer(), default=1, nullable=False),
        sa.Column('advance_booking_days', sa.Integer(), default=14, nullable=False),
        sa.Column('buffer_minutes', sa.Integer(), default=15, nullable=False),
        sa.Column('available_from', sa.String(5), default='09:00', nullable=False),
        sa.Column('available_until', sa.String(5), default='21:00', nullable=False),
        sa.Column('available_days', postgresql.ARRAY(sa.Integer()), default=[0, 1, 2, 3, 4, 5], nullable=False),
        sa.Column('specifications', sa.Text(), nullable=True),
        sa.Column('build_volume_x', sa.Integer(), nullable=True),
        sa.Column('build_volume_y', sa.Integer(), nullable=True),
        sa.Column('build_volume_z', sa.Integer(), nullable=True),
        sa.Column('supported_materials', sa.Text(), nullable=True),
        sa.Column('supported_file_formats', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('manual_url', sa.String(500), nullable=True),
        sa.Column('safety_guidelines_url', sa.String(500), nullable=True),
        sa.Column('total_reservations', sa.Integer(), default=0, nullable=False),
        sa.Column('total_hours_used', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('total_revenue', sa.Numeric(12, 2), default=0.00, nullable=False),
        sa.Column('last_maintenance_date', sa.Date(), nullable=True),
        sa.Column('next_maintenance_date', sa.Date(), nullable=True),
        sa.Column('maintenance_interval_days', sa.Integer(), default=30, nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['certification_type_id'], ['makerspace_certification_types.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_resources_id', 'makerspace_resources', ['id'])
    op.create_index('ix_makerspace_resources_name', 'makerspace_resources', ['name'])
    op.create_index('ix_makerspace_resources_resource_type', 'makerspace_resources', ['resource_type'])
    op.create_index('ix_makerspace_resources_status', 'makerspace_resources', ['status'])
    op.create_index('ix_makerspace_resources_asset_tag', 'makerspace_resources', ['asset_tag'], unique=True)
    op.create_index('ix_makerspace_resources_cert_type', 'makerspace_resources', ['certification_type_id'])
    op.create_index('ix_makerspace_resources_status_type', 'makerspace_resources', ['status', 'resource_type'])
    op.create_index('ix_makerspace_resources_active', 'makerspace_resources', ['is_active', 'status'])

    # Create makerspace_certifications table
    op.create_table(
        'makerspace_certifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('certification_type_id', sa.Integer(), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'active', 'expired', 'suspended', 'revoked', name='certificationstatus', create_type=False), default='pending', nullable=False),
        sa.Column('training_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('quiz_score', sa.Integer(), nullable=True),
        sa.Column('quiz_attempts', sa.Integer(), default=0, nullable=False),
        sa.Column('certified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('certified_by_id', sa.Integer(), nullable=True),
        sa.Column('suspended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('suspended_reason', sa.Text(), nullable=True),
        sa.Column('suspended_by_id', sa.Integer(), nullable=True),
        sa.Column('renewal_count', sa.Integer(), default=0, nullable=False),
        sa.Column('last_renewal_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['certification_type_id'], ['makerspace_certification_types.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['certified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['suspended_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_certifications_id', 'makerspace_certifications', ['id'])
    op.create_index('ix_makerspace_certifications_user', 'makerspace_certifications', ['user_id'])
    op.create_index('ix_makerspace_certifications_type', 'makerspace_certifications', ['certification_type_id'])
    op.create_index('ix_makerspace_certifications_status', 'makerspace_certifications', ['status'])
    op.create_index('ix_makerspace_certs_user_status', 'makerspace_certifications', ['user_id', 'status'])

    # Create makerspace_payments table
    op.create_table(
        'makerspace_payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('payment_method', sa.String(50), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'paid', 'waived', 'refunded', 'failed', name='makerspacepaystatus', create_type=False), default='pending', nullable=False),
        sa.Column('payment_reference', sa.String(100), nullable=True),
        sa.Column('receipt_number', sa.String(50), nullable=True),
        sa.Column('machine_time_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('consumables_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('setup_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('refund_amount', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('refunded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('refund_reason', sa.Text(), nullable=True),
        sa.Column('processed_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['processed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_payments_id', 'makerspace_payments', ['id'])
    op.create_index('ix_makerspace_payments_user', 'makerspace_payments', ['user_id'])
    op.create_index('ix_makerspace_payments_status', 'makerspace_payments', ['status'])
    op.create_index('ix_makerspace_payments_receipt', 'makerspace_payments', ['receipt_number'], unique=True)
    op.create_index('ix_makerspace_payments_reference', 'makerspace_payments', ['payment_reference'])

    # Create makerspace_reservations table
    op.create_table(
        'makerspace_reservations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('resource_id', sa.Integer(), nullable=False),
        sa.Column('status', postgresql.ENUM('pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show', 'expired', name='reservationstatus', create_type=False), default='pending', nullable=False),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('checked_out_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('project_name', sa.String(200), nullable=True),
        sa.Column('project_description', sa.Text(), nullable=True),
        sa.Column('estimated_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('actual_cost', sa.Numeric(10, 2), nullable=True),
        sa.Column('consumables_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('payment_status', postgresql.ENUM('pending', 'paid', 'waived', 'refunded', 'failed', name='makerspacepaystatus', create_type=False), default='pending', nullable=False),
        sa.Column('payment_id', sa.Integer(), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_by_id', sa.Integer(), nullable=True),
        sa.Column('cancellation_reason', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['payment_id'], ['makerspace_payments.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_reservations_id', 'makerspace_reservations', ['id'])
    op.create_index('ix_makerspace_reservations_user', 'makerspace_reservations', ['user_id'])
    op.create_index('ix_makerspace_reservations_resource', 'makerspace_reservations', ['resource_id'])
    op.create_index('ix_makerspace_reservations_status', 'makerspace_reservations', ['status'])
    op.create_index('ix_makerspace_reservations_start', 'makerspace_reservations', ['start_time'])
    op.create_index('ix_makerspace_reservations_payment', 'makerspace_reservations', ['payment_status'])
    op.create_index('ix_reservation_resource_time', 'makerspace_reservations', ['resource_id', 'start_time', 'end_time'])
    op.create_index('ix_reservation_user_status', 'makerspace_reservations', ['user_id', 'status'])
    op.create_index('ix_reservation_status_time', 'makerspace_reservations', ['status', 'start_time'])

    # Create makerspace_jobs table
    op.create_table(
        'makerspace_jobs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_number', sa.String(20), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('resource_id', sa.Integer(), nullable=True),
        sa.Column('status', postgresql.ENUM('submitted', 'pending_review', 'rejected', 'approved', 'queued', 'in_progress', 'paused', 'failed', 'completed', 'ready_pickup', 'picked_up', 'cancelled', name='jobstatus', create_type=False), default='submitted', nullable=False),
        sa.Column('priority', postgresql.ENUM('low', 'normal', 'high', 'urgent', name='jobpriority', create_type=False), default='normal', nullable=False),
        sa.Column('queue_position', sa.Integer(), nullable=True),
        sa.Column('project_name', sa.String(200), nullable=False),
        sa.Column('project_description', sa.Text(), nullable=True),
        sa.Column('file_name', sa.String(255), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=True),
        sa.Column('file_format', sa.String(20), nullable=True),
        sa.Column('material_type', sa.String(50), nullable=True),
        sa.Column('material_color', sa.String(50), nullable=True),
        sa.Column('infill_percentage', sa.Integer(), nullable=True),
        sa.Column('layer_height', sa.Numeric(4, 2), nullable=True),
        sa.Column('supports_needed', sa.Boolean(), default=False, nullable=False),
        sa.Column('estimated_print_time_minutes', sa.Integer(), nullable=True),
        sa.Column('estimated_material_grams', sa.Numeric(10, 2), nullable=True),
        sa.Column('actual_print_time_minutes', sa.Integer(), nullable=True),
        sa.Column('actual_material_grams', sa.Numeric(10, 2), nullable=True),
        sa.Column('estimated_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('actual_cost', sa.Numeric(10, 2), nullable=True),
        sa.Column('material_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('machine_time_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('payment_status', postgresql.ENUM('pending', 'paid', 'waived', 'refunded', 'failed', name='makerspacepaystatus', create_type=False), default='pending', nullable=False),
        sa.Column('payment_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('review_notes', sa.Text(), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('ready_for_pickup_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('pickup_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('picked_up_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('picked_up_by_id', sa.Integer(), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['payment_id'], ['makerspace_payments.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['picked_up_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_jobs_id', 'makerspace_jobs', ['id'])
    op.create_index('ix_makerspace_jobs_number', 'makerspace_jobs', ['job_number'], unique=True)
    op.create_index('ix_makerspace_jobs_user', 'makerspace_jobs', ['user_id'])
    op.create_index('ix_makerspace_jobs_resource', 'makerspace_jobs', ['resource_id'])
    op.create_index('ix_makerspace_jobs_status', 'makerspace_jobs', ['status'])
    op.create_index('ix_makerspace_jobs_priority', 'makerspace_jobs', ['priority'])
    op.create_index('ix_makerspace_jobs_queue', 'makerspace_jobs', ['queue_position'])
    op.create_index('ix_makerspace_jobs_payment', 'makerspace_jobs', ['payment_status'])
    op.create_index('ix_job_status_queue', 'makerspace_jobs', ['status', 'queue_position'])
    op.create_index('ix_job_user_status', 'makerspace_jobs', ['user_id', 'status'])
    op.create_index('ix_job_resource_status', 'makerspace_jobs', ['resource_id', 'status'])

    # Create makerspace_consumables table
    op.create_table(
        'makerspace_consumables',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('sku', sa.String(50), nullable=True),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('material_type', sa.String(50), nullable=True),
        sa.Column('color', sa.String(50), nullable=True),
        sa.Column('diameter_mm', sa.Numeric(4, 2), nullable=True),
        sa.Column('unit', postgresql.ENUM('grams', 'kilograms', 'meters', 'feet', 'sheets', 'pieces', 'liters', 'milliliters', name='consumableunit', create_type=False), default='grams', nullable=False),
        sa.Column('quantity_in_stock', sa.Numeric(12, 2), default=0.00, nullable=False),
        sa.Column('reorder_threshold', sa.Numeric(12, 2), default=100.00, nullable=False),
        sa.Column('reorder_quantity', sa.Numeric(12, 2), default=1000.00, nullable=False),
        sa.Column('cost_per_unit', sa.Numeric(10, 4), default=0.00, nullable=False),
        sa.Column('price_per_unit', sa.Numeric(10, 4), default=0.00, nullable=False),
        sa.Column('supplier_name', sa.String(200), nullable=True),
        sa.Column('supplier_sku', sa.String(100), nullable=True),
        sa.Column('last_order_date', sa.Date(), nullable=True),
        sa.Column('compatible_resources', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_consumables_id', 'makerspace_consumables', ['id'])
    op.create_index('ix_makerspace_consumables_name', 'makerspace_consumables', ['name'])
    op.create_index('ix_makerspace_consumables_sku', 'makerspace_consumables', ['sku'], unique=True)
    op.create_index('ix_makerspace_consumables_category', 'makerspace_consumables', ['category'])
    op.create_index('ix_makerspace_consumables_active', 'makerspace_consumables', ['is_active'])
    op.create_index('ix_consumable_category_type', 'makerspace_consumables', ['category', 'material_type'])

    # Create makerspace_consumable_usage table
    op.create_table(
        'makerspace_consumable_usage',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('consumable_id', sa.Integer(), nullable=False),
        sa.Column('job_id', sa.Integer(), nullable=True),
        sa.Column('reservation_id', sa.Integer(), nullable=True),
        sa.Column('resource_id', sa.Integer(), nullable=True),
        sa.Column('quantity_used', sa.Numeric(12, 2), nullable=False),
        sa.Column('cost', sa.Numeric(10, 2), nullable=False),
        sa.Column('recorded_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['consumable_id'], ['makerspace_consumables.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['job_id'], ['makerspace_jobs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reservation_id'], ['makerspace_reservations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['recorded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_consumable_usage_id', 'makerspace_consumable_usage', ['id'])
    op.create_index('ix_consumable_usage_consumable', 'makerspace_consumable_usage', ['consumable_id'])
    op.create_index('ix_consumable_usage_job', 'makerspace_consumable_usage', ['job_id'])
    op.create_index('ix_consumable_usage_reservation', 'makerspace_consumable_usage', ['reservation_id'])
    op.create_index('ix_consumable_usage_resource', 'makerspace_consumable_usage', ['resource_id'])

    # Create makerspace_safety_incidents table
    op.create_table(
        'makerspace_safety_incidents',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_number', sa.String(20), nullable=False),
        sa.Column('resource_id', sa.Integer(), nullable=True),
        sa.Column('reported_by_id', sa.Integer(), nullable=True),
        sa.Column('involved_user_id', sa.Integer(), nullable=True),
        sa.Column('incident_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('severity', postgresql.ENUM('minor', 'moderate', 'serious', 'critical', name='incidentseverity', create_type=False), default='minor', nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('injuries_reported', sa.Boolean(), default=False, nullable=False),
        sa.Column('injury_description', sa.Text(), nullable=True),
        sa.Column('equipment_damage', sa.Boolean(), default=False, nullable=False),
        sa.Column('damage_description', sa.Text(), nullable=True),
        sa.Column('immediate_action_taken', sa.Text(), nullable=True),
        sa.Column('first_aid_administered', sa.Boolean(), default=False, nullable=False),
        sa.Column('emergency_services_called', sa.Boolean(), default=False, nullable=False),
        sa.Column('investigated_by_id', sa.Integer(), nullable=True),
        sa.Column('investigation_notes', sa.Text(), nullable=True),
        sa.Column('root_cause', sa.Text(), nullable=True),
        sa.Column('corrective_actions', sa.Text(), nullable=True),
        sa.Column('corrective_action_deadline', sa.Date(), nullable=True),
        sa.Column('corrective_action_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('follow_up_required', sa.Boolean(), default=False, nullable=False),
        sa.Column('follow_up_notes', sa.Text(), nullable=True),
        sa.Column('is_resolved', sa.Boolean(), default=False, nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reported_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['involved_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['investigated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_safety_incidents_id', 'makerspace_safety_incidents', ['id'])
    op.create_index('ix_safety_incidents_number', 'makerspace_safety_incidents', ['incident_number'], unique=True)
    op.create_index('ix_safety_incidents_resource', 'makerspace_safety_incidents', ['resource_id'])
    op.create_index('ix_safety_incidents_reported_by', 'makerspace_safety_incidents', ['reported_by_id'])
    op.create_index('ix_safety_incidents_date', 'makerspace_safety_incidents', ['incident_date'])
    op.create_index('ix_safety_incidents_severity', 'makerspace_safety_incidents', ['severity'])
    op.create_index('ix_safety_incidents_resolved', 'makerspace_safety_incidents', ['is_resolved'])
    op.create_index('ix_incident_date_severity', 'makerspace_safety_incidents', ['incident_date', 'severity'])

    # Create makerspace_maintenance table
    op.create_table(
        'makerspace_maintenance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('resource_id', sa.Integer(), nullable=False),
        sa.Column('maintenance_type', postgresql.ENUM('preventive', 'corrective', 'emergency', 'calibration', 'cleaning', 'upgrade', name='maintenancetype', create_type=False), default='preventive', nullable=False),
        sa.Column('status', postgresql.ENUM('scheduled', 'in_progress', 'completed', 'cancelled', 'overdue', name='maintenancestatus', create_type=False), default='scheduled', nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('scheduled_by_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('checklist', sa.Text(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('performed_by_id', sa.Integer(), nullable=True),
        sa.Column('findings', sa.Text(), nullable=True),
        sa.Column('parts_replaced', sa.Text(), nullable=True),
        sa.Column('parts_cost', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('labor_hours', sa.Numeric(5, 2), default=0.00, nullable=False),
        sa.Column('next_maintenance_date', sa.Date(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scheduled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['performed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_makerspace_maintenance_id', 'makerspace_maintenance', ['id'])
    op.create_index('ix_makerspace_maintenance_resource', 'makerspace_maintenance', ['resource_id'])
    op.create_index('ix_makerspace_maintenance_type', 'makerspace_maintenance', ['maintenance_type'])
    op.create_index('ix_makerspace_maintenance_status', 'makerspace_maintenance', ['status'])
    op.create_index('ix_makerspace_maintenance_date', 'makerspace_maintenance', ['scheduled_date'])
    op.create_index('ix_maintenance_resource_date', 'makerspace_maintenance', ['resource_id', 'scheduled_date'])
    op.create_index('ix_maintenance_status_date', 'makerspace_maintenance', ['status', 'scheduled_date'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('makerspace_maintenance')
    op.drop_table('makerspace_safety_incidents')
    op.drop_table('makerspace_consumable_usage')
    op.drop_table('makerspace_consumables')
    op.drop_table('makerspace_jobs')
    op.drop_table('makerspace_reservations')
    op.drop_table('makerspace_payments')
    op.drop_table('makerspace_certifications')
    op.drop_table('makerspace_resources')
    op.drop_table('makerspace_certification_types')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS maintenancestatus')
    op.execute('DROP TYPE IF EXISTS maintenancetype')
    op.execute('DROP TYPE IF EXISTS incidentseverity')
    op.execute('DROP TYPE IF EXISTS consumableunit')
    op.execute('DROP TYPE IF EXISTS certificationstatus')
    op.execute('DROP TYPE IF EXISTS jobpriority')
    op.execute('DROP TYPE IF EXISTS jobstatus')
    op.execute('DROP TYPE IF EXISTS reservationstatus')
    op.execute('DROP TYPE IF EXISTS resourcestatus')
    op.execute('DROP TYPE IF EXISTS resourcetype')
    op.execute('DROP TYPE IF EXISTS makerspacepaystatus')
