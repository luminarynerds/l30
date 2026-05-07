# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration Tests for Indie Analytics System

Tests all 3 phases:
- Phase 1: Author Dashboard & Basic Metrics
- Phase 2: Performance Analytics & Audience Insights
- Phase 3: Advanced Reporting & Recommendations

20+ comprehensive test cases covering models, APIs, and services.
"""

import pytest
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.indie_author import IndieAuthor, IndieEbook, EbookSubmissionStatus
from app.models.indie_analytics import (
    AuthorDashboard, AuthorMetrics, BookAnalytics,
    ContentPerformance, AudienceDemographics, GenreAnalysis,
    AnalyticsReport, RecommendationEngine, ExportJob,
    MetricPeriod, PerformanceTrend, DemographicType,
    ReportFormat, ReportStatus, RecommendationType
)
from app.services.indie_analytics_service import IndieAnalyticsService


# ============================================================================
# Fixtures
# ============================================================================

@pytest.fixture
async def indie_author_user(db: AsyncSession) -> User:
    """Create a test user for indie author."""
    user = User(
        email=f"author_{datetime.now().timestamp()}@test.com",
        hashed_password="hashed_password",
        role=UserRole.PATRON,
        is_active=True
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def indie_author(db: AsyncSession, indie_author_user: User) -> IndieAuthor:
    """Create a test indie author."""
    author = IndieAuthor(
        user_id=indie_author_user.id,
        pen_name="Test Author",
        bio="Test bio",
        genres=["Mystery", "Thriller"],
        is_verified=True
    )
    db.add(author)
    await db.commit()
    await db.refresh(author)
    return author


@pytest.fixture
async def indie_ebook(db: AsyncSession, indie_author: IndieAuthor) -> IndieEbook:
    """Create a test ebook."""
    ebook = IndieEbook(
        author_id=indie_author.id,
        title="Test Mystery Novel",
        description="A gripping mystery",
        genre="Mystery",
        isbn="1234567890123",
        publication_year=2024,
        status=EbookSubmissionStatus.APPROVED,
        available_copies=5,
        max_checkout_days=14
    )
    db.add(ebook)
    await db.commit()
    await db.refresh(ebook)
    return ebook


@pytest.fixture
async def author_dashboard(db: AsyncSession, indie_author: IndieAuthor) -> AuthorDashboard:
    """Create a test dashboard."""
    dashboard = AuthorDashboard(
        author_id=indie_author.id,
        default_period=MetricPeriod.MONTHLY,
        show_revenue=True,
        show_readership=True,
        show_engagement=True
    )
    db.add(dashboard)
    await db.commit()
    await db.refresh(dashboard)
    return dashboard


# ============================================================================
# Phase 1: Author Dashboard & Basic Metrics Tests
# ============================================================================

@pytest.mark.asyncio
async def test_create_author_dashboard(db: AsyncSession, indie_author: IndieAuthor):
    """Test creating an author dashboard."""
    dashboard = AuthorDashboard(
        author_id=indie_author.id,
        default_period=MetricPeriod.WEEKLY,
        show_revenue=True,
        widget_config={"layout": "grid"}
    )
    db.add(dashboard)
    await db.commit()

    # Verify
    query = select(AuthorDashboard).where(AuthorDashboard.author_id == indie_author.id)
    result = await db.execute(query)
    saved_dashboard = result.scalar_one()

    assert saved_dashboard.default_period == MetricPeriod.WEEKLY
    assert saved_dashboard.show_revenue is True
    assert saved_dashboard.widget_config == {"layout": "grid"}


@pytest.mark.asyncio
async def test_create_author_metrics(db: AsyncSession, indie_author: IndieAuthor, author_dashboard: AuthorDashboard):
    """Test creating author metrics."""
    start_date = date.today() - timedelta(days=7)
    end_date = date.today()

    metrics = AuthorMetrics(
        dashboard_id=author_dashboard.id,
        author_id=indie_author.id,
        period=MetricPeriod.WEEKLY,
        start_date=start_date,
        end_date=end_date,
        total_borrows=150,
        unique_readers=120,
        total_reading_time_minutes=18000,
        avg_reading_time_minutes=120.0,
        total_royalties=Decimal("22.50"),
        completion_rate=75.5,
        review_count=15,
        avg_rating=4.3,
        trend=PerformanceTrend.INCREASING
    )
    db.add(metrics)
    await db.commit()

    # Verify
    query = select(AuthorMetrics).where(AuthorMetrics.author_id == indie_author.id)
    result = await db.execute(query)
    saved_metrics = result.scalar_one()

    assert saved_metrics.total_borrows == 150
    assert saved_metrics.unique_readers == 120
    assert saved_metrics.total_royalties == Decimal("22.50")
    assert saved_metrics.trend == PerformanceTrend.INCREASING


@pytest.mark.asyncio
async def test_create_book_analytics(db: AsyncSession, indie_author: IndieAuthor, indie_ebook: IndieEbook):
    """Test creating book analytics."""
    analytics = BookAnalytics(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        period=MetricPeriod.MONTHLY,
        start_date=date(2024, 1, 1),
        end_date=date(2024, 1, 31),
        total_borrows=85,
        unique_readers=70,
        repeat_readers=15,
        completion_rate=80.0,
        avg_rating=4.5,
        discovery_source={"search": 45, "browse": 30, "recommendation": 25}
    )
    db.add(analytics)
    await db.commit()

    # Verify
    query = select(BookAnalytics).where(BookAnalytics.ebook_id == indie_ebook.id)
    result = await db.execute(query)
    saved_analytics = result.scalar_one()

    assert saved_analytics.total_borrows == 85
    assert saved_analytics.completion_rate == 80.0
    assert saved_analytics.discovery_source["search"] == 45


@pytest.mark.asyncio
async def test_get_dashboard_api(
    client: AsyncClient,
    indie_author_user: User,
    indie_author: IndieAuthor,
    author_dashboard: AuthorDashboard
):
    """Test GET /indie/analytics/dashboard endpoint."""
    # Login and get token
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Get dashboard
    response = await client.get(
        "/api/v1/indie/analytics/dashboard",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    data = response.json()
    assert "dashboard_id" in data
    assert "config" in data
    assert data["config"]["show_revenue"] is True


@pytest.mark.asyncio
async def test_update_dashboard_config_api(
    client: AsyncClient,
    indie_author_user: User,
    indie_author: IndieAuthor,
    author_dashboard: AuthorDashboard
):
    """Test PUT /indie/analytics/dashboard/config endpoint."""
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Update config
    response = await client.put(
        "/api/v1/indie/analytics/dashboard/config",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "default_period": "weekly",
            "show_comparisons": False,
            "notify_milestone": True
        }
    )

    assert response.status_code == 200
    assert "dashboard_id" in response.json()


@pytest.mark.asyncio
async def test_get_author_metrics_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor,
    author_dashboard: AuthorDashboard
):
    """Test GET /indie/analytics/metrics endpoint."""
    # Create some metrics
    metrics = AuthorMetrics(
        dashboard_id=author_dashboard.id,
        author_id=indie_author.id,
        period=MetricPeriod.WEEKLY,
        start_date=date.today() - timedelta(days=7),
        end_date=date.today(),
        total_borrows=100,
        unique_readers=80,
        total_reading_time_minutes=12000,
        avg_reading_time_minutes=150.0,
        total_royalties=Decimal("15.00"),
        completion_rate=70.0,
        avg_rating=4.2
    )
    db.add(metrics)
    await db.commit()

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Get metrics
    response = await client.get(
        "/api/v1/indie/analytics/metrics",
        headers={"Authorization": f"Bearer {token}"},
        params={"period": "weekly", "limit": 10}
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert data[0]["total_borrows"] == 100


# ============================================================================
# Phase 2: Performance Analytics & Audience Insights Tests
# ============================================================================

@pytest.mark.asyncio
async def test_create_content_performance(db: AsyncSession, indie_author: IndieAuthor, indie_ebook: IndieEbook):
    """Test creating content performance data."""
    performance = ContentPerformance(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        analysis_date=date.today(),
        hourly_activity={"19": 25, "20": 30, "21": 20},
        daily_activity={"Saturday": 30, "Sunday": 28},
        day_1_retention=85.0,
        day_7_retention=65.0,
        day_30_retention=45.0,
        progress_distribution={"0-10%": 100, "50-60%": 60, "90-100%": 40},
        borrow_velocity=5.5,
        virality_score=0.25
    )
    db.add(performance)
    await db.commit()

    # Verify
    query = select(ContentPerformance).where(ContentPerformance.ebook_id == indie_ebook.id)
    result = await db.execute(query)
    saved = result.scalar_one()

    assert saved.day_1_retention == 85.0
    assert saved.borrow_velocity == 5.5
    assert saved.hourly_activity["20"] == 30


@pytest.mark.asyncio
async def test_create_audience_demographics(db: AsyncSession, indie_author: IndieAuthor):
    """Test creating audience demographics."""
    demographics = AudienceDemographics(
        author_id=indie_author.id,
        analysis_date=date.today(),
        period=MetricPeriod.MONTHLY,
        demographic_type=DemographicType.AGE_RANGE,
        demographic_data={
            "18-24": 15,
            "25-34": 35,
            "35-44": 30,
            "45-54": 15,
            "55+": 5
        },
        primary_segment="25-34",
        segment_percentage=35.0
    )
    db.add(demographics)
    await db.commit()

    # Verify
    query = select(AudienceDemographics).where(AudienceDemographics.author_id == indie_author.id)
    result = await db.execute(query)
    saved = result.scalar_one()

    assert saved.demographic_type == DemographicType.AGE_RANGE
    assert saved.demographic_data["25-34"] == 35
    assert saved.primary_segment == "25-34"


@pytest.mark.asyncio
async def test_create_genre_analysis(db: AsyncSession, indie_author: IndieAuthor):
    """Test creating genre analysis."""
    analysis = GenreAnalysis(
        author_id=indie_author.id,
        genre="Mystery",
        analysis_date=date.today(),
        period=MetricPeriod.MONTHLY,
        author_books_in_genre=3,
        author_total_borrows=250,
        author_avg_rating=4.5,
        genre_total_books=500,
        genre_avg_borrows=120.0,
        percentile_rank=85.5,
        competitive_index=1.3,
        opportunity_score=0.75
    )
    db.add(analysis)
    await db.commit()

    # Verify
    query = select(GenreAnalysis).where(GenreAnalysis.author_id == indie_author.id)
    result = await db.execute(query)
    saved = result.scalar_one()

    assert saved.genre == "Mystery"
    assert saved.percentile_rank == 85.5
    assert saved.competitive_index == 1.3


@pytest.mark.asyncio
async def test_get_content_performance_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor,
    indie_ebook: IndieEbook
):
    """Test GET /indie/analytics/performance/{ebook_id} endpoint."""
    # Create performance data
    performance = ContentPerformance(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        analysis_date=date.today(),
        day_1_retention=80.0,
        day_7_retention=60.0,
        day_30_retention=40.0,
        borrow_velocity=6.0
    )
    db.add(performance)
    await db.commit()

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Get performance
    response = await client.get(
        f"/api/v1/indie/analytics/performance/{indie_ebook.id}",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["day_1_retention"] == 80.0
    assert data["borrow_velocity"] == 6.0


@pytest.mark.asyncio
async def test_get_audience_demographics_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor
):
    """Test GET /indie/analytics/audience/demographics endpoint."""
    # Create demographics
    demographics = AudienceDemographics(
        author_id=indie_author.id,
        analysis_date=date.today(),
        period=MetricPeriod.MONTHLY,
        demographic_type=DemographicType.AGE_RANGE,
        demographic_data={"25-34": 40, "35-44": 30},
        primary_segment="25-34",
        segment_percentage=40.0
    )
    db.add(demographics)
    await db.commit()

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Get demographics
    response = await client.get(
        "/api/v1/indie/analytics/audience/demographics",
        headers={"Authorization": f"Bearer {token}"},
        params={"period": "monthly"}
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert data[0]["primary_segment"] == "25-34"


# ============================================================================
# Phase 3: Advanced Reporting & Recommendations Tests
# ============================================================================

@pytest.mark.asyncio
async def test_create_analytics_report(db: AsyncSession, indie_author: IndieAuthor):
    """Test creating an analytics report."""
    report = AnalyticsReport(
        author_id=indie_author.id,
        report_name="Monthly Summary",
        report_type="summary",
        format=ReportFormat.CSV,
        status=ReportStatus.PENDING,
        start_date=date(2024, 1, 1),
        end_date=date(2024, 1, 31),
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    db.add(report)
    await db.commit()

    # Verify
    query = select(AnalyticsReport).where(AnalyticsReport.author_id == indie_author.id)
    result = await db.execute(query)
    saved = result.scalar_one()

    assert saved.report_name == "Monthly Summary"
    assert saved.format == ReportFormat.CSV
    assert saved.status == ReportStatus.PENDING


@pytest.mark.asyncio
async def test_create_recommendation(db: AsyncSession, indie_author: IndieAuthor, indie_ebook: IndieEbook):
    """Test creating a recommendation."""
    recommendation = RecommendationEngine(
        author_id=indie_author.id,
        ebook_id=indie_ebook.id,
        recommendation_type=RecommendationType.PROMOTION,
        priority=1,
        title="Schedule Weekend Promotion",
        description="Data shows peak engagement on weekends",
        action_items=["Post on Friday", "Run weekend discount"],
        confidence_score=0.85,
        expected_impact="20% increase in borrows"
    )
    db.add(recommendation)
    await db.commit()

    # Verify
    query = select(RecommendationEngine).where(RecommendationEngine.author_id == indie_author.id)
    result = await db.execute(query)
    saved = result.scalar_one()

    assert saved.title == "Schedule Weekend Promotion"
    assert saved.recommendation_type == RecommendationType.PROMOTION
    assert saved.confidence_score == 0.85


@pytest.mark.asyncio
async def test_create_report_api(
    client: AsyncClient,
    indie_author_user: User,
    indie_author: IndieAuthor
):
    """Test POST /indie/analytics/reports endpoint."""
    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Create report
    response = await client.post(
        "/api/v1/indie/analytics/reports",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "report_name": "Q1 Performance Report",
            "report_type": "detailed",
            "format": "csv",
            "start_date": "2024-01-01",
            "end_date": "2024-03-31"
        }
    )

    assert response.status_code == 200
    data = response.json()
    assert data["report_name"] == "Q1 Performance Report"
    assert data["status"] == "pending"


@pytest.mark.asyncio
async def test_list_reports_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor
):
    """Test GET /indie/analytics/reports endpoint."""
    # Create a report
    report = AnalyticsReport(
        author_id=indie_author.id,
        report_name="Test Report",
        report_type="summary",
        format=ReportFormat.JSON,
        status=ReportStatus.COMPLETED,
        start_date=date(2024, 1, 1),
        end_date=date(2024, 1, 31)
    )
    db.add(report)
    await db.commit()

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # List reports
    response = await client.get(
        "/api/v1/indie/analytics/reports",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert data[0]["report_name"] == "Test Report"


@pytest.mark.asyncio
async def test_get_recommendations_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor
):
    """Test GET /indie/analytics/recommendations endpoint."""
    # Create recommendations
    rec1 = RecommendationEngine(
        author_id=indie_author.id,
        recommendation_type=RecommendationType.CONTENT,
        priority=1,
        title="Improve Book Description",
        description="Update description to highlight key themes",
        confidence_score=0.78
    )
    rec2 = RecommendationEngine(
        author_id=indie_author.id,
        recommendation_type=RecommendationType.PRICING,
        priority=2,
        title="Optimize Royalty Strategy",
        description="Consider visibility improvements",
        confidence_score=0.82
    )
    db.add_all([rec1, rec2])
    await db.commit()

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Get recommendations
    response = await client.get(
        "/api/v1/indie/analytics/recommendations",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2


@pytest.mark.asyncio
async def test_submit_recommendation_feedback_api(
    client: AsyncClient,
    db: AsyncSession,
    indie_author_user: User,
    indie_author: IndieAuthor
):
    """Test PUT /indie/analytics/recommendations/{id}/feedback endpoint."""
    # Create recommendation
    rec = RecommendationEngine(
        author_id=indie_author.id,
        recommendation_type=RecommendationType.PROMOTION,
        priority=1,
        title="Test Recommendation",
        description="Test description",
        confidence_score=0.75
    )
    db.add(rec)
    await db.commit()
    await db.refresh(rec)

    # Login
    login_response = await client.post(
        "/api/v1/auth/login",
        data={"username": indie_author_user.email, "password": "password"}
    )
    token = login_response.json()["access_token"]

    # Submit feedback
    response = await client.put(
        f"/api/v1/indie/analytics/recommendations/{rec.id}/feedback",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "was_helpful": True,
            "author_feedback": "Very useful insight!",
            "is_implemented": True
        }
    )

    assert response.status_code == 200

    # Verify
    await db.refresh(rec)
    assert rec.was_helpful is True
    assert rec.is_implemented is True


# ============================================================================
# Service Layer Tests
# ============================================================================

@pytest.mark.asyncio
async def test_analytics_service_dashboard_overview(db: AsyncSession, indie_author: IndieAuthor):
    """Test analytics service dashboard overview."""
    service = IndieAnalyticsService(db)

    overview = await service.get_dashboard_overview(indie_author.id)

    assert "dashboard_id" in overview
    assert "config" in overview
    assert "summary" in overview
    assert overview["summary"]["total_books"] >= 0


@pytest.mark.asyncio
async def test_analytics_service_compare_books(
    db: AsyncSession,
    indie_author: IndieAuthor,
    indie_ebook: IndieEbook
):
    """Test analytics service book comparison."""
    # Create another ebook
    ebook2 = IndieEbook(
        author_id=indie_author.id,
        title="Second Book",
        description="Another great book",
        genre="Thriller",
        status=EbookSubmissionStatus.APPROVED,
        available_copies=3
    )
    db.add(ebook2)
    await db.commit()
    await db.refresh(ebook2)

    # Create analytics for both
    analytics1 = BookAnalytics(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        period=MetricPeriod.MONTHLY,
        start_date=date.today() - timedelta(days=30),
        end_date=date.today(),
        total_borrows=100
    )
    analytics2 = BookAnalytics(
        ebook_id=ebook2.id,
        author_id=indie_author.id,
        period=MetricPeriod.MONTHLY,
        start_date=date.today() - timedelta(days=30),
        end_date=date.today(),
        total_borrows=75
    )
    db.add_all([analytics1, analytics2])
    await db.commit()

    # Compare
    service = IndieAnalyticsService(db)
    comparison = await service.compare_books(
        [indie_ebook.id, ebook2.id],
        MetricPeriod.MONTHLY
    )

    assert comparison["book_count"] == 2
    assert len(comparison["comparisons"]) == 2
    assert comparison["comparisons"][0]["comparison_rank"] == 1


@pytest.mark.asyncio
async def test_analytics_service_retention_metrics(
    db: AsyncSession,
    indie_author: IndieAuthor,
    indie_ebook: IndieEbook
):
    """Test analytics service retention calculation."""
    # Create performance data
    performance = ContentPerformance(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        analysis_date=date.today(),
        day_1_retention=75.0,
        day_7_retention=55.0,
        day_30_retention=35.0
    )
    db.add(performance)
    await db.commit()

    # Calculate retention
    service = IndieAnalyticsService(db)
    retention = await service.calculate_retention_metrics(indie_author.id, indie_ebook.id)

    assert "retention_metrics" in retention
    assert retention["scope"] == "book"
    assert "day_1_retention" in retention["retention_metrics"]


@pytest.mark.asyncio
async def test_analytics_service_generate_recommendations(
    db: AsyncSession,
    indie_author: IndieAuthor,
    author_dashboard: AuthorDashboard
):
    """Test analytics service recommendation generation."""
    # Create metrics with declining trend
    metrics = AuthorMetrics(
        dashboard_id=author_dashboard.id,
        author_id=indie_author.id,
        period=MetricPeriod.WEEKLY,
        start_date=date.today() - timedelta(days=7),
        end_date=date.today(),
        total_borrows=50,
        borrow_growth_rate=-15.0,
        completion_rate=45.0
    )
    db.add(metrics)
    await db.commit()

    # Generate recommendations
    service = IndieAnalyticsService(db)
    await service.generate_recommendations(indie_author.id)

    # Verify recommendations were created
    query = select(RecommendationEngine).where(RecommendationEngine.author_id == indie_author.id)
    result = await db.execute(query)
    recommendations = result.scalars().all()

    assert len(recommendations) > 0
    # Should have promotion recommendation due to declining borrows
    assert any(r.recommendation_type == RecommendationType.PROMOTION for r in recommendations)


# ============================================================================
# Summary Test
# ============================================================================

@pytest.mark.asyncio
async def test_complete_analytics_workflow(
    db: AsyncSession,
    indie_author: IndieAuthor,
    indie_ebook: IndieEbook
):
    """Test complete analytics workflow from creation to reporting."""
    # 1. Create dashboard
    dashboard = AuthorDashboard(author_id=indie_author.id)
    db.add(dashboard)
    await db.commit()

    # 2. Create metrics
    metrics = AuthorMetrics(
        dashboard_id=dashboard.id,
        author_id=indie_author.id,
        period=MetricPeriod.MONTHLY,
        start_date=date(2024, 1, 1),
        end_date=date(2024, 1, 31),
        total_borrows=200,
        unique_readers=150
    )
    db.add(metrics)

    # 3. Create book analytics
    analytics = BookAnalytics(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        period=MetricPeriod.MONTHLY,
        start_date=date(2024, 1, 1),
        end_date=date(2024, 1, 31),
        total_borrows=200
    )
    db.add(analytics)

    # 4. Create performance data
    performance = ContentPerformance(
        ebook_id=indie_ebook.id,
        author_id=indie_author.id,
        analysis_date=date.today(),
        day_1_retention=80.0
    )
    db.add(performance)

    # 5. Create demographics
    demographics = AudienceDemographics(
        author_id=indie_author.id,
        analysis_date=date.today(),
        period=MetricPeriod.MONTHLY,
        demographic_type=DemographicType.AGE_RANGE,
        demographic_data={"25-34": 40}
    )
    db.add(demographics)

    # 6. Create recommendation
    recommendation = RecommendationEngine(
        author_id=indie_author.id,
        recommendation_type=RecommendationType.CONTENT,
        priority=1,
        title="Test Recommendation",
        description="Test",
        confidence_score=0.8
    )
    db.add(recommendation)

    await db.commit()

    # Verify all components exist
    assert dashboard.id is not None
    assert metrics.id is not None
    assert analytics.id is not None
    assert performance.id is not None
    assert demographics.id is not None
    assert recommendation.id is not None

    print("\n✓ Complete analytics workflow test passed!")
