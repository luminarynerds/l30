import base64
from typing import Optional

import httpx

from .config import get_settings
from .logging import get_logger

settings = get_settings()
logger = get_logger(__name__)

# Design system color constants
COLORS = {
    "heading": "#2C1810",
    "body": "#5C4F3D",
    "button": "#E89B44",
    "button_hover": "#D68533",
    "border": "#F0EDE8",
    "divider": "#E5E0D8",
    "text_light": "#8B7B6A",
}


async def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    attachment_data: Optional[bytes] = None,
    attachment_filename: Optional[str] = None,
) -> bool:
    """Send email via SendGrid API with optional PDF attachment.

    Args:
        to_email: Recipient email address
        subject: Email subject
        html_content: HTML body content
        attachment_data: Optional PDF bytes to attach
        attachment_filename: Optional filename for attachment

    Returns True if email was sent successfully, False otherwise.
    """
    if not settings.sendgrid_api_key:
        logger.info(
            "SendGrid not configured - email not sent",
            extra={"to_email": to_email, "subject": subject, "attachment": attachment_filename},
        )
        return True  # Return True in dev mode so flow continues

    try:
        # Build email payload
        payload = {
            "personalizations": [{"to": [{"email": to_email}]}],
            "from": {"email": settings.from_email, "name": settings.app_name},
            "subject": subject,
            "content": [{"type": "text/html", "value": html_content}],
        }

        # Add attachment if provided
        if attachment_data and attachment_filename:
            encoded = base64.b64encode(attachment_data).decode()
            payload["attachments"] = [
                {
                    "content": encoded,
                    "filename": attachment_filename,
                    "type": "application/pdf",
                    "disposition": "attachment",
                }
            ]

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://api.sendgrid.com/v3/mail/send",
                headers={
                    "Authorization": f"Bearer {settings.sendgrid_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            return response.status_code in (200, 201, 202)
    except httpx.TimeoutException:
        logger.warning(
            "Email send timeout",
            extra={"to_email": to_email, "subject": subject},
        )
        return False
    except httpx.RequestError as e:
        logger.error(
            "Email request error",
            extra={"to_email": to_email, "subject": subject, "error": str(e)},
        )
        return False
    except Exception as e:
        logger.error(
            "Failed to send email",
            extra={"to_email": to_email, "subject": subject, "error": str(e)},
            exc_info=True,
        )
        return False


async def send_password_reset_email(
    to_email: str, reset_token: str, first_name: str
) -> bool:
    """Send password reset email."""
    reset_url = f"{settings.frontend_url}/reset-password?token={reset_token}"

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Password Reset Request</h2>
        <p>Hi {first_name},</p>
        <p>We received a request to reset your password for your {settings.app_name} account.</p>
        <p>Click the button below to reset your password:</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{reset_url}" 
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                Reset Password
            </a>
        </p>
        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            This link will expire in 1 hour. If you didn't request this reset, 
            you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, "Reset Your Password", html)


async def send_verification_email(
    to_email: str, verification_token: str, first_name: str
) -> bool:
    """Send email verification email."""
    verify_url = f"{settings.frontend_url}/verify-email?token={verification_token}"

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Verify Your Email</h2>
        <p>Hi {first_name},</p>
        <p>Welcome to {settings.app_name}! Please verify your email address to complete your registration.</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{verify_url}" 
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                Verify Email
            </a>
        </p>
        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            If you didn't create an account with us, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, "Verify Your Email Address", html)


async def send_hold_ready_notification(
    to_email: str,
    first_name: str,
    book_title: str,
    book_author: str | None,
    pickup_location: str | None,
    expires_at: str,
) -> bool:
    """Send notification when a hold becomes ready for pickup.

    Args:
        to_email: Patron's email address
        first_name: Patron's first name
        book_title: Title of the book that's ready
        book_author: Author of the book (optional)
        pickup_location: Pickup location (optional)
        expires_at: Formatted expiration date string

    Returns True if email was sent successfully, False otherwise.
    """
    holds_url = f"{settings.frontend_url}/my-account/holds"
    author_line = f"<p style=\"color: {COLORS['text_light']}; margin: 5px 0;\">by {book_author}</p>" if book_author else ""
    location_section = f"""
        <tr>
            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup Location:</td>
            <td style="padding: 10px 0; color: {COLORS['body']};">{pickup_location}</td>
        </tr>""" if pickup_location else ""

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Your Hold is Ready!</h2>
        <p>Hi {first_name},</p>
        <p>Great news! The item you placed on hold is now available for pickup.</p>

        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">{book_title}</h3>
            {author_line}

            <table style="width: 100%; margin-top: 15px;">
                {location_section}
                <tr>
                    <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Pickup By:</td>
                    <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{expires_at}</td>
                </tr>
            </table>
        </div>

        <p style="color: {COLORS['body']};">
            Please pick up your item by the date shown above. After this date,
            the hold will expire and the item will be made available to the next patron in line.
        </p>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{holds_url}"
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

    return await send_email(to_email, f"Your Hold is Ready: {book_title}", html)


