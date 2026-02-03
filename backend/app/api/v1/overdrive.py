"""
OverDrive/Libby Integration API Routes.

Provides endpoints for:
- Patron authentication with OverDrive
- Catalog search (OverDrive-only and unified)
- Availability checking
- Checkouts and returns
- Holds management
- Unified patron account view
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.overdrive import (
    OverDriveCheckout,
    OverDriveCheckoutStatus,
    OverDriveHold,
    OverDriveHoldStatus,
    OverDrivePatronToken,
    OverDriveCatalogLink,
    OverDriveAvailabilityCache,
)
from ...models.user import User
from ...schemas.overdrive import (
    OverDriveAvailability,
    OverDriveCheckoutRequest,
    OverDriveCheckoutResponse,
    OverDriveCancelHoldRequest,
    OverDriveHoldRequest,
    OverDriveHoldResponse,
    OverDriveIntegrationStatus,
    OverDriveReturnRequest,
    OverDriveSearchResponse,
    OverDriveSearchResult,
    OverDriveSuspendHoldRequest,
    PatronAuthRequest,
    PatronAuthResponse,
    UnifiedCheckout,
    UnifiedHold,
    PatronAccountSummary,
)
from ...services.overdrive_service import (
    OverDriveError,
    OverDriveService,
    get_overdrive_service,
)
from .auth import get_current_user

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/overdrive", tags=["overdrive"])


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


async def get_patron_token(
    user: User,
    db: AsyncSession,
) -> str | None:
    """
    Get cached patron token for user.

    Returns None if no valid token exists.
    """
    result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == user.id,
            OverDrivePatronToken.expires_at > utc_now(),
        )
    )
    token_record = result.scalar_one_or_none()
    return token_record.access_token if token_record else None


async def require_overdrive_enabled():
    """Dependency that requires OverDrive to be enabled."""
    if not settings.overdrive_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OverDrive integration is not enabled",
        )


# =============================================================================
# Integration Status
# =============================================================================

@router.get("/status", response_model=OverDriveIntegrationStatus)
async def get_integration_status():
    """
    Get OverDrive integration status.

    Returns whether the integration is enabled, configured, and healthy.
    """
    service = get_overdrive_service()

    result = OverDriveIntegrationStatus(
        enabled=settings.overdrive_enabled,
        configured=service.is_configured,
    )

    if service.is_configured:
        try:
            library_info = await service.get_library_info()
            result.library_name = library_info.get("name")
            result.library_id = settings.overdrive_library_id
            result.supported_formats = [
                f.get("name") for f in library_info.get("formats", [])
            ]
            result.last_health_check = utc_now()
            result.health_status = "healthy"
        except OverDriveError as e:
            logger.warning(f"OverDrive health check failed: {e}")
            result.health_status = "unhealthy"

    return result


# =============================================================================
# Patron Authentication
# =============================================================================

@router.get("/auth", response_model=dict)
async def get_auth_info(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get OverDrive authentication information for current user.

    Returns current authentication status and token expiration details.
    """
    result = await db.execute(
        select(OverDrivePatronToken).where(
            OverDrivePatronToken.user_id == current_user.id
        )
    )
    token = result.scalar_one_or_none()

    return {
        "is_authenticated": token is not None,
        "expires_at": token.expires_at if token else None,
        "refreshed_at": token.refreshed_at if token else None,
    }


