"""Add comprehensive closure management system

This migration adds closure management features:
1. branch_closures table - new columns for notification and integration status tracking
   - patrons_with_holds_notified: Track if patron holds notifications were sent
   - staff_notified: Track if staff was notified
   - partner_organizations_notified: Track if partners were notified
   - website_updated, phone_message_updated, social_media_updated: External service updates
   - google_maps_updated, apple_maps_updated: Maps service updates
   - events_canceled, programs_rescheduled: Event management status
   - closure_documentation, reopening_announcement: Detailed documentation
   - updated_by_id, updated_at: Audit trail for closure modifications

Revision ID: cm001
Revises: wrm001
Create Date: 2026-02-05 17:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'cm001'
down_revision: Union[str, None] = 'wrm001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add notification status columns to branch_closures
    op.add_column(
        'branch_closures',
        sa.Column('patrons_with_holds_notified', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('staff_notified', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('partner_organizations_notified', sa.Boolean(), nullable=False, server_default='false')
    )

    # Add external service update status columns
    op.add_column(
        'branch_closures',
        sa.Column('website_updated', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('phone_message_updated', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('social_media_updated', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('google_maps_updated', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('apple_maps_updated', sa.Boolean(), nullable=False, server_default='false')
    )

    # Add event and program management status columns
    op.add_column(
        'branch_closures',
        sa.Column('events_canceled', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'branch_closures',
        sa.Column('programs_rescheduled', sa.Boolean(), nullable=False, server_default='false')
    )

    # Add documentation and reopening columns
    op.add_column(
        'branch_closures',
        sa.Column('closure_documentation', sa.Text(), nullable=True)
    )
    op.add_column(
        'branch_closures',
        sa.Column('reopening_announcement', sa.Text(), nullable=True)
    )

    # Add updated_by_id for tracking who modified the closure
    op.add_column(
        'branch_closures',
        sa.Column('updated_by_id', sa.Integer(), nullable=True)
    )

    # Add updated_at for tracking when closure was last modified
    op.add_column(
        'branch_closures',
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True)
    )

    # Add foreign key constraint for updated_by_id
    op.create_foreign_key(
        'fk_branch_closures_updated_by_id',
        'branch_closures', 'users',
        ['updated_by_id'], ['id'],
        ondelete='SET NULL'
    )

    # Create indexes for status tracking and closure queries
    op.create_index('ix_branch_closure_status', 'branch_closures',
                    ['branch_id', 'staff_notified', 'website_updated'])
    op.create_index('ix_branch_closure_notifications', 'branch_closures',
                    ['branch_id', 'patrons_with_holds_notified', 'partner_organizations_notified'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_branch_closure_notifications', table_name='branch_closures')
    op.drop_index('ix_branch_closure_status', table_name='branch_closures')

    # Drop foreign key
    op.drop_constraint('fk_branch_closures_updated_by_id', 'branch_closures', type_='foreignkey')

    # Drop columns
    op.drop_column('branch_closures', 'updated_at')
    op.drop_column('branch_closures', 'updated_by_id')
    op.drop_column('branch_closures', 'reopening_announcement')
    op.drop_column('branch_closures', 'closure_documentation')
    op.drop_column('branch_closures', 'programs_rescheduled')
    op.drop_column('branch_closures', 'events_canceled')
    op.drop_column('branch_closures', 'apple_maps_updated')
    op.drop_column('branch_closures', 'google_maps_updated')
    op.drop_column('branch_closures', 'social_media_updated')
    op.drop_column('branch_closures', 'phone_message_updated')
    op.drop_column('branch_closures', 'website_updated')
    op.drop_column('branch_closures', 'partner_organizations_notified')
    op.drop_column('branch_closures', 'staff_notified')
    op.drop_column('branch_closures', 'patrons_with_holds_notified')
