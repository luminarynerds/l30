"""
Indie Analytics Models - Complete 3-Phase System

Phase 1: Author Dashboard & Basic Metrics
Phase 2: Performance Analytics & Audience Insights
Phase 3: Advanced Reporting & Recommendations

Tracks author performance, content analytics, audience demographics,
and provides data-driven recommendations for indie authors.
"""

from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, Enum as SQLEnum, JSON, Float, Date, Numeric
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.mixins import TimestampMixin
from enum import Enum
from datetime import datetime, timezone
from ..core.database import Base
from .mixins import TimestampMixin


# ============================================================================
# Enums
# ============================================================================

class MetricPeriod(str, Enum):
    """Time period for metrics aggregation"""
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"
    ALL_TIME = "all_time"


class PerformanceTrend(str, Enum):
    """Performance trend direction"""
    INCREASING = "increasing"
    DECREASING = "decreasing"
    STABLE = "stable"
    VOLATILE = "volatile"


class DemographicType(str, Enum):
    """Type of demographic data"""
    AGE_RANGE = "age_range"
    LOCATION = "location"
    READING_DEVICE = "reading_device"
    READING_TIME = "reading_time"
    PATRON_TYPE = "patron_type"


class ReportFormat(str, Enum):
    """Export format for reports"""
    PDF = "pdf"
    CSV = "csv"
    JSON = "json"
    XLSX = "xlsx"


