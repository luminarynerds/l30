"""
add_homebound_delivery

Revision ID: add_homebound_delivery
Revises: add_event_reviews
Create Date: 2026-01-29

Adds tables for homebound patron delivery service:
- homebound_applications: Applications for homebound service
- homebound_enrollments: Active enrollments
- reading_preference_profiles: Reading preferences for homebound patrons
- delivery_volunteers: Volunteer profiles
- volunteer_schedules: Volunteer availability
- volunteer_hour_logs: Volunteer hour tracking
- delivery_routes: Delivery routes
- deliveries: Individual deliveries
- delivery_items: Items in deliveries
- delivery_feedback: Patron feedback
- homebound_item_requests: Patron item requests
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_homebound_delivery'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums
    op.execute("""
        CREATE TYPE homeboundapplicationstatus AS ENUM (
            'pending', 'under_review', 'approved', 'denied', 'waitlisted', 'withdrawn'
        )
    """)
    op.execute("""
        CREATE TYPE homeboundenrollmentstatus AS ENUM (
            'active', 'paused', 'suspended', 'terminated'
        )
    """)
    op.execute("""
        CREATE TYPE deliveryfrequency AS ENUM (
            'weekly', 'biweekly', 'monthly', 'on_demand'
        )
    """)
    op.execute("""
        CREATE TYPE volunteerstatus AS ENUM (
            'active', 'inactive', 'on_leave', 'pending_approval', 'terminated'
        )
    """)
    op.execute("""
        CREATE TYPE deliverystatus AS ENUM (
            'scheduled', 'items_selected', 'packed', 'out_for_delivery',
            'delivered', 'delivery_failed', 'picked_up', 'cancelled'
        )
    """)
    op.execute("""
        CREATE TYPE deliveryitemstatus AS ENUM (
            'pending', 'selected', 'packed', 'delivered', 'returned', 'lost', 'damaged'
        )
    """)
    op.execute("""
        CREATE TYPE routestatus AS ENUM (
            'draft', 'planned', 'in_progress', 'completed', 'cancelled'
        )
    """)

    # Create homebound_applications table
    op.create_table(
        'homebound_applications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('pending', 'under_review', 'approved', 'denied', 'waitlisted', 'withdrawn', name='homeboundapplicationstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('medical_documentation', sa.Boolean(), default=False),
        sa.Column('delivery_address', sa.Text(), nullable=False),
        sa.Column('delivery_instructions', sa.Text(), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=False),
        sa.Column('alternate_contact_name', sa.String(200), nullable=True),
        sa.Column('alternate_contact_phone', sa.String(20), nullable=True),
        sa.Column('preferred_frequency', sa.Enum('weekly', 'biweekly', 'monthly', 'on_demand', name='deliveryfrequency', create_type=False), nullable=False, server_default='biweekly'),
        sa.Column('preferred_day', sa.String(20), nullable=True),
        sa.Column('preferred_time_start', sa.String(10), nullable=True),
        sa.Column('preferred_time_end', sa.String(10), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('review_notes', sa.Text(), nullable=True),
        sa.Column('denial_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_homebound_applications_id', 'homebound_applications', ['id'])
    op.create_index('ix_homebound_applications_patron_id', 'homebound_applications', ['patron_id'])
    op.create_index('ix_homebound_applications_status', 'homebound_applications', ['status'])
    op.create_index('ix_homebound_applications_reviewed_by_id', 'homebound_applications', ['reviewed_by_id'])
    op.create_index('ix_homebound_applications_status_submitted', 'homebound_applications', ['status', 'submitted_at'])

    # Create delivery_volunteers table (needed before enrollments for FK)
    op.create_table(
        'delivery_volunteers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('active', 'inactive', 'on_leave', 'pending_approval', 'terminated', name='volunteerstatus', create_type=False), nullable=False, server_default='pending_approval'),
        sa.Column('phone', sa.String(20), nullable=False),
        sa.Column('emergency_contact_name', sa.String(200), nullable=True),
        sa.Column('emergency_contact_phone', sa.String(20), nullable=True),
        sa.Column('has_vehicle', sa.Boolean(), default=True),
        sa.Column('vehicle_type', sa.String(100), nullable=True),
        sa.Column('can_transport_large_items', sa.Boolean(), default=True),
        sa.Column('background_check_completed', sa.Boolean(), default=False),
        sa.Column('background_check_date', sa.Date(), nullable=True),
        sa.Column('background_check_expiry', sa.Date(), nullable=True),
        sa.Column('training_completed', sa.Boolean(), default=False),
        sa.Column('training_date', sa.Date(), nullable=True),
        sa.Column('available_days', postgresql.ARRAY(sa.String()), nullable=True),
        sa.Column('available_time_start', sa.String(10), nullable=True),
        sa.Column('available_time_end', sa.String(10), nullable=True),
        sa.Column('max_deliveries_per_day', sa.Integer(), default=5),
        sa.Column('max_deliveries_per_week', sa.Integer(), default=15),
        sa.Column('preferred_areas', postgresql.ARRAY(sa.String()), nullable=True),
        sa.Column('max_driving_distance', sa.Integer(), nullable=True),
        sa.Column('total_deliveries', sa.Integer(), default=0, nullable=False),
        sa.Column('total_volunteer_hours', sa.Float(), default=0, nullable=False),
        sa.Column('recognition_level', sa.String(50), default='bronze'),
        sa.Column('achievements', postgresql.JSONB(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('last_active_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('user_id', name='uq_delivery_volunteers_user_id')
    )
    op.create_index('ix_delivery_volunteers_id', 'delivery_volunteers', ['id'])
    op.create_index('ix_delivery_volunteers_user_id', 'delivery_volunteers', ['user_id'])
    op.create_index('ix_delivery_volunteers_status', 'delivery_volunteers', ['status'])
    op.create_index('ix_delivery_volunteers_status_active', 'delivery_volunteers', ['status', 'last_active_at'])

    # Create homebound_enrollments table
    op.create_table(
        'homebound_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('application_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('active', 'paused', 'suspended', 'terminated', name='homeboundenrollmentstatus', create_type=False), nullable=False, server_default='active'),
        sa.Column('delivery_address', sa.Text(), nullable=False),
        sa.Column('delivery_instructions', sa.Text(), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=False),
        sa.Column('alternate_contact_name', sa.String(200), nullable=True),
        sa.Column('alternate_contact_phone', sa.String(20), nullable=True),
        sa.Column('delivery_frequency', sa.Enum('weekly', 'biweekly', 'monthly', 'on_demand', name='deliveryfrequency', create_type=False), nullable=False, server_default='biweekly'),
        sa.Column('preferred_day', sa.String(20), nullable=True),
        sa.Column('preferred_time_start', sa.String(10), nullable=True),
        sa.Column('preferred_time_end', sa.String(10), nullable=True),
        sa.Column('next_scheduled_delivery', sa.Date(), nullable=True),
        sa.Column('assigned_volunteer_id', sa.Integer(), nullable=True),
        sa.Column('enrolled_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('enrolled_by_id', sa.Integer(), nullable=True),
        sa.Column('paused_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('pause_reason', sa.Text(), nullable=True),
        sa.Column('pause_until', sa.Date(), nullable=True),
        sa.Column('terminated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('termination_reason', sa.Text(), nullable=True),
        sa.Column('total_deliveries', sa.Integer(), default=0, nullable=False),
        sa.Column('last_delivery_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['application_id'], ['homebound_applications.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_volunteer_id'], ['delivery_volunteers.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['enrolled_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('patron_id', name='uq_homebound_enrollments_patron_id')
    )
    op.create_index('ix_homebound_enrollments_id', 'homebound_enrollments', ['id'])
    op.create_index('ix_homebound_enrollments_patron_id', 'homebound_enrollments', ['patron_id'])
    op.create_index('ix_homebound_enrollments_status', 'homebound_enrollments', ['status'])
    op.create_index('ix_homebound_enrollments_application_id', 'homebound_enrollments', ['application_id'])
    op.create_index('ix_homebound_enrollments_assigned_volunteer_id', 'homebound_enrollments', ['assigned_volunteer_id'])
    op.create_index('ix_homebound_enrollments_status_next', 'homebound_enrollments', ['status', 'next_scheduled_delivery'])

    # Create reading_preference_profiles table
    op.create_table(
        'reading_preference_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('enrollment_id', sa.Integer(), nullable=False),
        sa.Column('format_preferences', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('preferred_genres', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('excluded_genres', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('favorite_authors', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('excluded_authors', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('fiction_preference', sa.Float(), default=0.5),
        sa.Column('content_rating', sa.String(20), default='general'),
        sa.Column('language_preference', sa.String(50), default='English'),
        sa.Column('interests', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('prefers_large_print', sa.Boolean(), default=False),
        sa.Column('prefers_audiobooks', sa.Boolean(), default=False),
        sa.Column('prefers_short_books', sa.Boolean(), default=False),
        sa.Column('max_pages_preference', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('current_series', postgresql.JSONB(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['enrollment_id'], ['homebound_enrollments.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('enrollment_id', name='uq_reading_preference_profiles_enrollment_id')
    )
    op.create_index('ix_reading_preference_profiles_id', 'reading_preference_profiles', ['id'])
    op.create_index('ix_reading_preference_profiles_enrollment_id', 'reading_preference_profiles', ['enrollment_id'])

    # Create volunteer_schedules table
    op.create_table(
        'volunteer_schedules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('is_available', sa.Boolean(), default=True),
        sa.Column('time_start', sa.String(10), nullable=True),
        sa.Column('time_end', sa.String(10), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['volunteer_id'], ['delivery_volunteers.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('volunteer_id', 'date', name='uq_volunteer_schedule_date')
    )
    op.create_index('ix_volunteer_schedules_id', 'volunteer_schedules', ['id'])
    op.create_index('ix_volunteer_schedules_volunteer_id', 'volunteer_schedules', ['volunteer_id'])
    op.create_index('ix_volunteer_schedules_date', 'volunteer_schedules', ['date'])

    # Create delivery_routes table
    op.create_table(
        'delivery_routes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('status', sa.Enum('draft', 'planned', 'in_progress', 'completed', 'cancelled', name='routestatus', create_type=False), nullable=False, server_default='draft'),
        sa.Column('volunteer_id', sa.Integer(), nullable=True),
        sa.Column('estimated_duration_minutes', sa.Integer(), nullable=True),
        sa.Column('estimated_distance_miles', sa.Float(), nullable=True),
        sa.Column('optimized_order', postgresql.JSONB(), nullable=True),
        sa.Column('route_geometry', postgresql.JSONB(), nullable=True),
        sa.Column('planned_start_time', sa.String(10), nullable=True),
        sa.Column('planned_end_time', sa.String(10), nullable=True),
        sa.Column('actual_start_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_stops', sa.Integer(), default=0),
        sa.Column('completed_stops', sa.Integer(), default=0),
        sa.Column('total_items', sa.Integer(), default=0),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['volunteer_id'], ['delivery_volunteers.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_delivery_routes_id', 'delivery_routes', ['id'])
    op.create_index('ix_delivery_routes_date', 'delivery_routes', ['date'])
    op.create_index('ix_delivery_routes_status', 'delivery_routes', ['status'])
    op.create_index('ix_delivery_routes_volunteer_id', 'delivery_routes', ['volunteer_id'])
    op.create_index('ix_delivery_routes_date_status', 'delivery_routes', ['date', 'status'])

    # Create volunteer_hour_logs table
    op.create_table(
        'volunteer_hour_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('hours', sa.Float(), nullable=False),
        sa.Column('activity_type', sa.String(50), nullable=False),
        sa.Column('delivery_route_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('verified', sa.Boolean(), default=False),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['volunteer_id'], ['delivery_volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['delivery_route_id'], ['delivery_routes.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_volunteer_hour_logs_id', 'volunteer_hour_logs', ['id'])
    op.create_index('ix_volunteer_hour_logs_volunteer_id', 'volunteer_hour_logs', ['volunteer_id'])
    op.create_index('ix_volunteer_hour_logs_delivery_route_id', 'volunteer_hour_logs', ['delivery_route_id'])
    op.create_index('ix_volunteer_hour_logs_volunteer_date', 'volunteer_hour_logs', ['volunteer_id', 'date'])

    # Create deliveries table
    op.create_table(
        'deliveries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('enrollment_id', sa.Integer(), nullable=False),
        sa.Column('route_id', sa.Integer(), nullable=True),
        sa.Column('route_order', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('scheduled', 'items_selected', 'packed', 'out_for_delivery', 'delivered', 'delivery_failed', 'picked_up', 'cancelled', name='deliverystatus', create_type=False), nullable=False, server_default='scheduled'),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('scheduled_time_start', sa.String(10), nullable=True),
        sa.Column('scheduled_time_end', sa.String(10), nullable=True),
        sa.Column('delivery_address', sa.Text(), nullable=False),
        sa.Column('delivery_instructions', sa.Text(), nullable=True),
        sa.Column('packed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('packed_by_id', sa.Integer(), nullable=True),
        sa.Column('out_for_delivery_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivery_signature', sa.Text(), nullable=True),
        sa.Column('delivery_photo', sa.Text(), nullable=True),
        sa.Column('delivery_failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('reschedule_date', sa.Date(), nullable=True),
        sa.Column('pickup_requested', sa.Boolean(), default=False),
        sa.Column('picked_up_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('items_count', sa.Integer(), default=0),
        sa.Column('items_delivered', sa.Integer(), default=0),
        sa.Column('items_picked_up', sa.Integer(), default=0),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('patron_notes', sa.Text(), nullable=True),
        sa.Column('volunteer_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['enrollment_id'], ['homebound_enrollments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['route_id'], ['delivery_routes.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['packed_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_deliveries_id', 'deliveries', ['id'])
    op.create_index('ix_deliveries_enrollment_id', 'deliveries', ['enrollment_id'])
    op.create_index('ix_deliveries_route_id', 'deliveries', ['route_id'])
    op.create_index('ix_deliveries_status', 'deliveries', ['status'])
    op.create_index('ix_deliveries_scheduled_date', 'deliveries', ['scheduled_date'])
    op.create_index('ix_deliveries_status_scheduled', 'deliveries', ['status', 'scheduled_date'])
    op.create_index('ix_deliveries_enrollment_status', 'deliveries', ['enrollment_id', 'status'])

    # Create delivery_items table
    op.create_table(
        'delivery_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('delivery_id', sa.Integer(), nullable=False),
        sa.Column('item_id', sa.Integer(), nullable=True),
        sa.Column('item_copy_id', sa.Integer(), nullable=True),
        sa.Column('item_title', sa.String(500), nullable=False),
        sa.Column('item_author', sa.String(500), nullable=True),
        sa.Column('item_format', sa.String(50), nullable=True),
        sa.Column('item_barcode', sa.String(100), nullable=True),
        sa.Column('status', sa.Enum('pending', 'selected', 'packed', 'delivered', 'returned', 'lost', 'damaged', name='deliveryitemstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('checked_out_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('due_date', sa.Date(), nullable=True),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('return_condition', sa.String(50), nullable=True),
        sa.Column('selected_by_id', sa.Integer(), nullable=True),
        sa.Column('selection_reason', sa.Text(), nullable=True),
        sa.Column('patron_requested', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['delivery_id'], ['deliveries.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['item_copy_id'], ['item_copies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['selected_by_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_delivery_items_id', 'delivery_items', ['id'])
    op.create_index('ix_delivery_items_delivery_id', 'delivery_items', ['delivery_id'])
    op.create_index('ix_delivery_items_item_id', 'delivery_items', ['item_id'])
    op.create_index('ix_delivery_items_item_copy_id', 'delivery_items', ['item_copy_id'])
    op.create_index('ix_delivery_items_checkout_id', 'delivery_items', ['checkout_id'])
    op.create_index('ix_delivery_items_delivery_status', 'delivery_items', ['delivery_id', 'status'])

    # Create delivery_feedback table
    op.create_table(
        'delivery_feedback',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('delivery_id', sa.Integer(), nullable=False),
        sa.Column('overall_rating', sa.Integer(), nullable=False),
        sa.Column('item_satisfaction', sa.Integer(), nullable=True),
        sa.Column('volunteer_rating', sa.Integer(), nullable=True),
        sa.Column('timeliness_rating', sa.Integer(), nullable=True),
        sa.Column('comments', sa.Text(), nullable=True),
        sa.Column('item_feedback', sa.Text(), nullable=True),
        sa.Column('suggestions_for_next_delivery', sa.Text(), nullable=True),
        sa.Column('would_recommend', sa.Boolean(), nullable=True),
        sa.Column('requires_follow_up', sa.Boolean(), default=False),
        sa.Column('follow_up_completed', sa.Boolean(), default=False),
        sa.Column('follow_up_notes', sa.Text(), nullable=True),
        sa.Column('follow_up_by_id', sa.Integer(), nullable=True),
        sa.Column('follow_up_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['delivery_id'], ['deliveries.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['follow_up_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('delivery_id', name='uq_delivery_feedback_delivery_id'),
        sa.CheckConstraint('overall_rating >= 1 AND overall_rating <= 5', name='check_overall_rating_range'),
        sa.CheckConstraint('item_satisfaction IS NULL OR (item_satisfaction >= 1 AND item_satisfaction <= 5)', name='check_item_satisfaction_range'),
        sa.CheckConstraint('volunteer_rating IS NULL OR (volunteer_rating >= 1 AND volunteer_rating <= 5)', name='check_volunteer_rating_range'),
        sa.CheckConstraint('timeliness_rating IS NULL OR (timeliness_rating >= 1 AND timeliness_rating <= 5)', name='check_timeliness_rating_range')
    )
    op.create_index('ix_delivery_feedback_id', 'delivery_feedback', ['id'])
    op.create_index('ix_delivery_feedback_delivery_id', 'delivery_feedback', ['delivery_id'])

    # Create homebound_item_requests table
    op.create_table(
        'homebound_item_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('enrollment_id', sa.Integer(), nullable=False),
        sa.Column('request_type', sa.String(50), nullable=False),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('author', sa.String(500), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('item_id', sa.Integer(), nullable=True),
        sa.Column('fulfilled', sa.Boolean(), default=False),
        sa.Column('fulfilled_in_delivery_id', sa.Integer(), nullable=True),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['enrollment_id'], ['homebound_enrollments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['fulfilled_in_delivery_id'], ['deliveries.id'], ondelete='SET NULL')
    )
    op.create_index('ix_homebound_item_requests_id', 'homebound_item_requests', ['id'])
    op.create_index('ix_homebound_item_requests_enrollment_id', 'homebound_item_requests', ['enrollment_id'])
    op.create_index('ix_homebound_item_requests_enrollment_fulfilled', 'homebound_item_requests', ['enrollment_id', 'fulfilled'])


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_index('ix_homebound_item_requests_enrollment_fulfilled', 'homebound_item_requests')
    op.drop_index('ix_homebound_item_requests_enrollment_id', 'homebound_item_requests')
    op.drop_index('ix_homebound_item_requests_id', 'homebound_item_requests')
    op.drop_table('homebound_item_requests')

    op.drop_index('ix_delivery_feedback_delivery_id', 'delivery_feedback')
    op.drop_index('ix_delivery_feedback_id', 'delivery_feedback')
    op.drop_table('delivery_feedback')

    op.drop_index('ix_delivery_items_delivery_status', 'delivery_items')
    op.drop_index('ix_delivery_items_checkout_id', 'delivery_items')
    op.drop_index('ix_delivery_items_item_copy_id', 'delivery_items')
    op.drop_index('ix_delivery_items_item_id', 'delivery_items')
    op.drop_index('ix_delivery_items_delivery_id', 'delivery_items')
    op.drop_index('ix_delivery_items_id', 'delivery_items')
    op.drop_table('delivery_items')

    op.drop_index('ix_deliveries_enrollment_status', 'deliveries')
    op.drop_index('ix_deliveries_status_scheduled', 'deliveries')
    op.drop_index('ix_deliveries_scheduled_date', 'deliveries')
    op.drop_index('ix_deliveries_status', 'deliveries')
    op.drop_index('ix_deliveries_route_id', 'deliveries')
    op.drop_index('ix_deliveries_enrollment_id', 'deliveries')
    op.drop_index('ix_deliveries_id', 'deliveries')
    op.drop_table('deliveries')

    op.drop_index('ix_volunteer_hour_logs_volunteer_date', 'volunteer_hour_logs')
    op.drop_index('ix_volunteer_hour_logs_delivery_route_id', 'volunteer_hour_logs')
    op.drop_index('ix_volunteer_hour_logs_volunteer_id', 'volunteer_hour_logs')
    op.drop_index('ix_volunteer_hour_logs_id', 'volunteer_hour_logs')
    op.drop_table('volunteer_hour_logs')

    op.drop_index('ix_delivery_routes_date_status', 'delivery_routes')
    op.drop_index('ix_delivery_routes_volunteer_id', 'delivery_routes')
    op.drop_index('ix_delivery_routes_status', 'delivery_routes')
    op.drop_index('ix_delivery_routes_date', 'delivery_routes')
    op.drop_index('ix_delivery_routes_id', 'delivery_routes')
    op.drop_table('delivery_routes')

    op.drop_index('ix_volunteer_schedules_date', 'volunteer_schedules')
    op.drop_index('ix_volunteer_schedules_volunteer_id', 'volunteer_schedules')
    op.drop_index('ix_volunteer_schedules_id', 'volunteer_schedules')
    op.drop_table('volunteer_schedules')

    op.drop_index('ix_reading_preference_profiles_enrollment_id', 'reading_preference_profiles')
    op.drop_index('ix_reading_preference_profiles_id', 'reading_preference_profiles')
    op.drop_table('reading_preference_profiles')

    op.drop_index('ix_homebound_enrollments_status_next', 'homebound_enrollments')
    op.drop_index('ix_homebound_enrollments_assigned_volunteer_id', 'homebound_enrollments')
    op.drop_index('ix_homebound_enrollments_application_id', 'homebound_enrollments')
    op.drop_index('ix_homebound_enrollments_status', 'homebound_enrollments')
    op.drop_index('ix_homebound_enrollments_patron_id', 'homebound_enrollments')
    op.drop_index('ix_homebound_enrollments_id', 'homebound_enrollments')
    op.drop_table('homebound_enrollments')

    op.drop_index('ix_delivery_volunteers_status_active', 'delivery_volunteers')
    op.drop_index('ix_delivery_volunteers_status', 'delivery_volunteers')
    op.drop_index('ix_delivery_volunteers_user_id', 'delivery_volunteers')
    op.drop_index('ix_delivery_volunteers_id', 'delivery_volunteers')
    op.drop_table('delivery_volunteers')

    op.drop_index('ix_homebound_applications_status_submitted', 'homebound_applications')
    op.drop_index('ix_homebound_applications_reviewed_by_id', 'homebound_applications')
    op.drop_index('ix_homebound_applications_status', 'homebound_applications')
    op.drop_index('ix_homebound_applications_patron_id', 'homebound_applications')
    op.drop_index('ix_homebound_applications_id', 'homebound_applications')
    op.drop_table('homebound_applications')

    # Drop enums
    op.execute('DROP TYPE routestatus')
    op.execute('DROP TYPE deliveryitemstatus')
    op.execute('DROP TYPE deliverystatus')
    op.execute('DROP TYPE volunteerstatus')
    op.execute('DROP TYPE deliveryfrequency')
    op.execute('DROP TYPE homeboundenrollmentstatus')
    op.execute('DROP TYPE homeboundapplicationstatus')
