"""
Comprehensive PTO Management System

Extends existing PTO system with:
- Partial day support (full_day, morning_off, leave_early)
- Recurring request tracking
- Coverage assignment management
- Conflict detection and logging
- Status history audit trail
- Documentation attachment support
- Jury duty PTO type

This migration adds new tables and extends existing PTO tables.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = '099_pto_comprehensive_system'
down_revision = '001_expand_enums'  # Adjust based on your latest migration
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create new PTO tables and extend existing ones."""

    # Create enum types
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE partial_day_type AS ENUM ('full_day', 'morning_off', 'leave_early');
        EXCEPTION
            WHEN duplicate_object THEN NULL;
        END $$;
    """)

    # Extend PTOType enum to include jury_duty
    op.execute("""
        ALTER TYPE pto_type ADD VALUE 'jury_duty' BEFORE 'medical';
    """)

    # Add new columns to pto_requests table
    op.add_column('pto_requests',
        sa.Column('partial_day_type',
                  sa.Enum('full_day', 'morning_off', 'leave_early', name='partial_day_type'),
                  nullable=False,
                  server_default='full_day')
    )

    op.add_column('pto_requests',
        sa.Column('documentation_url', sa.String(500), nullable=True)
    )

    op.add_column('pto_requests',
        sa.Column('has_conflicts', sa.Boolean(), nullable=False, server_default='false', index=True)
    )

    op.add_column('pto_requests',
        sa.Column('conflict_checked_at', sa.DateTime(timezone=True), nullable=True)
    )

    op.add_column('pto_requests',
        sa.Column('is_recurring', sa.Boolean(), nullable=False, server_default='false')
    )

    op.add_column('pto_requests',
        sa.Column('recurring_parent_id',
                  sa.Integer(),
                  sa.ForeignKey('pto_requests.id', ondelete='CASCADE'),
                  nullable=True)
    )

    # Create pto_recurrences table
    op.create_table(
        'pto_recurrences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('recurrence_rule', sa.String(500), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('next_occurrence_date', sa.Date(), nullable=True, index=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true', index=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('pto_request_id')
    )

    # Create pto_coverage table
    op.create_table(
        'pto_coverage',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('coverage_user_id', sa.Integer(), nullable=False),
        sa.Column('coverage_status', sa.String(50), nullable=False, server_default='assigned'),
        sa.Column('coverage_notes', sa.Text(), nullable=True),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['coverage_user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_index('ix_pto_coverage_pto_request_id', 'pto_coverage', ['pto_request_id'])
    op.create_index('ix_pto_coverage_coverage_user_id', 'pto_coverage', ['coverage_user_id'])

    # Create pto_conflicts table
    op.create_table(
        'pto_conflicts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('conflict_type', sa.String(100), nullable=False),
        sa.Column('conflicting_request_ids', sa.String(500), nullable=True),
        sa.Column('conflict_description', sa.Text(), nullable=False),
        sa.Column('is_resolved', sa.Boolean(), nullable=False, server_default='false', index=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('detected_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_index('ix_pto_conflicts_pto_request_id', 'pto_conflicts', ['pto_request_id'])
    op.create_index('ix_pto_conflicts_is_resolved', 'pto_conflicts', ['is_resolved'])

    # Create pto_status_history table (audit trail)
    op.create_table(
        'pto_status_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('pto_request_id', sa.Integer(), nullable=False),
        sa.Column('old_status', sa.String(50), nullable=True),
        sa.Column('new_status', sa.String(50), nullable=False),
        sa.Column('changed_by_id', sa.Integer(), nullable=True),
        sa.Column('change_reason', sa.Text(), nullable=True),
        sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['pto_request_id'], ['pto_requests.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_index('ix_pto_status_history_pto_request_id', 'pto_status_history', ['pto_request_id'])

    # Create composite indexes for performance
    op.create_index(
        'ix_pto_requests_user_date',
        'pto_requests',
        ['user_id', 'start_date', 'end_date']
    )

    op.create_index(
        'ix_pto_requests_status_date',
        'pto_requests',
        ['status', 'start_date']
    )


def downgrade() -> None:
    """Remove PTO comprehensive system tables and columns."""

    # Drop indexes
    op.drop_index('ix_pto_requests_user_date')
    op.drop_index('ix_pto_requests_status_date')
    op.drop_index('ix_pto_status_history_pto_request_id')
    op.drop_index('ix_pto_conflicts_is_resolved')
    op.drop_index('ix_pto_conflicts_pto_request_id')
    op.drop_index('ix_pto_coverage_coverage_user_id')
    op.drop_index('ix_pto_coverage_pto_request_id')

    # Drop new tables
    op.drop_table('pto_status_history')
    op.drop_table('pto_conflicts')
    op.drop_table('pto_coverage')
    op.drop_table('pto_recurrences')

    # Drop new columns from pto_requests
    op.drop_column('pto_requests', 'recurring_parent_id')
    op.drop_column('pto_requests', 'is_recurring')
    op.drop_column('pto_requests', 'conflict_checked_at')
    op.drop_column('pto_requests', 'has_conflicts')
    op.drop_column('pto_requests', 'documentation_url')
    op.drop_column('pto_requests', 'partial_day_type')

    # Drop enum type
    op.execute('DROP TYPE IF EXISTS partial_day_type;')
