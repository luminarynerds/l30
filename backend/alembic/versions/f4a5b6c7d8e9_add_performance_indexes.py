"""
Add performance indexes identified in performance investigation

This migration adds composite and single-column indexes to improve query
performance for common operations including:
- Ebook borrowing analytics and trending queries
- Checkout history and overdue tracking
- Hold management by item and status
- Fine tracking by user and payment status
- Event registration queries
- Notification delivery (commented - requires notifications table)

Revision ID: f4a5b6c7d8e9
Revises: a7b8c9d0e1f2
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op

revision: str = 'f4a5b6c7d8e9'
down_revision: Union[str, None] = 'a7b8c9d0e1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ==========================================================================
    # CRITICAL COMPOSITE INDEXES
    # These indexes address the most significant performance bottlenecks
    # ==========================================================================

    # indie_ebook_borrows: Composite index for trending queries and analytics
    # Optimizes queries that filter/sort by ebook_id and borrowed_at (e.g., recent borrows per ebook)
    op.create_index(
        'ix_indie_ebook_borrows_ebook_id_borrowed_at',
        'indie_ebook_borrows',
        ['ebook_id', 'borrowed_at']
    )

    # checkouts: Index for date-based queries (overdue detection, reporting)
    op.create_index(
        'ix_checkouts_checked_out_at',
        'checkouts',
        ['checked_out_at']
    )

    # holds: Composite index for hold queue management
    # Optimizes queries finding holds by item and status (e.g., pending holds for an item)
    op.create_index(
        'ix_holds_item_id_status',
        'holds',
        ['item_id', 'status']
    )

    # fines: Composite index for patron fine queries
    # Optimizes queries for user's outstanding fines or fine history
    op.create_index(
        'ix_fines_user_id_status',
        'fines',
        ['user_id', 'status']
    )

    # checkouts: Composite index for overdue item detection
    # Optimizes queries finding items by status and due date (e.g., all overdue active checkouts)
    op.create_index(
        'ix_checkouts_status_due_date',
        'checkouts',
        ['status', 'due_date']
    )

    # ==========================================================================
    # ADDITIONAL USEFUL INDEXES
    # These indexes improve performance for common operational queries
    # ==========================================================================

    # checkouts: Composite index for patron checkout history
    # Optimizes queries for a user's active checkouts or full history
    op.create_index(
        'ix_checkouts_user_id_status',
        'checkouts',
        ['user_id', 'status']
    )

    # event_registrations: Composite index for event attendance queries
    # Optimizes queries for event attendee lists filtered by registration status
    op.create_index(
        'ix_event_registrations_event_id_status',
        'event_registrations',
        ['event_id', 'status']
    )

    # ==========================================================================
    # NOTIFICATIONS TABLE INDEX (COMMENTED - TABLE DOES NOT EXIST YET)
    # Uncomment when notifications table is added to the schema
    # ==========================================================================
    #
    # op.create_index(
    #     'ix_notifications_user_id_read_created_at',
    #     'notifications',
    #     ['user_id', 'read', 'created_at']
    # )

    # ==========================================================================
    # TEXT SEARCH INDEX (REQUIRES pg_trgm EXTENSION)
    # ==========================================================================
    #
    # For fuzzy text search on indie ebook titles, create a trigram index:
    # This requires the pg_trgm extension to be enabled first.
    #
    # To enable the extension (requires superuser):
    #     CREATE EXTENSION IF NOT EXISTS pg_trgm;
    #
    # Then create the trigram index:
    #     CREATE INDEX ix_indie_ebooks_title_trgm
    #     ON indie_ebooks
    #     USING gin (title gin_trgm_ops);
    #
    # This enables efficient LIKE '%search%' and similarity queries on titles.
    # Example query: SELECT * FROM indie_ebooks WHERE title % 'search term';


def downgrade() -> None:
    # Drop additional useful indexes
    op.drop_index('ix_event_registrations_event_id_status', table_name='event_registrations')
    op.drop_index('ix_checkouts_user_id_status', table_name='checkouts')

    # Drop critical composite indexes
    op.drop_index('ix_checkouts_status_due_date', table_name='checkouts')
    op.drop_index('ix_fines_user_id_status', table_name='fines')
    op.drop_index('ix_holds_item_id_status', table_name='holds')
    op.drop_index('ix_checkouts_checked_out_at', table_name='checkouts')
    op.drop_index('ix_indie_ebook_borrows_ebook_id_borrowed_at', table_name='indie_ebook_borrows')