async def send_deletion_request_email(
    to_email: str,
    first_name: str,
    deletion_date: str,
    cancel_url: str,
) -> bool:
    """Send confirmation email when account deletion is requested.

    Args:
        to_email: Patron's email address
        first_name: Patron's first name
        deletion_date: Formatted date when account will be deleted
        cancel_url: URL to cancel the deletion request

    Returns True if email was sent successfully, False otherwise.
    """
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Account Deletion Request Received</h2>
        <p>Hi {first_name},</p>
        <p>We've received your request to delete your {settings.app_name} account.</p>

        <div style="background-color: #FFF3CD; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FFC107;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">Important Information</h3>
            <p style="margin-bottom: 10px;"><strong>Your account will be permanently deleted on:</strong></p>
            <p style="font-size: 18px; color: #C0392B; font-weight: bold;">{deletion_date}</p>
        </div>

        <h3 style="color: {COLORS['heading']};">What happens next?</h3>
        <ul style="color: {COLORS['body']}; line-height: 1.8;">
            <li>You have <strong>30 days</strong> to cancel this request</li>
            <li>You can still log in and use your account during this period</li>
            <li>We recommend downloading your data before deletion</li>
            <li>After deletion, you cannot recover your account</li>
        </ul>

        <h3 style="color: {COLORS['heading']};">What will be deleted?</h3>
        <ul style="color: {COLORS['body']}; line-height: 1.8;">
            <li>Personal information (name, email, phone, address)</li>
            <li>Reading history and preferences</li>
            <li>Holds history and favorites</li>
            <li>Reading lists and achievements</li>
        </ul>

        <h3 style="color: {COLORS['heading']};">What will be retained (anonymized)?</h3>
        <ul style="color: {COLORS['body']}; line-height: 1.8;">
            <li>Anonymized circulation statistics (for library analytics)</li>
            <li>Financial records (legal requirement)</li>
        </ul>

        <p style="text-align: center; margin: 30px 0;">
            <a href="{cancel_url}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                Cancel Deletion Request
            </a>
        </p>

        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            Changed your mind? Click the button above or log into your account to cancel this request.
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            If you did not request this deletion, please contact us immediately at (613) 555-1234.
        </p>
    </div>
    """

    return await send_email(to_email, "Account Deletion Request Confirmation", html)


async def send_deletion_cancelled_email(
    to_email: str,
    first_name: str,
) -> bool:
    """Send confirmation email when account deletion is cancelled.

    Args:
        to_email: Patron's email address
        first_name: Patron's first name

    Returns True if email was sent successfully, False otherwise.
    """
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Account Deletion Cancelled</h2>
        <p>Hi {first_name},</p>
        <p>Good news! Your account deletion request has been cancelled.</p>

        <div style="background-color: #D4EDDA; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28A745;">
            <p style="color: #155724; margin: 0;">
                <strong>Your {settings.app_name} account is safe and will remain active.</strong>
            </p>
        </div>

        <p style="color: {COLORS['body']};">
            All your data, reading history, and preferences have been preserved.
            You can continue using your account as normal.
        </p>

        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            If you didn't cancel this request, or if you have any concerns,
            please contact us at (613) 555-1234.
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, "Account Deletion Cancelled", html)


async def send_deletion_complete_email(
    to_email: str,
    first_name: str,
) -> bool:
    """Send final confirmation email when account has been deleted.

    This is sent just before the account is permanently deleted.

    Args:
        to_email: Patron's email address (sent before deletion)
        first_name: Patron's first name

    Returns True if email was sent successfully, False otherwise.
    """
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Account Deletion Complete</h2>
        <p>Hi {first_name},</p>
        <p>As requested, your {settings.app_name} account has been permanently deleted.</p>

        <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: {COLORS['heading']}; margin-top: 0;">What has been removed:</h3>
            <ul style="color: {COLORS['body']}; line-height: 1.8;">
                <li>Your personal information (name, email, phone, address)</li>
                <li>Reading history and preferences</li>
                <li>Holds history and favorites</li>
                <li>Reading lists and achievements</li>
                <li>All login credentials and sessions</li>
            </ul>
        </div>

        <p style="color: {COLORS['body']};">
            For fraud prevention, this email address cannot be used to create a new account
            for <strong>90 days</strong>.
        </p>

        <p style="color: {COLORS['body']};">
            We're sorry to see you go. If you'd like to use {settings.app_name} again
            in the future, you're welcome to create a new account after the waiting period.
        </p>

        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            Thank you for being a part of our library community.
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">
            {settings.app_name}<br>
            This is a final confirmation. You do not need to take any action.
        </p>
    </div>
    """

    return await send_email(to_email, "Your Account Has Been Deleted", html)


