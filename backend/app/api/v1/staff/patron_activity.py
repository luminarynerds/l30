"""Patron activity timeline endpoint."""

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

@router.get("/patrons/{patron_id}/activity", response_model=PatronActivityListResponse)
async def get_patron_activity(
    patron_id: int,
    activity_type: Optional[str] = Query(None, description="Filter by activity type"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get activity timeline for a patron.

    Returns a chronological list of patron activities including:
    - Checkouts and returns
    - Fines created, paid, or waived
    - Holds placed, fulfilled, cancelled, or expired
    - Account blocks and unblocks
    - Profile updates
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    activities: list[PatronActivityResponse] = []

    # -- Checkout activities --
    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == patron_id)
        .order_by(Checkout.checked_out_at.desc())
    )
    for checkout, item in checkouts_result.all():
        title = item.title if item else "Unknown Item"
        author = item.author if item else None

        activities.append(PatronActivityResponse(
            id=checkout.id * 10000,
            patron_id=patron_id,
            activity_type="checkout",
            description=f"Checked out: {title}",
            item_id=checkout.item_id,
            item_title=item.title if item else None,
            item_author=author,
            checkout_id=checkout.id,
            created_at=checkout.checked_out_at,
        ))
        if checkout.returned_at:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 1,
                patron_id=patron_id,
                activity_type="return",
                description=f"Returned: {title}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=author,
                checkout_id=checkout.id,
                created_at=checkout.returned_at,
            ))
        if checkout.renewal_count > 0:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 2,
                patron_id=patron_id,
                activity_type="renewal",
                description=f"Renewed ({checkout.renewal_count}x): {title}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=author,
                checkout_id=checkout.id,
                created_at=checkout.due_date - timedelta(days=14 * checkout.renewal_count),
            ))

    # -- Hold activities --
    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .outerjoin(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.user_id == patron_id)
        .order_by(Hold.created_at.desc())
    )
    for hold, item in holds_result.all():
        title = item.title if item else "Unknown Item"
        author = item.author if item else None

        activities.append(PatronActivityResponse(
            id=hold.id * 10000 + 5000,
            patron_id=patron_id,
            activity_type="hold_placed",
            description=f"Placed hold: {title}",
            item_id=hold.item_id,
            item_title=item.title if item else None,
            item_author=author,
            hold_id=hold.id,
            created_at=hold.created_at,
        ))

        _hold_status_map = {
            HoldStatus.fulfilled: ("hold_fulfilled", "Hold fulfilled", hold.notified_at),
            HoldStatus.cancelled: ("hold_cancelled", "Hold cancelled", hold.expires_at),
            HoldStatus.expired: ("hold_expired", "Hold expired", hold.expires_at),
        }
        if hold.status in _hold_status_map:
            act_type, act_desc, fallback_date = _hold_status_map[hold.status]
            activities.append(PatronActivityResponse(
                id=hold.id * 10000 + 5001 + list(_hold_status_map.keys()).index(hold.status),
                patron_id=patron_id,
                activity_type=act_type,
                description=f"{act_desc}: {title}",
                item_id=hold.item_id,
                item_title=item.title if item else None,
                item_author=author,
                hold_id=hold.id,
                created_at=fallback_date or hold.created_at,
            ))

    # -- Fine activities --
    fines_result = await db.execute(
        select(Fine)
        .where(Fine.user_id == patron_id)
        .order_by(Fine.created_at.desc())
    )
    for fine in fines_result.scalars().all():
        activities.append(PatronActivityResponse(
            id=fine.id * 10000 + 8000,
            patron_id=patron_id,
            activity_type="fine_created",
            description=f"Fine assessed: ${fine.amount:.2f} - {fine.description or fine.fine_type}",
            fine_id=fine.id,
            fine_amount=str(fine.amount),
            checkout_id=fine.checkout_id,
            created_at=fine.created_at,
        ))
        if fine.paid_at:
            activities.append(PatronActivityResponse(
                id=fine.id * 10000 + 8001,
                patron_id=patron_id,
                activity_type="fine_paid",
                description=f"Fine paid: ${fine.amount_paid:.2f}",
                fine_id=fine.id,
                fine_amount=str(fine.amount_paid),
                created_at=fine.paid_at,
            ))
        if fine.waived_at:
            activities.append(PatronActivityResponse(
                id=fine.id * 10000 + 8002,
                patron_id=patron_id,
                activity_type="fine_waived",
                description=f"Fine waived: ${fine.amount - fine.amount_paid:.2f}",
                fine_id=fine.id,
                fine_amount=str(fine.amount - fine.amount_paid),
                staff_id=fine.waived_by_id,
                created_at=fine.waived_at,
            ))

    # Account created activity
    activities.append(PatronActivityResponse(
        id=patron_id * 10000 + 9000,
        patron_id=patron_id,
        activity_type="account_created",
        description="Account created",
        created_at=patron.created_at,
    ))

    # Filter by activity type if specified
    if activity_type:
        activities = [a for a in activities if a.activity_type == activity_type]

    # Sort by date descending
    activities.sort(key=lambda x: x.created_at, reverse=True)

    # Pagination
    total = len(activities)
    offset = (page - 1) * per_page
    paginated_activities = activities[offset:offset + per_page]
    has_more = offset + per_page < total

    return PatronActivityListResponse(
        activities=paginated_activities,
        total=total,
        page=page,
        per_page=per_page,
        has_more=has_more,
    )