class ReportStatus(str, Enum):
    """Status of report generation"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class RecommendationType(str, Enum):
    """Type of recommendation provided"""
    PRICING = "pricing"
    PROMOTION = "promotion"
    CONTENT = "content"
    SCHEDULING = "scheduling"
    GENRE = "genre"
    TARGETING = "targeting"


class ComparisonScope(str, Enum):
    """Scope for performance comparison"""
    GENRE = "genre"
    AUTHOR_TIER = "author_tier"
    PLATFORM = "platform"
    TIME_PERIOD = "time_period"


# ============================================================================
# Phase 1: Author Dashboard & Basic Metrics
# ============================================================================

class AuthorDashboard(Base, TimestampMixin):
    """
    Phase 1: Central dashboard configuration and preferences for authors.
    Stores personalized settings for dashboard display.
    """
    __tablename__ = "indie_author_dashboards"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, unique=True)

    # Dashboard preferences
    default_period = Column(SQLEnum(MetricPeriod, values_callable=lambda x: [e.value for e in x]), default=MetricPeriod.MONTHLY, nullable=False)
    show_revenue = Column(Boolean, default=True, nullable=False)
    show_readership = Column(Boolean, default=True, nullable=False)
    show_engagement = Column(Boolean, default=True, nullable=False)
    show_comparisons = Column(Boolean, default=True, nullable=False)

    # Widget configuration (JSON: list of enabled widgets and their order)
    widget_config = Column(JSON, nullable=True)

    # Notification preferences for analytics
    notify_milestone = Column(Boolean, default=True, nullable=False)
    notify_weekly_summary = Column(Boolean, default=True, nullable=False)
    notify_monthly_report = Column(Boolean, default=True, nullable=False)

    # Last viewed timestamp
    last_viewed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    author = relationship("IndieAuthor", back_populates="dashboard")
    metrics = relationship("AuthorMetrics", back_populates="dashboard", cascade="all, delete-orphan")


class AuthorMetrics(Base, TimestampMixin):
    """
    Phase 1: Aggregated metrics for author performance.
    Stores periodic snapshots of author statistics.
    """
    __tablename__ = "indie_author_metrics"

    id = Column(Integer, primary_key=True, index=True)
    dashboard_id = Column(Integer, ForeignKey("indie_author_dashboards.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)

    # Time period
    period = Column(SQLEnum(MetricPeriod, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)
    start_date = Column(Date, nullable=False, index=True)
    end_date = Column(Date, nullable=False, index=True)

    # Core metrics
    total_borrows = Column(Integer, default=0, nullable=False)
    unique_readers = Column(Integer, default=0, nullable=False)
    total_reading_time_minutes = Column(Integer, default=0, nullable=False)
    avg_reading_time_minutes = Column(Float, default=0.0, nullable=False)

    # Revenue metrics
    total_royalties = Column(Numeric(10, 2), default=0.00, nullable=False)
    avg_royalty_per_book = Column(Numeric(10, 2), default=0.00, nullable=False)

    # Engagement metrics
    completion_rate = Column(Float, default=0.0, nullable=False)  # Percentage
    review_count = Column(Integer, default=0, nullable=False)
    avg_rating = Column(Float, default=0.0, nullable=False)
    favorite_count = Column(Integer, default=0, nullable=False)

    # Growth indicators
    borrow_growth_rate = Column(Float, default=0.0, nullable=False)  # Percentage
    reader_growth_rate = Column(Float, default=0.0, nullable=False)  # Percentage

    # Trend analysis
    trend = Column(SQLEnum(PerformanceTrend, values_callable=lambda x: [e.value for e in x]), default=PerformanceTrend.STABLE, nullable=False)

    # Relationships
    dashboard = relationship("AuthorDashboard", back_populates="metrics")
    author = relationship("IndieAuthor", back_populates="metrics")


class BookAnalytics(Base, TimestampMixin):
    """
    Phase 1: Individual book performance analytics.
    Tracks metrics for each ebook over time.
    """
    __tablename__ = "indie_book_analytics"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)

    # Time period
    period = Column(SQLEnum(MetricPeriod, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)
    start_date = Column(Date, nullable=False, index=True)
    end_date = Column(Date, nullable=False, index=True)

    # Performance metrics
    total_borrows = Column(Integer, default=0, nullable=False)
    unique_readers = Column(Integer, default=0, nullable=False)
    repeat_readers = Column(Integer, default=0, nullable=False)

    # Reading behavior
    avg_reading_time_minutes = Column(Float, default=0.0, nullable=False)
    completion_rate = Column(Float, default=0.0, nullable=False)
    abandon_rate = Column(Float, default=0.0, nullable=False)

    # Engagement
    review_count = Column(Integer, default=0, nullable=False)
    avg_rating = Column(Float, default=0.0, nullable=False)
    favorite_count = Column(Integer, default=0, nullable=False)
    share_count = Column(Integer, default=0, nullable=False)

    # Discovery metrics
    search_impressions = Column(Integer, default=0, nullable=False)
    click_through_rate = Column(Float, default=0.0, nullable=False)
    discovery_source = Column(JSON, nullable=True)  # {"search": 45, "browse": 30, "recommendation": 25}

    # Waitlist and holds
    waitlist_additions = Column(Integer, default=0, nullable=False)
    avg_wait_time_days = Column(Float, default=0.0, nullable=False)

    # Rankings
    genre_rank = Column(Integer, nullable=True)
    platform_rank = Column(Integer, nullable=True)

    # Relationships
    ebook = relationship("IndieEbook", back_populates="analytics")
    author = relationship("IndieAuthor", back_populates="book_analytics")


# ============================================================================
# Phase 2: Performance Analytics & Audience Insights
# ============================================================================

class ContentPerformance(Base, TimestampMixin):
    """
    Phase 2: Advanced content performance tracking.
    Analyzes how content performs across different dimensions.
    """
    __tablename__ = "indie_content_performance"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)

    # Time tracking
    analysis_date = Column(Date, nullable=False, index=True)

    # Content characteristics
    word_count = Column(Integer, nullable=True)
    page_count = Column(Integer, nullable=True)

    # Performance by time of day (JSON: hourly distribution)
    hourly_activity = Column(JSON, nullable=True)

    # Performance by day of week (JSON: daily distribution)
    daily_activity = Column(JSON, nullable=True)

    # Seasonal performance
    seasonal_index = Column(Float, default=1.0, nullable=False)  # 1.0 = average

    # Reader retention
    day_1_retention = Column(Float, default=0.0, nullable=False)  # Percentage
    day_7_retention = Column(Float, default=0.0, nullable=False)
    day_30_retention = Column(Float, default=0.0, nullable=False)

    # Reading progress distribution (JSON: percentage at each 10% increment)
    progress_distribution = Column(JSON, nullable=True)

    # Peak reading session length
    peak_session_minutes = Column(Integer, default=0, nullable=False)
    avg_session_minutes = Column(Integer, default=0, nullable=False)

    # Content velocity
    borrow_velocity = Column(Float, default=0.0, nullable=False)  # Borrows per day
    virality_score = Column(Float, default=0.0, nullable=False)  # Share rate

    # Relationships
    ebook = relationship("IndieEbook", back_populates="performance")
    author = relationship("IndieAuthor", back_populates="content_performance")


class AudienceDemographics(Base, TimestampMixin):
    """
    Phase 2: Audience demographic analysis.
    Tracks who is reading the content.
    """
    __tablename__ = "indie_audience_demographics"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=True)  # Null = all books

    # Time period
    analysis_date = Column(Date, nullable=False, index=True)
    period = Column(SQLEnum(MetricPeriod, values_callable=lambda x: [e.value for e in x]), default=MetricPeriod.MONTHLY, nullable=False)

    # Demographic type
    demographic_type = Column(SQLEnum(DemographicType, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)

    # Demographic data (JSON: flexible structure based on type)
    # Examples:
    # AGE_RANGE: {"18-24": 15, "25-34": 35, "35-44": 30, "45-54": 15, "55+": 5}
    # LOCATION: {"city": "Chicago", "state": "IL", "readers": 45}
    # READING_DEVICE: {"mobile": 60, "tablet": 25, "desktop": 15}
    demographic_data = Column(JSON, nullable=False)

    # Engagement by demographic
    avg_rating_by_demographic = Column(JSON, nullable=True)
    completion_rate_by_demographic = Column(JSON, nullable=True)

    # Primary audience segment
    primary_segment = Column(String(100), nullable=True)
    segment_percentage = Column(Float, default=0.0, nullable=False)

    # Relationships
    author = relationship("IndieAuthor", back_populates="audience_demographics")
    ebook = relationship("IndieEbook", back_populates="demographics")


class GenreAnalysis(Base, TimestampMixin):
    """
    Phase 2: Genre performance and competitive analysis.
    Compares performance within genre categories.
    """
    __tablename__ = "indie_genre_analysis"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)
    genre = Column(String(100), nullable=False, index=True)

    # Time period
    analysis_date = Column(Date, nullable=False, index=True)
    period = Column(SQLEnum(MetricPeriod, values_callable=lambda x: [e.value for e in x]), default=MetricPeriod.MONTHLY, nullable=False)

    # Author's performance in genre
    author_books_in_genre = Column(Integer, default=0, nullable=False)
    author_total_borrows = Column(Integer, default=0, nullable=False)
    author_avg_rating = Column(Float, default=0.0, nullable=False)
    author_genre_rank = Column(Integer, nullable=True)

    # Genre benchmarks
    genre_total_books = Column(Integer, default=0, nullable=False)
    genre_avg_borrows = Column(Float, default=0.0, nullable=False)
    genre_avg_rating = Column(Float, default=0.0, nullable=False)
    genre_top_10_avg_borrows = Column(Float, default=0.0, nullable=False)

    # Competitive position
    percentile_rank = Column(Float, default=0.0, nullable=False)  # 0-100
    competitive_index = Column(Float, default=1.0, nullable=False)  # 1.0 = average

    # Market insights
    genre_growth_rate = Column(Float, default=0.0, nullable=False)
    genre_saturation = Column(Float, default=0.0, nullable=False)
    opportunity_score = Column(Float, default=0.0, nullable=False)

    # Top performing keywords in genre
    trending_keywords = Column(JSON, nullable=True)

    # Relationships
    author = relationship("IndieAuthor", back_populates="genre_analysis")


# ============================================================================
# Phase 3: Advanced Reporting & Recommendations
# ============================================================================

class AnalyticsReport(Base, TimestampMixin):
    """
    Phase 3: Generated analytics reports for export.
    Stores report metadata and generation status.
    """
    __tablename__ = "indie_analytics_reports"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)

    # Report details
    report_name = Column(String(200), nullable=False)
    report_type = Column(String(50), nullable=False)  # "summary", "detailed", "custom"
    format = Column(SQLEnum(ReportFormat, values_callable=lambda x: [e.value for e in x]), nullable=False)
    status = Column(SQLEnum(ReportStatus, values_callable=lambda x: [e.value for e in x]), default=ReportStatus.PENDING, nullable=False)

    # Time period covered
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    # Report configuration (JSON: filters, metrics included, etc.)
    configuration = Column(JSON, nullable=True)

    # File information
    file_path = Column(String(500), nullable=True)
    file_size_bytes = Column(Integer, nullable=True)
    download_count = Column(Integer, default=0, nullable=False)

    # Generation metadata
    requested_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    generated_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Error tracking
    error_message = Column(Text, nullable=True)

    # Relationships
    author = relationship("IndieAuthor", back_populates="analytics_reports")
    export_jobs = relationship("ExportJob", back_populates="report", cascade="all, delete-orphan")


class RecommendationEngine(Base, TimestampMixin):
    """
    Phase 3: AI-powered recommendations for authors.
    Provides actionable insights based on data analysis.
    """
    __tablename__ = "indie_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=True)  # Null = general

    # Recommendation details
    recommendation_type = Column(SQLEnum(RecommendationType, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)
    priority = Column(Integer, default=1, nullable=False)  # 1=high, 5=low

    # Recommendation content
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    action_items = Column(JSON, nullable=True)  # List of suggested actions

    # Supporting data
    data_points = Column(JSON, nullable=True)  # Evidence supporting recommendation
    expected_impact = Column(String(500), nullable=True)
    confidence_score = Column(Float, default=0.0, nullable=False)  # 0.0-1.0

    # Status tracking
    is_active = Column(Boolean, default=True, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    is_dismissed = Column(Boolean, default=False, nullable=False)
    is_implemented = Column(Boolean, default=False, nullable=False)

    # Timing
    generated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    read_at = Column(DateTime(timezone=True), nullable=True)
    dismissed_at = Column(DateTime(timezone=True), nullable=True)
    implemented_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Feedback
    author_feedback = Column(Text, nullable=True)
    was_helpful = Column(Boolean, nullable=True)

    # Relationships
    author = relationship("IndieAuthor", back_populates="recommendations")
    ebook = relationship("IndieEbook", back_populates="recommendations")


class ExportJob(Base, TimestampMixin):
    """
    Phase 3: Background job tracking for data exports.
    Manages async export generation.
    """
    __tablename__ = "indie_export_jobs"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("indie_analytics_reports.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)

    # Job details
    job_type = Column(String(50), nullable=False)  # "report", "data_dump", "custom"
    status = Column(SQLEnum(ReportStatus, values_callable=lambda x: [e.value for e in x]), default=ReportStatus.PENDING, nullable=False)

    # Progress tracking
    progress_percentage = Column(Integer, default=0, nullable=False)
    current_step = Column(String(200), nullable=True)
    total_steps = Column(Integer, nullable=True)

    # Timing
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    estimated_completion_at = Column(DateTime(timezone=True), nullable=True)

    # Result
    result_file_path = Column(String(500), nullable=True)
    result_file_size = Column(Integer, nullable=True)

    # Error handling
    error_message = Column(Text, nullable=True)
    retry_count = Column(Integer, default=0, nullable=False)
    max_retries = Column(Integer, default=3, nullable=False)

    # Relationships
    report = relationship("AnalyticsReport", back_populates="export_jobs")
    author = relationship("IndieAuthor", back_populates="export_jobs")


# ============================================================================
# Relationship Extensions
# ============================================================================
# These would be added to the IndieAuthor and IndieEbook models:
#
# IndieAuthor relationships:
# - dashboard = relationship("AuthorDashboard", back_populates="author", uselist=False)
# - metrics = relationship("AuthorMetrics", back_populates="author")
# - book_analytics = relationship("BookAnalytics", back_populates="author")
# - content_performance = relationship("ContentPerformance", back_populates="author")
# - audience_demographics = relationship("AudienceDemographics", back_populates="author")
# - genre_analysis = relationship("GenreAnalysis", back_populates="author")
# - analytics_reports = relationship("AnalyticsReport", back_populates="author")
# - recommendations = relationship("RecommendationEngine", back_populates="author")
# - export_jobs = relationship("ExportJob", back_populates="author")
#
# IndieEbook relationships:
# - analytics = relationship("BookAnalytics", back_populates="ebook")
# - performance = relationship("ContentPerformance", back_populates="ebook")
# - demographics = relationship("AudienceDemographics", back_populates="ebook")
# - recommendations = relationship("RecommendationEngine", back_populates="ebook")