async def send_staff_deletion_notification_email(
    to_email: str,
    first_name: str,
    staff_name: str,
    deletion_date: str,
    reason: str | None = None,
) -> bool:
    """Send notification email when staff initiates account deletion.

    Args:
        to_email: Patron's email address
        first_name: Patron's first name
        staff_name: Name of staff member who processed the request
        deletion_date: Formatted date when account will be deleted
        reason: Optional reason for deletion

    Returns True if email was sent successfully, False otherwise.
    """
    reason_section = ""
    if reason:
        reason_section = f"""
        <p style="color: {COLORS['body']};"><strong>Reason provided:</strong> {reason}</p>
        """

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Account Deletion Request Processed</h2>
        <p>Hi {first_name},</p>
        <p>Per your request, a staff member has initiated the deletion of your {settings.app_name} account.</p>

        <div style="background-color: #FFF3CD; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FFC107;">
            <p style="margin-bottom: 10px;"><strong>Processed by:</strong> {staff_name}</p>
            <p style="margin-bottom: 10px;"><strong>Account deletion scheduled for:</strong></p>
            <p style="font-size: 18px; color: #C0392B; font-weight: bold;">{deletion_date}</p>
            {reason_section}
        </div>

        <h3 style="color: {COLORS['heading']};">Important Information</h3>
        <ul style="color: {COLORS['body']}; line-height: 1.8;">
            <li>You have <strong>30 days</strong> to cancel this request</li>
            <li>Contact the library at (613) 555-1234 to cancel</li>
            <li>We recommend downloading your data before deletion</li>
        </ul>

        <p style="color: {COLORS['text_light']}; font-size: 14px;">
            If you did not request this deletion, please contact the library immediately.
        </p>

        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, "Account Deletion Request Processed", html)


async def send_indie_review_notification(
    to_email: str,
    first_name: str,
    book_title: str,
    decision: str,
    notes: Optional[str] = None,
    rejection_reason: Optional[str] = None,
) -> bool:
    """Send indie ebook review status notification to author."""
    status_label = decision.replace("_", " ").title()
    dashboard_url = f"{settings.frontend_url}/indie/dashboard"
    notes_section = f"""
        <p style="color: {COLORS['body']}; margin-top: 16px;">
            Reviewer notes: {notes}
        </p>
    """ if notes else ""
    rejection_section = f"""
        <p style="color: #B91C1C; margin-top: 12px;">
            Reason: {rejection_reason}
        </p>
    """ if rejection_reason else ""

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Indie Ebook Review Update</h2>
        <p>Hi {first_name},</p>
        <p>Your submission for <strong>{book_title}</strong> has been reviewed.</p>
        <div style="background-color: {COLORS['border']}; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: {COLORS['body']};">
                Status: <strong>{status_label}</strong>
            </p>
            {rejection_section}
            {notes_section}
        </div>
        <p style="color: {COLORS['body']};">
            You can view details and next steps from your author dashboard.
        </p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{dashboard_url}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View Author Dashboard
            </a>
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, f"Indie ebook review update: {status_label}", html)


async def send_indie_author_verification_notification(
    to_email: str,
    first_name: str,
    decision: str,
    notes: Optional[str] = None,
) -> bool:
    """Send author verification status notification."""
    status_label = decision.replace("_", " ").title()
    dashboard_url = f"{settings.frontend_url}/indie/dashboard"
    notes_section = f"""
        <p style="color: {COLORS['body']}; margin-top: 16px;">
            Notes from staff: {notes}
        </p>
    """ if notes else ""

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: {COLORS['heading']};">Indie Author Verification Update</h2>
        <p>Hi {first_name},</p>
        <p>Your author verification status is now: <strong>{status_label}</strong></p>
        {notes_section}
        <p style="color: {COLORS['body']};">
            You can view your profile and next steps in your author dashboard.
        </p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{dashboard_url}"
               style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
                View Author Dashboard
            </a>
        </p>
        <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
        <p style="color: {COLORS['text_light']}; font-size: 12px;">{settings.app_name}</p>
    </div>
    """

    return await send_email(to_email, f"Author verification status: {status_label}", html)