@router.post("/auth", response_model=PatronAuthResponse)
async def authenticate_patron(
    auth_request: PatronAuthRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Authenticate patron with OverDrive using library card.

    This links the patron's library card to their OverDrive account,
    enabling checkout, hold, and other patron operations.
    """
    service = get_overdrive_service()

    try:
        token_data = await service.authenticate_patron(
            auth_request.library_card,
            auth_request.pin,
        )

        expires_at = utc_now() + timedelta(seconds=token_data.get("expires_in", 3600))

        # Store/update token in database
        result = await db.execute(
            select(OverDrivePatronToken).where(
                OverDrivePatronToken.user_id == current_user.id
            )
        )
        existing_token = result.scalar_one_or_none()

        if existing_token:
            existing_token.access_token = token_data["access_token"]
            existing_token.expires_at = expires_at
            existing_token.refreshed_at = utc_now()
        else:
            new_token = OverDrivePatronToken(
                user_id=current_user.id,
                access_token=token_data["access_token"],
                token_type=token_data.get("token_type", "bearer"),
                expires_at=expires_at,
            )
            db.add(new_token)

        await db.commit()

        return PatronAuthResponse(
            success=True,
            message="Successfully authenticated with OverDrive",
            expires_at=expires_at,
        )

    except OverDriveError as e:
        logger.warning(f"OverDrive patron auth failed for user {current_user.id}: {e}")
        return PatronAuthResponse(
            success=False,
            message=str(e.message),
        )


@router.get("/auth/status")
async def check_auth_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check if patron has valid OverDrive authentication."""
    token = await get_patron_token(current_user, db)
    return {
        "authenticated": token is not None,
        "overdrive_enabled": settings.overdrive_enabled,
    }


# =============================================================================
# Catalog Search
# =============================================================================

@router.get("/search", response_model=OverDriveSearchResponse)
async def search_catalog(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(25, ge=1, le=100, description="Results per page"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    format_type: str | None = Query(None, description="Filter by format"),
    sort: str = Query("relevance", description="Sort order"),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Search the OverDrive catalog.

    Returns OverDrive-only results. For unified search including physical
    items, use the /catalog/unified endpoint.
    """
    service = get_overdrive_service()

    try:
        results = await service.search_catalog(
            query=q,
            limit=limit,
            offset=offset,
            format_type=format_type,
            sort=sort,
        )

        products = []
        for item in results.get("products", []):
            product = OverDriveSearchResult(
                id=item.get("id"),
                title=item.get("title", ""),
                subtitle=item.get("subtitle"),
                author=item.get("primaryCreator", {}).get("name"),
                authors=[c.get("name") for c in item.get("creators", [])],
                cover_url=item.get("images", {}).get("cover300Wide", {}).get("href"),
                description=item.get("shortDescription"),
                publisher=item.get("publisher", {}).get("name"),
                formats=[
                    {"id": f.get("id"), "name": f.get("name"), "available": True}
                    for f in item.get("formats", [])
                ],
                subjects=[s.get("value") for s in item.get("subjects", [])],
            )
            products.append(product)

        return OverDriveSearchResponse(
            total_items=results.get("totalItems", 0),
            offset=offset,
            limit=limit,
            products=products,
        )

    except OverDriveError as e:
        logger.error(f"OverDrive search failed: {e}")
        return OverDriveSearchResponse(
            total_items=0,
            offset=offset,
            limit=limit,
            products=[],
        )


@router.get("/availability/{overdrive_id}", response_model=OverDriveAvailability)
async def get_availability(
    overdrive_id: str,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get real-time availability for an OverDrive product.

    Returns copies owned, available, number of holds, and estimated wait time.
    """
    # Check cache first
    cache_result = await db.execute(
        select(OverDriveAvailabilityCache).where(
            OverDriveAvailabilityCache.overdrive_product_id == overdrive_id,
            OverDriveAvailabilityCache.expires_at > utc_now(),
        )
    )
    cached = cache_result.scalar_one_or_none()

    if cached:
        return OverDriveAvailability(
            overdrive_id=overdrive_id,
            copies_owned=cached.copies_owned,
            copies_available=cached.copies_available,
            number_of_holds=cached.number_of_holds,
            estimated_wait_days=cached.estimated_wait_days,
            is_available=cached.copies_available > 0,
            availability_status="available" if cached.copies_available > 0 else "wait_list",
        )

    # Fetch from API
    service = get_overdrive_service()

    try:
        avail_data = await service.get_availability(overdrive_id)

        if not avail_data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        copies_owned = avail_data.get("copiesOwned", 0)
        copies_available = avail_data.get("copiesAvailable", 0)
        number_of_holds = avail_data.get("numberOfHolds", 0)
        estimated_wait = avail_data.get("estimatedWaitDays")

        # Cache the result
        cache_ttl = settings.overdrive_availability_cache_ttl
        new_cache = OverDriveAvailabilityCache(
            overdrive_product_id=overdrive_id,
            copies_owned=copies_owned,
            copies_available=copies_available,
            number_of_holds=number_of_holds,
            estimated_wait_days=estimated_wait,
            expires_at=utc_now() + timedelta(seconds=cache_ttl),
        )

        # Upsert cache entry
        existing_cache = await db.execute(
            select(OverDriveAvailabilityCache).where(
                OverDriveAvailabilityCache.overdrive_product_id == overdrive_id
            )
        )
        if existing_cache.scalar_one_or_none():
            await db.execute(
                select(OverDriveAvailabilityCache)
                .where(OverDriveAvailabilityCache.overdrive_product_id == overdrive_id)
            )
            # Update existing
            result = await db.execute(
                select(OverDriveAvailabilityCache).where(
                    OverDriveAvailabilityCache.overdrive_product_id == overdrive_id
                )
            )
            cache_entry = result.scalar_one()
            cache_entry.copies_owned = copies_owned
            cache_entry.copies_available = copies_available
            cache_entry.number_of_holds = number_of_holds
            cache_entry.estimated_wait_days = estimated_wait
            cache_entry.cached_at = utc_now()
            cache_entry.expires_at = utc_now() + timedelta(seconds=cache_ttl)
        else:
            db.add(new_cache)

        await db.commit()

        return OverDriveAvailability(
            overdrive_id=overdrive_id,
            copies_owned=copies_owned,
            copies_available=copies_available,
            number_of_holds=number_of_holds,
            estimated_wait_days=estimated_wait,
            is_available=copies_available > 0,
            availability_status="available" if copies_available > 0 else "wait_list",
        )

    except OverDriveError as e:
        logger.error(f"Failed to get availability: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch availability",
        )


# =============================================================================
# Checkouts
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


# =============================================================================
# Holds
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


@router.post("/holds/{hold_id}/suspend")
async def suspend_hold(
    hold_id: int,
    suspend_request: OverDriveSuspendHoldRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """Suspend a hold until a specific date."""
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

    patron_token = await get_patron_token(current_user, db)

    if not patron_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please re-authenticate with your library card",
        )

    service = get_overdrive_service()

    try:
        await service.suspend_hold(
            patron_token,
            hold.overdrive_hold_id,
            suspend_request.suspend_until,
        )

        hold.is_suspended = True
        hold.suspended_until = suspend_request.suspend_until
        hold.status = OverDriveHoldStatus.suspended
        await db.commit()

        return {"ok": True, "message": "Hold suspended successfully"}

    except OverDriveError as e:
        logger.error(f"Suspend hold failed: {e}")
        raise HTTPException(
            status_code=e.status_code or status.HTTP_400_BAD_REQUEST,
            detail=e.message,
        )


# =============================================================================
# Unified Account View
# =============================================================================

@router.get("/account/checkouts", response_model=List[UnifiedCheckout])
async def get_unified_checkouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all patron checkouts (physical + digital).

    Combines local circulation checkouts with OverDrive digital checkouts
    for a unified view of the patron's borrowed items.
    """
    from ...models.circulation import Checkout, CheckoutStatus
    from ...models.catalog import CatalogItem

    unified = []

    # Get physical checkouts
    physical_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )

    for checkout, item in physical_result.all():
        unified.append(UnifiedCheckout(
            id=checkout.id,
            source="local",
            title=item.title,
            author=item.author,
            cover_url=item.cover_url,
            item_type=item.item_type.value,
            status=checkout.status.value,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            can_renew=checkout.renewal_count < 3,  # Configurable
        ))

    # Get digital checkouts if OverDrive is enabled
    if settings.overdrive_enabled:
        digital_result = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.user_id == current_user.id,
                OverDriveCheckout.status == OverDriveCheckoutStatus.active,
            ).order_by(OverDriveCheckout.expires_at)
        )

        for checkout in digital_result.scalars().all():
            unified.append(UnifiedCheckout(
                id=checkout.id,
                source="overdrive",
                title=checkout.title,
                author=checkout.author,
                cover_url=checkout.cover_url,
                item_type="ebook" if "ebook" in str(checkout.format) else "audiobook",
                format=str(checkout.format.value) if checkout.format else None,
                status=checkout.status.value,
                checked_out_at=checkout.checked_out_at,
                due_date=checkout.expires_at,
                can_renew=False,  # OverDrive doesn't support renewals
                overdrive_id=checkout.overdrive_product_id,
                download_url=checkout.download_url,
            ))

    # Sort by due date
    unified.sort(key=lambda x: x.due_date)
    return unified


@router.get("/account/holds", response_model=List[UnifiedHold])
async def get_unified_holds(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all patron holds (physical + digital).

    Combines local circulation holds with OverDrive digital holds
    for a unified view of the patron's waitlist items.
    """
    from ...models.circulation import Hold, HoldStatus
    from ...models.catalog import CatalogItem

    unified = []

    # Get physical holds
    physical_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )

    for hold, item in physical_result.all():
        unified.append(UnifiedHold(
            id=hold.id,
            source="local",
            title=item.title,
            author=item.author,
            cover_url=item.cover_url,
            item_type=item.item_type.value,
            status=hold.status.value,
            position=hold.position,
            created_at=hold.created_at,
            expires_at=hold.expires_at,
            ready_at=hold.notified_at if hold.status == HoldStatus.ready else None,
        ))

    # Get digital holds if OverDrive is enabled
    if settings.overdrive_enabled:
        digital_result = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.user_id == current_user.id,
                OverDriveHold.status.in_([
                    OverDriveHoldStatus.pending,
                    OverDriveHoldStatus.ready,
                    OverDriveHoldStatus.suspended,
                ]),
            ).order_by(OverDriveHold.created_at)
        )

        for hold in digital_result.scalars().all():
            unified.append(UnifiedHold(
                id=hold.id,
                source="overdrive",
                title=hold.title,
                author=hold.author,
                cover_url=hold.cover_url,
                item_type="ebook" if hold.format and "ebook" in str(hold.format) else "digital",
                status=hold.status.value,
                position=hold.position,
                estimated_wait_days=hold.estimated_wait_days,
                created_at=hold.created_at,
                expires_at=hold.expires_at,
                ready_at=hold.ready_at,
                overdrive_id=hold.overdrive_product_id,
                is_suspended=hold.is_suspended,
            ))

    return unified


