"""
Staff - Dashboard API Endpoints

Provides endpoints for:
- Dashboard activity feed
- Dashboard statistics
"""
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.user import User, UserRole
from .auth import get_current_user

router = APIRouter(prefix="/staff", tags=["staff-dashboard"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=403, detail="Staff or admin role required"
        )
    return current_user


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
    staff_user: User = Depends(require_staff_role),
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
    staff_user: User = Depends(require_staff_role), db: AsyncSession = Depends(get_db)
):
    """Get statistics for staff dashboard"""

    # Active checkouts
    active_checkouts_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.status == CheckoutStatus.active)
    )
    active_checkouts = active_checkouts_result.scalar() or 0

    # Overdue count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.active, Checkout.due_date < datetime.now()
        )
    )
    overdue_count = overdue_result.scalar() or 0

    # Pending holds
    pending_holds_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.pending)
    )
    pending_holds = pending_holds_result.scalar() or 0

    # Ready holds
    ready_holds_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.ready)
    )
    ready_holds = ready_holds_result.scalar() or 0

    # Total patrons
    total_patrons_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_patrons_result.scalar() or 0

    # Active patrons in last 30 days
    thirty_days_ago = datetime.now() - timedelta(days=30)
    active_patrons_result = await db.execute(
        select(func.count(func.distinct(Checkout.user_id))).where(
            Checkout.checked_out_at >= thirty_days_ago
        )
    )
    active_patrons_30d = active_patrons_result.scalar() or 0

    # Outstanding fines total
    outstanding_fines_result = await db.execute(
        select(func.sum(Fine.amount - Fine.amount_paid)).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    outstanding_fines_total = outstanding_fines_result.scalar() or Decimal("0.00")

    # Patrons with fines
    patrons_with_fines_result = await db.execute(
        select(func.count(func.distinct(Fine.user_id))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    patrons_with_fines = patrons_with_fines_result.scalar() or 0

    # Checkouts today
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())
    checkouts_today_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= today_start, Checkout.checked_out_at <= today_end
        )
    )
    checkouts_today = checkouts_today_result.scalar() or 0

    # Returns today
    returns_today_result = await db.execute(
        select(func.count(Checkout.id)).where(
            and_(
                Checkout.returned_at.isnot(None),
                Checkout.returned_at >= today_start,
                Checkout.returned_at <= today_end,
            )
        )
    )
    returns_today = returns_today_result.scalar() or 0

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
