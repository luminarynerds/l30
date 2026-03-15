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

@router.get("/checkouts", response_model=List[OverDriveCheckoutResponse])
async def get_checkouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get patron's active OverDrive checkouts.

    Returns locally cached checkouts, synced from OverDrive.
    """
    # First, try to sync from OverDrive if patron is authenticated
    patron_token = await get_patron_token(current_user, db)

    if patron_token:
        service = get_overdrive_service()
        try:
            od_checkouts = await service.get_patron_checkouts(patron_token)
            await _sync_checkouts_to_local(current_user.id, od_checkouts, db)
            await db.commit()
        except OverDriveError as e:
            logger.warning(f"Failed to sync checkouts: {e}")

    # Return local records
    result = await db.execute(
        select(OverDriveCheckout).where(
            OverDriveCheckout.user_id == current_user.id,
            OverDriveCheckout.status == OverDriveCheckoutStatus.active,
        ).order_by(OverDriveCheckout.expires_at)
    )
    checkouts = result.scalars().all()

    return [
        OverDriveCheckoutResponse(
            id=c.id,
            overdrive_checkout_id=c.overdrive_checkout_id,
            overdrive_id=c.overdrive_product_id,
            title=c.title,
            author=c.author,
            cover_url=c.cover_url,
            format=c.format,
            status=c.status,
            checked_out_at=c.checked_out_at,
            expires_at=c.expires_at,
            returned_at=c.returned_at,
            download_url=c.download_url,
        )
        for c in checkouts
    ]


@router.post("/checkouts", response_model=OverDriveCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_title(
    checkout_request: OverDriveCheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Checkout an OverDrive title.

    Requires patron to be authenticated with OverDrive.
    Patron clicks "Borrow" → redirects to authenticate if needed →
    completes checkout via OverDrive API.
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
        # Execute checkout via OverDrive API
        result = await service.checkout_title(
            patron_token=patron_token,
            product_id=checkout_request.overdrive_id,
            format_type=checkout_request.format_type.value,
            lending_period_days=checkout_request.lending_period_days,
        )

        # Get product details for metadata
        product = await service.get_product_details(checkout_request.overdrive_id)

        # Create local record
        checkout = OverDriveCheckout(
            user_id=current_user.id,
            overdrive_checkout_id=result.get("reserveId") or result.get("id"),
            overdrive_product_id=checkout_request.overdrive_id,
            title=product.get("title", "Unknown Title") if product else "Unknown Title",
            author=product.get("primaryCreator", {}).get("name") if product else None,
            cover_url=product.get("images", {}).get("cover300Wide", {}).get("href") if product else None,
            format=checkout_request.format_type.value,
            status=OverDriveCheckoutStatus.active,
            checked_out_at=utc_now(),
            expires_at=datetime.fromisoformat(
                result.get("expires", "").replace("Z", "+00:00")
            ) if result.get("expires") else utc_now() + timedelta(days=settings.overdrive_default_loan_days),
            download_url=result.get("links", {}).get("downloadRedirect", {}).get("href"),
            synced_at=utc_now(),
        )
        db.add(checkout)
        await db.commit()
        await db.refresh(checkout)

        return OverDriveCheckoutResponse(
            id=checkout.id,
            overdrive_checkout_id=checkout.overdrive_checkout_id,
            overdrive_id=checkout.overdrive_product_id,
            title=checkout.title,
            author=checkout.author,
            cover_url=checkout.cover_url,
            format=checkout.format,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            expires_at=checkout.expires_at,
            download_url=checkout.download_url,
        )

    except OverDriveError as e:
        logger.error(f"Checkout failed: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


@router.post("/checkouts/{checkout_id}/return")
async def return_title(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Return an OverDrive checkout early.

    Returns the title before the loan expires.
    """
    # Get local checkout record
    result = await db.execute(
        select(OverDriveCheckout).where(
            OverDriveCheckout.id == checkout_id,
            OverDriveCheckout.user_id == current_user.id,
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Checkout not found",
        )

    if checkout.status != OverDriveCheckoutStatus.active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Checkout is not active",
        )

    patron_token = await get_patron_token(current_user, db)

    if not patron_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please re-authenticate with your library card",
        )

    service = get_overdrive_service()

    try:
        success = await service.return_title(patron_token, checkout.overdrive_checkout_id)

        if success:
            checkout.status = OverDriveCheckoutStatus.returned
            checkout.returned_at = utc_now()
            await db.commit()

            return {"ok": True, "message": "Title returned successfully"}
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to return title",
            )

    except OverDriveError as e:
        logger.error(f"Return failed: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


@router.get("/checkouts/{checkout_id}/download")
async def get_download_link(
    checkout_id: int,
    format_type: str = Query(..., description="Format to download"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get download/streaming link for a checkout.

    Returns a URL to download or stream the content.
    """
    # Get local checkout record
    result = await db.execute(
        select(OverDriveCheckout).where(
            OverDriveCheckout.id == checkout_id,
            OverDriveCheckout.user_id == current_user.id,
            OverDriveCheckout.status == OverDriveCheckoutStatus.active,
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Checkout not found",
        )

    patron_token = await get_patron_token(current_user, db)

    if not patron_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please re-authenticate with your library card",
        )

    service = get_overdrive_service()

    try:
        download_url = await service.get_download_link(
            patron_token,
            checkout.overdrive_checkout_id,
            format_type,
        )

        if download_url:
            return {"download_url": download_url}
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Download link not available",
            )

    except OverDriveError as e:
        logger.error(f"Failed to get download link: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