@router.get("/account/summary", response_model=PatronAccountSummary)
async def get_account_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get summary of patron's unified account."""
    from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
    from ...core.authorization import get_user_role_settings

    # Get role settings for limits
    settings_data = await get_user_role_settings(current_user, db)
    max_checkouts = settings_data.max_checkouts if settings_data else 10
    max_holds = settings_data.max_holds if settings_data else 5

    # Count physical checkouts
    physical_checkouts_result = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    physical_checkouts = len(physical_checkouts_result.scalars().all())

    # Count physical holds
    physical_holds_result = await db.execute(
        select(Hold).where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    physical_holds = len(physical_holds_result.scalars().all())

    digital_checkouts = 0
    digital_holds = 0

    if settings.overdrive_enabled:
        # Count digital checkouts
        digital_checkouts_result = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.user_id == current_user.id,
                OverDriveCheckout.status == OverDriveCheckoutStatus.active,
            )
        )
        digital_checkouts = len(digital_checkouts_result.scalars().all())

        # Count digital holds
        digital_holds_result = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.user_id == current_user.id,
                OverDriveHold.status.in_([
                    OverDriveHoldStatus.pending,
                    OverDriveHoldStatus.ready,
                ]),
            )
        )
        digital_holds = len(digital_holds_result.scalars().all())

    return PatronAccountSummary(
        physical_checkouts=physical_checkouts,
        physical_holds=physical_holds,
        digital_checkouts=digital_checkouts,
        digital_holds=digital_holds,
        max_checkouts=max_checkouts,
        max_holds=max_holds,
        max_digital_checkouts=10,  # OverDrive typically allows 10
        max_digital_holds=10,
    )


