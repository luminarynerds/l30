"""
Staff - Patron Management API Endpoints

This module provides endpoints for:
- Patron listing and search
- Patron details view
- Patron profile updates
- Patron blocking/unblocking

Related modules:
- staff_circulation.py: Checkout/checkin operations
- staff_fines.py: Fines management
- staff_catalog.py: Catalog CRUD
- staff_reports.py: Reporting
- staff_dashboard.py: Dashboard statistics
"""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from enum import Enum
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.gamification import UserStats, UserAchievement, Achievement
from ...models.patron_communication import PatronNote
from ...models.user import User, UserRole
from ...schemas.circulation import CheckoutResponse, HoldResponse
from ...schemas.fine import FineResponse
from ...schemas.user import UserResponse, UserUpdate
from .dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-patrons"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class PatronBlock(BaseModel):
    blocked: bool
    reason: str | None = None


class PatronSuspend(BaseModel):
    """Schema for suspending a patron account."""
    reason: str
    suspended_until: datetime | None = None  # None = indefinite until conditions met


class PatronStatusUpdate(BaseModel):
    """
    Schema for updating patron status (block/unblock/suspend/unsuspend).

    Actions:
    - block: Administrative block (requires staff to unblock)
    - unblock: Remove block or suspension, restore to active
    - suspend: Temporary suspension (can auto-lift)
    - unsuspend: Remove suspension, restore to active
    """
    action: Literal["block", "unblock", "suspend", "unsuspend"]
    reason: str | None = None
    suspended_until: datetime | None = None  # Only used for suspend action


class PatronDetailResponse(UserResponse):
    checkouts: list[CheckoutResponse] = []
    holds: list[HoldResponse] = []
    fines: list[FineResponse] = []
    total_fines_owed: Decimal = Decimal("0.00")


class PatronListResponse(BaseModel):
    patrons: list[UserResponse]
    total_count: int


class PatronSortField(str, Enum):
    """Valid sort fields for patron list."""
    name = "name"
    member_date = "member_date"
    fines_balance = "fines_balance"
    checkout_count = "checkout_count"


class SortDirection(str, Enum):
    """Sort direction."""
    asc = "asc"
    desc = "desc"


class OverdueFilter(str, Enum):
    """Overdue items filter options."""
    all = "all"
    has_overdue = "has_overdue"
    no_overdue = "no_overdue"


class AtRiskCounts(BaseModel):
    """Counts for at-risk patron categories."""
    patrons_with_many_overdue: int = 0  # 3+ overdue items
    patrons_with_high_fines: int = 0  # Fines over $25
    inactive_patrons: int = 0  # No activity in 90+ days


class AtRiskPatron(BaseModel):
    """Brief patron info for at-risk alerts."""
    id: int
    first_name: str
    last_name: str
    email: str
    library_card: str | None = None
    overdue_count: int = 0
    fines_balance: Decimal = Decimal("0.00")
    last_activity_date: datetime | None = None


class PatronStatisticsResponse(BaseModel):
    """Aggregated patron statistics for dashboard."""
    total_patrons: int
    active_patrons: int
    blocked_patrons: int
    new_this_week: int
    new_this_month: int
    total_fines_outstanding: Decimal
    total_overdue_items: int
    at_risk_counts: AtRiskCounts
    # Lists of at-risk patrons (limited to top 10 each)
    patrons_with_many_overdue: list[AtRiskPatron] = []
    patrons_with_high_fines: list[AtRiskPatron] = []
    inactive_patrons: list[AtRiskPatron] = []


# =============================================================================
# Patron Context Card Schemas - for card scan display
# =============================================================================


class StaffNote(BaseModel):
    """Staff note for quick display on context card."""
    category: str
    content: str
    priority: str
    created_at: datetime | None = None


class AccountAlert(BaseModel):
    """Account alert (block, suspension, fines, etc.)."""
    alert_type: str  # 'block', 'suspension', 'overdue', 'high_fines', 'no_holds'
    severity: str  # 'info', 'warning', 'critical'
    message: str
    details: dict | None = None


class CheckoutSummary(BaseModel):
    """Summary of patron's current checkouts."""
    total_count: int
    active_count: int
    overdue_count: int
    due_soon_count: int  # Items due within 3 days
    due_soon_items: list[dict] = []  # id, title, due_date


class HoldSummary(BaseModel):
    """Summary of patron's holds."""
    total_pending: int
    ready_for_pickup_count: int
    ready_items: list[dict] = []  # id, title, position, expires_at


class RecentGenre(BaseModel):
    """Recently checked out genre with count."""
    genre: str
    count: int


class LoyaltyStatus(BaseModel):
    """Loyalty program status and achievements."""
    total_xp: int = 0
    current_level: str = "Member"
    achievements_earned: int = 0
    achievements_list: list[dict] = []  # name, icon, earned_at


class PatronContextCardResponse(BaseModel):
    """Instant patron context for card scanning."""
    # Basic identity & verification
    id: int
    first_name: str
    last_name: str
    preferred_name: str | None = None
    pronouns: str | None = None
    photo_url: str | None = None
    library_card: str | None = None

    # Status indicators (prominently displayed)
    patron_status: str  # 'active', 'suspended', 'blocked', 'deceased'
    account_alerts: list[AccountAlert] = []

    # Contact & preferences
    email: str
    phone: str | None = None
    language_preference: str | None = None
    accessibility_needs: str | None = None

    # Visit & activity history
    created_at: datetime
    last_login: datetime | None = None  # Last time here (login/visit)
    checkout_frequency: str  # 'very_active', 'active', 'moderate', 'inactive'
    total_checkouts_lifetime: int = 0

    # Current borrowing status
    checkouts: CheckoutSummary
    holds: HoldSummary
    fines: dict | None = None  # total_owed, unpaid_count

    # Patron preferences
    reading_preferences: list[RecentGenre] = []
    staff_notes: list[StaffNote] = []

    # Loyalty & engagement
    loyalty_status: LoyaltyStatus


# =============================================================================
# Patron Statistics Endpoint
# =============================================================================


