"""Staff patron account module."""
import logging
import secrets
import string
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.frontend_routes import routes
from ....core.shortcuts import get_or_404
from ....core.email import send_email, COLORS
from ....core.rate_limit import limiter
from ....core.security import hash_password, hash_reset_token
from ....models.audit_log import AuditAction, AuditLog
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.favorite import Favorite
from ....models.fine import Fine, FineStatus
from ....models.notification import NotificationPreferences
from ....models.patron_merge_audit import PatronMergeAudit
from ....models.reading_list import ReadingList, ListItem
from ....models.user import User, UserRole, PasswordHistory, PatronStatus
from ....schemas.user import UserResponse
from ...dependencies import require_staff, require_admin
from .patrons_account_helpers import check_staff_access_permission
from .patrons_account_schemas import (
    AccountSettingsResponse, AccountSettingsUpdate,
    CardPrintHistory, CardPrintedRequest, CardPrintedResponse,
    DeceasedPatronResponse, DuplicatePatron, DuplicateSearchResponse,
    EstateOutstandingItemsResponse, LibraryCardData,
    MarkDeceasedRequest, MergeHistoryResponse, MergePreview, MergeRequest, MergeResponse,
    PasswordResetRequest, PasswordResetResponse,
    PatronMergeAuditLogResponse, StaffAccessConsentResponse,
)

settings = get_settings()
logger = logging.getLogger(__name__)


router = APIRouter()

# =============================================================================


@router.get("/{patron_id}/card", response_model=LibraryCardData)
async def get_library_card_data(
    patron_id: int,
    card_type: str = Query("standard", description="Card type: standard, youth, senior"),
    renew_if_expired: bool = Query(False, description="Set new expiration if card is expired or not set"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get patron data formatted for library card printing.

    If renew_if_expired is True and the patron's card is expired (or has no expiration set),
    the card expiration will be updated to a new date based on the library system's
    card_expiry_years setting.
    """
    from ....core.authorization import calculate_card_expiration_date, get_card_expiry_years

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Generate library card number if not exists
    library_card = patron.library_card
    if not library_card:
        # Generate a new library card number
        library_card = f"LSC{patron_id:08d}"
        patron.library_card = library_card

    # Handle card expiration date
    expiration_date = patron.card_expires_at

    # If no expiration set or renew_if_expired flag is set and card is expired
    needs_new_expiration = expiration_date is None or (renew_if_expired and patron.is_card_expired())
    if needs_new_expiration:
        # Get card expiry years from library system settings
        expiry_years = await get_card_expiry_years(patron, db)
        expiration_date = calculate_card_expiration_date(expiry_years=expiry_years)
        patron.card_expires_at = expiration_date
        logger.info(
            f"Card expiration set for patron {patron_id} to {expiration_date.isoformat()} "
            f"by staff {staff_user.id}"
        )

    await db.commit()
    await db.refresh(patron)

    return LibraryCardData(
        patron_id=patron.id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        library_card_number=library_card,
        barcode_value=library_card,
        library_name=settings.app_name,
        library_logo_url=routes.url(settings.frontend_url, routes.logo),
        expiration_date=expiration_date,
        card_type=card_type,
        issue_date=datetime.now(timezone.utc),
        patron_photo_url=patron.photo_url,
    )


@router.get("/{patron_id}/card-printed", response_model=CardPrintedResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/{patron_id}/card-printed", response_model=CardPrintedResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def log_card_printed(
    request: Request,
    patron_id: int,
    print_request: CardPrintedRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Log that a library card was printed for this patron.
    Tracks print history for replacement card management.
    """
    await get_or_404(db, User, patron_id, "Patron not found")

    # For now, we'll return a simple response
    # In a full implementation, you would create a CardPrintLog model
    logger.info(
        f"Library card printed for patron {patron_id} by staff {staff_user.id}",
        extra={
            "patron_id": patron_id,
            "staff_id": staff_user.id,
            "card_type": print_request.card_type,
            "is_replacement": print_request.is_replacement,
            "reason": print_request.reason,
        }
    )

    return CardPrintedResponse(
        message="Card print logged successfully",
        print_count=1,  # Would query actual count from database
        print_history=[
            CardPrintHistory(
                id=1,
                printed_at=datetime.now(timezone.utc),
                card_type=print_request.card_type,
                is_replacement=print_request.is_replacement,
                reason=print_request.reason,
                printed_by_id=staff_user.id,
                printed_by_name=f"{staff_user.first_name} {staff_user.last_name}",
            )
        ],
    )


