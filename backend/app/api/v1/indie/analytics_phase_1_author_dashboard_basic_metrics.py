"""
Indie Analytics API Endpoints - Complete 3-Phase System

Phase 1: Author Dashboard & Basic Metrics (5 endpoints)
Phase 2: Performance Analytics & Audience Insights (5 endpoints)
Phase 3: Advanced Reporting & Recommendations (5+ endpoints)

Total: 15+ endpoints for comprehensive analytics access
"""

from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, desc
from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta, timezone
from pydantic import BaseModel, Field

from ....core.config import get_settings
from ....core.database import get_db
from ..auth import get_current_user
from ....models.user import User
from ....models.indie_author import IndieAuthor, IndieEbook
from ....models.indie_analytics import (
    AuthorDashboard, AuthorMetrics, BookAnalytics,
    ContentPerformance, AudienceDemographics, GenreAnalysis,
    AnalyticsReport, RecommendationEngine, ExportJob,
    MetricPeriod, PerformanceTrend, DemographicType,
    ReportFormat, ReportStatus, RecommendationType
)
from ....services.indie_analytics_service import IndieAnalyticsService
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound
)
from ....utils.patron_hash import generate_patron_hash


router = APIRouter()


@router.get("/dashboard", response_model=Dict[str, Any])
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get author's complete dashboard with current metrics and configuration.
    Returns dashboard config, latest metrics, and quick stats.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request("GET", "/analytics/dashboard", patron_hash=patron_hash)
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_or_404(current_user, db)
        service = IndieAnalyticsService(db)

        dashboard_data = await service.get_dashboard_overview(author.id)

        # Update last viewed timestamp
        query = select(AuthorDashboard).where(AuthorDashboard.author_id == author.id)
        result = await db.execute(query)
        dashboard = result.scalar_one_or_none()

        if dashboard:
            dashboard.last_viewed_at = datetime.now(timezone.utc)
            await db.commit()

        return dashboard_data


@router.put("/dashboard/config", response_model=Dict[str, Any])
async def update_dashboard_config(
    config: DashboardConfigUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Update author's dashboard configuration and preferences.
    """
    author = await get_author_or_404(current_user, db)

    query = select(AuthorDashboard).where(AuthorDashboard.author_id == author.id)
    result = await db.execute(query)
    dashboard = result.scalar_one_or_none()

    if not dashboard:
        # Create new dashboard
        dashboard = AuthorDashboard(author_id=author.id)
        db.add(dashboard)

    # Update fields
    update_data = config.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(dashboard, key, value)

    await db.commit()
    await db.refresh(dashboard)

    return {"message": "Dashboard configuration updated", "dashboard_id": dashboard.id}


@router.get("/metrics", response_model=List[MetricsResponse])
async def get_author_metrics(
    period: Optional[MetricPeriod] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    limit: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get author's aggregated metrics over time.
    Filter by period and date range. Returns historical metrics data.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        params = {"limit": limit}
        if period:
            params["period"] = period.value if hasattr(period, 'value') else str(period)
        if start_date:
            params["start_date"] = str(start_date)
        if end_date:
            params["end_date"] = str(end_date)
        try:
            return await client._request("GET", "/analytics/metrics", params=params, patron_hash=patron_hash)
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_or_404(current_user, db)

        query = select(AuthorMetrics).where(AuthorMetrics.author_id == author.id)

        if period:
            query = query.where(AuthorMetrics.period == period)

        if start_date:
            query = query.where(AuthorMetrics.start_date >= start_date)

        if end_date:
            query = query.where(AuthorMetrics.end_date <= end_date)

        query = query.order_by(desc(AuthorMetrics.start_date)).limit(limit)

        result = await db.execute(query)
        metrics = result.scalars().all()

        return [MetricsResponse.model_validate(m) for m in metrics]


@router.get("/books/{ebook_id}/analytics", response_model=List[BookAnalyticsResponse])
async def get_book_analytics(
    ebook_id: int,
    period: Optional[MetricPeriod] = Query(None),
    limit: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get analytics for a specific book.
    Shows performance metrics, engagement, and discovery data.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        params = {"limit": limit}
        if period:
            params["period"] = period.value if hasattr(period, 'value') else str(period)
        try:
            return await client._request(
                "GET", f"/analytics/books/{ebook_id}",
                params=params, patron_hash=patron_hash,
            )
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Ebook not found or not owned by author")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_or_404(current_user, db)
        await verify_book_ownership(ebook_id, author.id, db)

        query = select(BookAnalytics).where(BookAnalytics.ebook_id == ebook_id)

        if period:
            query = query.where(BookAnalytics.period == period)

        query = query.order_by(desc(BookAnalytics.start_date)).limit(limit)

        result = await db.execute(query)
        analytics = result.scalars().all()

        return [BookAnalyticsResponse.model_validate(a) for a in analytics]


@router.get("/books/compare", response_model=Dict[str, Any])
async def compare_books_performance(
    ebook_ids: List[int] = Query(..., description="Book IDs to compare"),
    period: MetricPeriod = Query(MetricPeriod.MONTHLY),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Compare performance across multiple books.
    Returns side-by-side comparison of key metrics.
    """
    author = await get_author_or_404(current_user, db)

    # Verify ownership of all books
    for ebook_id in ebook_ids:
        await verify_book_ownership(ebook_id, author.id, db)

    service = IndieAnalyticsService(db)
    comparison = await service.compare_books(ebook_ids, period)

    return comparison