# =============================================================================
# Helper Functions
# =============================================================================

async def _sync_checkouts_to_local(
    user_id: int,
    od_checkouts: list[dict],
    db: AsyncSession,
) -> None:
    """Sync OverDrive checkouts to local database."""
    for od in od_checkouts:
        od_checkout_id = od.get("reserveId") or od.get("id")

        existing = await db.execute(
            select(OverDriveCheckout).where(
                OverDriveCheckout.overdrive_checkout_id == od_checkout_id
            )
        )
        checkout = existing.scalar_one_or_none()

        if checkout:
            # Update existing
            checkout.synced_at = utc_now()
        else:
            # Create new
            expires = od.get("expires", "")
            expires_at = (
                datetime.fromisoformat(expires.replace("Z", "+00:00"))
                if expires else utc_now() + timedelta(days=14)
            )

            checkout = OverDriveCheckout(
                user_id=user_id,
                overdrive_checkout_id=od_checkout_id,
                overdrive_product_id=od.get("reserveId", od.get("id")),
                title=od.get("title", "Unknown"),
                author=od.get("primaryCreator", {}).get("name"),
                cover_url=od.get("covers", {}).get("cover300Wide", {}).get("href"),
                format=od.get("formats", [{}])[0].get("id", "ebook-epub-adobe"),
                status=OverDriveCheckoutStatus.active,
                checked_out_at=datetime.fromisoformat(
                    od.get("checkoutDate", "").replace("Z", "+00:00")
                ) if od.get("checkoutDate") else utc_now(),
                expires_at=expires_at,
                synced_at=utc_now(),
            )
            db.add(checkout)


