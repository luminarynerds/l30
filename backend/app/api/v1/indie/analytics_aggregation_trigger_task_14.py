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
