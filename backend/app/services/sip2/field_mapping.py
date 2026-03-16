"""
SIP2 Service

Handles SIP2 protocol business logic for self-checkout kiosk integration.
Integrates with existing circulation services for checkout, checkin, and renewal operations.
"""

import hashlib
import secrets
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.logging import get_logger
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.sip2 import SIP2CommandType, SIP2Transaction
from ...models.user import PatronStatus, User
from ..checkout_service import create_checkout, renew_checkout, return_checkout
from ..fine_service import get_user_fines_summary
from .messages import (
    SIP2Command,
    SIP2FieldID,
    SIP2Message,
    SIP2Parser,
    SIP2ResponseBuilder,
    format_sip2_date,
    verify_checksum,
)

# Lazy import to avoid circular dependency
_place_hold = None


def _get_place_hold():
    global _place_hold
    if _place_hold is None:
        from ..unified_circulation_service import place_hold
        _place_hold = place_hold
    return _place_hold

logger = get_logger(__name__)
settings = get_settings()



class SIP2FieldMapping:
    """
    Maps SIP2 fields to internal data model fields.

    This class provides configuration for how SIP2 protocol fields
    correspond to the library system's data model.
    """

    # Patron field mappings
    PATRON_ID_FIELD = "library_card"  # Use library_card as SIP2 patron ID
    PATRON_NAME_FORMAT = "{last_name}, {first_name}"

    # Item field mappings
    ITEM_ID_FIELD = "id"  # Use item ID or barcode
    ITEM_TITLE_FIELD = "title"

    # Status mappings
    ITEM_STATUS_TO_SIP2 = {
        ItemStatus.available: 3,  # Available
        ItemStatus.checked_out: 4,  # Charged
        ItemStatus.on_hold: 8,  # Waiting on hold shelf
        ItemStatus.in_transit: 10,  # In transit
        ItemStatus.lost: 12,  # Lost
        ItemStatus.damaged: 1,  # Other
        ItemStatus.damaged_withdrawn: 1,  # Other
        ItemStatus.claims_returned: 9,  # Returned
        ItemStatus.lost_by_patron: 12,  # Lost
        ItemStatus.lost_in_transit: 12,  # Lost
        ItemStatus.damaged_repairable: 6,  # In process
        ItemStatus.in_mending: 6,  # In process
    }

    # Media type mappings
    ITEM_TYPE_TO_MEDIA = {
        "book": "001",  # Book
        "audiobook": "006",  # Audio
        "dvd": "005",  # Video tape
        "cd": "006",  # Audio
        "magazine": "002",  # Magazine
        "ebook": "001",  # Book (electronic)
        "other": "000",  # Other
    }


class SIP2Session:
    """Represents an authenticated SIP2 terminal session."""

    def __init__(
        self,
        session_id: str,
        terminal_id: str,
        institution_id: str,
        authenticated: bool = False,
    ):
        self.session_id = session_id
        self.terminal_id = terminal_id
        self.institution_id = institution_id
        self.authenticated = authenticated
        self.created_at = datetime.now(timezone.utc)
        self.last_activity = datetime.now(timezone.utc)
        self.transaction_count = 0

    def update_activity(self) -> None:
        """Update last activity timestamp."""
        self.last_activity = datetime.now(timezone.utc)
        self.transaction_count += 1


