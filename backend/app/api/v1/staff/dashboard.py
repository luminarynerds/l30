"""
Staff Dashboard API endpoints.

Provides aggregate metrics for the staff dashboard:
- /staff/dashboard/stats  - key operational stats
- /staff/dashboard/activity - recent activity feed
- /staff/dashboard/outreach - outreach program metrics
"""
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....api.v1.dependencies import require_staff

router = APIRouter(prefix="/staff/dashboard", tags=["staff-dashboard"])


# ── Response schemas ──────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    # Circulation
    active_checkouts: int
    overdue_count: int
    checkouts_today: int
    returns_today: int
    # Holds
    pending_holds: int
    ready_holds: int
    # Patrons
    total_patrons: int
    active_patrons_30d: int
    # Fines
    outstanding_fines_total: float
    patrons_with_fines: int
    # Lost & damaged
    lost_items_total: int
    lost_items_this_month: int
    damaged_items_pending: int
    items_in_mending: int
    claims_returned_pending: int
    lost_item_charges_outstanding: float
    # Outreach
    active_outreach_partners: int
    upcoming_visits: int
    overdue_bulk_checkouts: int
    deposits_held_total: float


class ActivityItem(BaseModel):
    activity_type: str
    description: str
    timestamp: datetime
    patron_name: Optional[str] = None
    item_title: Optional[str] = None


class ActivityFeed(BaseModel):
    activities: List[ActivityItem]


class OutreachStats(BaseModel):
    total_partners: int
    active_partners: int
    upcoming_visits_this_week: int
    active_bulk_checkouts: int


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_staff),
) -> DashboardStats:
    """Get aggregate operational statistics for the staff dashboard."""
    now = datetime.now(timezone.utc)
    today = now.date()
    thirty_days_ago = now - timedelta(days=30)
    month_start = today.replace(day=1)

    results = await db.execute(
        text("""
        SELECT
            -- Circulation
            (SELECT COUNT(*) FROM checkouts WHERE status = 'active') AS active_checkouts,
            (SELECT COUNT(*) FROM checkouts WHERE status IN ('active', 'overdue')
                AND due_date < CURRENT_DATE) AS overdue_count,
            (SELECT COUNT(*) FROM checkouts WHERE DATE(checked_out_at) = :today) AS checkouts_today,
            (SELECT COUNT(*) FROM checkouts WHERE status = 'returned'
                AND DATE(returned_at) = :today) AS returns_today,
            -- Holds
            (SELECT COUNT(*) FROM holds WHERE status = 'pending') AS pending_holds,
            (SELECT COUNT(*) FROM holds WHERE status = 'ready') AS ready_holds,
            -- Patrons
            (SELECT COUNT(*) FROM users WHERE role = 'patron') AS total_patrons,
            (SELECT COUNT(DISTINCT user_id) FROM checkouts
                WHERE checked_out_at >= :thirty_days_ago) AS active_patrons_30d,
            -- Fines
            (SELECT COALESCE(SUM(amount), 0) FROM fines
                WHERE status IN ('unpaid', 'partial')) AS outstanding_fines_total,
            (SELECT COUNT(DISTINCT user_id) FROM fines
                WHERE status IN ('unpaid', 'partial')) AS patrons_with_fines,
            -- Lost items
            (SELECT COUNT(*) FROM lost_item_records
                WHERE status NOT IN ('found', 'written_off')) AS lost_items_total,
            (SELECT COUNT(*) FROM lost_item_records
                WHERE created_at >= :month_start) AS lost_items_this_month,
            -- Damaged items
            (SELECT COUNT(*) FROM damaged_item_records
                WHERE status IN ('reported', 'assessment_pending', 'repairable')) AS damaged_items_pending,
            (SELECT COUNT(*) FROM damaged_item_records
                WHERE status = 'in_mending') AS items_in_mending,
            -- Claims
            (SELECT COUNT(*) FROM claims_returned_disputes
                WHERE status IN ('pending', 'under_review', 'search_in_progress')) AS claims_returned_pending,
            -- Lost item charges
            (SELECT COALESCE(SUM(f.amount), 0) FROM fines f
                WHERE f.fine_type = 'lost_item'
                AND f.status IN ('unpaid', 'partial')) AS lost_item_charges_outstanding,
            -- Outreach
            (SELECT COUNT(*) FROM outreach_partners
                WHERE status = 'active') AS active_outreach_partners,
            (SELECT COUNT(*) FROM outreach_visits
                WHERE status IN ('scheduled', 'confirmed')
                AND scheduled_date >= :today) AS upcoming_visits,
            (SELECT COUNT(*) FROM bulk_checkouts
                WHERE status = 'overdue') AS overdue_bulk_checkouts,
            (SELECT COALESCE(SUM(amount), 0) FROM outreach_deposits
                WHERE status IN ('held', 'partially_applied')) AS deposits_held_total
        """),
        {
            "today": today,
            "thirty_days_ago": thirty_days_ago,
            "month_start": month_start,
        },
    )

    row = results.fetchone()

    return DashboardStats(
        active_checkouts=row[0] or 0,
        overdue_count=row[1] or 0,
        checkouts_today=row[2] or 0,
        returns_today=row[3] or 0,
        pending_holds=row[4] or 0,
        ready_holds=row[5] or 0,
        total_patrons=row[6] or 0,
        active_patrons_30d=row[7] or 0,
        outstanding_fines_total=float(row[8] or 0),
        patrons_with_fines=row[9] or 0,
        lost_items_total=row[10] or 0,
        lost_items_this_month=row[11] or 0,
        damaged_items_pending=row[12] or 0,
        items_in_mending=row[13] or 0,
        claims_returned_pending=row[14] or 0,
        lost_item_charges_outstanding=float(row[15] or 0),
        active_outreach_partners=row[16] or 0,
        upcoming_visits=row[17] or 0,
        overdue_bulk_checkouts=row[18] or 0,
        deposits_held_total=float(row[19] or 0),
    )


