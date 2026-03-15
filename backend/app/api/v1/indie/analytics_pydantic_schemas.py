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


