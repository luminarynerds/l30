"""recreate notificationtype enum with correct values only

Revision ID: 96f57a9a90a5
Revises: f8aab8ad5b64
Create Date: 2026-04-26
"""
from alembic import op

revision = "96f57a9a90a5"
down_revision = "f8aab8ad5b64"
branch_labels = None
depends_on = None

COLUMNS = [
    ("notification_history", "notification_type"),
    ("notification_queue", "notification_type"),
    ("notifications", "notification_type"),
    ("shift_swap_notifications", "notification_type"),
]

CORRECT_VALUES = [
    "checkout_receipt", "due_date_reminder", "overdue_notice",
    "hold_ready", "hold_expiring", "hold_cancelled",
    "fine_notice", "account_locked", "account_transitioned",
    "event_reminder", "event_cancelled", "event_updated",
    "training_new_course", "training_course_completed",
    "training_milestone_reached", "training_certificate_earned",
    "training_streak_reminder", "training_new_content",
    "training_skill_assessment_due", "training_weekly_digest",
    "board_meeting_scheduled", "board_agenda_published",
    "panic_alert",
    "purchase_request_submitted", "purchase_request_ordered",
    "purchase_request_received", "purchase_request_declined",
    "welcome_email", "fine_assessment_notice",
    "fine_payment_confirmation", "event_registration_confirmation",
    "staff_daily_alert",
    "new_match", "match_accepted", "match_rejected",
    "swap_claimed", "swap_expiring", "claim_approved", "claim_rejected",
]


def upgrade() -> None:
    # All 4 tables are empty -- drop columns, recreate type, re-add columns
    for table, col in COLUMNS:
        op.execute(f"ALTER TABLE {table} DROP COLUMN {col}")

    op.execute("DROP TYPE notificationtype")
    op.execute(
        "CREATE TYPE notificationtype AS ENUM ("
        + ", ".join(f"'{v}'" for v in CORRECT_VALUES)
        + ")"
    )

    for table, col in COLUMNS:
        op.execute(f"ALTER TABLE {table} ADD COLUMN {col} notificationtype")


def downgrade() -> None:
    pass