@router.get("/activity", response_model=ActivityFeed)
async def get_dashboard_activity(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_staff),
) -> ActivityFeed:
    """Get recent circulation activity for the staff dashboard feed."""
    result = await db.execute(
        text("""
        SELECT
            'checkout' AS activity_type,
            ci.title AS item_title,
            u.display_name AS patron_name,
            c.checked_out_at AS timestamp
        FROM checkouts c
        JOIN users u ON c.user_id = u.id
        JOIN catalog_items ci ON c.item_id = ci.id
        ORDER BY c.checked_out_at DESC
        LIMIT :limit
        """),
        {"limit": limit},
    )

    rows = result.fetchall()

    activities = [
        ActivityItem(
            activity_type=row[0],
            description=f"Checked out: {row[1]}",
            item_title=row[1],
            patron_name=row[2],
            timestamp=row[3],
        )
        for row in rows
    ]

    return ActivityFeed(activities=activities)


@router.get("/outreach", response_model=OutreachStats)
async def get_outreach_stats(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_staff),
) -> OutreachStats:
    """Get outreach program statistics for the staff dashboard."""
    today = date.today()
    week_end = today + timedelta(days=7)

    result = await db.execute(
        text("""
        SELECT
            (SELECT COUNT(*) FROM outreach_partners) AS total_partners,
            (SELECT COUNT(*) FROM outreach_partners WHERE status = 'active') AS active_partners,
            (SELECT COUNT(*) FROM outreach_visits
                WHERE status IN ('scheduled', 'confirmed')
                AND scheduled_date BETWEEN :today AND :week_end) AS upcoming_visits_this_week,
            (SELECT COUNT(*) FROM bulk_checkouts
                WHERE status = 'active') AS active_bulk_checkouts
        """),
        {"today": today, "week_end": week_end},
    )

    row = result.fetchone()

    return OutreachStats(
        total_partners=row[0] or 0,
        active_partners=row[1] or 0,
        upcoming_visits_this_week=row[2] or 0,
        active_bulk_checkouts=row[3] or 0,
    )
