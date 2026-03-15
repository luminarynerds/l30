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


