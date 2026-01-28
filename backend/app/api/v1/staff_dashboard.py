"""
Staff - Dashboard API Endpoints

Provides endpoints for:
- Dashboard activity feed
- Dashboard statistics
"""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import get_permission_cache_metrics
from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.user import User, UserRole
from ...services.recommendation_service import get_recommendation_service
from ...services.trending_service import get_trending_service
from .dependencies import require_staff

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
    )


@router.get("/cache/metrics")
async def get_all_cache_metrics(
    current_user: User = Depends(require_staff),
):
    """
    Get all cache metrics for monitoring cache effectiveness.

    Returns metrics for:
    - Permission cache (authorization)
    - Recommendation service cache
    - Trending service cache

    Staff only endpoint.
    """
    recommendation_service = get_recommendation_service()
    trending_service = get_trending_service()

    return {
        "permissions": get_permission_cache_metrics(),
        "recommendations": recommendation_service.get_cache_metrics(),
        "trending": trending_service.get_cache_metrics()
    }
