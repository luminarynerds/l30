import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import get_settings
from ....core.database import get_db
from ....models.overdrive import *
from ....models.user import User
from ....schemas.overdrive import *
from ....services.overdrive_service import *
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# =============================================================================

@router.get("/holds", response_model=List[OverDriveHoldResponse])
async def get_holds(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get patron's active OverDrive holds.

    Returns locally cached holds, synced from OverDrive.
    """
    # Try to sync from OverDrive if patron is authenticated
    patron_token = await get_patron_token(current_user, db)

    if patron_token:
        service = get_overdrive_service()
        try:
            od_holds = await service.get_patron_holds(patron_token)
            await _sync_holds_to_local(current_user.id, od_holds, db)
            await db.commit()
        except OverDriveError as e:
            logger.warning(f"Failed to sync holds: {e}")

    # Return local records
    result = await db.execute(
        select(OverDriveHold).where(
            OverDriveHold.user_id == current_user.id,
            OverDriveHold.status.in_([
                OverDriveHoldStatus.pending,
                OverDriveHoldStatus.ready,
                OverDriveHoldStatus.suspended,
            ]),
        ).order_by(OverDriveHold.position)
    )
    holds = result.scalars().all()

    return [
        OverDriveHoldResponse(
            id=h.id,
            overdrive_hold_id=h.overdrive_hold_id,
            overdrive_id=h.overdrive_product_id,
            title=h.title,
            author=h.author,
            cover_url=h.cover_url,
            format=h.format,
            status=h.status,
            position=h.position,
            total_holds=h.total_holds,
            estimated_wait_days=h.estimated_wait_days,
            notification_email=h.notification_email,
            is_suspended=h.is_suspended,
            suspended_until=h.suspended_until,
            ready_at=h.ready_at,
            expires_at=h.expires_at,
            created_at=h.created_at,
        )
        for h in holds
    ]


@router.post("/holds", response_model=OverDriveHoldResponse, status_code=status.HTTP_201_CREATED)
async def place_hold(
    hold_request: OverDriveHoldRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Place a hold on an OverDrive title.

    Patron will be notified when the title becomes available.
    """
    patron_token = await get_patron_token(current_user, db)

    if not patron_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please authenticate with your library card first",
            headers={"X-OverDrive-Auth-Required": "true"},
        )

    service = get_overdrive_service()

    try:
        result = await service.place_hold(
            patron_token=patron_token,
            product_id=hold_request.overdrive_id,
            email_address=hold_request.email,
        )

        # Get product details for metadata
        product = await service.get_product_details(hold_request.overdrive_id)

        # Create local record
        hold = OverDriveHold(
            user_id=current_user.id,
            overdrive_hold_id=result.get("reserveId") or result.get("id"),
            overdrive_product_id=hold_request.overdrive_id,
            title=product.get("title", "Unknown Title") if product else "Unknown Title",
            author=product.get("primaryCreator", {}).get("name") if product else None,
            cover_url=product.get("images", {}).get("cover300Wide", {}).get("href") if product else None,
            status=OverDriveHoldStatus.pending,
            position=result.get("holdListPosition"),
            total_holds=result.get("numberOfHolds"),
            estimated_wait_days=result.get("estimatedWaitDays"),
            notification_email=hold_request.email,
            synced_at=utc_now(),
        )
        db.add(hold)
        await db.commit()
        await db.refresh(hold)

        return OverDriveHoldResponse(
            id=hold.id,
            overdrive_hold_id=hold.overdrive_hold_id,
            overdrive_id=hold.overdrive_product_id,
            title=hold.title,
            author=hold.author,
            cover_url=hold.cover_url,
            status=hold.status,
            position=hold.position,
            total_holds=hold.total_holds,
            estimated_wait_days=hold.estimated_wait_days,
            notification_email=hold.notification_email,
            created_at=hold.created_at,
        )

    except OverDriveError as e:
        logger.error(f"Place hold failed: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


@router.delete("/holds/{hold_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """Cancel an OverDrive hold."""
    result = await db.execute(
        select(OverDriveHold).where(
            OverDriveHold.id == hold_id,
            OverDriveHold.user_id == current_user.id,
        )
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hold not found",
        )

    if hold.status not in [OverDriveHoldStatus.pending, OverDriveHoldStatus.suspended]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Hold cannot be cancelled",
        )

    patron_token = await get_patron_token(current_user, db)

    if not patron_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please re-authenticate with your library card",
        )

    service = get_overdrive_service()

    try:
        success = await service.cancel_hold(patron_token, hold.overdrive_hold_id)

        if success:
            hold.status = OverDriveHoldStatus.cancelled
            await db.commit()
            return None
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to cancel hold",
            )

    except OverDriveError as e:
        logger.error(f"Cancel hold failed: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


