"""fix notificationtype enum: remove uppercase PANIC_ALERT duplicate, clean invalid notification_queue rows

Revision ID: d4f6a8b0c2e4
Revises: c3e5f7a9b1d2
Create Date: 2026-04-09 12:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d4f6a8b0c2e4"
down_revision: Union[str, None] = "c3e5f7a9b1d2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None






def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise



def upgrade() -> None:
    # 1. Fix PANIC_ALERT uppercase rows → lowercase panic_alert
    _safe_op(op.execute, """
        UPDATE notifications SET notification_type = 'panic_alert'
        WHERE notification_type = 'PANIC_ALERT'
    """)
    _safe_op(op.execute, """
        UPDATE notification_history SET notification_type = 'panic_alert'
        WHERE notification_type = 'PANIC_ALERT'
    """)
    _safe_op(op.execute, """
        UPDATE notification_queue SET notification_type = 'panic_alert'
        WHERE notification_type = 'PANIC_ALERT'
    """)
    _safe_op(op.execute, """
        UPDATE shift_swap_notifications SET notification_type = 'panic_alert'
        WHERE notification_type = 'PANIC_ALERT'
    """)

    # 2. Remove invalid shift_swap enum values from notification_queue
    #    These values belong to the shift_swap_notifications table, not notification_queue
    _safe_op(op.execute, """
        DELETE FROM notification_queue
        WHERE notification_type IN (
            'swap_expiring', 'new_match', 'match_accepted',
            'swap_claimed', 'claim_approved', 'match_rejected',
            'claim_rejected'
        )
    """)

    # 3. Rename the uppercase PANIC_ALERT enum label to avoid future confusion
    #    PostgreSQL 10+ supports ALTER TYPE ... RENAME VALUE
    _safe_op(op.execute, """
        ALTER TYPE notificationtype RENAME VALUE 'PANIC_ALERT' TO 'panic_alert_deprecated'
    """)


def downgrade() -> None:
    # Cannot easily undo enum renames or re-insert deleted seed data
    pass
