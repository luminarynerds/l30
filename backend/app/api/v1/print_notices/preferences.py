from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....utils.range_response import create_range_response
from ....models.print_notice import *
from ....models.user import AddressStatus, NoticePreference, User, UserRole
from ....schemas.print_notice import *
from ....services.address_service import validate_address
from ....services.print_notice_service import PrintNoticeService
from ..dependencies import require_staff

router = APIRouter()

# =============================================================================

@router.get("/patrons/{patron_id}/notice-preference")
@router.put("/patrons/{patron_id}/notice-preference")
async def update_patron_notice_preference(
    patron_id: int,
    preference_data: PatronNoticePreferenceUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update a patron's notice delivery preference.

    If setting to 'print', address fields should be provided.
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    patron.notice_preference = preference_data.notice_preference

    # Update address if provided
    if preference_data.address_line1:
        patron.address_line1 = preference_data.address_line1
    if preference_data.address_line2 is not None:
        patron.address_line2 = preference_data.address_line2
    if preference_data.city:
        patron.city = preference_data.city
    if preference_data.state:
        patron.state = preference_data.state
    if preference_data.zip_code:
        patron.zip_code = preference_data.zip_code

    # If setting to print, validate address
    if preference_data.notice_preference == NoticePreference.PRINT:
        if not all([patron.address_line1, patron.city, patron.state, patron.zip_code]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Complete mailing address required for print notices"
            )

        validation = validate_address(
            patron.address_line1,
            patron.address_line2,
            patron.city,
            patron.state,
            patron.zip_code,
            patron.country or "USA"
        )

        if not validation.is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid address: {', '.join(validation.errors)}"
            )

        # Mark as unverified until mail is successfully delivered
        patron.address_status = AddressStatus.UNVERIFIED

    await db.commit()

    return {"message": "Notice preference updated successfully"}


@router.get("/patrons/{patron_id}/address-status")
@router.put("/patrons/{patron_id}/address-status")
async def update_patron_address_status(
    patron_id: int,
    status_data: PatronAddressStatusUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update a patron's address verification status.

    Used after mail delivery confirmation or returned mail.
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    patron.address_status = status_data.address_status

    if status_data.address_status == AddressStatus.VALID:
        patron.address_verified_at = datetime.now(timezone.utc)
    elif status_data.address_status == AddressStatus.RETURNED_MAIL:
        patron.address_returned_mail_count += 1
        patron.address_last_returned_at = datetime.now(timezone.utc)

    await db.commit()

    return {"message": "Address status updated successfully"}


