"""Quick circulation: checkout, renew-all, return-all, place-hold for patron."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.multi_branch import Branch
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ....services.bulk_operations_service import (
    bulk_block_patrons as svc_bulk_block,
    bulk_send_notification as svc_bulk_notify,
    bulk_waive_fines as svc_bulk_waive,
    validate_bulk_request,
)
from ....services.unified_circulation_service import checkout_item
from ....services.patron_query_builder import PatronQueryBuilder
from ...dependencies import require_staff
from .patrons_schemas import (
    AtRiskCounts, AtRiskPatron,
    BulkBlockRequest, BulkBlockResponse,
    BulkNotificationRequest, BulkNotificationResponse,
    BulkWaiveFinesRequest, BulkWaiveFinesResponse,
    LinkedAccountInfo, OverdueFilter,
    PatronActivityListResponse, PatronActivityResponse,
    PatronBlock, PatronDetailResponse,
    PatronExportData, PatronExportResponse,
    PatronFamilyResponse, PatronListResponse,
    PatronPhotoResponse, PatronPhotoUpload,
    PatronSortField, PatronStatisticsResponse,
    PatronStatusUpdate,
    PlaceHoldForPatronRequest, PlaceHoldForPatronResponse,
    QuickCheckoutRequest, QuickCheckoutResponse,
    RenewAllResponse, ReturnAllResponse,
    SortDirection, StaffListResponse,
)


router = APIRouter()

@router.get("/patrons/{patron_id}/quick-checkout", response_model=QuickCheckoutResponse, status_code=status.HTTP_201_CREATED)
@router.post("/patrons/{patron_id}/quick-checkout", response_model=QuickCheckoutResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def quick_checkout_for_patron(
    request: Request,
    patron_id: int,
    checkout_data: QuickCheckoutRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Quick checkout an item for a patron by barcode.

    Used from the patron detail view for fast circulation.
    Delegates to the unified circulation service for consistent validation
    (checkout limits, hold handling, role-based loan periods, problem resolution).
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Look up item by barcode (normalize dashes)
    normalized = checkout_data.barcode.replace("-", "")
    result = await db.execute(select(CatalogItem).where(
        (CatalogItem.barcode == checkout_data.barcode) | (CatalogItem.barcode == normalized)
    ))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found with that barcode")

    # Delegate to unified circulation service (handles checkout limits, holds,
    # card expiration, fine checks, role-based loan periods, and problem resolution)
    checkout_response, checked_out_item = await checkout_item(
        patron=patron,
        item_id=item.id,
        db=db,
        is_staff_operation=True,
    )

    return QuickCheckoutResponse(
        checkout=checkout_response,
        message=f"Checked out '{checked_out_item.title}' to {patron.first_name} {patron.last_name}",
    )


@router.get("/patrons/{patron_id}/renew-all", response_model=RenewAllResponse)
@router.post("/patrons/{patron_id}/renew-all", response_model=RenewAllResponse)
@limiter.limit("10/minute")
async def renew_all_eligible_for_patron(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Renew all eligible checkouts for a patron.

    Items with holds or at max renewals will be skipped.
    """
    MAX_RENEWALS = 3
    RENEWAL_PERIOD_DAYS = 14

    await get_or_404(db, User, patron_id, "Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )

    renewals: list[CheckoutResponse] = []
    failures: list[dict] = []

    for checkout, item in checkouts_result.all():
        if checkout.renewal_count >= MAX_RENEWALS:
            failures.append({
                "item_id": checkout.item_id,
                "item_title": item.title if item else "Unknown",
                "reason": f"Maximum renewals ({MAX_RENEWALS}) reached",
            })
            continue

        holds_result = await db.execute(
            select(func.count(Hold.id)).where(
                Hold.item_id == checkout.item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
            )
        )
        if (holds_result.scalar() or 0) > 0:
            failures.append({
                "item_id": checkout.item_id,
                "item_title": item.title if item else "Unknown",
                "reason": "Item has pending holds",
            })
            continue

        checkout.due_date = datetime.now(timezone.utc) + timedelta(days=RENEWAL_PERIOD_DAYS)
        checkout.renewal_count += 1
        checkout.status = CheckoutStatus.active

        renewals.append(CheckoutResponse(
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
        ))

    # Try to commit all renewals at once. If a unique constraint fails
    # (item already checked out to another patron), retry individually
    # so we can report which items failed and why.
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        error_msg = str(e).lower()

        # Check if this is the "item already checked out" constraint violation
        if "ix_active_item_checkout" in error_msg or "duplicate key" in error_msg:
            # Retry each renewal individually to find the ones that fail
            successful_renewals = []
            for renewal in renewals:
                try:
                    # Fetch the checkout again
                    result = await db.execute(
                        select(Checkout).where(Checkout.id == renewal.id)
                    )
                    checkout = result.scalar_one()
                    checkout.due_date = renewal.due_date
                    checkout.renewal_count = renewal.renewal_count
                    checkout.status = CheckoutStatus.active
                    await db.commit()
                    successful_renewals.append(renewal)
                except Exception:
                    await db.rollback()
                    # This item is likely already checked out to another patron
                    failures.append({
                        "item_id": renewal.item_id,
                        "item_title": renewal.item_title or "Unknown",
                        "reason": "Item is currently checked out to another patron",
                    })
            renewals = successful_renewals
        else:
            # Some other database error - re-raise it
            raise

    return RenewAllResponse(
        renewed_count=len(renewals),
        failed_count=len(failures),
        renewals=renewals,
        failures=failures,
        message=f"Renewed {len(renewals)} items, {len(failures)} failed",
    )


@router.get("/patrons/{patron_id}/return-all", response_model=ReturnAllResponse)
@router.post("/patrons/{patron_id}/return-all", response_model=ReturnAllResponse)
@limiter.limit("10/minute")
async def return_all_for_patron(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Return all checked out items for a patron.

    Useful for bulk returns when patron is closing account or returning everything.
    """
    from ....models.catalog import ItemStatus

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )

    returns: list[CheckoutResponse] = []
    now = datetime.now(timezone.utc)

    for checkout, item in checkouts_result.all():
        checkout.status = CheckoutStatus.returned
        checkout.returned_at = now

        if item:
            item.status = ItemStatus.available

        returns.append(CheckoutResponse(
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
        ))

    await db.commit()

    return ReturnAllResponse(
        returned_count=len(returns),
        returns=returns,
        message=f"Returned {len(returns)} items for {patron.first_name} {patron.last_name}",
    )


@router.get("/patrons/{patron_id}/place-hold", response_model=PlaceHoldForPatronResponse, status_code=status.HTTP_201_CREATED)
@router.post("/patrons/{patron_id}/place-hold", response_model=PlaceHoldForPatronResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def place_hold_for_patron(
    request: Request,
    patron_id: int,
    hold_data: PlaceHoldForPatronRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Place a hold on an item for a patron.

    Used from the patron detail view for staff-assisted hold placement.
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron account is blocked")

    item = await get_or_404(db, CatalogItem, hold_data.item_id, "Item not found")

    existing_hold = await db.execute(
        select(Hold).where(
            Hold.user_id == patron_id,
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    if existing_hold.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron already has a hold on this item")

    position_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    position = (position_result.scalar() or 0) + 1

    pickup_location_id = patron.home_branch_id
    if pickup_location_id is not None:
        branch = await db.scalar(
            select(Branch.id).where(Branch.id == pickup_location_id)
        )
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid pickup_location_id: {pickup_location_id}",
            )

    hold = Hold(
        user_id=patron_id,
        item_id=hold_data.item_id,
        pickup_location_id=pickup_location_id,
        status=HoldStatus.pending,
        position=position,
    )
    db.add(hold)
    await db.commit()
    await db.refresh(hold)

    return PlaceHoldForPatronResponse(
        hold=HoldResponse(
            id=hold.id,
            user_id=hold.user_id,
            item_id=hold.item_id,
            status=hold.status,
            position=hold.position,
            pickup_location_id=hold.pickup_location_id,
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        ),
        message=f"Hold placed for '{item.title}' - Position {position} in queue",
    )



