"""Optimize indexes for 200+ business domains

Comprehensive indexing strategy for the LSC Library System's 39+ tables.
Addresses slow queries in patron search, catalog browsing, circulation,
fine management, and reporting.

Performance Targets:
- Patron name search: Seq scan → GIN trigram → 10-50x improvement
- Catalog title/author search: Seq scan → GIN trigram → 5-30x improvement
- Patron fine lookups: Missing composite → btree composite → 5-20x improvement
- Overdue reports: Missing covering index → composite → 3-10x improvement
- Hold queue: Existing index verified, added covering indexes for related tables
- Activity feeds: Added composite indexes for timeline queries

Revision ID: b3f7a9c2d1e4
Revises: a1b2c3d4e5f6
Create Date: 2026-02-07

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = 'b3f7a9c2d1e4'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # =========================================================================
    # PHASE 1: Enable required PostgreSQL extensions
    # =========================================================================
    # pg_trgm extension should be pre-installed or created by superuser
    # op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    pass  # Extensions assumed pre-installed

    # =========================================================================
    # PHASE 2: Patron Search Optimization (users table)
    # Target: < 50ms p95 for name/email/card searches
    # =========================================================================

    # GIN trigram index for patron name search (ILIKE '%smith%')
    # Eliminates sequential scan on users table for name searches
    # Expected improvement: 10-50x for partial name matches
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_name_trgm
        ON users USING gin (
            (lower(coalesce(first_name, '') || ' ' || coalesce(last_name, '')))
            gin_trgm_ops
        )
    """)

    # GIN trigram index for email search
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_email_trgm
        ON users USING gin (lower(email) gin_trgm_ops)
    """)

    # Composite index for patron status queries (active patrons, suspended, etc.)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_patron_status_active
        ON users (patron_status, is_active)
    """)

    # Composite index for role-based queries (staff lookups, patron listings)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_role_active
        ON users (role, is_active)
    """)

    # Index for card expiration queries (renewal notices)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_card_expires
        ON users (card_expires_at)
        WHERE card_expires_at IS NOT NULL
    """)

    # Index for patron creation date (new patron reports)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_created_at
        ON users (created_at)
    """)

    # Index for last login (inactive patron detection)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_users_last_login
        ON users (last_login)
        WHERE last_login IS NOT NULL
    """)

    # =========================================================================
    # PHASE 3: Catalog Search & Browse Optimization (catalog_items table)
    # Target: < 100ms p95 for title/author/subject searches
    # =========================================================================

    # GIN trigram index for catalog title search (ILIKE '%harry potter%')
    # Expected improvement: 5-30x for title substring searches
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_title_trgm
        ON catalog_items USING gin (title gin_trgm_ops)
    """)

    # GIN trigram index for author search
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_author_trgm
        ON catalog_items USING gin (author gin_trgm_ops)
        WHERE author IS NOT NULL
    """)

    # GIN trigram index for subject search
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_subjects_trgm
        ON catalog_items USING gin (subjects gin_trgm_ops)
        WHERE subjects IS NOT NULL
    """)

    # Composite index for catalog browsing (type + status + created_at)
    # Covers: "Show me available books, newest first"
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_type_status_created
        ON catalog_items (item_type, status, created_at DESC)
    """)

    # Composite index for new arrivals queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_created_at_type
        ON catalog_items (created_at DESC, item_type)
    """)

    # Index for publication year range queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_pub_year
        ON catalog_items (publication_year)
        WHERE publication_year IS NOT NULL
    """)

    # Index for call number lookups (shelf location)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_call_number
        ON catalog_items (call_number)
        WHERE call_number IS NOT NULL
    """)

    # =========================================================================
    # PHASE 4: Circulation & Hold Optimization
    # Target: < 30ms p95 for checkout/hold operations
    # =========================================================================

    # Existing indexes verified:
    #   ix_checkouts_user_status (user_id, status) ✓
    #   ix_checkouts_due_status (due_date, status) ✓
    #   ix_active_item_checkout (item_id) WHERE status='active' ✓
    #   ix_holds_user_status (user_id, status) ✓
    #   ix_holds_item_status_position (item_id, status, position) ✓

    # Additional: Checkout return date for history queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_checkouts_returned_at
        ON checkouts (returned_at DESC)
        WHERE returned_at IS NOT NULL
    """)

    # Additional: Overdue detection with item join
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_checkouts_overdue
        ON checkouts (due_date, user_id)
        WHERE status IN ('active', 'overdue')
    """)

    # Hold expiration management
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_holds_expires_at
        ON holds (expires_at)
        WHERE status = 'ready' AND expires_at IS NOT NULL
    """)

    # Item copy availability (which copies are available for checkout)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_item_copies_catalog_condition
        ON item_copies (catalog_item_id, condition)
    """)

    # =========================================================================
    # PHASE 5: Fine Management Optimization
    # Target: < 50ms p95 for patron fine lookups
    # =========================================================================

    # Composite index for patron fine queries (the most common fine lookup)
    # "How much does patron X owe?" → filters on user_id + status
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_fines_user_status
        ON fines (user_id, status)
    """)

    # Composite for fine aging reports (when were fines created, what status)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_fines_status_created
        ON fines (status, created_at)
    """)

    # Payment plan queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_payment_plans_user_status
        ON payment_plans (user_id, status)
    """)

    # Fine payment history for receipt lookups
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_fine_payments_fine_created
        ON fine_payment_history (fine_id, created_at)
    """)

    # =========================================================================
    # PHASE 6: Patron Activity & Communication Optimization
    # Target: < 100ms p95 for activity feeds
    # =========================================================================

    # Existing indexes verified:
    #   ix_patron_activities_patron_created (patron_id, created_at) ✓
    #   ix_patron_activities_patron_type (patron_id, activity_type) ✓

    # Patron notes: category + priority for filtered views
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_patron_notes_patron_category
        ON patron_notes (patron_id, category)
        WHERE is_deleted = false
    """)

    # Patron messages: type + sent date for message log
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_patron_messages_patron_type
        ON patron_messages (patron_id, message_type, sent_at DESC)
    """)

    # =========================================================================
    # PHASE 7: Report & Analytics Optimization
    # Target: < 2s p95 for report generation
    # =========================================================================

    # Reading logs: user + status for approval queue
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_reading_logs_user_status
        ON reading_logs (user_id, status)
    """)

    # Reading registrations: program + user for enrollment checks
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_reading_reg_program_user
        ON reading_registrations (program_id, user_id)
    """)

    # Favorites: most-favorited items for recommendations
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_favorites_item_created
        ON favorites (catalog_item_id, created_at DESC)
    """)

    # =========================================================================
    # PHASE 8: Board & Governance Indexes
    # =========================================================================

    # Board meetings: date-based queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_board_meetings_date
        ON board_meetings (meeting_date DESC)
    """)

    # =========================================================================
    # PHASE 9: Indie Ebook Discovery Indexes
    # =========================================================================

    # Popular ebooks: rating + borrows for discovery feeds
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_indie_ebooks_discovery
        ON indie_ebooks (submission_status, average_rating DESC, total_borrows DESC)
        WHERE lending_enabled = true
    """)

    # Ebook genre browsing
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_indie_ebooks_genre
        ON indie_ebooks (genre)
        WHERE submission_status = 'approved'
    """)

    # =========================================================================
    # PHASE 10: Staff & Scheduling Indexes
    # =========================================================================

    # Staff shifts: branch + date for schedule views
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_staff_shifts_branch_date
        ON staff_shifts (branch_id, shift_date)
        WHERE status != 'CANCELLED'
    """)

    # Staff shifts: weekend/holiday rotation fairness queries
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_staff_shifts_weekend
        ON staff_shifts (staff_id, branch_id, shift_date)
        WHERE is_weekend = true AND status != 'CANCELLED'
    """)

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_staff_shifts_holiday
        ON staff_shifts (staff_id, branch_id, shift_date)
        WHERE is_holiday = true AND status != 'CANCELLED'
    """)

    # Shift swap listings: active listings for matching
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_shift_swap_active
        ON shift_swap_listings (status, shift_date)
        WHERE status = 'active'
    """)

    # =========================================================================
    # PHASE 11: Homebound Delivery Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_deliveries_route_status
        ON deliveries (route_id, status)
    """)

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_delivery_items_delivery
        ON delivery_items (delivery_id, status)
    """)

    # =========================================================================
    # PHASE 12: Room Reservation Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_room_reservations_room_date
        ON room_reservations (room_id, start_time, end_time)
    """)

    # =========================================================================
    # PHASE 13: Makerspace Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_makerspace_res_resource_date
        ON makerspace_reservations (resource_id, start_time)
    """)

    # =========================================================================
    # PHASE 14: Audit & Event Logging Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_audit_logs_user_created
        ON audit_logs (user_id, created_at DESC)
    """)

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_audit_logs_action_created
        ON audit_logs (action, created_at DESC)
    """)

    # =========================================================================
    # PHASE 15: Notification Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_notification_queue_status
        ON notification_queue (status, scheduled_for)
    """)

    # =========================================================================
    # PHASE 16: Legal Resource Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_legal_forms_topic_status
        ON legal_forms (topic_id, status)
    """)

    # =========================================================================
    # PHASE 17: Event & Program Indexes
    # =========================================================================

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_events_date
        ON events (start_date DESC)
    """)

    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_event_registrations_event_user
        ON event_registrations (event_id, user_id)
    """)

    # =========================================================================
    # Update PostgreSQL statistics for new indexes
    # =========================================================================
    op.execute("ANALYZE users")
    op.execute("ANALYZE catalog_items")
    op.execute("ANALYZE checkouts")
    op.execute("ANALYZE holds")
    op.execute("ANALYZE fines")
    op.execute("ANALYZE patron_activities")


def downgrade() -> None:
    # Drop all created indexes (reverse order)
    indexes = [
        "ix_event_registrations_event_user",
        "ix_events_date",
        "ix_legal_forms_topic_status",
        "ix_notification_queue_status",
        "ix_audit_logs_action_created",
        "ix_audit_logs_user_created",
        "ix_makerspace_res_resource_date",
        "ix_room_reservations_room_date",
        "ix_delivery_items_delivery",
        "ix_deliveries_route_status",
        "ix_shift_swap_active",
        "ix_staff_shifts_holiday",
        "ix_staff_shifts_weekend",
        "ix_staff_shifts_branch_date",
        "ix_indie_ebooks_genre",
        "ix_indie_ebooks_discovery",
        "ix_board_meetings_date",
        "ix_favorites_item_created",
        "ix_reading_reg_program_user",
        "ix_reading_logs_user_status",
        "ix_patron_messages_patron_type",
        "ix_patron_notes_patron_category",
        "ix_fine_payments_fine_created",
        "ix_payment_plans_user_status",
        "ix_fines_status_created",
        "ix_fines_user_status",
        "ix_item_copies_catalog_condition",
        "ix_holds_expires_at",
        "ix_checkouts_overdue",
        "ix_checkouts_returned_at",
        "ix_catalog_call_number",
        "ix_catalog_pub_year",
        "ix_catalog_created_at_type",
        "ix_catalog_type_status_created",
        "ix_catalog_subjects_trgm",
        "ix_catalog_author_trgm",
        "ix_catalog_title_trgm",
        "ix_users_last_login",
        "ix_users_created_at",
        "ix_users_card_expires",
        "ix_users_role_active",
        "ix_users_patron_status_active",
        "ix_users_email_trgm",
        "ix_users_name_trgm",
    ]

    for idx in indexes:
        op.execute(f"DROP INDEX IF EXISTS {idx}")
