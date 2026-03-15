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


