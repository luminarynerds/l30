"""Email service wrapper.

Re-exports send_email from core.email for backward compatibility.
"""

from ..core.email import send_email

__all__ = ["send_email"]
