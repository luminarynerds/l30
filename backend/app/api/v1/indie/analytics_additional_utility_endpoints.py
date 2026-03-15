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


