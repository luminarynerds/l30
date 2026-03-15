"""Staff patron operations module."""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from difflib import SequenceMatcher
from enum import Enum
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.gamification import UserStats, UserAchievement, Achievement
from ....models.patron_communication import PatronNote
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ...dependencies import require_staff


    """Normalize punctuation in phone/card-like text before matching."""
    return func.replace(
        func.replace(
            func.replace(
                func.replace(
                    func.replace(func.lower(func.coalesce(column, "")), "-", ""),
                    "(",
                    "",
                ),
                ")",
                "",
            ),
            " ",
            "",
        ),
        ".",
        "",
    ).ilike(f"%{search_text}%")


def _build_patron_search_filter(search: str):
    """Build broad text search across patron identity and contact fields."""
    search_normalized = search.strip().lower()
    compact_search = "".join(ch for ch in search_normalized if ch.isalnum())

    fields = [
        User.first_name,
        User.last_name,
        User.email,
        User.library_card,
        User.phone,
        User.address,
        User.address_line1,
        User.address_line2,
        User.city,
        User.state,
        User.zip_code,
    ]

    text_filters = [field.ilike(f"%{search_normalized}%") for field in fields]

    if compact_search:
        text_filters.extend(
            [
                _normalized_contact_search(User.phone, compact_search),
                _normalized_contact_search(User.library_card, compact_search),
            ]
        )

    return or_(*text_filters)


# =============================================================================
# Pydantic Schemas
# =============================================================================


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


