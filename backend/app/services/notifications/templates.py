"""
Notification template provider.

Provides templates for all notification types across different domains.
Contains all inline HTML email templates extracted from the unified service.
"""

from typing import Dict

from ...core.config import get_settings
from ...core.email import COLORS
from ...core.frontend_routes import routes
from .types import NotificationType, NotificationTemplate

settings = get_settings()


# =============================================================================
# HTML Template Renderers
# =============================================================================


def render_checkout_receipt_html() -> str:
    """Render checkout receipt HTML template (template-variable version)."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {{COLORS['heading']}};">Item Checked Out</h2>
        <p>Hi {{user_name}},</p>
        <p>You have successfully checked out the following item:</p>
        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {{COLORS['heading']}};">{{item_title}}</h3>
            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold;">Due Date:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{{due_date}}</td>
                </tr>
            </table>
        </div>
        <p>Please return this item by the due date so others can enjoy it too!</p>
        <hr style="border: none; border-top: 1px solid {{COLORS['divider']}}; margin: 30px 0;">
        <p style="color: {{COLORS['text_light']}}; font-size: 12px;">
            {{app_name}}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """


def render_due_date_reminder_html() -> str:
    """Render due date reminder HTML template (template-variable version)."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {{COLORS['heading']}};">Due Date Reminder</h2>
        <p>Hi {{user_name}},</p>
        <p>This is a friendly reminder that the following item is due in {{days_until_due}} day(s):</p>
        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>{{item_title}}</h3>
            <p><strong>Due:</strong> {{due_date}}</p>
        </div>
        <p>Please return or renew this item before the due date.</p>
    </div>
    """


def render_overdue_notice_html() -> str:
    """Render overdue notice HTML template (template-variable version)."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #C0392B;">Overdue Notice</h2>
        <p>Hi {{user_name}},</p>
        <p>The following item is now <strong>{{days_overdue}} day(s) overdue</strong>.</p>
        <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
            <h3>{{item_title}}</h3>
            <p><strong>Was Due:</strong> {{due_date}}</p>
        </div>
        <p>Please return this item when you can so others can enjoy it.</p>
    </div>
    """


def render_hold_ready_html() -> str:
    """Render hold ready HTML template (template-variable version)."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {{COLORS['heading']}};">Your Hold is Ready!</h2>
        <p>Hi {{user_name}},</p>
        <p>Great news! The item you placed on hold is now available for pickup.</p>
        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>{{item_title}}</h3>
            <p><strong>Pickup By:</strong> {{expires_at}}</p>
        </div>
        <p>Please pick up your item by the date shown above.</p>
    </div>
    """


def render_hold_expiring_html() -> str:
    """Render hold expiring HTML template (template-variable version)."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #E89B44;">Hold Expiring Soon</h2>
        <p>Hi {{user_name}},</p>
        <p>Your hold will expire in {{days_until_expiry}} day(s). Please pick up your item soon!</p>
        <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>{{item_title}}</h3>
            <p><strong>Expires:</strong> {{expires_at}}</p>
        </div>
    </div>
    """


def render_panic_alert_html() -> str:
    """Render urgent panic alert email with high priority styling."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FFF5F5;">
        <div style="background-color: #C0392B; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">🚨 URGENT PANIC ALERT 🚨</h1>
        </div>

        <div style="padding: 30px; background-color: white; margin: 20px; border: 3px solid #C0392B; border-radius: 8px;">
            <h2 style="color: #C0392B; margin-top: 0;">Immediate Response Required</h2>

            <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; border-left: 4px solid #C0392B; margin: 20px 0;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Alert Number:</td>
                        <td style="padding: 8px 0; font-weight: bold;">{{{{alert_number}}}}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Location:</td>
                        <td style="padding: 8px 0;">{{{{location}}}}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Time:</td>
                        <td style="padding: 8px 0;">{{{{triggered_at}}}}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #C0392B;">Triggered By:</td>
                        <td style="padding: 8px 0;">{{{{staff_name}}}}</td>
                    </tr>
                </table>
            </div>

            <p style="font-size: 16px; font-weight: bold; color: #C0392B;">
                A staff member has activated a panic alert and requires immediate assistance.
            </p>

            <p style="margin: 20px 0;">
                <strong>Action Required:</strong><br>
                1. Respond immediately to the location<br>
                2. Acknowledge alert in the system<br>
                3. Contact building security if needed
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{{{{alert_url}}}}"
                   style="background-color: #C0392B; color: white; padding: 15px 40px;
                          text-decoration: none; border-radius: 5px; display: inline-block;
                          font-weight: bold; font-size: 16px;">
                    ACKNOWLEDGE ALERT
                </a>
            </p>

            {{{{situation_notes}}}}
        </div>

        <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
            <p style="margin: 0;">This is an automated emergency notification.</p>
            <p style="margin: 5px 0 0 0; font-weight: bold; color: #C0392B;">
                DO NOT reply to this email. Take immediate action.
            </p>
        </div>
    </div>
    """


