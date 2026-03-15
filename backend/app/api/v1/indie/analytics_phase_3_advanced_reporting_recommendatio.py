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


