"""
Author Analytics API (Engagement Platform).
Real timeseries data replacing the hardcoded analytics scaffold.
Uses /indie/author-analytics prefix to avoid conflict with existing /indie/analytics.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import IndieAuthor
from ....schemas.indie_analytics import (
    BorrowTimeseries,
    FollowerStats,
    TopBook,
    EngagementSummary,
    EarningsTimeseries,
    EventPerformance,
)
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/author-analytics", tags=["indie-author-analytics"])

VALID_PERIODS = {"day", "week", "month"}
VALID_SORT_BY = {"borrows", "favorites", "ratings", "earnings"}


async def _require_verified_author(user: User, db: AsyncSession) -> IndieAuthor:
    """Get the current user's verified indie author record, or 403."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.user_id == user.id,
            IndieAuthor.verification_status == "verified",
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail("VERIFIED_AUTHOR_REQUIRED"),
        )
    return author


def _validate_period(period: str) -> str:
    if period not in VALID_PERIODS:
        raise HTTPException(status_code=400, detail=f"Invalid period. Must be one of: {', '.join(VALID_PERIODS)}")
    return period


@router.get("/borrows", response_model=BorrowTimeseries)
async def get_borrows(
    period: str = Query("week"),
    book_id: int | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Borrow timeseries for the current author."""
    author = await _require_verified_author(current_user, db)
    _validate_period(period)

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_borrow_timeseries(db, author.id, period, book_id)


@router.get("/followers", response_model=FollowerStats)
async def get_followers(
    period: str = Query("month"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Follower timeseries for the current author."""
    author = await _require_verified_author(current_user, db)
    _validate_period(period)

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_follower_timeseries(db, author.id, period)


@router.get("/top-books", response_model=list[TopBook])
async def get_top_books(
    sort_by: str = Query("borrows"),
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Top books for the current author."""
    author = await _require_verified_author(current_user, db)
    if sort_by not in VALID_SORT_BY:
        raise HTTPException(status_code=400, detail=f"sort_by must be one of: {', '.join(VALID_SORT_BY)}")

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_top_books(db, author.id, sort_by, limit)


@router.get("/engagement", response_model=EngagementSummary)
async def get_engagement(
    period: str = Query("month"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Engagement summary for the current author."""
    author = await _require_verified_author(current_user, db)
    _validate_period(period)

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_engagement_summary(db, author.id, period)


@router.get("/earnings", response_model=EarningsTimeseries)
async def get_earnings(
    period: str = Query("month"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Earnings timeseries for the current author."""
    author = await _require_verified_author(current_user, db)
    _validate_period(period)

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_earnings_timeseries(db, author.id, period)


@router.get("/events", response_model=list[EventPerformance])
async def get_events(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Event performance for the current author."""
    author = await _require_verified_author(current_user, db)

    from ....services.indie_engagement_analytics_service import IndieEngagementAnalyticsService
    return await IndieEngagementAnalyticsService.get_event_performance(db, author.id)
