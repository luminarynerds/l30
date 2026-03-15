"""Checkout, check-in, return, and renewal endpoints."""

import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.core.datetime_utils import utc_now

from ....core.pagination_config import PaginationDefaults
from ....core.pagination import PaginationParams, calculate_total_pages
from ....schemas.common import PaginatedResponse, PaginationInfo
from ....core.service_error_handler import handle_service_errors
from ....core.authorization import check_fine_block, get_user_role_settings
from ....core.cache import invalidate_catalog_cache
from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.error_responses import server_error
from ....models.catalog import CatalogItem, ItemStatus
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus, FineType
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutCreate, CheckoutResponse
from ....schemas.fine import FineResponse, FineSummary
from ....services.checkout_service import (
    create_checkout, return_checkout, renew_checkout,
    check_checkout_limit, get_user_loan_period,
)
from ....services.fine_service import check_and_create_overdue_fine, get_user_fines_summary
from ....services.hold_service import promote_next_hold
from ..auth import get_current_user
from ..lifecycle import create_lifecycle_event

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/checkout", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_item(
    checkout_in: CheckoutCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Checkout an item from the library."""
    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before checking out.",
        )

    # Delegate to service layer
    checkout = await create_checkout(current_user, checkout_in.item_id, db)

    # Get item for response
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == checkout.item_id))
    item = result.scalar_one_or_none()

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


@router.post("/checkin", response_model=CheckoutResponse)
async def checkin_item(
    checkout_id: int = Query(..., description="ID of the checkout to return"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item using checkout ID.

    This is an alternative endpoint to POST /return/{checkout_id} for checkins.
    """
    # Use FOR UPDATE to lock checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Delegate to service layer
    item = await return_checkout(checkout, db, current_user, create_lifecycle_event)

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache
    await invalidate_catalog_cache()

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


@router.get("/return/{checkout_id}", response_model=CheckoutResponse)
@router.post("/return/{checkout_id}", response_model=CheckoutResponse)
async def return_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item."""
    # Use FOR UPDATE to lock checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Delegate to service layer
    item = await return_checkout(checkout, db, current_user, create_lifecycle_event)

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


@router.get("/checkouts/active", response_model=PaginatedResponse[CheckoutResponse])
@handle_service_errors("Failed to retrieve active checkouts")
async def get_active_checkouts(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    This endpoint returns only active and overdue items.
    """
    base_filters = [
        Checkout.user_id == current_user.id,
        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
    ]

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Checkout.due_date)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/checkouts", response_model=PaginatedResponse[CheckoutResponse])
@handle_service_errors("Failed to retrieve checkouts")
async def get_user_checkouts(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination."""
    base_filters = [
        Checkout.user_id == current_user.id,
        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
    ]

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Checkout.due_date)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/history", response_model=PaginatedResponse[CheckoutResponse])
async def get_checkout_history(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history (all past checkouts). Returns empty result if user has disabled history tracking."""
    # If user has disabled history tracking, return empty paginated response
    if not current_user.track_reading_history:
        return PaginatedResponse(
            data=[],
            pagination=PaginationInfo(
                page=pagination.page,
                per_page=pagination.page_size,
                total=0,
                total_pages=0,
                has_next=False,
                has_previous=False,
            ),
        )

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == current_user.id)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)
        .order_by(Checkout.checked_out_at.desc())
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )



@router.get("/renew/{checkout_id}", response_model=CheckoutResponse)
@router.post("/renew/{checkout_id}", response_model=CheckoutResponse)
async def renew_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Renew a checkout, extending the due date."""
    from ...core.authorization import get_max_renewals

    # Lock the checkout to prevent concurrent modifications
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before renewing.",
        )

    # Delegate to service layer
    await renew_checkout(checkout, current_user, db, create_lifecycle_event)

    # Get item for response
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    await db.commit()
    await db.refresh(checkout)

    # Calculate renewals remaining
    max_renewals = await get_max_renewals(current_user, db)
    renewals_remaining = max(0, max_renewals - checkout.renewal_count)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        renewals_remaining=renewals_remaining,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


