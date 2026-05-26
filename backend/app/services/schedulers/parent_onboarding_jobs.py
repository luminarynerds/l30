# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Scheduled jobs for parent-onboarding follow-up reminders.

Two daily passes:
  - due-tomorrow at 08:00 UTC  (tag: parent-onboarding-followup-reminder)
  - overdue at 09:00 UTC       (tag: parent-onboarding-followup-overdue)

Distinct tag names are required by Resend
(feedback_resend_tag_name_uniqueness). Each pass groups follow-ups by
assignee and sends ONE email per assignee.

Wired into the main scheduler via app/services/schedulers/main.py.
"""

from ...core.database import AsyncSessionLocal
from ...core.logging import get_logger
from ..parent_onboarding_followup_reminder_tasks import (
    run_due_tomorrow_pass,
    run_overdue_pass,
)

logger = get_logger(__name__)


async def send_parent_onboarding_followup_due_tomorrow_reminders() -> None:
    """Daily 08:00 UTC pass for follow-ups due tomorrow.

    The underlying reminder task is feature-flag-free; it short-circuits
    cleanly on an empty result set. Failures are caught + logged inside
    the task to keep the scheduler resilient.
    """
    logger.info("Starting parent-onboarding follow-up due-tomorrow reminder pass")
    try:
        async with AsyncSessionLocal() as db:
            summary = await run_due_tomorrow_pass(db)
            logger.info(
                "Parent-onboarding follow-up due-tomorrow pass complete",
                extra=summary,
            )
    except Exception:
        logger.exception(
            "Parent-onboarding follow-up due-tomorrow pass raised",
        )


async def send_parent_onboarding_followup_overdue_reminders() -> None:
    """Daily 09:00 UTC pass for follow-ups whose due_date is today."""
    logger.info("Starting parent-onboarding follow-up overdue reminder pass")
    try:
        async with AsyncSessionLocal() as db:
            summary = await run_overdue_pass(db)
            logger.info(
                "Parent-onboarding follow-up overdue pass complete",
                extra=summary,
            )
    except Exception:
        logger.exception(
            "Parent-onboarding follow-up overdue pass raised",
        )