def render_claims_returned_html() -> str:
    """Render claims returned staff notification email."""
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #E89B44; color: white; padding: 15px; text-align: center; border-radius: 8px 8px 0 0;">
            <h2 style="margin: 0;">Claims Returned Dispute Filed</h2>
        </div>

        <div style="padding: 30px; background-color: white; border: 2px solid #E89B44; border-top: none; border-radius: 0 0 8px 8px;">
            <p>A patron has filed a claims returned dispute requiring staff review and investigation.</p>

            <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; border-left: 4px solid #E89B44; margin: 20px 0;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #E89B44;">Dispute ID:</td>
                        <td style="padding: 8px 0;">{{{{dispute_id}}}}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #E89B44;">Patron:</td>
                        <td style="padding: 8px 0;">{{{{patron_name}}}} (ID: {{{{patron_id}}}})</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #E89B44;">Item:</td>
                        <td style="padding: 8px 0;">{{{{item_title}}}}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: bold; color: #E89B44;">Checkout ID:</td>
                        <td style="padding: 8px 0;">{{{{checkout_id}}}}</td>
                    </tr>
                </table>
            </div>

            <div style="background-color: #F0F0F0; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0 0 10px 0; font-weight: bold;">Patron Statement:</p>
                <p style="margin: 0; color: #333;">{{{{patron_statement}}}}</p>
            </div>

            <p style="font-weight: bold; color: #E89B44; margin-top: 20px;">
                Action Required: Review the dispute and begin investigation
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{{{{dispute_url}}}}"
                   style="background-color: #E89B44; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;
                          font-weight: bold;">
                    Review Dispute
                </a>
            </p>

            <p style="color: #666; font-size: 14px;">
                Please investigate this claim by reviewing checkout history, checking return bins,
                and searching shelves. Document your findings in the dispute record.
            </p>
        </div>

        <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
            <p style="margin: 0;">This is an automated staff notification.</p>
        </div>
    </div>
    """


# =============================================================================
# Circulation Email Renderers (object-based, used by CirculationNotificationService)
# =============================================================================


def render_checkout_receipt_email(user, item, checkout) -> tuple:
    """Render checkout receipt email with actual object data."""
    subject = f"Checkout Receipt: {item.title}"
    due_date_str = checkout.due_date.strftime("%B %d, %Y")
    author_line = (
        f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
        if item.author
        else ""
    )

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Item Checked Out</h2>
        <p>Hi {user.first_name},</p>
        <p>You have successfully checked out the following item:</p>

        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Checked Out:</td>
                    <td style="padding: 10px 0; color: {COLORS['body']};">{checkout.checked_out_at.strftime("%B %d, %Y")}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Due Date:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            Please return this item by the due date so others can enjoy it too!
            You can return items at any library branch or book drop.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.account_checkouts)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Checkouts
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """

    return subject, html


def render_due_date_reminder_email(user, item, checkout, days_until_due: int) -> tuple:
    """Render due date reminder email with actual object data."""
    subject = f"Due Date Reminder: {item.title}"
    due_date_str = checkout.due_date.strftime("%B %d, %Y")
    author_line = (
        f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
        if item.author
        else ""
    )

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Due Date Reminder</h2>
        <p>Hi {user.first_name},</p>
        <p>This is a friendly reminder that the following item is due in {days_until_due} day(s):</p>

        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Due Date:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            Please return or renew this item before the due date.
            Need more time? You can easily renew online or at the library!
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.account_checkouts)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                Renew or View Checkouts
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """

    return subject, html


def render_overdue_notice_email(
    user, item, checkout, days_overdue: int, fine_amount=None
) -> tuple:
    """Render overdue notice email with actual object data."""
    subject = f"Overdue Notice: {item.title}"
    due_date_str = checkout.due_date.strftime("%B %d, %Y")
    author_line = (
        f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
        if item.author
        else ""
    )
    fine_section = ""

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #C0392B;">Overdue Notice</h2>
        <p>Hi {user.first_name},</p>
        <p>The following item is now <strong>{days_overdue} day(s) overdue</strong>. Please return it as soon as possible.</p>

        <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Was Due:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{due_date_str}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Days Overdue:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{days_overdue}</td>
                </tr>
                {fine_section}
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            We know life gets busy! Please return this item when you can so others can enjoy it.
            You can return items at any library branch or book drop. Need help? Just ask!
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.account_checkouts)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Checkouts
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """

    return subject, html


