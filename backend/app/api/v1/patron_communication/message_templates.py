"""
Patron Communication API Endpoints

Staff-only endpoints for managing:
- Patron notes (internal staff notes)
- Patron messages (email/SMS communication history)
"""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.patron_communication import (
    MessageChannel,
    MessageType,
    NoteCategory,
    NotePriority,
    PatronMessage,
    PatronNote,
    NoteAudit,
    NoteTemplate,
    PatronPreference,
)
from ....models.user import User, UserRole
from ..dependencies import require_staff


router = APIRouter()


MESSAGE_TEMPLATES = {
    MessageType.OVERDUE_NOTICE: {
        "name": "Overdue Notice",
        "subject": "Library Items Overdue - Action Required",
        "body": """Dear {patron_name},

This is a reminder that you have library items that are currently overdue.

Please return these items as soon as possible to avoid additional late fees.

If you have any questions or need to renew your items, please contact us at the library or visit your account online.

Thank you,
Bébé Memorial Library""",
    },
    MessageType.HOLD_READY: {
        "name": "Hold Ready for Pickup",
        "subject": "Your Library Hold is Ready for Pickup",
        "body": """Dear {patron_name},

Great news! An item you placed on hold is now ready for pickup at the library.

Please pick up your item within 7 days to avoid it being returned to the shelf.

If you are unable to pick up your hold, please contact us or cancel the hold through your account.

Thank you,
Bébé Memorial Library""",
    },
    MessageType.FINE_REMINDER: {
        "name": "Fine Reminder",
        "subject": "Outstanding Library Fines - Reminder",
        "body": """Dear {patron_name},

This is a reminder that you have an outstanding fine balance of {fine_amount} on your library account.

To continue enjoying full library privileges, please pay your fines at your earliest convenience.

You can pay in person at the library or contact us to discuss payment options.

Thank you,
Bébé Memorial Library""",
    },
    MessageType.ACCOUNT_BLOCKED: {
        "name": "Account Blocked Notice",
        "subject": "Your Library Account Has Been Blocked",
        "body": """Dear {patron_name},

Your library account has been temporarily blocked.

This may be due to overdue materials, outstanding fines, or other account issues.

Please contact the library to resolve this matter and restore your borrowing privileges.

Thank you,
Bébé Memorial Library""",
    },
    MessageType.WELCOME_NEW_PATRON: {
        "name": "Welcome New Patron",
        "subject": "Welcome to Bébé Memorial Library!",
        "body": """Dear {patron_name},

Welcome to the Bébé Memorial Library! We're excited to have you as a new patron.

With your library card, you can:
- Borrow books, audiobooks, and other materials
- Access our digital resources and e-books
- Attend library programs and events
- Use our computers and WiFi

Visit us to explore all that your library has to offer!

Thank you,
Bébé Memorial Library""",
    },
}


