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

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.sendgrid.com/v3/mail/send",
                headers={
                    "Authorization": f"Bearer {settings.sendgrid_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            return response.status_code in (200, 201, 202)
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
