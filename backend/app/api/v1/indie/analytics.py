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

router = APIRouter(prefix="/indie/analytics", tags=["Indie Analytics"])


# ============================================================================
# Pydantic Schemas
# ============================================================================

# Phase 1 Schemas
class DashboardConfigUpdate(BaseModel):
    default_period: Optional[MetricPeriod] = None
    show_revenue: Optional[bool] = None
    show_readership: Optional[bool] = None
    show_engagement: Optional[bool] = None
    show_comparisons: Optional[bool] = None
    widget_config: Optional[Dict[str, Any]] = None
    notify_milestone: Optional[bool] = None
    notify_weekly_summary: Optional[bool] = None
    notify_monthly_report: Optional[bool] = None


class MetricsResponse(BaseModel):
    id: int
    period: MetricPeriod
    start_date: date
    end_date: date
    total_borrows: int
    unique_readers: int
    total_reading_time_minutes: int
    avg_reading_time_minutes: float
    total_royalties: float
    avg_royalty_per_book: float
    completion_rate: float
    review_count: int
    avg_rating: float
    favorite_count: int
    borrow_growth_rate: float
    reader_growth_rate: float
    trend: PerformanceTrend

    class Config:
        from_attributes = True


class BookAnalyticsResponse(BaseModel):
    id: int
    ebook_id: int
    period: MetricPeriod
    start_date: date
    end_date: date
    total_borrows: int
    unique_readers: int
    repeat_readers: int
    avg_reading_time_minutes: float
    completion_rate: float
    abandon_rate: float
    review_count: int
    avg_rating: float
    favorite_count: int
    share_count: int
    search_impressions: int
    click_through_rate: float
    discovery_source: Optional[Dict[str, int]] = None
    waitlist_additions: int
    avg_wait_time_days: float
    genre_rank: Optional[int] = None
    platform_rank: Optional[int] = None

    class Config:
        from_attributes = True


# Phase 2 Schemas
class ContentPerformanceResponse(BaseModel):
    id: int
    ebook_id: int
    analysis_date: date
    hourly_activity: Optional[Dict[str, int]] = None
    daily_activity: Optional[Dict[str, int]] = None
    seasonal_index: float
    day_1_retention: float
    day_7_retention: float
    day_30_retention: float
    progress_distribution: Optional[Dict[str, float]] = None
    peak_session_minutes: int
    avg_session_minutes: int
    borrow_velocity: float
    virality_score: float

    class Config:
        from_attributes = True


class AudienceDemographicsResponse(BaseModel):
    id: int
    demographic_type: DemographicType
    analysis_date: date
    period: MetricPeriod
    demographic_data: Dict[str, Any]
    avg_rating_by_demographic: Optional[Dict[str, float]] = None
    completion_rate_by_demographic: Optional[Dict[str, float]] = None
    primary_segment: Optional[str] = None
    segment_percentage: float

    class Config:
        from_attributes = True


class GenreAnalysisResponse(BaseModel):
    id: int
    genre: str
    analysis_date: date
    period: MetricPeriod
    author_books_in_genre: int
    author_total_borrows: int
    author_avg_rating: float
    author_genre_rank: Optional[int] = None
    genre_total_books: int
    genre_avg_borrows: float
    genre_avg_rating: float
    genre_top_10_avg_borrows: float
    percentile_rank: float
    competitive_index: float
    genre_growth_rate: float
    genre_saturation: float
    opportunity_score: float
    trending_keywords: Optional[List[str]] = None

    class Config:
        from_attributes = True


# Phase 3 Schemas
class ReportCreateRequest(BaseModel):
    report_name: str = Field(..., max_length=200)
    report_type: str = Field(..., max_length=50)
    format: ReportFormat
    start_date: date
    end_date: date
    configuration: Optional[Dict[str, Any]] = None


class ReportResponse(BaseModel):
    id: int
    report_name: str
    report_type: str
    format: ReportFormat
    status: ReportStatus
    start_date: date
    end_date: date
    file_path: Optional[str] = None
    file_size_bytes: Optional[int] = None
    download_count: int
    requested_at: datetime
    generated_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