def render_hold_ready_email(user, item, hold) -> tuple:
    """Render hold ready email with actual object data."""
    subject = f"Your Hold is Ready: {item.title}"
    expires_at_str = hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "Soon"
    author_line = (
        f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
        if item.author
        else ""
    )

    location_section = ""
    if item.location:
        location_section = f"""
        <tr>
            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup Location:</td>
            <td style="padding: 10px 0; color: {COLORS['body']};">{item.location}</td>
        </tr>
        """

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Your Hold is Ready!</h2>
        <p>Hi {user.first_name},</p>
        <p>Great news! The item you placed on hold is now available for pickup.</p>

        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                {location_section}
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup By:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{expires_at_str}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            Please pick up your item by the date shown above. After this date,
            the hold will expire and the item will be made available to the next patron in line.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.account_holds)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Holds
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """

    return subject, html


def render_hold_expiring_email(user, item, hold, days_until_expiry: int) -> tuple:
    """Render hold expiring warning email with actual object data."""
    subject = f"Hold Expiring Soon: {item.title}"
    expires_at_str = hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "Soon"
    author_line = (
        f'<p style="color: {COLORS["text_light"]}; margin: 5px 0;">by {item.author}</p>'
        if item.author
        else ""
    )

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #E89B44;">Hold Expiring Soon</h2>
        <p>Hi {user.first_name},</p>
        <p>Your hold will expire in {days_until_expiry} day(s). Please pick up your item soon!</p>

        <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E89B44;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{item.title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Expires:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{expires_at_str}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            If you don't pick up this item before it expires, it will be made available to the next patron in line.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{routes.url(settings.frontend_url, routes.account_holds)}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View My Holds
            </a>
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is an automated notification. Please do not reply to this email.
        </p>
    </div>
    """

    return subject, html


# =============================================================================
# Payout Email Renderers
# =============================================================================


def render_payout_notification_email(
    author_name: str, amount: float, transfer_id: str,
    ebook_count: int, checkout_count: int
) -> tuple:
    """Render payout notification email."""
    from ...core.email import get_can_spam_footer

    subject = f"Royalty Payout Received - ${amount:.2f}"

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
                        View Your Stripe Dashboard &rarr;
                    </a>
                </p>

                {get_can_spam_footer(is_transactional=True)}
            </div>
        </body>
    </html>
    """

    return subject, html_body


def render_earnings_summary_email(
    author_name: str, period: str, total_checkouts: int,
    total_earnings: float, top_ebooks: list
) -> tuple:
    """Render earnings summary email."""
    from ...core.email import get_can_spam_footer

    period_name = period.capitalize()
    subject = f"Your {period_name} Royalty Earnings Summary"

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

                {get_can_spam_footer(is_transactional=True)}
            </div>
        </body>
    </html>
    """

    return subject, html_body


def render_payout_failed_email(
    author_name: str, amount: float, error_reason: str
) -> tuple:
    """Render payout failed notification email."""
    from ...core.email import get_can_spam_footer

    subject = "Royalty Payout Issue - Action May Be Required"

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

    return subject, html_body


# =============================================================================
# Template Provider (aggregates all domain templates)
# =============================================================================


