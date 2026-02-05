"""
add_series_management_features

Revision ID: add_series_management_features
Revises: add_homebound_delivery
Create Date: 2026-02-04

Adds comprehensive series management features:
- series_reading_order: Explicit reading order for books within series
- patron_reading_history: Track which books patrons have read
- series_completion: Track patron's progress through series
- series_waitlist: Patron waitlist for upcoming releases
- series_recommendations: Personalized series suggestions
- series_notification_rules: Custom notification triggers
- series_popularity: Track series popularity metrics

This enables:
- Link books in a series with reading order
- "Next in series" suggestions on item pages
- Alerts when new book in popular series arrives
- Series completion tracking for patrons
- "You've read books 1-3, book 4 is available" notifications
- Patron waitlist for upcoming series releases
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_series_management_features'
down_revision: Union[str, None] = 'add_homebound_delivery'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums for series management
    op.execute("""
        CREATE TYPE seriestype AS ENUM (
            'main_series', 'subseries', 'spin_off', 'anthology', 'graphic_novel_series'
        )
    """)
    op.execute("""
        CREATE TYPE notificationtrigger AS ENUM (
            'new_release', 'next_available', 'series_complete', 'popular_series', 'custom_date'
        )
    """)
    op.execute("""
        CREATE TYPE waitliststatus AS ENUM (
            'active', 'notified', 'fulfilled', 'cancelled', 'expired'
        )
    """)
    op.execute("""
        CREATE TYPE recommendationreason AS ENUM (
            'similar_genre', 'same_author', 'same_series', 'related_series',
            'reading_history', 'popularity', 'editorial', 'user_followed'
        )
    """)

    # Create series_reading_order table
    op.create_table(
        'series_reading_order',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('series_type', sa.Enum('main_series', 'subseries', 'spin_off', 'anthology', 'graphic_novel_series', name='seriestype', create_type=False), nullable=False, server_default='main_series'),
        sa.Column('bibframe_work_id', sa.Integer(), nullable=False, index=True),
        sa.Column('sequence_number', sa.Float(), nullable=False),
        sa.Column('book_title', sa.String(1000), nullable=False),
        sa.Column('publication_year', sa.Integer(), nullable=True),
        sa.Column('alternate_titles', sa.Text(), nullable=True),
        sa.Column('is_recommended_starting_point', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('skip_note', sa.Text(), nullable=True),
        sa.Column('contains_spoilers_for', sa.Text(), nullable=True),
        sa.Column('parent_series_id', sa.Integer(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('verified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['bibframe_work_id'], ['bibframe_works.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['parent_series_id'], ['series_reading_order.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('series_title', 'sequence_number', name='uq_series_sequence'),
    )
    op.create_index('ix_series_reading_order_title_seq', 'series_reading_order', ['series_title', 'sequence_number'])
    op.create_index('ix_series_reading_order_parent', 'series_reading_order', ['parent_series_id'])

    # Create patron_reading_history table
    op.create_table(
        'patron_reading_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('bibframe_work_id', sa.Integer(), nullable=False, index=True),
        sa.Column('started_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('rating', sa.Float(), nullable=True),
        sa.Column('review', sa.Text(), nullable=True),
        sa.Column('favorite', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('did_not_finish', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('format_read', sa.String(50), nullable=True),
        sa.Column('source', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['bibframe_work_id'], ['bibframe_works.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('user_id', 'bibframe_work_id', name='uq_patron_work_history'),
    )
    op.create_index('ix_reading_history_user_completed', 'patron_reading_history', ['user_id', 'is_completed'])
    op.create_index('ix_reading_history_completed_date', 'patron_reading_history', ['completed_date'])

    # Create series_completion table
    op.create_table(
        'series_completion',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('total_books_in_series', sa.Integer(), nullable=True),
        sa.Column('books_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('books_available', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_book_read_number', sa.Float(), nullable=True),
        sa.Column('next_book_number', sa.Float(), nullable=True),
        sa.Column('last_book_read_title', sa.String(1000), nullable=True),
        sa.Column('next_book_title', sa.String(1000), nullable=True),
        sa.Column('is_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_following', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('preferred', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('last_read_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('started_date', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('completed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('user_id', 'series_title', name='uq_patron_series_completion'),
    )
    op.create_index('ix_series_completion_user_following', 'series_completion', ['user_id', 'is_following'])
    op.create_index('ix_series_completion_user_preferred', 'series_completion', ['user_id', 'preferred'])

    # Create series_waitlist table
    op.create_table(
        'series_waitlist',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('next_book_sequence', sa.Float(), nullable=True),
        sa.Column('next_book_title', sa.String(1000), nullable=True),
        sa.Column('expected_publication_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.Enum('active', 'notified', 'fulfilled', 'cancelled', 'expired', name='waitliststatus', create_type=False), nullable=False, server_default='active'),
        sa.Column('position', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_method', sa.String(50), nullable=True),
        sa.Column('reminder_frequency', sa.String(50), nullable=False, server_default='weekly'),
        sa.Column('last_reminder_sent', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fulfilled_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('fulfilled_by_bibframe_work_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['fulfilled_by_bibframe_work_id'], ['bibframe_works.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_series_waitlist_user_status', 'series_waitlist', ['user_id', 'status'])
    op.create_index('ix_series_waitlist_series_status', 'series_waitlist', ['series_title', 'status'])
    op.create_index('ix_series_waitlist_active', 'series_waitlist', ['status'])

    # Create series_recommendations table
    op.create_table(
        'series_recommendations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('first_book_bibframe_work_id', sa.Integer(), nullable=True),
        sa.Column('series_description', sa.Text(), nullable=True),
        sa.Column('reason', sa.Enum('similar_genre', 'same_author', 'same_series', 'related_series', 'reading_history', 'popularity', 'editorial', 'user_followed', name='recommendationreason', create_type=False), nullable=False),
        sa.Column('confidence_score', sa.Float(), nullable=False, server_default='0.5'),
        sa.Column('related_books_or_series', sa.Text(), nullable=True),
        sa.Column('viewed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('viewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('clicked', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('added_to_wishlist', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('started_series', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['first_book_bibframe_work_id'], ['bibframe_works.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_recommendations_user_created', 'series_recommendations', ['user_id', 'created_at'])
    op.create_index('ix_recommendations_reason', 'series_recommendations', ['reason'])
    op.create_index('ix_recommendations_confidence', 'series_recommendations', ['confidence_score'])

    # Create series_notification_rules table
    op.create_table(
        'series_notification_rules',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('trigger_type', sa.Enum('new_release', 'next_available', 'series_complete', 'popular_series', 'custom_date', name='notificationtrigger', create_type=False), nullable=False),
        sa.Column('trigger_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notification_method', sa.String(50), nullable=False, server_default='email'),
        sa.Column('frequency', sa.String(50), nullable=False, server_default='immediate'),
        sa.Column('last_notification_sent', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('user_id', 'series_title', 'trigger_type', name='uq_notification_rule'),
    )
    op.create_index('ix_notification_rules_active', 'series_notification_rules', ['is_active'])
    op.create_index('ix_notification_rules_user_active', 'series_notification_rules', ['user_id', 'is_active'])

    # Create series_popularity table
    op.create_table(
        'series_popularity',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('series_title', sa.String(500), nullable=False, unique=True, index=True),
        sa.Column('patron_followers', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('patron_completion_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_rating', sa.Float(), nullable=True),
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unique_patrons_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_trending', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('trend_score', sa.Float(), nullable=True),
        sa.Column('last_updated', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_series_popularity_followers', 'series_popularity', ['patron_followers'])
    op.create_index('ix_series_popularity_trending', 'series_popularity', ['is_trending'])
    op.create_index('ix_series_popularity_rating', 'series_popularity', ['average_rating'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_series_popularity_rating', table_name='series_popularity')
    op.drop_index('ix_series_popularity_trending', table_name='series_popularity')
    op.drop_index('ix_series_popularity_followers', table_name='series_popularity')
    op.drop_index('ix_notification_rules_user_active', table_name='series_notification_rules')
    op.drop_index('ix_notification_rules_active', table_name='series_notification_rules')
    op.drop_index('ix_recommendations_confidence', table_name='series_recommendations')
    op.drop_index('ix_recommendations_reason', table_name='series_recommendations')
    op.drop_index('ix_recommendations_user_created', table_name='series_recommendations')
    op.drop_index('ix_series_waitlist_active', table_name='series_waitlist')
    op.drop_index('ix_series_waitlist_series_status', table_name='series_waitlist')
    op.drop_index('ix_series_waitlist_user_status', table_name='series_waitlist')
    op.drop_index('ix_series_completion_user_preferred', table_name='series_completion')
    op.drop_index('ix_series_completion_user_following', table_name='series_completion')
    op.drop_index('ix_reading_history_completed_date', table_name='patron_reading_history')
    op.drop_index('ix_reading_history_user_completed', table_name='patron_reading_history')
    op.drop_index('ix_series_reading_order_parent', table_name='series_reading_order')
    op.drop_index('ix_series_reading_order_title_seq', table_name='series_reading_order')

    # Drop tables
    op.drop_table('series_popularity')
    op.drop_table('series_notification_rules')
    op.drop_table('series_recommendations')
    op.drop_table('series_waitlist')
    op.drop_table('series_completion')
    op.drop_table('patron_reading_history')
    op.drop_table('series_reading_order')

    # Drop enums
    op.execute('DROP TYPE recommendationreason')
    op.execute('DROP TYPE waitliststatus')
    op.execute('DROP TYPE notificationtrigger')
    op.execute('DROP TYPE seriestype')