class RecommendationResponse(BaseModel):
    id: int
    recommendation_type: RecommendationType
    priority: int
    title: str
    description: str
    action_items: Optional[List[str]] = None
    data_points: Optional[Dict[str, Any]] = None
    expected_impact: Optional[str] = None
    confidence_score: float
    is_active: bool
    is_read: bool
    is_dismissed: bool
    is_implemented: bool
    generated_at: datetime
    expires_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RecommendationFeedback(BaseModel):
    was_helpful: bool
    author_feedback: Optional[str] = None
    is_implemented: Optional[bool] = None


# ============================================================================
# Helper Functions
# ============================================================================

async def get_author_or_404(user: User, db: AsyncSession) -> IndieAuthor:
    """Get the indie author for the current user or raise 404."""
    query = select(IndieAuthor).where(IndieAuthor.user_id == user.id)
    result = await db.execute(query)
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Indie author profile not found")

    return author


async def verify_book_ownership(ebook_id: int, author_id: int, db: AsyncSession):
    """Verify that the author owns the specified ebook."""
    query = select(IndieEbook).where(
        and_(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author_id
        )
    )
    result = await db.execute(query)
    ebook = result.scalar_one_or_none()

    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found or not owned by author")

    return ebook


# ============================================================================
# Phase 1: Author Dashboard & Basic Metrics
# ============================================================================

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


# ============================================================================
# Phase 2: Performance Analytics & Audience Insights
# ============================================================================

