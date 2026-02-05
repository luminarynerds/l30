"""
Payout Notification Service

Sends email notifications to authors about payouts, earnings, etc.
"""

import logging
from typing import Optional, List
from datetime import datetime

from ..core.email import send_email, get_can_spam_footer, COLORS

logger = logging.getLogger(__name__)


class PayoutNotificationService:
    """Service for sending email notifications about payouts and earnings."""

    @staticmethod
    async def send_payout_notification(
        author_name: str,
        author_email: str,
        amount: float,
        transfer_id: str,
        ebook_count: int,
        checkout_count: int
    ) -> bool:
        """
        Send email notification that author has been paid.

        Args:
            author_name: Author's pen name
            author_email: Author's email address
            amount: Amount paid in dollars
            transfer_id: Stripe transfer ID
            ebook_count: Number of ebooks with earnings
            checkout_count: Number of checkouts in this payout

        Returns:
            True if sent successfully
        """
        subject = f"🎉 Royalty Payout Received - ${amount:.2f}"

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: {COLORS['heading']};">Congratulations, {author_name}!</h2>

                    <p>Your royalty payout has been processed and transferred to your Stripe account.</p>

                    <div style="background: {COLORS['border']}; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #27ae60; margin-top: 0;">Payout Summary</h3>
                        <p><strong>Amount:</strong> ${amount:.2f}</p>
                        <p><strong>Checkouts Included:</strong> {checkout_count}</p>
                        <p><strong>Books Earning:</strong> {ebook_count}</p>
                        <p><strong>Transfer ID:</strong> <code>{transfer_id}</code></p>
                        <p><strong>Status:</strong> Completed</p>
                    </div>

                    <p>
                        The funds should be available in your Stripe dashboard immediately.
                        You can withdraw to your bank account anytime through your Stripe account.
                    </p>

                    <p>
                        <a href="https://dashboard.stripe.com" style="color: #27ae60; text-decoration: none;">
                            View Your Stripe Dashboard →
                        </a>
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            # Send email via SendGrid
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
        top_ebooks: List[dict]
    ) -> bool:
        """
        Send monthly/weekly earnings summary to author.

        Args:
            author_name: Author's pen name
            author_email: Author's email address
            period: "weekly", "monthly", etc.
            total_checkouts: Number of checkouts in period
            total_earnings: Total earnings amount
            top_ebooks: List of top earning ebooks with data

        Returns:
            True if sent successfully
        """
        period_name = period.capitalize()
        subject = f"📊 Your {period_name} Royalty Earnings Summary"

        ebook_list_html = ""
        for ebook in top_ebooks:
            ebook_list_html += f"""
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px;">{ebook['title']}</td>
                <td style="padding: 10px; text-align: right;">{ebook['checkouts']}</td>
                <td style="padding: 10px; text-align: right;">${ebook['earnings']:.2f}</td>
            </tr>
            """

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: {COLORS['heading']};">{period_name} Earnings Summary</h2>

                    <p>Hello {author_name},</p>

                    <p>Here's your {period} royalty earnings report:</p>

                    <div style="background: {COLORS['border']}; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #27ae60; margin-top: 0;">Overview</h3>
                        <p><strong>Total Checkouts:</strong> {total_checkouts}</p>
                        <p><strong>Total Earnings:</strong> ${total_earnings:.2f}</p>
                    </div>

                    <h3>Top Earning Books</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f5f5f5;">
                                <th style="padding: 10px; text-align: left;">Book Title</th>
                                <th style="padding: 10px; text-align: right;">Checkouts</th>
                                <th style="padding: 10px; text-align: right;">Earnings</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ebook_list_html}
                        </tbody>
                    </table>

                    <p style="margin-top: 20px;">
                        Your earnings are accumulating in your account. Once you reach the minimum payout
                        amount, your royalties will be automatically transferred to your Stripe account based
                        on your payout settings.
                    </p>

                    <p>
                        <a href="https://your-library.com/author/earnings" style="color: #27ae60; text-decoration: none;">
                            View Full Dashboard →
                        </a>
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            # Send email via SendGrid
            success = await send_email(
                to_email=author_email,
                subject=subject,
                html_content=html_body,
                categories=["earnings-summary", "author-notification"]
            )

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
        error_reason: str
    ) -> bool:
        """
        Send notification that payout failed.

        Args:
            author_name: Author's pen name
            author_email: Author's email address
            amount: Amount that failed to transfer
            error_reason: Why the transfer failed

        Returns:
            True if sent successfully
        """
        subject = f"⚠️ Royalty Payout Issue - Action May Be Required"

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #e74c3c;">Payout Transfer Failed</h2>

                    <p>Hello {author_name},</p>

                    <p>We attempted to transfer your royalty earnings, but the transfer failed:</p>

                    <div style="background: #ffe6e6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #e74c3c;">
                        <p><strong>Amount:</strong> ${amount:.2f}</p>
                        <p><strong>Error:</strong> {error_reason}</p>
                    </div>

                    <h3>What to do:</h3>
                    <ol>
                        <li>Check that your Stripe account is still active and verified</li>
                        <li>Ensure your account accepts incoming transfers</li>
                        <li>Contact support if you need help with your Stripe account</li>
                    </ol>

                    <p>
                        Your earnings are safely held in your author account and we'll retry the
                        payout during the next processing cycle.
                    </p>

                    {get_can_spam_footer(is_transactional=True)}
                </div>
            </body>
        </html>
        """

        try:
            # Send email via SendGrid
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
