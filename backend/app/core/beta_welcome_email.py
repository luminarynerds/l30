"""Beta welcome email - send to new beta testers with getting-started guide."""

from ..core.config import get_settings
from ..core.email import send_email, _base_email_template

settings = get_settings()


async def send_beta_welcome_email(to_email: str, invite_code: str, user_name: str = "there") -> bool:
    """Send welcome email to a new beta tester."""

    base_url = settings.frontend_url if hasattr(settings, 'frontend_url') else "https://littleschitt.com"

    html = _base_email_template(f"""
    <tr>
        <td style="padding: 40px 30px;">
            <h1 style="color: #1a1a1a; font-size: 24px; margin: 0 0 20px 0;">
                Welcome to the Beta, {user_name}!
            </h1>
            <p style="color: #4a4a4a; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                You're one of the first people to explore the new Little Schitt Creek Regional Library
                digital experience. We built this for our community, and your feedback will directly
                shape what it becomes.
            </p>

            <h2 style="color: #1a1a1a; font-size: 18px; margin: 30px 0 15px 0;">Getting Started</h2>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 25px;">
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #eee;">
                        <strong style="color: #e67e22;">1.</strong>
                        <strong> Browse the Catalog</strong>
                        <br/><span style="color: #666; font-size: 14px;">Search for books, audiobooks, and digital resources</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #eee;">
                        <strong style="color: #e67e22;">2.</strong>
                        <strong> Check Out Events</strong>
                        <br/><span style="color: #666; font-size: 14px;">See what's happening at the library this month</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #eee;">
                        <strong style="color: #e67e22;">3.</strong>
                        <strong> Explore Your Account</strong>
                        <br/><span style="color: #666; font-size: 14px;">Manage holds, reading history, and preferences</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 12px 0;">
                        <strong style="color: #e67e22;">4.</strong>
                        <strong> Send Us Feedback</strong>
                        <br/><span style="color: #666; font-size: 14px;">Found a bug? Have an idea? We want to hear it all.</span>
                    </td>
                </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                    <td align="center" style="padding: 10px 0;">
                        <a href="{base_url}/catalog"
                           style="display: inline-block; padding: 14px 32px; background-color: #e67e22; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                            Start Exploring
                        </a>
                    </td>
                </tr>
                <tr>
                    <td align="center" style="padding: 10px 0;">
                        <a href="{base_url}/feedback"
                           style="display: inline-block; padding: 12px 28px; border: 2px solid #e67e22; color: #e67e22; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px;">
                            Send Feedback
                        </a>
                    </td>
                </tr>
            </table>

            <p style="color: #999; font-size: 13px; margin-top: 30px; text-align: center;">
                This is a beta release. Things may break. That's okay. Your reports help us fix them.
            </p>
        </td>
    </tr>
    """)

    return await send_email(
        to_email=to_email,
        subject="Welcome to the Little Schitt Creek Library Beta!",
        html_content=html,
        categories=["beta_welcome"],
    )