@router.get("/performance/{ebook_id}", response_model=ContentPerformanceResponse)
async def get_content_performance(
    ebook_id: int,
    analysis_date: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed content performance analysis for a book.
    Includes reading patterns, retention, and engagement timing.
    """
    author = await get_author_or_404(current_user, db)
    await verify_book_ownership(ebook_id, author.id, db)

    query = select(ContentPerformance).where(ContentPerformance.ebook_id == ebook_id)

    if analysis_date:
        query = query.where(ContentPerformance.analysis_date == analysis_date)
    else:
        # Get most recent
        query = query.order_by(desc(ContentPerformance.analysis_date))

    result = await db.execute(query)
    performance = result.scalar_one_or_none()

    if not performance:
        raise HTTPException(status_code=404, detail="Performance data not found")

    return ContentPerformanceResponse.model_validate(performance)


@router.get("/audience/demographics", response_model=List[AudienceDemographicsResponse])
async def get_audience_demographics(
    ebook_id: Optional[int] = Query(None, description="Specific book or null for all"),
    demographic_type: Optional[DemographicType] = Query(None),
    period: MetricPeriod = Query(MetricPeriod.MONTHLY),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get audience demographic analysis.
    Shows who is reading the content and their characteristics.
    """
    author = await get_author_or_404(current_user, db)

    if ebook_id:
        await verify_book_ownership(ebook_id, author.id, db)

    query = select(AudienceDemographics).where(
        and_(
            AudienceDemographics.author_id == author.id,
            AudienceDemographics.period == period
        )
    )

    if ebook_id:
        query = query.where(AudienceDemographics.ebook_id == ebook_id)

    if demographic_type:
        query = query.where(AudienceDemographics.demographic_type == demographic_type)

    query = query.order_by(desc(AudienceDemographics.analysis_date))

    result = await db.execute(query)
    demographics = result.scalars().all()

    return [AudienceDemographicsResponse.model_validate(d) for d in demographics]


@router.get("/genre/analysis", response_model=List[GenreAnalysisResponse])
async def get_genre_analysis(
    genre: Optional[str] = Query(None),
    period: MetricPeriod = Query(MetricPeriod.MONTHLY),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get genre-based competitive analysis.
    Shows how author performs within genre categories.
    """
    author = await get_author_or_404(current_user, db)

    query = select(GenreAnalysis).where(
        and_(
            GenreAnalysis.author_id == author.id,
            GenreAnalysis.period == period
        )
    )

    if genre:
        query = query.where(GenreAnalysis.genre == genre)

    query = query.order_by(desc(GenreAnalysis.analysis_date))

    result = await db.execute(query)
    analyses = result.scalars().all()

    return [GenreAnalysisResponse.model_validate(a) for a in analyses]


@router.get("/insights/retention", response_model=Dict[str, Any])
async def get_retention_insights(
    ebook_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get reader retention insights and patterns.
    Analyzes how readers engage over time.
    """
    author = await get_author_or_404(current_user, db)

    if ebook_id:
        await verify_book_ownership(ebook_id, author.id, db)

    service = IndieAnalyticsService(db)
    retention_data = await service.calculate_retention_metrics(author.id, ebook_id)

    return retention_data


@router.get("/insights/trending", response_model=Dict[str, Any])
async def get_trending_insights(
    days: int = Query(30, ge=7, le=365),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get trending insights for author's content.
    Shows what's hot and what's cooling off.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request(
                "GET", "/analytics/trending",
                params={"days": days},
                patron_hash=patron_hash,
            )
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_or_404(current_user, db)

        service = IndieAnalyticsService(db)
        trending = await service.get_trending_insights(author.id, days)

        return trending


# ============================================================================
# Phase 3: Advanced Reporting & Recommendations
# ============================================================================

@router.post("/reports", response_model=ReportResponse)
async def create_analytics_report(
    report_request: ReportCreateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Request generation of an analytics report.
    Report is generated asynchronously and available for download.
    """
    author = await get_author_or_404(current_user, db)

    # Create report record
    report = AnalyticsReport(
        author_id=author.id,
        report_name=report_request.report_name,
        report_type=report_request.report_type,
        format=report_request.format,
        start_date=report_request.start_date,
        end_date=report_request.end_date,
        configuration=report_request.configuration,
        status=ReportStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )

    db.add(report)
    await db.commit()
    await db.refresh(report)

    # Queue background job
    service = IndieAnalyticsService(db)
    background_tasks.add_task(service.generate_report, report.id)

    return ReportResponse.model_validate(report)


@router.get("/reports", response_model=List[ReportResponse])
async def list_analytics_reports(
    status: Optional[ReportStatus] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List all analytics reports for the author.
    Filter by status.
    """
    author = await get_author_or_404(current_user, db)

    query = select(AnalyticsReport).where(AnalyticsReport.author_id == author.id)

    if status:
        query = query.where(AnalyticsReport.status == status)

    query = query.order_by(desc(AnalyticsReport.requested_at)).limit(limit)

    result = await db.execute(query)
    reports = result.scalars().all()

    return [ReportResponse.model_validate(r) for r in reports]


@router.get("/reports/{report_id}", response_model=ReportResponse)
async def get_report_status(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get status and details of a specific report.
    """
    author = await get_author_or_404(current_user, db)

    query = select(AnalyticsReport).where(
        and_(
            AnalyticsReport.id == report_id,
            AnalyticsReport.author_id == author.id
        )
    )
    result = await db.execute(query)
    report = result.scalar_one_or_none()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    return ReportResponse.model_validate(report)


@router.get("/reports/{report_id}/download")
async def download_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Download a completed analytics report.
    Increments download counter.
    """
    author = await get_author_or_404(current_user, db)

    query = select(AnalyticsReport).where(
        and_(
            AnalyticsReport.id == report_id,
            AnalyticsReport.author_id == author.id
        )
    )
    result = await db.execute(query)
    report = result.scalar_one_or_none()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if report.status != ReportStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Report not ready for download")

    if not report.file_path:
        raise HTTPException(status_code=404, detail="Report file not found")

    # Increment download counter
    report.download_count += 1
    await db.commit()

    service = IndieAnalyticsService(db)
    return await service.serve_report_file(report)


@router.get("/recommendations", response_model=List[RecommendationResponse])
async def get_recommendations(
    recommendation_type: Optional[RecommendationType] = Query(None),
    is_active: bool = Query(True),
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get AI-powered recommendations for the author.
    Returns actionable insights to improve performance.
    """
    author = await get_author_or_404(current_user, db)

    query = select(RecommendationEngine).where(
        and_(
            RecommendationEngine.author_id == author.id,
            RecommendationEngine.is_active == is_active
        )
    )

    if recommendation_type:
        query = query.where(RecommendationEngine.recommendation_type == recommendation_type)

    query = query.order_by(
        RecommendationEngine.priority,
        desc(RecommendationEngine.confidence_score)
    ).limit(limit)

    result = await db.execute(query)
    recommendations = result.scalars().all()

    return [RecommendationResponse.model_validate(r) for r in recommendations]


@router.post("/recommendations/generate", response_model=Dict[str, Any])
async def generate_recommendations(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Trigger generation of new recommendations based on latest data.
    Runs in background and creates recommendation records.
    """
    author = await get_author_or_404(current_user, db)

    service = IndieAnalyticsService(db)
    background_tasks.add_task(service.generate_recommendations, author.id)

    return {
        "message": "Recommendation generation started",
        "author_id": author.id
    }


@router.put("/recommendations/{recommendation_id}/feedback")
async def submit_recommendation_feedback(
    recommendation_id: int,
    feedback: RecommendationFeedback,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submit feedback on a recommendation.
    Helps improve future recommendations.
    """
    author = await get_author_or_404(current_user, db)

    query = select(RecommendationEngine).where(
        and_(
            RecommendationEngine.id == recommendation_id,
            RecommendationEngine.author_id == author.id
        )
    )
    result = await db.execute(query)
    recommendation = result.scalar_one_or_none()

    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    # Update feedback
    recommendation.was_helpful = feedback.was_helpful
    recommendation.author_feedback = feedback.author_feedback

    if feedback.is_implemented is not None:
        recommendation.is_implemented = feedback.is_implemented
        if feedback.is_implemented:
            recommendation.implemented_at = datetime.now(timezone.utc)

    if not recommendation.is_read:
        recommendation.is_read = True
        recommendation.read_at = datetime.now(timezone.utc)

    await db.commit()

    return {"message": "Feedback submitted successfully"}


@router.delete("/recommendations/{recommendation_id}")
async def dismiss_recommendation(
    recommendation_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Dismiss a recommendation.
    Marks it as not relevant.
    """
    author = await get_author_or_404(current_user, db)

    query = select(RecommendationEngine).where(
        and_(
            RecommendationEngine.id == recommendation_id,
            RecommendationEngine.author_id == author.id
        )
    )
    result = await db.execute(query)
    recommendation = result.scalar_one_or_none()

    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    recommendation.is_dismissed = True
    recommendation.is_active = False
    recommendation.dismissed_at = datetime.now(timezone.utc)

    await db.commit()

    return {"message": "Recommendation dismissed"}


# ============================================================================
# Additional Utility Endpoints
# ============================================================================

@router.get("/export/data")
async def export_raw_data(
    format: ReportFormat = Query(ReportFormat.CSV),
    start_date: date = Query(...),
    end_date: date = Query(...),
    background_tasks: BackgroundTasks = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Export raw analytics data in requested format.
    For advanced users who want to do their own analysis.
    """
    author = await get_author_or_404(current_user, db)

    service = IndieAnalyticsService(db)

    # For small datasets, return immediately
    # For large datasets, queue as background job
    if (end_date - start_date).days <= 31:
        data = await service.export_data(author.id, start_date, end_date, format)
        return data
    else:
        # Create export job
        report = AnalyticsReport(
            author_id=author.id,
            report_name=f"Data Export {start_date} to {end_date}",
            report_type="data_export",
            format=format,
            start_date=start_date,
            end_date=end_date,
            status=ReportStatus.PENDING,
            expires_at=datetime.now(timezone.utc) + timedelta(days=7)
        )
        db.add(report)
        await db.commit()
        await db.refresh(report)

        background_tasks.add_task(service.generate_report, report.id)

        return {
            "message": "Export queued for processing",
            "report_id": report.id
        }


# ============================================================================
# Aggregation Trigger (Task 14)
# ============================================================================

@router.post("/admin/aggregate", response_model=dict)
async def trigger_aggregation(
    start_date: date = Query(default=None),
    end_date: date = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Admin: manually trigger analytics aggregation across all authors."""
    from ....models.user import UserRole
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")

    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date.replace(day=1)

    from ....services.analytics_aggregation_service import aggregate_all_authors
    count = await aggregate_all_authors(db, start_date, end_date)
    return {
        "authors_processed": count,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
    }