async def _sync_holds_to_local(
    user_id: int,
    od_holds: list[dict],
    db: AsyncSession,
) -> None:
    """Sync OverDrive holds to local database."""
    for od in od_holds:
        od_hold_id = od.get("reserveId") or od.get("id")

        existing = await db.execute(
            select(OverDriveHold).where(
                OverDriveHold.overdrive_hold_id == od_hold_id
            )
        )
        hold = existing.scalar_one_or_none()

        if hold:
            # Update existing
            hold.position = od.get("holdListPosition")
            hold.estimated_wait_days = od.get("estimatedWaitDays")
            hold.synced_at = utc_now()

            if od.get("holdSuspension"):
                hold.is_suspended = True
                hold.status = OverDriveHoldStatus.suspended
        else:
            # Create new
            status = OverDriveHoldStatus.pending
            if od.get("holdSuspension"):
                status = OverDriveHoldStatus.suspended
            elif od.get("isReady"):
                status = OverDriveHoldStatus.ready

            hold = OverDriveHold(
                user_id=user_id,
                overdrive_hold_id=od_hold_id,
                overdrive_product_id=od.get("reserveId", od.get("id")),
                title=od.get("title", "Unknown"),
                author=od.get("primaryCreator", {}).get("name"),
                cover_url=od.get("covers", {}).get("cover300Wide", {}).get("href"),
                status=status,
                position=od.get("holdListPosition"),
                estimated_wait_days=od.get("estimatedWaitDays"),
                notification_email=od.get("emailAddress"),
                is_suspended=bool(od.get("holdSuspension")),
                synced_at=utc_now(),
            )
            db.add(hold)


@router.get("/checkouts/{checkout_id}/return")
async def get_checkouts__checkout_id__return_status(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkouts/{checkout_id}/return action."""
    # TODO: Implement based on domain logic
    return {"eligible": True, "reason": None}



@router.get("/holds/{hold_id}")
async def get_holds__hold_id_(
    hold_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /holds/{hold_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/holds/{hold_id}/suspend")
async def get_holds__hold_id__suspend(
    hold_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /holds/{hold_id}/suspend information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")

