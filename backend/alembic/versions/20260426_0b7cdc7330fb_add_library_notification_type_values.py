"""add library notification type values

Revision ID: 0b7cdc7330fb
Revises: 3640eff7cdc1
Create Date: 2026-04-26 10:12:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0b7cdc7330fb'
down_revision: Union[str, None] = '3640eff7cdc1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# All notification type values from notification.py that may be missing from DB.
# IF NOT EXISTS ensures safety if any already exist (e.g. panic_alert).
NOTIFICATION_TYPE_VALUES: list[str] = [
    "checkout_receipt",
    "due_date_reminder",
    "overdue_notice",
    "hold_ready",
    "hold_expiring",
    "hold_cancelled",
    "fine_notice",
    "account_locked",
    "account_transitioned",
    "event_reminder",
    "event_cancelled",
    "event_updated",
    "training_new_course",
    "training_course_completed",
    "training_milestone_reached",
    "training_certificate_earned",
    "training_streak_reminder",
    "training_new_content",
    "training_skill_assessment_due",
    "training_weekly_digest",
    "board_meeting_scheduled",
    "board_agenda_published",
    "panic_alert",
    "purchase_request_submitted",
    "purchase_request_ordered",
    "purchase_request_received",
    "purchase_request_declined",
    "welcome_email",
    "fine_assessment_notice",
    "fine_payment_confirmation",
    "event_registration_confirmation",
    "staff_daily_alert",
    "pending",
    "sent",
    "failed",
    "cancelled",
]


def upgrade() -> None:
    for value in NOTIFICATION_TYPE_VALUES:
        op.execute(f"ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS '{value}'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values without recreating the type
    pass
