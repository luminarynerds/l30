"""
Staff - Dashboard API Endpoints

Provides endpoints for:
- Dashboard activity feed
- Dashboard statistics
"""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import get_permission_cache_metrics
from ...core.cache import get_cache_stats as get_catalog_cache_metrics
from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.lost_damaged import (
    LostItemRecord, LostItemStatus,
    DamagedItemRecord, DamagedItemStatus,
    ClaimsReturnedDispute, ClaimDisputeStatus,
    MendingQueue
)
from ...models.user import User, UserRole
from ...services.recommendation_service import get_recommendation_service
from ...services.trending_service import get_trending_service
from .auth import get_current_user
from .dependencies import require_staff
from .auth import get_current_user

router = APIRouter(prefix="/staff", tags=["staff-dashboard"])


class DashboardActivity(BaseModel):
    """Recent activity item"""
    type: str  # "checkout", "return", "hold", "fine"
    timestamp: datetime
    patron_name: str
    patron_email: str
    item_title: Optional[str] = None
    details: Optional[str] = None


class DashboardActivityResponse(BaseModel):
    """List of recent activities"""
    activities: list[DashboardActivity]


class DashboardStats(BaseModel):
    """Dashboard statistics"""
    active_checkouts: int
    overdue_count: int
    pending_holds: int
    ready_holds: int
    total_patrons: int
    active_patrons_30d: int
    outstanding_fines_total: Decimal
    patrons_with_fines: int
    checkouts_today: int
    returns_today: int
    # Lost and damaged item stats
    lost_items_total: int = 0
    lost_items_this_month: int = 0
    damaged_items_pending: int = 0
    items_in_mending: int = 0
    claims_returned_pending: int = 0
    lost_item_charges_outstanding: Decimal = Decimal("0.00")
    # Outreach stats
    active_outreach_partners: int = 0
    upcoming_visits: int = 0
    overdue_bulk_checkouts: int = 0
    deposits_held_total: Decimal = Decimal("0.00")


