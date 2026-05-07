# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Author Notification Service.

Handles notifications for author royalty payouts:
payout sent, earnings summary, payout failed.
"""

import logging
from typing import List

from ...core.email import send_email
from .base import BaseNotificationService
from .templates import (
    render_payout_notification_email,
    render_earnings_summary_email,
    render_payout_failed_email,
)

logger = logging.getLogger(__name__)


class AuthorNotificationService(BaseNotificationService):
    """
    Service for author royalty payout notifications.

    Handles payout confirmations, earnings summaries,
    and payout failure notifications.
    """

    @staticmethod
    async def send_payout_notification(
        author_name: str,
        author_email: str,
        amount: float,
        transfer_id: str,
        ebook_count: int,
        checkout_count: int,
    ) -> bool:
        """Send email notification that author has been paid."""
        subject, html_body = render_payout_notification_email(
            author_name, amount, transfer_id, ebook_count, checkout_count
        )

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["payout", "author-notification"]
            )

            if success:
                logger.info(
                    f"Payout notification sent to {author_name} ({author_email}): "
                    f"${amount:.2f} transfer {transfer_id}"
                )
            else:
                logger.error(
                    f"Failed to send payout notification to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send payout notification to {author_email}: {e}",
                exc_info=True
            )
            return False

    @staticmethod
    async def send_earnings_summary(
        author_name: str,
        author_email: str,
        period: str,
        total_checkouts: int,
        total_earnings: float,
        top_ebooks: List[dict],
    ) -> bool:
        """Send monthly/weekly earnings summary to author."""
        subject, html_body = render_earnings_summary_email(
            author_name, period, total_checkouts, total_earnings, top_ebooks
        )

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["earnings-summary", "author-notification"]
            )

            period_name = period.capitalize()
            if success:
                logger.info(
                    f"{period_name} earnings summary sent to {author_name} ({author_email}): "
                    f"${total_earnings:.2f} from {total_checkouts} checkouts"
                )
            else:
                logger.error(
                    f"Failed to send earnings summary to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send earnings summary to {author_email}: {e}",
                exc_info=True
            )
            return False

    @staticmethod
    async def send_payout_failed_notification(
        author_name: str,
        author_email: str,
        amount: float,
        error_reason: str,
    ) -> bool:
        """Send notification that payout failed."""
        subject, html_body = render_payout_failed_email(
            author_name, amount, error_reason
        )

        try:
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["payout-failed", "author-notification"]
            )

            if success:
                logger.info(
                    f"Payout failure notification sent to {author_name} ({author_email}): "
                    f"${amount:.2f} - {error_reason}"
                )
            else:
                logger.error(
                    f"Failed to send payout failure notification to {author_email}: SendGrid returned False"
                )

            return success
        except Exception as e:
            logger.error(
                f"Failed to send payout failure notification to {author_email}: {e}",
                exc_info=True
            )
            return False