@router.get("/patrons/statistics", response_model=PatronStatisticsResponse)
async def get_patron_statistics(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get aggregated patron statistics for the dashboard.

    Returns:
    - Total patron counts (active vs blocked)
    - New patrons this week/month
    - Total outstanding fines
    - Total overdue items count
    - At-risk patron counts and lists
    """
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    ninety_days_ago = now - timedelta(days=90)

    # Total patrons count
    total_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_result.scalar() or 0

    # Active patrons count
    active_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.is_active == True
        )
    )
    active_patrons = active_result.scalar() or 0

    # Blocked patrons count
    blocked_patrons = total_patrons - active_patrons

    # New patrons this week
    new_week_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= week_ago
        )
    )
    new_this_week = new_week_result.scalar() or 0

    # New patrons this month
    new_month_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= month_ago
        )
    )
    new_this_month = new_month_result.scalar() or 0

    # Total outstanding fines
    fines_result = await db.execute(
        select(func.coalesce(func.sum(Fine.amount - Fine.amount_paid), Decimal("0.00"))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    total_fines_outstanding = fines_result.scalar() or Decimal("0.00")

    # Total overdue items count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
    )
    total_overdue_items = overdue_result.scalar() or 0

    # At-risk: Patrons with 3+ overdue items
    overdue_subquery = (
        select(
            Checkout.user_id,
            func.count(Checkout.id).label("overdue_count")
        )
        .where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
        .group_by(Checkout.user_id)
        .having(func.count(Checkout.id) >= 3)
        .subquery()
    )

    many_overdue_result = await db.execute(
        select(User, overdue_subquery.c.overdue_count)
        .join(overdue_subquery, User.id == overdue_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(overdue_subquery.c.overdue_count.desc())
        .limit(10)
    )
    patrons_with_many_overdue_rows = many_overdue_result.all()

    many_overdue_count_result = await db.execute(
        select(func.count()).select_from(overdue_subquery)
    )
    patrons_with_many_overdue_count = many_overdue_count_result.scalar() or 0

    # At-risk: Patrons with fines over $25
    high_fines_subquery = (
        select(
            Fine.user_id,
            func.sum(Fine.amount - Fine.amount_paid).label("fines_balance")
        )
        .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        .group_by(Fine.user_id)
        .having(func.sum(Fine.amount - Fine.amount_paid) > Decimal("25.00"))
        .subquery()
    )

    high_fines_result = await db.execute(
        select(User, high_fines_subquery.c.fines_balance)
        .join(high_fines_subquery, User.id == high_fines_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(high_fines_subquery.c.fines_balance.desc())
        .limit(10)
    )
    patrons_with_high_fines_rows = high_fines_result.all()

    high_fines_count_result = await db.execute(
        select(func.count()).select_from(high_fines_subquery)
    )
    patrons_with_high_fines_count = high_fines_count_result.scalar() or 0

    # At-risk: Inactive patrons (no activity in 90+ days)
    # Activity is defined as: checkout, hold placed, or fine payment
    last_checkout_subquery = (
        select(
            Checkout.user_id,
            func.max(Checkout.checked_out_at).label("last_checkout")
        )
        .group_by(Checkout.user_id)
        .subquery()
    )

    last_hold_subquery = (
        select(
            Hold.user_id,
            func.max(Hold.created_at).label("last_hold")
        )
        .group_by(Hold.user_id)
        .subquery()
    )

    # Get all patrons with their last activity
    inactive_result = await db.execute(
        select(
            User,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ).label("last_activity")
        )
        .outerjoin(last_checkout_subquery, User.id == last_checkout_subquery.c.user_id)
        .outerjoin(last_hold_subquery, User.id == last_hold_subquery.c.user_id)
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ) < ninety_days_ago
        )
        .order_by(
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ).asc()
        )
        .limit(10)
    )
    inactive_patrons_rows = inactive_result.all()

    inactive_count_result = await db.execute(
        select(func.count(User.id))
        .outerjoin(last_checkout_subquery, User.id == last_checkout_subquery.c.user_id)
        .outerjoin(last_hold_subquery, User.id == last_hold_subquery.c.user_id)
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ) < ninety_days_ago
        )
    )
    inactive_patrons_count = inactive_count_result.scalar() or 0

    # Build response
    return PatronStatisticsResponse(
        total_patrons=total_patrons,
        active_patrons=active_patrons,
        blocked_patrons=blocked_patrons,
        new_this_week=new_this_week,
        new_this_month=new_this_month,
        total_fines_outstanding=total_fines_outstanding,
        total_overdue_items=total_overdue_items,
        at_risk_counts=AtRiskCounts(
            patrons_with_many_overdue=patrons_with_many_overdue_count,
            patrons_with_high_fines=patrons_with_high_fines_count,
            inactive_patrons=inactive_patrons_count,
        ),
        patrons_with_many_overdue=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                overdue_count=overdue_count,
            )
            for patron, overdue_count in patrons_with_many_overdue_rows
        ],
        patrons_with_high_fines=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                fines_balance=fines_balance or Decimal("0.00"),
            )
            for patron, fines_balance in patrons_with_high_fines_rows
        ],
        inactive_patrons=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                last_activity_date=last_activity,
            )
            for patron, last_activity in inactive_patrons_rows
        ],
    )


# =============================================================================
# Patron Management Endpoints
# =============================================================================


@router.get("/patrons", response_model=PatronListResponse)
async def list_patrons(
    search: Optional[str] = Query(
        None, description="Search by name, email, or card number"
    ),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    # Advanced filters
    member_since_from: Optional[date] = Query(
        None, description="Filter patrons who joined on or after this date"
    ),
    member_since_to: Optional[date] = Query(
        None, description="Filter patrons who joined on or before this date"
    ),
    fines_min: Optional[float] = Query(
        None, ge=0, description="Minimum fines balance"
    ),
    fines_max: Optional[float] = Query(
        None, ge=0, description="Maximum fines balance"
    ),
    checkout_count_min: Optional[int] = Query(
        None, ge=0, description="Minimum total checkout count"
    ),
    has_overdue: Optional[OverdueFilter] = Query(
        None, description="Filter by overdue items status"
    ),
    # Sorting
    sort_by: PatronSortField = Query(
        PatronSortField.name, description="Field to sort by"
    ),
    sort_direction: SortDirection = Query(
        SortDirection.asc, description="Sort direction"
    ),
    # Pagination
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Search and list all patrons with advanced filtering and sorting.

    Supports:
    - Text search by name, email, or library card
    - Date range filter for membership date
    - Fines balance range filter
    - Minimum checkout count filter
    - Overdue items filter
    - Multiple sort options with direction control
    """
    # Base query for patrons
    query = select(User).where(User.role == UserRole.PATRON)
    count_query = select(func.count(User.id)).where(User.role == UserRole.PATRON)

    # Text search filter
    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.email.ilike(f"%{search}%"),
            User.library_card.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Active status filter
    if is_active is not None:
        query = query.where(User.is_active == is_active)
        count_query = count_query.where(User.is_active == is_active)

    # Member since date range filter
    if member_since_from:
        query = query.where(User.created_at >= datetime.combine(member_since_from, datetime.min.time()))
        count_query = count_query.where(User.created_at >= datetime.combine(member_since_from, datetime.min.time()))

    if member_since_to:
        query = query.where(User.created_at <= datetime.combine(member_since_to, datetime.max.time()))
        count_query = count_query.where(User.created_at <= datetime.combine(member_since_to, datetime.max.time()))

    # Fines balance range filter - requires subquery for computed field
    if fines_min is not None or fines_max is not None:
        # Subquery to calculate fines balance
        fines_subquery = (
            select(
                Fine.user_id,
                func.coalesce(func.sum(Fine.amount - Fine.amount_paid), Decimal("0.00")).label("fines_balance")
            )
            .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
            .group_by(Fine.user_id)
            .subquery()
        )

        query = query.outerjoin(fines_subquery, User.id == fines_subquery.c.user_id)
        count_query_base = (
            select(func.count(User.id))
            .where(User.role == UserRole.PATRON)
            .outerjoin(fines_subquery, User.id == fines_subquery.c.user_id)
        )

        if fines_min is not None:
            fines_min_decimal = Decimal(str(fines_min))
            query = query.where(
                func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00")) >= fines_min_decimal
            )
            count_query = count_query_base.where(
                func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00")) >= fines_min_decimal
            )

        if fines_max is not None:
            fines_max_decimal = Decimal(str(fines_max))
            query = query.where(
                func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00")) <= fines_max_decimal
            )
            if fines_min is not None:
                count_query = count_query.where(
                    func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00")) <= fines_max_decimal
                )
            else:
                count_query = count_query_base.where(
                    func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00")) <= fines_max_decimal
                )

    # Checkout count threshold filter - requires subquery
    if checkout_count_min is not None:
        checkout_subquery = (
            select(
                Checkout.user_id,
                func.count(Checkout.id).label("total_checkouts")
            )
            .group_by(Checkout.user_id)
            .subquery()
        )

        query = query.outerjoin(checkout_subquery, User.id == checkout_subquery.c.user_id)
        query = query.where(
            func.coalesce(checkout_subquery.c.total_checkouts, 0) >= checkout_count_min
        )

        count_query = (
            select(func.count(User.id))
            .where(User.role == UserRole.PATRON)
            .outerjoin(checkout_subquery, User.id == checkout_subquery.c.user_id)
            .where(func.coalesce(checkout_subquery.c.total_checkouts, 0) >= checkout_count_min)
        )

    # Overdue items filter
    if has_overdue and has_overdue != OverdueFilter.all:
        overdue_subquery = (
            select(Checkout.user_id)
            .where(
                and_(
                    Checkout.status == CheckoutStatus.overdue,
                    Checkout.returned_at.is_(None)
                )
            )
            .distinct()
            .subquery()
        )

        if has_overdue == OverdueFilter.has_overdue:
            query = query.where(User.id.in_(select(overdue_subquery.c.user_id)))
            count_query = (
                select(func.count(User.id))
                .where(User.role == UserRole.PATRON)
                .where(User.id.in_(select(overdue_subquery.c.user_id)))
            )
        elif has_overdue == OverdueFilter.no_overdue:
            query = query.where(User.id.notin_(select(overdue_subquery.c.user_id)))
            count_query = (
                select(func.count(User.id))
                .where(User.role == UserRole.PATRON)
                .where(User.id.notin_(select(overdue_subquery.c.user_id)))
            )

    # Apply sorting
    if sort_by == PatronSortField.name:
        if sort_direction == SortDirection.asc:
            query = query.order_by(User.last_name.asc(), User.first_name.asc())
        else:
            query = query.order_by(User.last_name.desc(), User.first_name.desc())
    elif sort_by == PatronSortField.member_date:
        if sort_direction == SortDirection.asc:
            query = query.order_by(User.created_at.asc())
        else:
            query = query.order_by(User.created_at.desc())
    elif sort_by == PatronSortField.fines_balance:
        # For fines sorting, we need the fines subquery if not already joined
        if fines_min is None and fines_max is None:
            fines_sort_subquery = (
                select(
                    Fine.user_id,
                    func.coalesce(func.sum(Fine.amount - Fine.amount_paid), Decimal("0.00")).label("fines_balance")
                )
                .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
                .group_by(Fine.user_id)
                .subquery()
            )
            query = query.outerjoin(fines_sort_subquery, User.id == fines_sort_subquery.c.user_id)
            fines_col = func.coalesce(fines_sort_subquery.c.fines_balance, Decimal("0.00"))
        else:
            fines_col = func.coalesce(fines_subquery.c.fines_balance, Decimal("0.00"))

        if sort_direction == SortDirection.asc:
            query = query.order_by(fines_col.asc())
        else:
            query = query.order_by(fines_col.desc())
    elif sort_by == PatronSortField.checkout_count:
        # For checkout count sorting, we need the checkout subquery if not already joined
        if checkout_count_min is None:
            checkout_sort_subquery = (
                select(
                    Checkout.user_id,
                    func.count(Checkout.id).label("total_checkouts")
                )
                .group_by(Checkout.user_id)
                .subquery()
            )
            query = query.outerjoin(checkout_sort_subquery, User.id == checkout_sort_subquery.c.user_id)
            checkout_col = func.coalesce(checkout_sort_subquery.c.total_checkouts, 0)
        else:
            checkout_col = func.coalesce(checkout_subquery.c.total_checkouts, 0)

        if sort_direction == SortDirection.asc:
            query = query.order_by(checkout_col.asc())
        else:
            query = query.order_by(checkout_col.desc())

    # Execute count query
    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    # Execute main query with pagination
    result = await db.execute(query.offset(offset).limit(limit))
    patrons = result.scalars().all()

    return PatronListResponse(
        patrons=[UserResponse.model_validate(p) for p in patrons],
        total_count=total_count,
    )


@router.get("/patrons/{patron_id}", response_model=PatronDetailResponse)
async def get_patron_detail(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed patron info including checkouts, holds, and fines."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    checkouts = [
        CheckoutResponse(
            id=c.id,
            user_id=c.user_id,
            item_id=c.item_id,
            status=c.status,
            checked_out_at=c.checked_out_at,
            due_date=c.due_date,
            returned_at=c.returned_at,
            renewal_count=c.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for c, item in checkouts_result.all()
    ]

    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )
    holds = [
        HoldResponse(
            id=h.id,
            user_id=h.user_id,
            item_id=h.item_id,
            status=h.status,
            position=h.position,
            created_at=h.created_at,
            notified_at=h.notified_at,
            expires_at=h.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for h, item in holds_result.all()
    ]

    fines_result = await db.execute(
        select(Fine)
        .where(
            Fine.user_id == patron_id,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
        .order_by(Fine.created_at.desc())
    )
    fines_list = fines_result.scalars().all()
    fines = [
        FineResponse(
            id=f.id,
            user_id=f.user_id,
            checkout_id=f.checkout_id,
            fine_type=f.fine_type,
            status=f.status,
            amount=f.amount,
            amount_paid=f.amount_paid,
            balance=f.amount - f.amount_paid,
            description=f.description,
            notes=f.notes,
            created_at=f.created_at,
            paid_at=f.paid_at,
            waived_at=f.waived_at,
            waived_by_id=f.waived_by_id,
        )
        for f in fines_list
    ]

    total_owed = sum(f.balance for f in fines)

    return PatronDetailResponse(
        id=patron.id,
        email=patron.email,
        first_name=patron.first_name,
        last_name=patron.last_name,
        role=patron.role,
        is_active=patron.is_active,
        library_card=patron.library_card,
        phone=patron.phone,
        address=patron.address,
        created_at=patron.created_at,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        total_fines_owed=total_owed,
    )


@router.get("/patrons/{patron_id}/context-card", response_model=PatronContextCardResponse)
async def get_patron_context_card(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get patron context card data for instant display when card is scanned.

    Provides comprehensive patron information for staff to deliver personalized service:
    - Photo for verification
    - Preferred name and pronouns
    - Account alerts (fines, blocks, notes)
    - Last visit and checkout frequency
    - Current checkouts and holds
    - Reading preferences and recent genres
    - Staff notes
    - Loyalty program status
    """
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # =========================================================================
    # Checkouts Summary
    # =========================================================================
    now = datetime.now(timezone.utc)
    three_days_ahead = now + timedelta(days=3)

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    checkout_rows = checkouts_result.all()

    active_count = sum(1 for c, _ in checkout_rows if c.status == CheckoutStatus.active)
    overdue_count = sum(1 for c, _ in checkout_rows if c.status == CheckoutStatus.overdue)
    due_soon_items = [
        {
            "id": c.id,
            "item_id": item.id,
            "title": item.title,
            "author": item.author,
            "due_date": c.due_date,
        }
        for c, item in checkout_rows
        if c.status == CheckoutStatus.active and now < c.due_date <= three_days_ahead
    ]

    # Get total lifetime checkouts
    total_checkouts_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == patron_id)
    )
    total_checkouts = total_checkouts_result.scalar() or 0

    # Determine checkout frequency
    if total_checkouts > 0:
        days_member = (now - patron.created_at).days + 1 if patron.created_at else 1
        checkouts_per_month = (total_checkouts / max(1, days_member)) * 30
        if checkouts_per_month >= 5:
            checkout_frequency = "very_active"
        elif checkouts_per_month >= 2:
            checkout_frequency = "active"
        elif checkouts_per_month >= 0.5:
            checkout_frequency = "moderate"
        else:
            checkout_frequency = "inactive"
    else:
        checkout_frequency = "inactive"

    checkouts_summary = CheckoutSummary(
        total_count=len(checkout_rows),
        active_count=active_count,
        overdue_count=overdue_count,
        due_soon_count=len(due_soon_items),
        due_soon_items=due_soon_items[:5],  # Show top 5
    )

    # =========================================================================
    # Holds Summary
    # =========================================================================
    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.status.desc(), Hold.created_at)  # Ready items first
    )
    holds_rows = holds_result.all()

    ready_items = [
        {
            "id": h.id,
            "item_id": item.id,
            "title": item.title,
            "author": item.author,
            "status": h.status,
            "position": h.position,
            "expires_at": h.expires_at,
        }
        for h, item in holds_rows
        if h.status == HoldStatus.ready
    ]

    holds_summary = HoldSummary(
        total_pending=sum(1 for h, _ in holds_rows if h.status == HoldStatus.pending),
        ready_for_pickup_count=len(ready_items),
        ready_items=ready_items[:5],  # Show top 5
    )

    # =========================================================================
    # Account Alerts
    # =========================================================================
    alerts: list[AccountAlert] = []

    if patron.patron_status == "blocked":
        alerts.append(AccountAlert(
            alert_type="block",
            severity="critical",
            message=f"Account Blocked: {patron.block_reason or 'No reason provided'}",
            details={"blocked_at": patron.blocked_at},
        ))
    elif patron.patron_status == "suspended":
        alerts.append(AccountAlert(
            alert_type="suspension",
            severity="warning",
            message=f"Account Suspended: {patron.suspension_reason or 'No reason provided'}",
            details={"suspended_at": patron.suspended_at, "suspended_until": patron.suspended_until},
        ))
    elif patron.patron_status == "deceased":
        alerts.append(AccountAlert(
            alert_type="deceased",
            severity="critical",
            message="Patron marked as deceased",
            details={"date_of_death": patron.date_of_death},
        ))

    # Check for overdue items
    if overdue_count > 0:
        alerts.append(AccountAlert(
            alert_type="overdue",
            severity="warning",
            message=f"{overdue_count} overdue item(s)",
            details={"count": overdue_count},
        ))

    # Check for high fines
    fines_result = await db.execute(
        select(Fine)
        .where(
            Fine.user_id == patron_id,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
    )
    fines_list = fines_result.scalars().all()
    total_owed = sum(f.amount - f.amount_paid for f in fines_list)

    if total_owed > 0:
        alerts.append(AccountAlert(
            alert_type="high_fines",
            severity="warning" if total_owed <= 25 else "critical",
            message=f"Outstanding fines: ${total_owed:.2f}",
            details={"total": float(total_owed), "count": len(fines_list)},
        ))

    # Check for no holds ready (info for staff)
    if len(ready_items) == 0 and len(holds_rows) > 0:
        alerts.append(AccountAlert(
            alert_type="no_holds_ready",
            severity="info",
            message=f"{holds_summary.total_pending} hold(s) pending",
            details=None,
        ))

    # =========================================================================
    # Staff Notes (recent, high priority first)
    # =========================================================================
    notes_result = await db.execute(
        select(PatronNote)
        .where(
            PatronNote.patron_id == patron_id,
            PatronNote.is_deleted == False,
        )
        .order_by(PatronNote.priority.desc(), PatronNote.created_at.desc())
        .limit(5)  # Show top 5 notes
    )
    notes_rows = notes_result.scalars().all()

    staff_notes = [
        StaffNote(
            category=n.category.value if hasattr(n.category, 'value') else str(n.category),
            content=n.content,
            priority=n.priority.value if hasattr(n.priority, 'value') else str(n.priority),
            created_at=n.created_at,
        )
        for n in notes_rows
    ]

    # =========================================================================
    # Reading Preferences (recent genres from checkouts)
    # =========================================================================
    # Get recently returned items to determine reading preferences
    recent_checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status == CheckoutStatus.returned,
            Checkout.returned_at.isnot(None),
        )
        .order_by(Checkout.returned_at.desc())
        .limit(30)  # Get last 30 returned items
    )
    recent_items = recent_checkouts_result.all()

    # Count genres
    genre_counts: dict[str, int] = {}
    for checkout, item in recent_items:
        if item.genre:
            genre_counts[item.genre] = genre_counts.get(item.genre, 0) + 1

    # Sort by count and get top 5
    top_genres = sorted(genre_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    reading_preferences = [
        RecentGenre(genre=genre, count=count)
        for genre, count in top_genres
    ]

    # =========================================================================
    # Loyalty Program Status & Achievements
    # =========================================================================
    user_stats_result = await db.execute(
        select(UserStats).where(UserStats.user_id == patron_id)
    )
    user_stats = user_stats_result.scalar_one_or_none()

    # Determine loyalty level based on XP
    xp = user_stats.total_xp if user_stats else 0
    if xp >= 1000:
        current_level = "Platinum"
    elif xp >= 500:
        current_level = "Gold"
    elif xp >= 100:
        current_level = "Silver"
    else:
        current_level = "Member"

    # Get achievements
    achievements_result = await db.execute(
        select(UserAchievement, Achievement)
        .join(Achievement, UserAchievement.achievement_id == Achievement.id)
        .where(UserAchievement.user_id == patron_id)
        .order_by(UserAchievement.earned_at.desc())
        .limit(10)
    )
    achievements_rows = achievements_result.all()

    achievements_list = [
        {
            "name": ach.name,
            "icon": ach.icon,
            "earned_at": ua.earned_at,
        }
        for ua, ach in achievements_rows
    ]

    loyalty_status = LoyaltyStatus(
        total_xp=xp,
        current_level=current_level,
        achievements_earned=len(achievements_list),
        achievements_list=achievements_list,
    )

    # =========================================================================
    # Build Response
    # =========================================================================
    return PatronContextCardResponse(
        id=patron.id,
        first_name=patron.first_name,
        last_name=patron.last_name,
        preferred_name=getattr(patron, 'preferred_name', None),  # If field exists
        pronouns=getattr(patron, 'pronouns', None),  # If field exists
        photo_url=patron.photo_url,
        library_card=patron.library_card,
        patron_status=patron.patron_status.value if hasattr(patron.patron_status, 'value') else str(patron.patron_status),
        account_alerts=alerts,
        email=patron.email,
        phone=patron.phone,
        language_preference=patron.language_preference,
        accessibility_needs=patron.accessibility_needs,
        created_at=patron.created_at,
        last_login=patron.last_login,
        checkout_frequency=checkout_frequency,
        total_checkouts_lifetime=total_checkouts,
        checkouts=checkouts_summary,
        holds=holds_summary,
        fines={"total_owed": float(total_owed), "unpaid_count": len(fines_list)},
        reading_preferences=reading_preferences,
        staff_notes=staff_notes,
        loyalty_status=loyalty_status,
    )


@router.put("/patrons/{patron_id}", response_model=UserResponse)
@limiter.limit("30/minute")
async def update_patron(
    request: Request,
    patron_id: int,
    patron_update: UserUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update patron information."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    update_data = patron_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patron, field, value)

    await db.commit()
    await db.refresh(patron)
    return patron


@router.get("/patrons/{patron_id}/block", response_model=UserResponse)
@limiter.limit("10/minute")
@router.post("/patrons/{patron_id}/block", response_model=UserResponse)
@limiter.limit("10/minute")
async def block_unblock_patron(
    request: Request,
    patron_id: int,
    block_data: PatronBlock,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Block or unblock a patron account (legacy endpoint).

    For more granular control including suspension, use POST /patrons/{patron_id}/status instead.
    """
    from ...services.suspension_service import block_patron, unblock_patron

    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    try:
        if block_data.blocked:
            await block_patron(
                patron=patron,
                db=db,
                reason=block_data.reason or "Blocked by staff",
                blocked_by_id=staff_user.id,
            )
        else:
            await unblock_patron(
                patron=patron,
                db=db,
                unblocked_by_id=staff_user.id,
            )

        await db.commit()
        await db.refresh(patron)
        return patron
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/patrons/{patron_id}/status", response_model=UserResponse)
@limiter.limit("10/minute")
@router.post("/patrons/{patron_id}/status", response_model=UserResponse)
@limiter.limit("10/minute")
async def update_patron_status(
    request: Request,
    patron_id: int,
    status_data: PatronStatusUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update patron account status (block/unblock/suspend/unsuspend).

    Actions:
    - **block**: Administrative block. Requires staff to manually unblock. Use for policy violations.
    - **unblock**: Remove any block or suspension. Restores account to active status.
    - **suspend**: Temporary suspension. Can include a suspended_until date for auto-lift.
                   Use for overdue items, unpaid fines, or other temporary issues.
    - **unsuspend**: Remove a suspension. Restores account to active status.

    Note: Deceased patrons cannot be blocked, suspended, or have their status changed.
    """
    from ...services.suspension_service import (
        block_patron,
        unblock_patron,
        suspend_patron,
        lift_suspension,
    )

    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    try:
        if status_data.action == "block":
            if not status_data.reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reason is required for blocking a patron"
                )
            await block_patron(
                patron=patron,
                db=db,
                reason=status_data.reason,
                blocked_by_id=staff_user.id,
            )

        elif status_data.action == "unblock":
            await unblock_patron(
                patron=patron,
                db=db,
                unblocked_by_id=staff_user.id,
            )

        elif status_data.action == "suspend":
            if not status_data.reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reason is required for suspending a patron"
                )
            await suspend_patron(
                patron=patron,
                db=db,
                reason=status_data.reason,
                suspended_by_id=staff_user.id,
                suspended_until=status_data.suspended_until,
            )

        elif status_data.action == "unsuspend":
            await lift_suspension(
                patron=patron,
                db=db,
                lifted_by_id=staff_user.id,
            )

        await db.commit()
        await db.refresh(patron)
        return patron

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# Staff User Management Endpoints
# =============================================================================


class StaffListResponse(BaseModel):
    staff: list[UserResponse]
    total_count: int


@router.get("", response_model=StaffListResponse)
async def list_staff(
    search: Optional[str] = Query(None, description="Search by name or email"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all staff members (STAFF, ADMIN, SUPER_ADMIN roles)."""
    query = select(User).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))
    count_query = select(func.count(User.id)).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.email.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(User.last_name, User.first_name).offset(offset).limit(limit)
    )
    staff = result.scalars().all()

    return StaffListResponse(
        staff=[UserResponse.model_validate(s) for s in staff],
        total_count=total_count,
    )


@router.get("/{staff_id}", response_model=UserResponse)
async def get_staff_member(
    staff_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get specific staff member information."""
    result = await db.execute(
        select(User).where(
            User.id == staff_id,
            User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN])
        )
    )
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    return staff


# =============================================================================
# Bulk Operations Schemas
# =============================================================================


class BulkBlockRequest(BaseModel):
    patron_ids: list[int]
    blocked: bool
    reason: str | None = None


class BulkBlockResponse(BaseModel):
    success: bool
    processed_count: int
    failed_ids: list[int]
    message: str


class BulkWaiveFinesRequest(BaseModel):
    patron_ids: list[int]
    reason: str = "Amnesty Day - Bulk Fine Waiver"


class BulkWaiveFinesResponse(BaseModel):
    success: bool
    patrons_processed: int
    fines_waived: int
    total_amount_waived: Decimal
    failed_ids: list[int]
    message: str


class BulkNotificationRequest(BaseModel):
    patron_ids: list[int]
    subject: str
    message: str
    notification_type: str = "general"  # general, reminder, alert


class BulkNotificationResponse(BaseModel):
    success: bool
    sent_count: int
    failed_ids: list[int]
    message: str


class PatronExportData(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    library_card: str | None
    phone: str | None
    address: str | None
    is_active: bool
    created_at: str
    fines_balance: Decimal
    current_checkouts: int
    current_holds: int
    total_checkouts: int


class PatronExportResponse(BaseModel):
    patrons: list[PatronExportData]
    total_count: int
    exported_at: str


# =============================================================================
# Bulk Operations Endpoints
# =============================================================================


@router.get("/patrons/bulk-block", response_model=BulkBlockResponse)
@limiter.limit("10/minute")
@router.post("/patrons/bulk-block", response_model=BulkBlockResponse)
@limiter.limit("10/minute")
async def bulk_block_patrons(
    request: Request,
    block_data: BulkBlockRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Block or unblock multiple patron accounts at once.

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    """
    if not block_data.patron_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No patron IDs provided")

    if len(block_data.patron_ids) > 100:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum 100 patrons per bulk operation")

    result = await db.execute(
        select(User).where(
            User.id.in_(block_data.patron_ids),
            User.role == UserRole.PATRON
        )
    )
    patrons = result.scalars().all()

    processed_ids = set()
    failed_ids = []

    for patron in patrons:
        try:
            patron.is_active = not block_data.blocked
            processed_ids.add(patron.id)
        except Exception:
            failed_ids.append(patron.id)

    # Find IDs that weren't found
    for patron_id in block_data.patron_ids:
        if patron_id not in processed_ids and patron_id not in failed_ids:
            failed_ids.append(patron_id)

    await db.commit()

    action = "blocked" if block_data.blocked else "unblocked"
    return BulkBlockResponse(
        success=len(failed_ids) == 0,
        processed_count=len(processed_ids),
        failed_ids=failed_ids,
        message=f"Successfully {action} {len(processed_ids)} patron(s)"
    )


@router.get("/patrons/bulk-waive-fines", response_model=BulkWaiveFinesResponse)
@limiter.limit("10/minute")
@router.post("/patrons/bulk-waive-fines", response_model=BulkWaiveFinesResponse)
@limiter.limit("10/minute")
async def bulk_waive_fines(
    request: Request,
    waive_data: BulkWaiveFinesRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Waive all outstanding fines for multiple patrons (e.g., amnesty day).

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    """
    if not waive_data.patron_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No patron IDs provided")

    if len(waive_data.patron_ids) > 100:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum 100 patrons per bulk operation")

    # Get all unpaid fines for the specified patrons
    result = await db.execute(
        select(Fine).where(
            Fine.user_id.in_(waive_data.patron_ids),
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    fines = result.scalars().all()

    fines_waived = 0
    total_amount = Decimal("0.00")
    processed_patron_ids = set()
    failed_ids = []

    for fine in fines:
        try:
            remaining_balance = fine.amount - fine.amount_paid
            total_amount += remaining_balance
            fine.status = FineStatus.waived
            fine.waived_at = datetime.now(timezone.utc)
            fine.waived_by_id = staff_user.id
            fine.notes = (fine.notes or "") + f"\nBulk waived: {waive_data.reason}"
            fines_waived += 1
            processed_patron_ids.add(fine.user_id)
        except Exception:
            if fine.user_id not in failed_ids:
                failed_ids.append(fine.user_id)

    await db.commit()

    return BulkWaiveFinesResponse(
        success=len(failed_ids) == 0,
        patrons_processed=len(processed_patron_ids),
        fines_waived=fines_waived,
        total_amount_waived=total_amount,
        failed_ids=failed_ids,
        message=f"Waived {fines_waived} fine(s) totaling ${total_amount:.2f} for {len(processed_patron_ids)} patron(s)"
    )


@router.get("/patrons/bulk-notify", response_model=BulkNotificationResponse)
@limiter.limit("5/minute")
@router.post("/patrons/bulk-notify", response_model=BulkNotificationResponse)
@limiter.limit("5/minute")
async def bulk_send_notification(
    request: Request,
    notify_data: BulkNotificationRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Send a notification/email to multiple patrons.

    SECURITY: Rate limited to 5 requests/minute to prevent spam.
    """
    if not notify_data.patron_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No patron IDs provided")

    if len(notify_data.patron_ids) > 100:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum 100 patrons per bulk notification")

    if not notify_data.subject or not notify_data.message:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Subject and message are required")

    # Get patrons with valid emails
    result = await db.execute(
        select(User).where(
            User.id.in_(notify_data.patron_ids),
            User.role == UserRole.PATRON,
            User.email.isnot(None)
        )
    )
    patrons = result.scalars().all()

    sent_count = 0
    failed_ids = []

    # In production, this would integrate with an email service
    # For now, we simulate sending and log the notification
    for patron in patrons:
        try:
            # Simulated email sending - in production, integrate with email service
            # await send_email(patron.email, notify_data.subject, notify_data.message)
            sent_count += 1
        except Exception:
            failed_ids.append(patron.id)

    # Find patron IDs that weren't found
    found_ids = {p.id for p in patrons}
    for patron_id in notify_data.patron_ids:
        if patron_id not in found_ids and patron_id not in failed_ids:
            failed_ids.append(patron_id)

    return BulkNotificationResponse(
        success=len(failed_ids) == 0,
        sent_count=sent_count,
        failed_ids=failed_ids,
        message=f"Notification queued for {sent_count} patron(s)"
    )


@router.get("/patrons/export", response_model=PatronExportResponse)
async def export_patrons(
    patron_ids: Optional[str] = Query(
        None, description="Comma-separated patron IDs to export (exports all if not provided)"
    ),
    status_filter: Optional[str] = Query(
        None, description="Filter by status: active, blocked, or all"
    ),
    format: str = Query("json", description="Export format: json, csv"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Export patron data for reporting purposes.

    Returns patron data that can be used for CSV or PDF generation on the frontend.
    """
    from fastapi.responses import Response
    import csv
    import io

    query = select(User).where(User.role == UserRole.PATRON)

    # Filter by specific IDs if provided
    if patron_ids:
        try:
            ids = [int(id.strip()) for id in patron_ids.split(",") if id.strip()]
            if ids:
                query = query.where(User.id.in_(ids))
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid patron IDs format")

    # Filter by status
    if status_filter == "active":
        query = query.where(User.is_active == True)
    elif status_filter == "blocked":
        query = query.where(User.is_active == False)

    result = await db.execute(query.order_by(User.last_name, User.first_name))
    patrons = result.scalars().all()

    # Get checkout and hold counts for each patron
    patron_data = []
    for patron in patrons:
        # Get current checkouts count
        checkouts_result = await db.execute(
            select(func.count(Checkout.id)).where(
                Checkout.user_id == patron.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
            )
        )
        current_checkouts = checkouts_result.scalar() or 0

        # Get total checkouts count
        total_checkouts_result = await db.execute(
            select(func.count(Checkout.id)).where(Checkout.user_id == patron.id)
        )
        total_checkouts = total_checkouts_result.scalar() or 0

        # Get current holds count
        holds_result = await db.execute(
            select(func.count(Hold.id)).where(
                Hold.user_id == patron.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
            )
        )
        current_holds = holds_result.scalar() or 0

        # Get fines balance
        fines_result = await db.execute(
            select(func.sum(Fine.amount - Fine.amount_paid)).where(
                Fine.user_id == patron.id,
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
            )
        )
        fines_balance = fines_result.scalar() or Decimal("0.00")

        patron_data.append(PatronExportData(
            id=patron.id,
            first_name=patron.first_name,
            last_name=patron.last_name,
            email=patron.email,
            library_card=patron.library_card,
            phone=patron.phone,
            address=patron.address,
            is_active=patron.is_active,
            created_at=patron.created_at.isoformat(),
            fines_balance=fines_balance,
            current_checkouts=current_checkouts,
            current_holds=current_holds,
            total_checkouts=total_checkouts
        ))

    # If CSV format requested, return CSV directly
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)

        # Write header
        writer.writerow([
            "ID", "First Name", "Last Name", "Email", "Library Card",
            "Phone", "Address", "Status", "Member Since", "Fines Balance",
            "Current Checkouts", "Current Holds", "Total Checkouts"
        ])

        # Write data rows
        for p in patron_data:
            writer.writerow([
                p.id, p.first_name, p.last_name, p.email, p.library_card or "",
                p.phone or "", p.address or "", "Active" if p.is_active else "Blocked",
                p.created_at, f"${p.fines_balance:.2f}", p.current_checkouts,
                p.current_holds, p.total_checkouts
            ])

        csv_content = output.getvalue()
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=patrons_export.csv"}
        )

    return PatronExportResponse(
        patrons=patron_data,
        total_count=len(patron_data),
        exported_at=datetime.now(timezone.utc).isoformat()
    )


# =============================================================================
# Patron Activity Timeline Endpoints
# =============================================================================


class PatronActivityResponse(BaseModel):
    """Response schema for a single patron activity."""
    id: int
    patron_id: int
    staff_id: int | None = None
    staff_name: str | None = None
    activity_type: str
    description: str
    item_id: int | None = None
    item_title: str | None = None
    item_author: str | None = None
    fine_id: int | None = None
    fine_amount: str | None = None
    checkout_id: int | None = None
    hold_id: int | None = None
    metadata: str | None = None
    created_at: datetime


class PatronActivityListResponse(BaseModel):
    """Response schema for paginated activity list."""
    activities: list[PatronActivityResponse]
    total: int
    page: int
    per_page: int
    has_more: bool


class PatronPhotoUpload(BaseModel):
    """Schema for patron photo upload."""
    photo_data: str  # Base64 encoded image data
    content_type: str = "image/jpeg"


class PatronPhotoResponse(BaseModel):
    """Response schema for photo upload."""
    photo_url: str
    message: str = "Photo uploaded successfully"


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
    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Build activity from existing data (checkouts, holds, fines)
    activities: list[PatronActivityResponse] = []

    # Get checkouts (active and returned)
    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == patron_id)
        .order_by(Checkout.checked_out_at.desc())
    )
    for checkout, item in checkouts_result.all():
        # Checkout activity
        activities.append(PatronActivityResponse(
            id=checkout.id * 10000,  # Unique ID
            patron_id=patron_id,
            activity_type="checkout",
            description=f"Checked out: {item.title if item else 'Unknown Item'}",
            item_id=checkout.item_id,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
            checkout_id=checkout.id,
            created_at=checkout.checked_out_at,
        ))
        # Return activity if returned
        if checkout.returned_at:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 1,
                patron_id=patron_id,
                activity_type="return",
                description=f"Returned: {item.title if item else 'Unknown Item'}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=item.author if item else None,
                checkout_id=checkout.id,
                created_at=checkout.returned_at,
            ))
        # Renewal activities
        if checkout.renewal_count > 0:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 2,
                patron_id=patron_id,
                activity_type="renewal",
                description=f"Renewed ({checkout.renewal_count}x): {item.title if item else 'Unknown Item'}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=item.author if item else None,
                checkout_id=checkout.id,
                created_at=checkout.due_date - timedelta(days=14 * checkout.renewal_count),  # Estimate
            ))

    # Get holds
    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .outerjoin(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.user_id == patron_id)
        .order_by(Hold.created_at.desc())
    )
    for hold, item in holds_result.all():
        # Hold placed
        activities.append(PatronActivityResponse(
            id=hold.id * 10000 + 5000,
            patron_id=patron_id,
            activity_type="hold_placed",
            description=f"Placed hold: {item.title if item else 'Unknown Item'}",
            item_id=hold.item_id,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
            hold_id=hold.id,
            created_at=hold.created_at,
        ))
        # Hold status changes
        if hold.status == HoldStatus.fulfilled:
            activities.append(PatronActivityResponse(
                id=hold.id * 10000 + 5001,
                patron_id=patron_id,
                activity_type="hold_fulfilled",
                description=f"Hold fulfilled: {item.title if item else 'Unknown Item'}",
                item_id=hold.item_id,
                item_title=item.title if item else None,
                item_author=item.author if item else None,
                hold_id=hold.id,
                created_at=hold.notified_at or hold.created_at,
            ))
        elif hold.status == HoldStatus.cancelled:
            activities.append(PatronActivityResponse(
                id=hold.id * 10000 + 5002,
                patron_id=patron_id,
                activity_type="hold_cancelled",
                description=f"Hold cancelled: {item.title if item else 'Unknown Item'}",
                item_id=hold.item_id,
                item_title=item.title if item else None,
                item_author=item.author if item else None,
                hold_id=hold.id,
                created_at=hold.expires_at or hold.created_at,
            ))
        elif hold.status == HoldStatus.expired:
            activities.append(PatronActivityResponse(
                id=hold.id * 10000 + 5003,
                patron_id=patron_id,
                activity_type="hold_expired",
                description=f"Hold expired: {item.title if item else 'Unknown Item'}",
                item_id=hold.item_id,
                item_title=item.title if item else None,
                item_author=item.author if item else None,
                hold_id=hold.id,
                created_at=hold.expires_at or hold.created_at,
            ))

    # Get fines
    fines_result = await db.execute(
        select(Fine)
        .where(Fine.user_id == patron_id)
        .order_by(Fine.created_at.desc())
    )
    for fine in fines_result.scalars().all():
        # Fine created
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
        # Fine paid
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
        # Fine waived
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


@router.get("/patrons/{patron_id}/photo", response_model=PatronPhotoResponse)
@limiter.limit("10/minute")
@router.post("/patrons/{patron_id}/photo", response_model=PatronPhotoResponse)
@limiter.limit("10/minute")
async def upload_patron_photo(
    request: Request,
    patron_id: int,
    photo_data: PatronPhotoUpload,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a photo for a patron.

    The photo should be base64 encoded. Supported formats: JPEG, PNG.
    Maximum size: 5MB after base64 encoding.
    """
    import base64

    # Verify patron exists
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Validate photo data
    try:
        # Remove data URL prefix if present
        photo_str = photo_data.photo_data
        if "," in photo_str:
            photo_str = photo_str.split(",")[1]

        # Decode to validate it's valid base64
        decoded = base64.b64decode(photo_str)

        # Check size (5MB limit)
        if len(decoded) > 5 * 1024 * 1024:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Photo size exceeds 5MB limit")

        # Validate content type
        if photo_data.content_type not in ["image/jpeg", "image/png", "image/gif", "image/webp"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image format. Supported: JPEG, PNG, GIF, WebP")

        # Store as data URL
        photo_url = f"data:{photo_data.content_type};base64,{photo_str}"

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid photo data")

    # Update patron photo
    patron.photo_url = photo_url
    await db.commit()
    await db.refresh(patron)

    return PatronPhotoResponse(
        photo_url=photo_url,
        message="Photo uploaded successfully",
    )


@router.delete("/patrons/{patron_id}/photo", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def delete_patron_photo(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a patron's photo."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    patron.photo_url = None
    await db.commit()


# =============================================================================
# Quick Circulation Endpoints
# =============================================================================


class QuickCheckoutRequest(BaseModel):
    """Request for quick checkout from patron detail view."""
    barcode: str


class QuickCheckoutResponse(BaseModel):
    """Response for quick checkout."""
    checkout: CheckoutResponse
    message: str


class RenewAllResponse(BaseModel):
    """Response for renew all eligible items."""
    renewed_count: int
    failed_count: int
    renewals: list[CheckoutResponse]
    failures: list[dict]
    message: str


class ReturnAllResponse(BaseModel):
    """Response for return all items."""
    returned_count: int
    returns: list[CheckoutResponse]
    message: str


class PlaceHoldForPatronRequest(BaseModel):
    """Request for placing a hold on behalf of a patron."""
    item_id: int


class PlaceHoldForPatronResponse(BaseModel):
    """Response for placing a hold."""
    hold: HoldResponse
    message: str


@router.get("/patrons/{patron_id}/quick-checkout", response_model=QuickCheckoutResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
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
    """
    # Verify patron exists and is active
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron account is blocked")

    # Find item by barcode
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == checkout_data.barcode)
    )
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found with that barcode")

    # Check if item is available
    from ...models.catalog import ItemStatus
    if item.status != ItemStatus.available:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Item is not available (status: {item.status})")

    # Check if already checked out
    existing_checkout = await db.execute(
        select(Checkout).where(
            Checkout.item_id == item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )
    )
    if existing_checkout.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Item is already checked out")

    # Create checkout
    due_date = datetime.now(timezone.utc) + timedelta(days=14)  # 2 week checkout period
    checkout = Checkout(
        user_id=patron_id,
        item_id=item.id,
        status=CheckoutStatus.active,
        due_date=due_date,
    )
    db.add(checkout)

    # Update item status
    item.status = ItemStatus.checked_out

    await db.commit()
    await db.refresh(checkout)

    return QuickCheckoutResponse(
        checkout=CheckoutResponse(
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
        ),
        message=f"Checked out '{item.title}' to {patron.first_name} {patron.last_name}",
    )


@router.get("/patrons/{patron_id}/renew-all", response_model=RenewAllResponse)
@limiter.limit("10/minute")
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

    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Get all active checkouts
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
        # Check if at max renewals
        if checkout.renewal_count >= MAX_RENEWALS:
            failures.append({
                "item_id": checkout.item_id,
                "item_title": item.title if item else "Unknown",
                "reason": f"Maximum renewals ({MAX_RENEWALS}) reached",
            })
            continue

        # Check if item has holds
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

        # Perform renewal
        checkout.due_date = datetime.now(timezone.utc) + timedelta(days=RENEWAL_PERIOD_DAYS)
        checkout.renewal_count += 1
        checkout.status = CheckoutStatus.active  # Reset overdue status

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

    await db.commit()

    return RenewAllResponse(
        renewed_count=len(renewals),
        failed_count=len(failures),
        renewals=renewals,
        failures=failures,
        message=f"Renewed {len(renewals)} items, {len(failures)} failed",
    )


@router.get("/patrons/{patron_id}/return-all", response_model=ReturnAllResponse)
@limiter.limit("10/minute")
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
    from ...models.catalog import ItemStatus

    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Get all active checkouts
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

        # Update item status back to available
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
@limiter.limit("30/minute")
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
    # Verify patron exists and is active
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron account is blocked")

    # Verify item exists
    item_result = await db.execute(select(CatalogItem).where(CatalogItem.id == hold_data.item_id))
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    # Check if patron already has a hold on this item
    existing_hold = await db.execute(
        select(Hold).where(
            Hold.user_id == patron_id,
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    if existing_hold.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron already has a hold on this item")

    # Get current position in queue
    position_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    position = (position_result.scalar() or 0) + 1

    # Create hold
    hold = Hold(
        user_id=patron_id,
        item_id=hold_data.item_id,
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
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        ),
        message=f"Hold placed for '{item.title}' - Position {position} in queue",
    )


# =============================================================================
# Family / Linked Accounts Endpoints
# =============================================================================


class LinkedAccountInfo(BaseModel):
    """Brief information about a linked account (parent/guardian or child)."""
    id: int
    first_name: str
    last_name: str
    email: str
    library_card: str | None = None
    is_active: bool


class PatronFamilyResponse(BaseModel):
    """Response schema for patron family/linked accounts."""
    patron_id: int
    parent_guardian: LinkedAccountInfo | None = None
    children: list[LinkedAccountInfo] = []


@router.get("/patrons/{patron_id}/family", response_model=PatronFamilyResponse)
async def get_patron_family(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get family/linked accounts for a patron.

    Returns:
    - Parent/guardian info if the patron is a minor with a linked parent
    - Children accounts if the patron has children linked to them
    """
    # Verify patron exists
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")

    # Get parent/guardian if this patron has one linked
    parent_guardian = None
    if patron.parent_guardian_id:
        parent_result = await db.execute(
            select(User).where(User.id == patron.parent_guardian_id)
        )
        parent = parent_result.scalar_one_or_none()
        if parent:
            parent_guardian = LinkedAccountInfo(
                id=parent.id,
                first_name=parent.first_name,
                last_name=parent.last_name,
                email=parent.email,
                library_card=parent.library_card,
                is_active=parent.is_active,
            )

    # Get children if this patron has any linked to them
    children_result = await db.execute(
        select(User).where(User.parent_guardian_id == patron_id)
    )
    children_list = children_result.scalars().all()
    children = [
        LinkedAccountInfo(
            id=child.id,
            first_name=child.first_name,
            last_name=child.last_name,
            email=child.email,
            library_card=child.library_card,
            is_active=child.is_active,
        )
        for child in children_list
    ]

    return PatronFamilyResponse(
        patron_id=patron_id,
        parent_guardian=parent_guardian,
        children=children,
    )