@router.get("/dashboard/activity", response_model=DashboardActivityResponse)
async def get_dashboard_activity(
    limit: int = Query(10, ge=1, le=50),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get recent activity for staff dashboard"""
    activities = []

    # Get recent checkouts
    checkouts_result = await db.execute(
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
    )
    for checkout, item, user in checkouts_result.all():
        activities.append(
            DashboardActivity(
                type="checkout",
                timestamp=checkout.checked_out_at,
                patron_name=f"{user.first_name} {user.last_name}",
                patron_email=user.email,
                item_title=item.title,
                details=f"Due {checkout.due_date.strftime('%Y-%m-%d')}",
            )
        )

    # Get recent returns
    returns_result = await db.execute(
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
        .where(Checkout.returned_at.isnot(None))
        .order_by(Checkout.returned_at.desc())
        .limit(limit)
    )
    for checkout, item, user in returns_result.all():
        if checkout.returned_at:
            activities.append(
                DashboardActivity(
                    type="return",
                    timestamp=checkout.returned_at,
                    patron_name=f"{user.first_name} {user.last_name}",
                    patron_email=user.email,
                    item_title=item.title,
                    details="Returned",
                )
            )

    # Sort by timestamp and limit
    activities.sort(key=lambda x: x.timestamp, reverse=True)
    activities = activities[:limit]

    return DashboardActivityResponse(activities=activities)


@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    staff_user: User = Depends(require_staff), db: AsyncSession = Depends(get_db)
):
    """Get statistics for staff dashboard"""
    from sqlalchemy import case, literal_column

    now = datetime.now(timezone.utc)
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())
    thirty_days_ago = now - timedelta(days=30)

    # Batch query 1: All checkout-related stats using CASE WHEN (5 stats in 1 query)
    checkout_stats_result = await db.execute(
        select(
            # Active checkouts
            func.count(case((Checkout.status == CheckoutStatus.active, 1))).label(
                "active_checkouts"
            ),
            # Overdue count (active + past due date)
            func.count(
                case(
                    (
                        and_(
                            Checkout.status == CheckoutStatus.active,
                            Checkout.due_date < now,
                        ),
                        1,
                    )
                )
            ).label("overdue_count"),
            # Checkouts today
            func.count(
                case(
                    (
                        and_(
                            Checkout.checked_out_at >= today_start,
                            Checkout.checked_out_at <= today_end,
                        ),
                        1,
                    )
                )
            ).label("checkouts_today"),
            # Returns today
            func.count(
                case(
                    (
                        and_(
                            Checkout.returned_at.isnot(None),
                            Checkout.returned_at >= today_start,
                            Checkout.returned_at <= today_end,
                        ),
                        1,
                    )
                )
            ).label("returns_today"),
            # Active patrons in last 30 days (distinct users with checkouts)
            func.count(
                func.distinct(
                    case((Checkout.checked_out_at >= thirty_days_ago, Checkout.user_id))
                )
            ).label("active_patrons_30d"),
        )
    )
    checkout_stats = checkout_stats_result.first()
    active_checkouts = checkout_stats[0] or 0
    overdue_count = checkout_stats[1] or 0
    checkouts_today = checkout_stats[2] or 0
    returns_today = checkout_stats[3] or 0
    active_patrons_30d = checkout_stats[4] or 0

    # Batch query 2: Hold stats using CASE WHEN (2 stats in 1 query)
    hold_stats_result = await db.execute(
        select(
            func.count(case((Hold.status == HoldStatus.pending, 1))).label(
                "pending_holds"
            ),
            func.count(case((Hold.status == HoldStatus.ready, 1))).label("ready_holds"),
        )
    )
    hold_stats = hold_stats_result.first()
    pending_holds = hold_stats[0] or 0
    ready_holds = hold_stats[1] or 0

    # Batch query 3: Fine stats (2 stats in 1 query)
    fine_stats_result = await db.execute(
        select(
            func.coalesce(
                func.sum(
                    case(
                        (
                            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
                            Fine.amount - Fine.amount_paid,
                        ),
                        else_=literal_column("0"),
                    )
                ),
                0,
            ).label("outstanding_total"),
            func.count(
                func.distinct(
                    case(
                        (
                            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
                            Fine.user_id,
                        )
                    )
                )
            ).label("patrons_with_fines"),
        )
    )
    fine_stats = fine_stats_result.first()
    outstanding_fines_total = Decimal(str(fine_stats[0])) if fine_stats[0] else Decimal("0.00")
    patrons_with_fines = fine_stats[1] or 0

    # Query 4: Total patrons (simple count, can't easily batch with other tables)
    total_patrons_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_patrons_result.scalar() or 0

    # Query 5: Lost item stats
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    lost_stats_result = await db.execute(
        select(
            # Total unresolved lost items
            func.count(
                case(
                    (
                        LostItemRecord.status.in_([
                            LostItemStatus.REPORTED,
                            LostItemStatus.CONFIRMED,
                            LostItemStatus.CHARGED,
                            LostItemStatus.DISPUTE_PENDING
                        ]),
                        1,
                    )
                )
            ).label("lost_items_total"),
            # Lost items this month
            func.count(
                case(
                    (
                        LostItemRecord.reported_at >= month_start,
                        1,
                    )
                )
            ).label("lost_items_this_month"),
        )
    )
    lost_stats = lost_stats_result.first()
    lost_items_total = lost_stats[0] or 0
    lost_items_this_month = lost_stats[1] or 0

    # Query 6: Damaged item and mending stats
    damaged_stats_result = await db.execute(
        select(
            # Damaged items pending assessment
            func.count(
                case(
                    (
                        DamagedItemRecord.status.in_([
                            DamagedItemStatus.REPORTED,
                            DamagedItemStatus.ASSESSMENT_PENDING,
                            DamagedItemStatus.REPAIRABLE
                        ]),
                        1,
                    )
                )
            ).label("damaged_items_pending"),
            # Items currently in mending
            func.count(
                case(
                    (
                        DamagedItemRecord.status == DamagedItemStatus.IN_MENDING,
                        1,
                    )
                )
            ).label("items_in_mending"),
        )
    )
    damaged_stats = damaged_stats_result.first()
    damaged_items_pending = damaged_stats[0] or 0
    items_in_mending = damaged_stats[1] or 0

    # Query 7: Claims returned pending
    claims_pending_result = await db.execute(
        select(func.count(ClaimsReturnedDispute.id)).where(
            ClaimsReturnedDispute.status.in_([
                ClaimDisputeStatus.PENDING,
                ClaimDisputeStatus.UNDER_REVIEW,
                ClaimDisputeStatus.SEARCH_IN_PROGRESS
            ])
        )
    )
    claims_returned_pending = claims_pending_result.scalar() or 0

    # Query 8: Outstanding lost item charges
    from ...models.fine import FineType
    lost_charges_result = await db.execute(
        select(
            func.coalesce(
                func.sum(Fine.amount - Fine.amount_paid),
                0
            )
        ).where(
            Fine.fine_type == FineType.lost_item,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    lost_item_charges_outstanding = Decimal(str(lost_charges_result.scalar() or 0))

    # Query 9: Outreach stats
    from ...models.outreach import (
        OutreachPartner, PartnerStatus, OutreachVisit, VisitStatus,
        BulkCheckout, BulkCheckoutStatus, OutreachDeposit, DepositStatus
    )

    # Active partners
    active_partners_result = await db.execute(
        select(func.count(OutreachPartner.id)).where(
            OutreachPartner.status == PartnerStatus.ACTIVE.value
        )
    )
    active_outreach_partners = active_partners_result.scalar() or 0

    # Upcoming visits (next 30 days)
    thirty_days_future = date.today() + timedelta(days=30)
    upcoming_visits_result = await db.execute(
        select(func.count(OutreachVisit.id)).where(
            OutreachVisit.status.in_([VisitStatus.SCHEDULED.value, VisitStatus.CONFIRMED.value]),
            OutreachVisit.scheduled_date >= date.today(),
            OutreachVisit.scheduled_date <= thirty_days_future
        )
    )
    upcoming_visits = upcoming_visits_result.scalar() or 0

    # Overdue bulk checkouts
    overdue_bulk_result = await db.execute(
        select(func.count(BulkCheckout.id)).where(
            BulkCheckout.status.in_([BulkCheckoutStatus.ACTIVE.value, BulkCheckoutStatus.OVERDUE.value]),
            BulkCheckout.due_date < date.today()
        )
    )
    overdue_bulk_checkouts = overdue_bulk_result.scalar() or 0

    # Held deposits total
    deposits_held_result = await db.execute(
        select(
            func.coalesce(
                func.sum(OutreachDeposit.amount - OutreachDeposit.amount_applied - OutreachDeposit.amount_refunded),
                0
            )
        ).where(
            OutreachDeposit.status == DepositStatus.HELD.value
        )
    )
    deposits_held_total = Decimal(str(deposits_held_result.scalar() or 0))

    return DashboardStats(
        active_checkouts=active_checkouts,
        overdue_count=overdue_count,
        pending_holds=pending_holds,
        ready_holds=ready_holds,
        total_patrons=total_patrons,
        active_patrons_30d=active_patrons_30d,
        outstanding_fines_total=outstanding_fines_total,
        patrons_with_fines=patrons_with_fines,
        checkouts_today=checkouts_today,
        returns_today=returns_today,
        lost_items_total=lost_items_total,
        lost_items_this_month=lost_items_this_month,
        damaged_items_pending=damaged_items_pending,
        items_in_mending=items_in_mending,
        claims_returned_pending=claims_returned_pending,
        lost_item_charges_outstanding=lost_item_charges_outstanding,
        active_outreach_partners=active_outreach_partners,
        upcoming_visits=upcoming_visits,
        overdue_bulk_checkouts=overdue_bulk_checkouts,
        deposits_held_total=deposits_held_total,
    )


@router.get("/cache/metrics")
async def get_all_cache_metrics(
    current_user: User = Depends(require_staff),
):
    """
    Get all cache metrics for monitoring cache effectiveness.

    Returns metrics for:
    - Catalog cache (search, books, materials, items)
    - Permission cache (authorization)
    - Recommendation service cache
    - Trending service cache

    Staff only endpoint.
    """
    recommendation_service = get_recommendation_service()
    trending_service = get_trending_service()

    return {
        "catalog": get_catalog_cache_metrics(),
        "permissions": get_permission_cache_metrics(),
        "recommendations": recommendation_service.get_cache_metrics(),
        "trending": trending_service.get_cache_metrics()
    }


class CacheClearResponse(BaseModel):
    """Response for cache clear operation"""
    status: str
    message: str
    caches_cleared: list[str]
    keys_deleted: int = 0


class CacheClearRequest(BaseModel):
    """Optional request body for cache clear with specific options"""
    reset_metrics: bool = False


@router.post("/cache/clear", response_model=CacheClearResponse)
async def clear_cache(
    prefix: Optional[str] = Query(
        None,
        description="Cache prefix to clear (e.g., 'catalog', 'recommendations', 'trending', 'permissions'). "
                    "If not specified, clears all caches."
    ),
    reset_metrics: bool = Query(
        False,
        description="Also reset cache metrics counters"
    ),
    current_user: User = Depends(require_staff),
):
    """
    Clear application caches for troubleshooting without restarting services.

    Available cache prefixes:
    - `catalog`: Catalog search cache (Redis)
    - `recommendations`: Ebook recommendation cache (Redis + in-memory)
    - `trending`: Trending ebooks cache (Redis + in-memory)
    - `permissions`: Permission and role settings cache (in-memory)
    - No prefix: Clears ALL caches

    Staff/Admin only endpoint. Use with caution in production as clearing
    caches may temporarily increase database load.

    **Examples:**
    - Clear all caches: `POST /api/v1/staff/cache/clear`
    - Clear catalog cache: `POST /api/v1/staff/cache/clear?prefix=catalog`
    - Clear and reset metrics: `POST /api/v1/staff/cache/clear?reset_metrics=true`
    """
    import logging
    logger = logging.getLogger(__name__)

    caches_cleared = []
    total_keys_deleted = 0
    recommendation_service = get_recommendation_service()
    trending_service = get_trending_service()

    logger.info(
        f"Cache clear requested by {current_user.email} "
        f"(prefix={prefix}, reset_metrics={reset_metrics})"
    )

    if prefix is None:
        # Clear ALL caches
        # 1. Clear Redis catalog cache
        keys_deleted = await invalidate_cache("catalog:*")
        total_keys_deleted += keys_deleted
        caches_cleared.append("catalog")

        # 2. Clear recommendation cache (Redis + in-memory)
        await recommendation_service.clear_cache()
        caches_cleared.append("recommendations")

        # 3. Clear trending cache (Redis + in-memory)
        await trending_service.invalidate_cache()
        caches_cleared.append("trending")

        # 4. Clear permission cache (in-memory)
        clear_permissions_cache()
        caches_cleared.append("permissions")

        # 5. Reset metrics if requested
        if reset_metrics:
            reset_permission_cache_metrics()
            recommendation_service.reset_cache_metrics()
            trending_service.reset_cache_metrics()
            caches_cleared.append("metrics_reset")

        message = "All caches cleared successfully"

    elif prefix.lower() == "catalog":
        keys_deleted = await invalidate_cache("catalog:*")
        total_keys_deleted += keys_deleted
        caches_cleared.append("catalog")
        message = f"Catalog cache cleared ({keys_deleted} keys)"

    elif prefix.lower() in ("recommendations", "recommendation", "indie:recommendations"):
        await recommendation_service.clear_cache()
        caches_cleared.append("recommendations")
        if reset_metrics:
            recommendation_service.reset_cache_metrics()
            caches_cleared.append("recommendation_metrics_reset")
        message = "Recommendation cache cleared"

    elif prefix.lower() in ("trending", "indie_trending"):
        await trending_service.invalidate_cache()
        caches_cleared.append("trending")
        if reset_metrics:
            trending_service.reset_cache_metrics()
            caches_cleared.append("trending_metrics_reset")
        message = "Trending cache cleared"

    elif prefix.lower() in ("permissions", "permission", "auth"):
        clear_permissions_cache()
        caches_cleared.append("permissions")
        if reset_metrics:
            reset_permission_cache_metrics()
            caches_cleared.append("permission_metrics_reset")
        message = "Permission cache cleared"

    else:
        # Try to clear as a Redis key pattern
        pattern = f"{prefix}:*" if not prefix.endswith("*") else prefix
        keys_deleted = await invalidate_cache(pattern)
        total_keys_deleted += keys_deleted
        if keys_deleted > 0:
            caches_cleared.append(prefix)
            message = f"Cache pattern '{pattern}' cleared ({keys_deleted} keys)"
        else:
            message = f"No cache keys found matching pattern '{pattern}'"

    logger.info(
        f"Cache clear completed: cleared={caches_cleared}, "
        f"keys_deleted={total_keys_deleted}"
    )

    return CacheClearResponse(
        status="success",
        message=message,
        caches_cleared=caches_cleared,
        keys_deleted=total_keys_deleted
    )


# ============================================================================
# Review Moderation Dashboard Endpoints
# ============================================================================


class DeletedReviewItem(BaseModel):
    """Item in the deleted reviews list"""
    review_id: int
    strain_id: Optional[int] = None
    ebook_id: Optional[int] = None
    review_type: str  # "cannabis" or "indie"
    original_author_id: int
    original_author_name: str
    deleted_by_id: int
    deleted_by_name: str
    deleted_at: datetime
    deletion_reason: Optional[str] = None
    content_preview: Optional[str] = None


class ReviewDeletionHistoryResponse(BaseModel):
    """Response with list of deleted reviews"""
    total: int
    deleted_reviews: list[DeletedReviewItem]


@router.get("/moderation/deleted-reviews", response_model=ReviewDeletionHistoryResponse)
async def get_deleted_reviews(
    review_type: Optional[str] = Query(None, description="Filter by 'cannabis' or 'indie'"),
    days: int = Query(30, description="Show deletions from last N days"),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get list of deleted reviews for moderation tracking.
    
    Supports filtering by review type and date range.
    Staff only endpoint.
    """
    from ...models.cannabis_strain import StrainReview
    from ...models.indie_author import IndieEbookBorrow
    
    deleted_items = []
    cutoff_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    # Get deleted cannabis reviews
    if not review_type or review_type == "cannabis":
        cannabis_result = await db.execute(
            select(StrainReview)
            .where(
                StrainReview.is_deleted == True,
                StrainReview.deleted_at >= cutoff_date
            )
            .order_by(StrainReview.deleted_at.desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        cannabis_reviews = cannabis_result.scalars().all()
        
        for review in cannabis_reviews:
            deleted_items.append(
                DeletedReviewItem(
                    review_id=review.id,
                    strain_id=review.strain_id,
                    review_type="cannabis",
                    original_author_id=review.user_id,
                    original_author_name=review.user.display_name if review.user else "Unknown",
                    deleted_by_id=review.deleted_by_id,
                    deleted_by_name=review.deleted_by.display_name if review.deleted_by else "Unknown",
                    deleted_at=review.deleted_at,
                    deletion_reason=review.deletion_reason,
                    content_preview=review.review_text[:100] if review.review_text else None
                )
            )
    
    # Get deleted indie reviews
    if not review_type or review_type == "indie":
        indie_result = await db.execute(
            select(IndieEbookBorrow)
            .where(
                IndieEbookBorrow.is_review_deleted == True,
                IndieEbookBorrow.review_deleted_at >= cutoff_date
            )
            .order_by(IndieEbookBorrow.review_deleted_at.desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        indie_reviews = indie_result.scalars().all()
        
        for borrow in indie_reviews:
            deleted_items.append(
                DeletedReviewItem(
                    review_id=borrow.id,
                    ebook_id=borrow.ebook_id,
                    review_type="indie",
                    original_author_id=borrow.user_id,
                    original_author_name=borrow.user.display_name if borrow.user else "Unknown",
                    deleted_by_id=borrow.review_deleted_by_id,
                    deleted_by_name=borrow.review_deleted_by.display_name if borrow.review_deleted_by else "Unknown",
                    deleted_at=borrow.review_deleted_at,
                    deletion_reason=borrow.deletion_reason,
                    content_preview=borrow.review_text[:100] if borrow.review_text else None
                )
            )
    
    # Sort by deleted_at descending
    deleted_items.sort(key=lambda x: x.deleted_at, reverse=True)
    
    return ReviewDeletionHistoryResponse(
        total=len(deleted_items),
        deleted_reviews=deleted_items
    )


class ReviewDeletionStats(BaseModel):
    """Statistics about review deletions"""
    total_cannabis_deleted: int
    total_indie_deleted: int
    cannabis_deleted_7d: int
    indie_deleted_7d: int
    cannabis_deleted_30d: int
    indie_deleted_30d: int
    top_deletion_reasons: list[tuple[str, int]]


@router.get("/moderation/deletion-stats", response_model=ReviewDeletionStats)
async def get_deletion_stats(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get statistics about review deletions.
    
    Staff only endpoint.
    """
    from ...models.cannabis_strain import StrainReview
    from ...models.indie_author import IndieEbookBorrow
    
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    
    # Cannabis review stats
    cannabis_total = await db.scalar(
        select(func.count(StrainReview.id)).where(StrainReview.is_deleted == True)
    )
    cannabis_7d = await db.scalar(
        select(func.count(StrainReview.id)).where(
            StrainReview.is_deleted == True,
            StrainReview.deleted_at >= week_ago
        )
    )
    cannabis_30d = await db.scalar(
        select(func.count(StrainReview.id)).where(
            StrainReview.is_deleted == True,
            StrainReview.deleted_at >= month_ago
        )
    )
    
    # Indie review stats
    indie_total = await db.scalar(
        select(func.count(IndieEbookBorrow.id)).where(IndieEbookBorrow.is_review_deleted == True)
    )
    indie_7d = await db.scalar(
        select(func.count(IndieEbookBorrow.id)).where(
            IndieEbookBorrow.is_review_deleted == True,
            IndieEbookBorrow.review_deleted_at >= week_ago
        )
    )
    indie_30d = await db.scalar(
        select(func.count(IndieEbookBorrow.id)).where(
            IndieEbookBorrow.is_review_deleted == True,
            IndieEbookBorrow.review_deleted_at >= month_ago
        )
    )
    
    # Top deletion reasons for cannabis
    cannabis_reasons_result = await db.execute(
        select(StrainReview.deletion_reason, func.count(StrainReview.id))
        .where(
            StrainReview.is_deleted == True,
            StrainReview.deletion_reason != None
        )
        .group_by(StrainReview.deletion_reason)
        .order_by(func.count(StrainReview.id).desc())
        .limit(5)
    )
    cannabis_reasons = cannabis_reasons_result.all()
    
    # Top deletion reasons for indie
    indie_reasons_result = await db.execute(
        select(IndieEbookBorrow.deletion_reason, func.count(IndieEbookBorrow.id))
        .where(
            IndieEbookBorrow.is_review_deleted == True,
            IndieEbookBorrow.deletion_reason != None
        )
        .group_by(IndieEbookBorrow.deletion_reason)
        .order_by(func.count(IndieEbookBorrow.id).desc())
        .limit(5)
    )
    indie_reasons = indie_reasons_result.all()
    
    # Combine and limit to top 10 reasons
    all_reasons = cannabis_reasons + indie_reasons
    all_reasons = sorted(all_reasons, key=lambda x: x[1], reverse=True)[:10]

    return ReviewDeletionStats(
        total_cannabis_deleted=cannabis_total or 0,
        total_indie_deleted=indie_total or 0,
        cannabis_deleted_7d=cannabis_7d or 0,
        indie_deleted_7d=indie_7d or 0,
        cannabis_deleted_30d=cannabis_30d or 0,
        indie_deleted_30d=indie_30d or 0,
        top_deletion_reasons=all_reasons
    )


# ============================================================================
# Outreach Dashboard Endpoints
# ============================================================================


class OutreachDashboardStats(BaseModel):
    """Detailed outreach dashboard statistics"""
    # Partner stats
    total_partners: int = 0
    active_partners: int = 0
    new_partners_this_month: int = 0
    partners_by_type: dict = {}

    # Visit stats
    visits_scheduled: int = 0
    visits_this_month: int = 0
    visits_completed_this_month: int = 0
    attendees_this_month: int = 0
    cards_issued_this_month: int = 0
    upcoming_visits_this_week: list = []

    # Bulk checkout stats
    active_bulk_checkouts: int = 0
    overdue_bulk_checkouts: int = 0
    items_currently_out: int = 0
    bulk_checkouts_this_month: int = 0

    # Deposit stats
    total_deposits_held: int = 0
    deposits_held_amount: Decimal = Decimal("0.00")
    deposits_expiring_soon: int = 0

    # Institutional cards
    active_institutional_cards: int = 0
    cards_expiring_soon: int = 0


@router.get("/dashboard/outreach", response_model=OutreachDashboardStats)
async def get_outreach_dashboard(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get detailed outreach dashboard statistics"""
    from ...models.outreach import (
        OutreachPartner, PartnerStatus, PartnerType, OutreachVisit, VisitStatus,
        BulkCheckout, BulkCheckoutStatus, OutreachDeposit, DepositStatus,
        InstitutionalCard, InstitutionalCardStatus
    )
    from sqlalchemy.orm import selectinload

    today = date.today()
    month_start = today.replace(day=1)
    week_end = today + timedelta(days=7)
    thirty_days = today + timedelta(days=30)

    # Partner stats
    partners_result = await db.execute(select(OutreachPartner))
    partners = partners_result.scalars().all()

    total_partners = len(partners)
    active_partners = len([p for p in partners if p.status == PartnerStatus.ACTIVE.value])
    new_partners_this_month = len([
        p for p in partners
        if p.created_at and p.created_at.date() >= month_start
    ])

    partners_by_type = {}
    for partner in partners:
        ptype = partner.partner_type or "other"
        partners_by_type[ptype] = partners_by_type.get(ptype, 0) + 1

    # Visit stats
    visits_result = await db.execute(
        select(OutreachVisit).options(
            selectinload(OutreachVisit.partner),
            selectinload(OutreachVisit.lead_staff)
        )
    )
    visits = visits_result.scalars().all()

    visits_scheduled = len([
        v for v in visits
        if v.status in [VisitStatus.SCHEDULED.value, VisitStatus.CONFIRMED.value]
    ])
    visits_this_month = len([
        v for v in visits
        if v.scheduled_date and v.scheduled_date >= month_start
    ])
    completed_this_month = [
        v for v in visits
        if v.status == VisitStatus.COMPLETED.value
        and v.scheduled_date and v.scheduled_date >= month_start
    ]
    visits_completed_this_month = len(completed_this_month)
    attendees_this_month = sum(v.actual_attendees or 0 for v in completed_this_month)
    cards_issued_this_month = sum(v.new_cards_issued or 0 for v in completed_this_month)

    # Upcoming visits this week
    upcoming_this_week = [
        v for v in visits
        if v.status in [VisitStatus.SCHEDULED.value, VisitStatus.CONFIRMED.value]
        and v.scheduled_date and today <= v.scheduled_date <= week_end
    ]
    upcoming_this_week.sort(key=lambda x: x.scheduled_date)
    upcoming_visits_list = [
        {
            "id": v.id,
            "partner_name": v.partner.name if v.partner else "Unknown",
            "visit_type": v.visit_type,
            "scheduled_date": v.scheduled_date.isoformat() if v.scheduled_date else None,
            "scheduled_time": v.scheduled_time,
            "status": v.status,
            "staff_name": v.lead_staff.display_name if v.lead_staff else None
        }
        for v in upcoming_this_week[:10]  # Limit to 10
    ]

    # Bulk checkout stats
    bulk_result = await db.execute(select(BulkCheckout))
    bulk_checkouts = bulk_result.scalars().all()

    active_bulk = [
        b for b in bulk_checkouts
        if b.status in [BulkCheckoutStatus.ACTIVE.value, BulkCheckoutStatus.OVERDUE.value]
    ]
    active_bulk_checkouts = len(active_bulk)
    overdue_bulk_checkouts = len([
        b for b in active_bulk
        if b.due_date and b.due_date < today
    ])
    items_currently_out = sum(
        (b.total_items - b.items_returned - b.items_lost)
        for b in active_bulk
    )
    bulk_checkouts_this_month = len([
        b for b in bulk_checkouts
        if b.checkout_date and b.checkout_date >= month_start
    ])

    # Deposit stats
    deposits_result = await db.execute(
        select(OutreachDeposit).where(
            OutreachDeposit.status == DepositStatus.HELD.value
        )
    )
    deposits = deposits_result.scalars().all()

    total_deposits_held = len(deposits)
    deposits_held_amount = sum(
        Decimal(str(d.amount - d.amount_applied - d.amount_refunded))
        for d in deposits
    )
    deposits_expiring_soon = len([
        d for d in deposits
        if d.expiry_date and d.expiry_date <= thirty_days
    ])

    # Institutional card stats
    cards_result = await db.execute(select(InstitutionalCard))
    inst_cards = cards_result.scalars().all()

    active_institutional_cards = len([
        c for c in inst_cards
        if c.status == InstitutionalCardStatus.ACTIVE.value
    ])
    cards_expiring_soon = len([
        c for c in inst_cards
        if c.status == InstitutionalCardStatus.ACTIVE.value
        and c.expiry_date and c.expiry_date <= thirty_days
    ])

    return OutreachDashboardStats(
        total_partners=total_partners,
        active_partners=active_partners,
        new_partners_this_month=new_partners_this_month,
        partners_by_type=partners_by_type,
        visits_scheduled=visits_scheduled,
        visits_this_month=visits_this_month,
        visits_completed_this_month=visits_completed_this_month,
        attendees_this_month=attendees_this_month,
        cards_issued_this_month=cards_issued_this_month,
        upcoming_visits_this_week=upcoming_visits_list,
        active_bulk_checkouts=active_bulk_checkouts,
        overdue_bulk_checkouts=overdue_bulk_checkouts,
        items_currently_out=items_currently_out,
        bulk_checkouts_this_month=bulk_checkouts_this_month,
        total_deposits_held=total_deposits_held,
        deposits_held_amount=deposits_held_amount,
        deposits_expiring_soon=deposits_expiring_soon,
        active_institutional_cards=active_institutional_cards,
        cards_expiring_soon=cards_expiring_soon,
    )


@router.get("/cache/clear")
async def get_cache_clear(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /cache/clear information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}


# ============================================================================
# Enhanced Dashboard Stats - Real-time Situational Awareness
# ============================================================================


class HourlyStats(BaseModel):
    """Hourly checkout/return statistics"""
    hour: int  # 0-23
    checkouts: int
    returns: int
    total_activity: int


class ItemTrend(BaseModel):
    """Trending item information"""
    item_id: int
    title: str
    author: Optional[str] = None
    checkouts_today: int
    holds_current: int
    trend_score: float  # 0-100


class ComparisonStats(BaseModel):
    """Comparison statistics"""
    checkouts_today: int
    checkouts_last_week_same_day: int
    checkouts_last_year_same_day: int
    returns_today: int
    returns_last_week_same_day: int
    returns_last_year_same_day: int
    percent_change_from_last_week: float  # -100 to 100
    percent_change_from_last_year: float  # -100 to 100


class EnhancedDashboardStats(BaseModel):
    """Enhanced dashboard with real-time situational awareness"""
    # Today's activity
    checkouts_today: int
    returns_today: int
    total_transactions_today: int

    # Hold queue status
    pending_holds: int
    ready_holds: int
    items_on_hold_shelf: int  # Items waiting to be picked up
    total_items_on_hold: int

    # Active building occupancy
    active_checkouts: int  # Items currently out
    overdue_count: int

    # Busiest hour analysis
    busiest_hour: int  # Hour of day (0-23)
    busiest_hour_activity: int  # Number of transactions
    hourly_breakdown: list[HourlyStats]  # All hours for today

    # Historical comparison
    comparison: ComparisonStats

    # Trending items (real-time)
    trending_items: list[ItemTrend]

    # System health
    total_patrons: int
    active_patrons_30d: int


@router.get("/dashboard/stats/enhanced", response_model=EnhancedDashboardStats)
async def get_enhanced_dashboard_stats(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get enhanced dashboard stats with real-time situational awareness"""
    from sqlalchemy import case, literal_column, extract
    from ...models.patron_activity import PatronActivity

    now = datetime.now(timezone.utc)
    today_start = datetime.combine(date.today(), datetime.min.time(), tzinfo=timezone.utc)
    today_end = datetime.combine(date.today(), datetime.max.time(), tzinfo=timezone.utc)

    # Last week same day
    last_week = now - timedelta(days=7)
    last_week_start = datetime.combine(last_week.date(), datetime.min.time(), tzinfo=timezone.utc)
    last_week_end = datetime.combine(last_week.date(), datetime.max.time(), tzinfo=timezone.utc)

    # Last year same day
    last_year = now - timedelta(days=365)
    last_year_start = datetime.combine(last_year.date(), datetime.min.time(), tzinfo=timezone.utc)
    last_year_end = datetime.combine(last_year.date(), datetime.max.time(), tzinfo=timezone.utc)

    thirty_days_ago = now - timedelta(days=30)

    # Query 1: Today's transactions (checkouts, returns) with hour breakdown
    today_transactions = await db.execute(
        select(
            extract('hour', Checkout.checked_out_at).label('hour'),
            func.count(case((Checkout.status == CheckoutStatus.active, 1))).label('checkouts'),
            func.count(case((Checkout.returned_at.isnot(None), 1))).label('returns'),
        )
        .where(
            (Checkout.checked_out_at >= today_start) | (Checkout.returned_at >= today_start)
        )
        .group_by(extract('hour', Checkout.checked_out_at))
        .order_by('hour')
    )
    hourly_stats_raw = today_transactions.all()

    # Build hourly breakdown
    hourly_breakdown = []
    busiest_hour = 0
    busiest_hour_activity = 0

    for hour in range(24):
        hour_data = next((h for h in hourly_stats_raw if h[0] == hour), None)
        checkouts = hour_data[1] if hour_data else 0
        returns = hour_data[2] if hour_data else 0
        total_activity = checkouts + returns

        hourly_breakdown.append(HourlyStats(
            hour=hour,
            checkouts=checkouts,
            returns=returns,
            total_activity=total_activity
        ))

        if total_activity > busiest_hour_activity:
            busiest_hour_activity = total_activity
            busiest_hour = hour

    # Query 2: Today's totals
    today_totals = await db.execute(
        select(
            func.count(case((Checkout.checked_out_at >= today_start, 1))).label('checkouts_today'),
            func.count(case((Checkout.returned_at >= today_start, 1))).label('returns_today'),
            func.count(case((Checkout.status == CheckoutStatus.active, 1))).label('active_checkouts'),
            func.count(case((
                and_(Checkout.status == CheckoutStatus.active, Checkout.due_date < now),
                1
            ))).label('overdue_count'),
        )
    )
    today_total_row = today_totals.first()
    checkouts_today = today_total_row[0] or 0
    returns_today = today_total_row[1] or 0
    active_checkouts = today_total_row[2] or 0
    overdue_count = today_total_row[3] or 0

    # Query 3: Hold statistics
    hold_stats = await db.execute(
        select(
            func.count(case((Hold.status == HoldStatus.pending, 1))).label('pending_holds'),
            func.count(case((Hold.status == HoldStatus.ready, 1))).label('ready_holds'),
        )
    )
    hold_row = hold_stats.first()
    pending_holds = hold_row[0] or 0
    ready_holds = hold_row[1] or 0

    # Query 4: Items on hold shelf (CatalogItem.status = 'on_hold')
    items_on_hold_shelf_count = await db.scalar(
        select(func.count(CatalogItem.id)).where(CatalogItem.status == 'on_hold')
    )

    # Total items with holds (pending or ready)
    total_items_on_hold = await db.scalar(
        select(func.count(func.distinct(Hold.item_id))).where(
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )

    # Query 5: Comparison with last week same day
    last_week_transactions = await db.execute(
        select(
            func.count(case((Checkout.checked_out_at >= last_week_start, 1))).label('checkouts'),
            func.count(case((Checkout.returned_at >= last_week_start, 1))).label('returns'),
        )
    )
    last_week_row = last_week_transactions.first()
    checkouts_last_week_same_day = last_week_row[0] or 0
    returns_last_week_same_day = last_week_row[1] or 0

    # Query 6: Comparison with last year same day
    last_year_transactions = await db.execute(
        select(
            func.count(case((Checkout.checked_out_at >= last_year_start, 1))).label('checkouts'),
            func.count(case((Checkout.returned_at >= last_year_start, 1))).label('returns'),
        )
    )
    last_year_row = last_year_transactions.first()
    checkouts_last_year_same_day = last_year_row[0] or 0
    returns_last_year_same_day = last_year_row[1] or 0

    # Calculate percent changes
    percent_change_from_last_week = 0.0
    if checkouts_last_week_same_day > 0:
        percent_change_from_last_week = ((checkouts_today - checkouts_last_week_same_day) / checkouts_last_week_same_day) * 100

    percent_change_from_last_year = 0.0
    if checkouts_last_year_same_day > 0:
        percent_change_from_last_year = ((checkouts_today - checkouts_last_year_same_day) / checkouts_last_year_same_day) * 100

    # Query 7: Popular items (trending)
    trending_items_query = await db.execute(
        select(CatalogItem.id, CatalogItem.title, CatalogItem.author)
        .join(Checkout, CatalogItem.id == Checkout.item_id)
        .where(Checkout.checked_out_at >= today_start)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author)
        .order_by(func.count(Checkout.id).desc())
        .limit(10)
    )
    trending_items_raw = trending_items_query.all()

    trending_items = []
    for item_id, title, author in trending_items_raw:
        # Get checkout count for this item today
        item_checkouts = await db.scalar(
            select(func.count(Checkout.id)).where(
                Checkout.item_id == item_id,
                Checkout.checked_out_at >= today_start
            )
        )

        # Get current holds
        item_holds = await db.scalar(
            select(func.count(Hold.id)).where(
                Hold.item_id == item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
            )
        )

        # Calculate trend score (0-100)
        trend_score = min(100.0, (item_checkouts or 0) * 10.0)

        trending_items.append(ItemTrend(
            item_id=item_id,
            title=title,
            author=author,
            checkouts_today=item_checkouts or 0,
            holds_current=item_holds or 0,
            trend_score=trend_score
        ))

    # Query 8: Patron stats
    total_patrons = await db.scalar(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )

    active_patrons_30d = await db.scalar(
        select(func.count(func.distinct(Checkout.user_id))).where(
            Checkout.checked_out_at >= thirty_days_ago
        )
    )

    # Build comparison stats
    comparison = ComparisonStats(
        checkouts_today=checkouts_today,
        checkouts_last_week_same_day=checkouts_last_week_same_day,
        checkouts_last_year_same_day=checkouts_last_year_same_day,
        returns_today=returns_today,
        returns_last_week_same_day=returns_last_week_same_day,
        returns_last_year_same_day=returns_last_year_same_day,
        percent_change_from_last_week=round(percent_change_from_last_week, 2),
        percent_change_from_last_year=round(percent_change_from_last_year, 2),
    )

    return EnhancedDashboardStats(
        checkouts_today=checkouts_today,
        returns_today=returns_today,
        total_transactions_today=checkouts_today + returns_today,
        pending_holds=pending_holds,
        ready_holds=ready_holds,
        items_on_hold_shelf=items_on_hold_shelf_count or 0,
        total_items_on_hold=total_items_on_hold or 0,
        active_checkouts=active_checkouts,
        overdue_count=overdue_count,
        busiest_hour=busiest_hour,
        busiest_hour_activity=busiest_hour_activity,
        hourly_breakdown=hourly_breakdown,
        comparison=comparison,
        trending_items=trending_items,
        total_patrons=total_patrons or 0,
        active_patrons_30d=active_patrons_30d or 0,
    )