class DomainTemplateProvider:
    """Provides notification templates for each domain."""

    @staticmethod
    def get_templates() -> Dict[NotificationType, NotificationTemplate]:
        """Get all notification templates."""
        return {
            # ==================================================================
            # LIBRARY PATRON CIRCULATION
            # ==================================================================
            NotificationType.CHECKOUT_RECEIPT: NotificationTemplate(
                subject="Checkout Receipt: {item_title}",
                body="Item {item_title} checked out. Due: {due_date}",
                html_body=render_checkout_receipt_html()
            ),

            NotificationType.DUE_DATE_REMINDER: NotificationTemplate(
                subject="Due Date Reminder: {item_title}",
                body="Item {item_title} is due in {days_until_due} day(s)",
                html_body=render_due_date_reminder_html()
            ),

            NotificationType.OVERDUE_NOTICE: NotificationTemplate(
                subject="Overdue Notice: {item_title}",
                body="Item {item_title} is {days_overdue} day(s) overdue",
                html_body=render_overdue_notice_html()
            ),

            NotificationType.HOLD_READY: NotificationTemplate(
                subject="Your Hold is Ready: {item_title}",
                body="Item {item_title} is ready for pickup until {expires_at}",
                html_body=render_hold_ready_html()
            ),

            NotificationType.HOLD_EXPIRING: NotificationTemplate(
                subject="Hold Expiring Soon: {item_title}",
                body="Your hold expires in {days_until_expiry} day(s)",
                html_body=render_hold_expiring_html()
            ),

            NotificationType.CLAIMS_RETURNED: NotificationTemplate(
                subject="Claims Returned Dispute - {patron_name}",
                body="Patron {patron_name} filed a claims returned dispute for {item_title}",
                html_body=render_claims_returned_html()
            ),

            # ==================================================================
            # MAKERSPACE
            # ==================================================================
            NotificationType.RESERVATION_CREATED: NotificationTemplate(
                subject="Makerspace Reservation Confirmed - {resource_name}",
                body="Your reservation for {resource_name} is confirmed for {start_time}"
            ),

            NotificationType.RESERVATION_REMINDER: NotificationTemplate(
                subject="Reminder: Makerspace Reservation Tomorrow - {resource_name}",
                body="Your reservation for {resource_name} is tomorrow at {start_time}"
            ),

            NotificationType.JOB_SUBMITTED: NotificationTemplate(
                subject="Job Submitted: {job_number}",
                body="Your job {job_number} has been submitted and is awaiting review"
            ),

            NotificationType.JOB_APPROVED: NotificationTemplate(
                subject="Job Approved: {job_number}",
                body="Great news! Your job {job_number} has been approved"
            ),

            NotificationType.JOB_REJECTED: NotificationTemplate(
                subject="Job Review Update: {job_number}",
                body="Your job {job_number} could not be approved. Reason: {rejection_reason}"
            ),

            NotificationType.JOB_READY_PICKUP: NotificationTemplate(
                subject="Ready for Pickup: {job_number}",
                body="Your print job {job_number} is ready for pickup"
            ),

            NotificationType.CERTIFICATION_EXPIRING: NotificationTemplate(
                subject="Certification Expiring Soon: {cert_type}",
                body="Your {cert_type} certification expires in {days_until_expiry} days"
            ),

            NotificationType.CERTIFICATION_COMPLETED: NotificationTemplate(
                subject="Congratulations! Certification Complete: {cert_type}",
                body="You've successfully completed your {cert_type} certification"
            ),

            # ==================================================================
            # HOME DELIVERY
            # ==================================================================
            NotificationType.DELIVERY_REMINDER: NotificationTemplate(
                subject="Reminder: Library Delivery Tomorrow",
                body="Your library delivery is scheduled for tomorrow at {time_window}",
                sms_body="Library delivery reminder: Tomorrow {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_SCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Scheduled",
                body="Delivery scheduled for {delivery_date} at {time_window}",
                sms_body="Library delivery scheduled for {delivery_date} between {time_window}."
            ),

            NotificationType.DELIVERY_RESCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Rescheduled",
                body="New date: {delivery_date} at {time_window} (was {original_date})"
            ),

            NotificationType.DELIVERY_OUT_FOR_DELIVERY: NotificationTemplate(
                subject="Your Library Delivery is On Its Way!",
                body="Estimated arrival: {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_COMPLETED: NotificationTemplate(
                subject="Your Library Delivery Has Arrived",
                body="{items_delivered} items delivered. Items due: {due_date}"
            ),

            NotificationType.ENROLLMENT_APPROVED: NotificationTemplate(
                subject="Welcome to Library HomeDelivery Services!",
                body="Your application approved. First delivery: {first_delivery_date}"
            ),

            # ==================================================================
            # ALERTS
            # ==================================================================
            NotificationType.PRIVACY_ALERT: NotificationTemplate(
                subject="Privacy Alert: {alert_type}",
                body="Alert severity: {severity}. Changes made: {change_count}"
            ),

            NotificationType.MODERATION_ALERT: NotificationTemplate(
                subject="Moderation Alert: {alert_type}",
                body="Pending items: {pending_count}. Overdue: {overdue_count}"
            ),

            # ==================================================================
            # EMERGENCY / PANIC ALERTS
            # ==================================================================
            NotificationType.PANIC_ALERT: NotificationTemplate(
                subject="🚨 URGENT: Staff Panic Alert - {alert_number}",
                body="PANIC ALERT triggered at {location}. Staff member {staff_name} needs immediate assistance. Alert #{alert_number} at {triggered_at}",
                html_body=render_panic_alert_html(),
                sms_body="🚨 URGENT: Panic alert at {location}. Staff: {staff_name}. Check app NOW. Alert #{alert_number}"
            ),

            # ==================================================================
            # REVIEW RESPONSES
            # ==================================================================
            NotificationType.REVIEW_RESPONSE: NotificationTemplate(
                subject="New Response to Your Review",
                body="{responder_name} responded to your review"
            ),

            # ==================================================================
            # PAYOUTS
            # ==================================================================
            NotificationType.PAYOUT_SENT: NotificationTemplate(
                subject="Royalty Payout Received - ${amount:.2f}",
                body="Your payout of ${amount:.2f} has been processed (ID: {transfer_id})"
            ),

            NotificationType.EARNINGS_SUMMARY: NotificationTemplate(
                subject="Your {period} Royalty Earnings Summary",
                body="Total earnings: ${total_earnings:.2f} from {total_checkouts} checkouts"
            ),
        }
