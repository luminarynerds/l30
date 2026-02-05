"""Add shift swap board system

This migration adds comprehensive shift swap functionality including:
1. shift_swap_listings - Staff posting shifts to give/take
2. shift_swap_claims - Claims/responses to listings
3. staff_preference_profiles - Standing preferences for extra hours
4. swapper_reliability_scores - Karma system for tracking reliability
5. shift_swap_matches - System-generated compatible matches
6. shift_swap_notifications - Notifications for match events
7. shift_swap_audits - Audit log to prevent gaming

Revision ID: ss001_add_shift_swap_board
Revises: v1_add_external_resources
Create Date: 2026-02-05 10:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'ss001_add_shift_swap_board'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create shift swap board tables"""

    # ========================================================================
    # Create Enum Types
    # ========================================================================

    # ShiftSwapListingType
    op.execute(
        """CREATE TYPE shiftswaplistingtype AS ENUM (
            'giving_away',
            'looking_for'
        )"""
    )

    # ShiftSwapListingStatus
    op.execute(
        """CREATE TYPE shiftswaplistingstatus AS ENUM (
            'open',
            'claimed',
            'completed',
            'withdrawn',
            'expired'
        )"""
    )

    # ShiftSwapClaimStatus
    op.execute(
        """CREATE TYPE shiftswapclaimstatus AS ENUM (
            'pending',
            'approved',
            'completed',
            'cancelled',
            'rejected'
        )"""
    )

    # ShiftType
    op.execute(
        """CREATE TYPE shifttype AS ENUM (
            'opening',
            'closing',
            'mid_day',
            'full_day',
            'partial'
        )"""
    )

    # SwapMatchStatus
    op.execute(
        """CREATE TYPE swapmatchstatus AS ENUM (
            'pending_notification',
            'notified',
            'accepted',
            'rejected',
            'completed'
        )"""
    )

    # NotificationType for shift swaps
    op.execute(
        """CREATE TYPE shiftswapnotificationtype AS ENUM (
            'new_match',
            'match_accepted',
            'match_rejected',
            'swap_claimed',
            'swap_expiring',
            'claim_approved',
            'claim_rejected'
        )"""
    )

    # ========================================================================
    # shift_swap_listings Table
    # ========================================================================
    op.create_table(
        'shift_swap_listings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('listing_type', postgresql.ENUM(
            'giving_away', 'looking_for',
            name='shiftswaplistingtype',
            create_type=False
        ), nullable=False),
        sa.Column('shift_date', sa.Date(), nullable=False),
        sa.Column('shift_start_time', sa.Time(), nullable=False),
        sa.Column('shift_end_time', sa.Time(), nullable=False),
        sa.Column('shift_type', postgresql.ENUM(
            'opening', 'closing', 'mid_day', 'full_day', 'partial',
            name='shifttype',
            create_type=False
        ), nullable=False),
        sa.Column('is_partial', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('partial_description', sa.String(255), nullable=True),
        sa.Column('status', postgresql.ENUM(
            'open', 'claimed', 'completed', 'withdrawn', 'expired',
            name='shiftswaplistingstatus',
            create_type=False
        ), nullable=False, server_default='open'),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('withdrawn_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('withdrawn_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['withdrawn_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_shift_swap_listings_user_id', 'user_id'),
        sa.Index('ix_shift_swap_listings_branch_id', 'branch_id'),
        sa.Index('ix_shift_swap_listings_listing_type', 'listing_type'),
        sa.Index('ix_shift_swap_listings_shift_date', 'shift_date'),
        sa.Index('ix_shift_swap_listings_status', 'status'),
        sa.Index('ix_shift_swap_listings_expires_at', 'expires_at'),
        sa.Index('ix_shift_swap_listings_user_date', 'user_id', 'shift_date'),
        sa.Index('ix_shift_swap_listings_branch_date_status', 'branch_id', 'shift_date', 'status'),
        sa.Index('ix_shift_swap_listings_status_expires', 'status', 'expires_at'),
    )

    # ========================================================================
    # shift_swap_claims Table
    # ========================================================================
    op.create_table(
        'shift_swap_claims',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('listing_id', sa.Integer(), nullable=False),
        sa.Column('claimer_id', sa.Integer(), nullable=False),
        sa.Column('status', postgresql.ENUM(
            'pending', 'approved', 'completed', 'cancelled', 'rejected',
            name='shiftswapclaimstatus',
            create_type=False
        ), nullable=False, server_default='pending'),
        sa.Column('swap_shift_date', sa.Date(), nullable=True),
        sa.Column('swap_shift_start_time', sa.Time(), nullable=True),
        sa.Column('swap_shift_end_time', sa.Time(), nullable=True),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approval_notes', sa.Text(), nullable=True),
        sa.Column('rejected_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejected_reason', sa.Text(), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['listing_id'], ['shift_swap_listings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['claimer_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_shift_swap_claims_listing_id', 'listing_id'),
        sa.Index('ix_shift_swap_claims_claimer_id', 'claimer_id'),
        sa.Index('ix_shift_swap_claims_status', 'status'),
        sa.Index('ix_shift_swap_claims_listing_claimer', 'listing_id', 'claimer_id'),
        sa.UniqueConstraint('listing_id', 'claimer_id', name='uq_listing_claimer'),
    )

    # ========================================================================
    # staff_preference_profiles Table
    # ========================================================================
    op.create_table(
        'staff_preference_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('wants_extra_hours', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('preferred_shift_types', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('preferred_branches', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('preferred_days_of_week', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('days_available', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('earliest_available_time', sa.Time(), nullable=True),
        sa.Column('latest_available_time', sa.Time(), nullable=True),
        sa.Column('max_extra_hours_per_week', sa.Integer(), nullable=False, server_default='10'),
        sa.Column('max_consecutive_days', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('auto_claim_compatible', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('notify_on_new_matches', sa.Boolean(), nullable=False, server_default='1'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_staff_preference_profiles_user_id', 'user_id'),
        sa.Index('ix_staff_preference_profiles_wants_extra', 'wants_extra_hours'),
        sa.UniqueConstraint('user_id', name='uq_user_preference_profile'),
    )

    # ========================================================================
    # swapper_reliability_scores Table
    # ========================================================================
    op.create_table(
        'swapper_reliability_scores',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('total_completed_swaps', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_swap_claims', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reliability_score', sa.Float(), nullable=False, server_default='100.0'),
        sa.Column('completion_rate', sa.Float(), nullable=False, server_default='100.0'),
        sa.Column('cancelled_after_claiming_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('called_out_after_swap_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('no_show_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('times_stood_up', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('times_let_down', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_swap_date', sa.Date(), nullable=True),
        sa.Column('score_calculated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('score_updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('flags', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_swapper_reliability_scores_user_id', 'user_id'),
        sa.Index('ix_swapper_reliability_scores_score', 'reliability_score'),
        sa.Index('ix_swapper_reliability_scores_completion_rate', 'completion_rate'),
        sa.UniqueConstraint('user_id', name='uq_user_reliability_score'),
    )

    # ========================================================================
    # shift_swap_matches Table
    # ========================================================================
    op.create_table(
        'shift_swap_matches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('giver_listing_id', sa.Integer(), nullable=False),
        sa.Column('taker_listing_id', sa.Integer(), nullable=False),
        sa.Column('compatibility_score', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('status', postgresql.ENUM(
            'pending_notification', 'notified', 'accepted', 'rejected', 'completed',
            name='swapmatchstatus',
            create_type=False
        ), nullable=False, server_default='pending_notification'),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('accepted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejected_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['giver_listing_id'], ['shift_swap_listings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['taker_listing_id'], ['shift_swap_listings.id'], ondelete='CASCADE'),
        sa.Index('ix_shift_swap_matches_giver_listing_id', 'giver_listing_id'),
        sa.Index('ix_shift_swap_matches_taker_listing_id', 'taker_listing_id'),
        sa.Index('ix_shift_swap_matches_status', 'status'),
        sa.Index('ix_shift_swap_matches_score', 'compatibility_score'),
        sa.UniqueConstraint(
            'giver_listing_id', 'taker_listing_id',
            name='uq_giver_taker_match'
        ),
    )

    # ========================================================================
    # shift_swap_notifications Table
    # ========================================================================
    op.create_table(
        'shift_swap_notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('notification_type', postgresql.ENUM(
            'new_match', 'match_accepted', 'match_rejected', 'swap_claimed',
            'swap_expiring', 'claim_approved', 'claim_rejected',
            name='shiftswapnotificationtype',
            create_type=False
        ), nullable=False),
        sa.Column('match_id', sa.Integer(), nullable=True),
        sa.Column('listing_id', sa.Integer(), nullable=True),
        sa.Column('claim_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['match_id'], ['shift_swap_matches.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['listing_id'], ['shift_swap_listings.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['claim_id'], ['shift_swap_claims.id'], ondelete='SET NULL'),
        sa.Index('ix_shift_swap_notifications_user_id', 'user_id'),
        sa.Index('ix_shift_swap_notifications_is_read', 'is_read'),
        sa.Index('ix_shift_swap_notifications_created_at', 'created_at'),
        sa.Index('ix_shift_swap_notifications_user_read', 'user_id', 'is_read'),
        sa.Index('ix_shift_swap_notifications_type', 'notification_type'),
    )

    # ========================================================================
    # shift_swap_audits Table
    # ========================================================================
    op.create_table(
        'shift_swap_audits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('action', sa.String(50), nullable=False),
        sa.Column('shift_date', sa.Date(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('metadata', sa.String(1000), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.Index('ix_shift_swap_audits_user_id', 'user_id'),
        sa.Index('ix_shift_swap_audits_action', 'action'),
        sa.Index('ix_shift_swap_audits_shift_date', 'shift_date'),
        sa.Index('ix_shift_swap_audits_user_action', 'user_id', 'action'),
    )


def downgrade() -> None:
    """Drop shift swap board tables and types"""

    # Drop tables in reverse order
    op.drop_table('shift_swap_audits')
    op.drop_table('shift_swap_notifications')
    op.drop_table('shift_swap_matches')
    op.drop_table('swapper_reliability_scores')
    op.drop_table('staff_preference_profiles')
    op.drop_table('shift_swap_claims')
    op.drop_table('shift_swap_listings')

    # Drop enum types
    op.execute('DROP TYPE IF EXISTS shiftswapnotificationtype')
    op.execute('DROP TYPE IF EXISTS swapmatchstatus')
    op.execute('DROP TYPE IF EXISTS shifttype')
    op.execute('DROP TYPE IF EXISTS shiftswapclaimstatus')
    op.execute('DROP TYPE IF EXISTS shiftswaplistingstatus')
    op.execute('DROP TYPE IF EXISTS shiftswaplistingtype')
