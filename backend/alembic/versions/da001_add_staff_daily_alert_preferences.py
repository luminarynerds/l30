"""
Add staff daily alert preferences to notification_preferences table.

Features added:
- email_staff_daily_alert: Boolean flag to enable/disable daily alerts (default: True for staff)
- staff_daily_alert_time: HH:MM format time for alert delivery (default: "07:00")
- staff_daily_alert_days: JSON array of days of week to send alerts (default: Mon-Fri)

This migration supports the morning dashboard feature that sends daily operational
alerts to staff including items due today, holds ready for pickup, new patrons,
events, and overdue items by category.

Revision ID: da001_add_staff_daily_alert_preferences
Revises: legal003
Create Date: 2026-02-04
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON

revision: str = 'da001_add_staff_daily_alert_preferences'
down_revision: Union[str, None] = 'legal003'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add staff daily alert preferences to notification_preferences table."""
    # Add staff daily alert enable/disable flag
    op.add_column('notification_preferences',
        sa.Column('email_staff_daily_alert', sa.Boolean(),
                  nullable=False, server_default='true')
    )

    # Add staff daily alert time preference (HH:MM format)
    op.add_column('notification_preferences',
        sa.Column('staff_daily_alert_time', sa.String(5),
                  nullable=False, server_default='07:00')
    )

    # Add days of week for staff daily alerts (JSON array)
    op.add_column('notification_preferences',
        sa.Column('staff_daily_alert_days', JSON(),
                  nullable=False,
                  server_default='["monday", "tuesday", "wednesday", "thursday", "friday"]')
    )


def downgrade() -> None:
    """Remove staff daily alert preferences from notification_preferences table."""
    op.drop_column('notification_preferences', 'staff_daily_alert_days')
    op.drop_column('notification_preferences', 'staff_daily_alert_time')
    op.drop_column('notification_preferences', 'email_staff_daily_alert')
