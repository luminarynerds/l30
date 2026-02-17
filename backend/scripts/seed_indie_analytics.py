#!/usr/bin/env python3
"""
Seed Indie Analytics Data

Generates analytics data for existing indie authors with 30 days of history.
Creates realistic metrics, performance data, and recommendations.
"""

import asyncio
import random
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_maker
from app.models.indie_author import IndieAuthor, IndieEbook
from app.models.indie_analytics import (
    AuthorDashboard, AuthorMetrics, BookAnalytics,
    ContentPerformance, AudienceDemographics, GenreAnalysis,
    AnalyticsReport, RecommendationEngine,
    MetricPeriod, PerformanceTrend, DemographicType,
    ReportFormat, ReportStatus, RecommendationType
)


class IndieAnalyticsSeeder:
    """Seed analytics data for indie authors."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.genres = [
            "Mystery", "Romance", "Science Fiction", "Fantasy",
            "Thriller", "Historical Fiction", "Young Adult", "Horror"
        ]

    async def seed_all(self):
        """Seed all analytics data."""
        print("Starting indie analytics seeding...")

        # Get all indie authors
        query = select(IndieAuthor)
        result = await self.db.execute(query)
        authors = result.scalars().all()

        if not authors:
            print("No indie authors found. Please seed authors first.")
            return

        print(f"Found {len(authors)} indie authors")

        for author in authors:
            print(f"\nSeeding analytics for author: {author.pen_name or author.id}")
            await self.seed_author_analytics(author)

        print("\n✓ Analytics seeding completed!")

    async def seed_author_analytics(self, author: IndieAuthor):
        """Seed analytics for a single author."""
        # Create or get dashboard
        dashboard = await self.create_dashboard(author)

        # Get author's books
        query = select(IndieEbook).where(IndieEbook.author_id == author.id)
        result = await self.db.execute(query)
        books = result.scalars().all()

        if not books:
            print(f"  - No books found for author {author.id}, skipping")
            return

        print(f"  - Found {len(books)} books")

        # Generate 30 days of data
        end_date = date.today()
        start_date = end_date - timedelta(days=30)

        # Create weekly metrics
        await self.create_weekly_metrics(author, dashboard, start_date, end_date)

        # Create monthly metrics
        await self.create_monthly_metrics(author, dashboard, start_date, end_date)

        # Create book analytics
        for book in books:
            await self.create_book_analytics(book, author, start_date, end_date)
            await self.create_content_performance(book, author)

        # Create audience demographics
        await self.create_audience_demographics(author, books)

        # Create genre analysis
        await self.create_genre_analysis(author, books)

        # Create recommendations
        await self.create_recommendations(author, books)

        await self.db.commit()
        print(f"  ✓ Analytics created for {author.pen_name or author.id}")

    async def create_dashboard(self, author: IndieAuthor) -> AuthorDashboard:
        """Create author dashboard."""
        query = select(AuthorDashboard).where(AuthorDashboard.author_id == author.id)
        result = await self.db.execute(query)
        dashboard = result.scalar_one_or_none()

        if dashboard:
            return dashboard

        dashboard = AuthorDashboard(
            author_id=author.id,
            default_period=MetricPeriod.MONTHLY,
            show_revenue=True,
            show_readership=True,
            show_engagement=True,
            show_comparisons=True,
            widget_config={
                "widgets": [
                    {"id": "revenue", "order": 1, "enabled": True},
                    {"id": "readership", "order": 2, "enabled": True},
                    {"id": "engagement", "order": 3, "enabled": True},
                    {"id": "trending", "order": 4, "enabled": True}
                ]
            },
            notify_milestone=True,
            notify_weekly_summary=True,
            notify_monthly_report=True,
            last_viewed_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 7))
        )

        self.db.add(dashboard)
        return dashboard

    async def create_weekly_metrics(
        self,
        author: IndieAuthor,
        dashboard: AuthorDashboard,
        start_date: date,
        end_date: date
    ):
        """Create weekly metrics."""
        current_date = start_date
        week_num = 0

        while current_date < end_date:
            week_end = min(current_date + timedelta(days=6), end_date)

            # Simulate growth/decline
            base_borrows = 50 + week_num * 5
            borrows = base_borrows + random.randint(-10, 20)
            readers = int(borrows * random.uniform(0.7, 0.9))

            # Calculate growth
            prev_borrows = 50 + (week_num - 1) * 5 if week_num > 0 else 50
            growth_rate = ((borrows - prev_borrows) / prev_borrows * 100) if prev_borrows > 0 else 0

            # Determine trend
            if growth_rate > 5:
                trend = PerformanceTrend.INCREASING
            elif growth_rate < -5:
                trend = PerformanceTrend.DECREASING
            else:
                trend = PerformanceTrend.STABLE

            metrics = AuthorMetrics(
                dashboard_id=dashboard.id,
                author_id=author.id,
                period=MetricPeriod.WEEKLY,
                start_date=current_date,
                end_date=week_end,
                total_borrows=borrows,
                unique_readers=readers,
                total_reading_time_minutes=borrows * random.randint(120, 300),
                avg_reading_time_minutes=random.uniform(120, 240),
                total_royalties=Decimal(str(borrows * 0.15)),
                avg_royalty_per_book=Decimal("0.15"),
                completion_rate=random.uniform(55, 85),
                review_count=random.randint(2, 10),
                avg_rating=random.uniform(3.5, 4.8),
                favorite_count=random.randint(5, 25),
                borrow_growth_rate=growth_rate,
                reader_growth_rate=growth_rate * random.uniform(0.8, 1.2),
                trend=trend
            )

            self.db.add(metrics)

            current_date = week_end + timedelta(days=1)
            week_num += 1

    async def create_monthly_metrics(
        self,
        author: IndieAuthor,
        dashboard: AuthorDashboard,
        start_date: date,
        end_date: date
    ):
        """Create monthly metrics."""
        # Just create one monthly metric for the period
        total_borrows = random.randint(200, 500)
        unique_readers = int(total_borrows * 0.75)

        metrics = AuthorMetrics(
            dashboard_id=dashboard.id,
            author_id=author.id,
            period=MetricPeriod.MONTHLY,
            start_date=start_date,
            end_date=end_date,
            total_borrows=total_borrows,
            unique_readers=unique_readers,
            total_reading_time_minutes=total_borrows * random.randint(150, 280),
            avg_reading_time_minutes=random.uniform(150, 250),
            total_royalties=Decimal(str(total_borrows * 0.15)),
            avg_royalty_per_book=Decimal("0.15"),
            completion_rate=random.uniform(60, 80),
            review_count=random.randint(15, 40),
            avg_rating=random.uniform(3.8, 4.7),
            favorite_count=random.randint(30, 80),
            borrow_growth_rate=random.uniform(-5, 15),
            reader_growth_rate=random.uniform(-3, 12),
            trend=random.choice([PerformanceTrend.INCREASING, PerformanceTrend.STABLE])
        )

        self.db.add(metrics)

    async def create_book_analytics(
        self,
        book: IndieEbook,
        author: IndieAuthor,
        start_date: date,
        end_date: date
    ):
        """Create analytics for a specific book."""
        # Weekly analytics
        current_date = start_date
        week_num = 0

        while current_date < end_date:
            week_end = min(current_date + timedelta(days=6), end_date)

            borrows = random.randint(10, 40)
            unique_readers = int(borrows * random.uniform(0.75, 0.95))
            repeat_readers = borrows - unique_readers

            analytics = BookAnalytics(
                ebook_id=book.id,
                author_id=author.id,
                period=MetricPeriod.WEEKLY,
                start_date=current_date,
                end_date=week_end,
                total_borrows=borrows,
                unique_readers=unique_readers,
                repeat_readers=repeat_readers,
                avg_reading_time_minutes=random.uniform(120, 240),
                completion_rate=random.uniform(55, 85),
                abandon_rate=random.uniform(15, 35),
                review_count=random.randint(0, 3),
                avg_rating=random.uniform(3.5, 4.9),
                favorite_count=random.randint(1, 8),
                share_count=random.randint(0, 5),
                search_impressions=random.randint(50, 200),
                click_through_rate=random.uniform(0.05, 0.25),
                discovery_source={
                    "search": random.randint(30, 50),
                    "browse": random.randint(20, 35),
                    "recommendation": random.randint(15, 30),
                    "direct": random.randint(5, 15)
                },
                waitlist_additions=random.randint(0, 5),
                avg_wait_time_days=random.uniform(0.5, 3.0),
                genre_rank=random.randint(1, 100),
                platform_rank=random.randint(1, 500)
            )

            self.db.add(analytics)

            current_date = week_end + timedelta(days=1)
            week_num += 1

    async def create_content_performance(self, book: IndieEbook, author: IndieAuthor):
        """Create content performance analysis."""
        # Create performance for the last 7 days
        for days_ago in range(7):
            analysis_date = date.today() - timedelta(days=days_ago)

            # Generate hourly activity (24 hours)
            hourly_activity = {
                str(hour): random.randint(0, 10)
                for hour in range(24)
            }

            # Peak hours: evenings and weekends
            hourly_activity["19"] = random.randint(15, 25)
            hourly_activity["20"] = random.randint(20, 30)
            hourly_activity["21"] = random.randint(15, 25)

            # Daily activity (7 days)
            daily_activity = {
                "Monday": random.randint(10, 20),
                "Tuesday": random.randint(10, 20),
                "Wednesday": random.randint(10, 20),
                "Thursday": random.randint(10, 20),
                "Friday": random.randint(15, 25),
                "Saturday": random.randint(20, 30),
                "Sunday": random.randint(20, 30)
            }

            # Progress distribution (reading progress)
            progress_distribution = {
                "0-10%": 100,
                "10-20%": 85,
                "20-30%": 75,
                "30-40%": 68,
                "40-50%": 62,
                "50-60%": 58,
                "60-70%": 54,
                "70-80%": 50,
                "80-90%": 45,
                "90-100%": 40
            }

            performance = ContentPerformance(
                ebook_id=book.id,
                author_id=author.id,
                analysis_date=analysis_date,
                word_count=random.randint(50000, 120000),
                page_count=random.randint(200, 400),
                hourly_activity=hourly_activity,
                daily_activity=daily_activity,
                seasonal_index=random.uniform(0.8, 1.2),
                day_1_retention=random.uniform(70, 90),
                day_7_retention=random.uniform(50, 70),
                day_30_retention=random.uniform(35, 55),
                progress_distribution=progress_distribution,
                peak_session_minutes=random.randint(45, 120),
                avg_session_minutes=random.randint(30, 60),
                borrow_velocity=random.uniform(2.0, 8.0),
                virality_score=random.uniform(0.05, 0.3)
            )

            self.db.add(performance)

    async def create_audience_demographics(self, author: IndieAuthor, books: list):
        """Create audience demographic data."""
        analysis_date = date.today()

        # Age range demographics
        age_demo = AudienceDemographics(
            author_id=author.id,
            ebook_id=None,  # Overall author demographics
            analysis_date=analysis_date,
            period=MetricPeriod.MONTHLY,
            demographic_type=DemographicType.AGE_RANGE,
            demographic_data={
                "18-24": random.randint(10, 20),
                "25-34": random.randint(25, 35),
                "35-44": random.randint(20, 30),
                "45-54": random.randint(15, 25),
                "55+": random.randint(10, 15)
            },
            avg_rating_by_demographic={
                "18-24": round(random.uniform(3.5, 4.5), 2),
                "25-34": round(random.uniform(3.8, 4.6), 2),
                "35-44": round(random.uniform(4.0, 4.7), 2),
                "45-54": round(random.uniform(4.1, 4.8), 2),
                "55+": round(random.uniform(4.2, 4.9), 2)
            },
            completion_rate_by_demographic={
                "18-24": round(random.uniform(55, 70), 2),
                "25-34": round(random.uniform(60, 75), 2),
                "35-44": round(random.uniform(65, 80), 2),
                "45-54": round(random.uniform(70, 85), 2),
                "55+": round(random.uniform(75, 90), 2)
            },
            primary_segment="25-34",
            segment_percentage=random.uniform(25, 35)
        )
        self.db.add(age_demo)

        # Reading device demographics
        device_demo = AudienceDemographics(
            author_id=author.id,
            ebook_id=None,
            analysis_date=analysis_date,
            period=MetricPeriod.MONTHLY,
            demographic_type=DemographicType.READING_DEVICE,
            demographic_data={
                "mobile": random.randint(50, 70),
                "tablet": random.randint(20, 30),
                "desktop": random.randint(10, 20),
                "e-reader": random.randint(5, 15)
            },
            primary_segment="mobile",
            segment_percentage=random.uniform(50, 70)
        )
        self.db.add(device_demo)

        # Reading time demographics
        time_demo = AudienceDemographics(
            author_id=author.id,
            ebook_id=None,
            analysis_date=analysis_date,
            period=MetricPeriod.MONTHLY,
            demographic_type=DemographicType.READING_TIME,
            demographic_data={
                "morning": random.randint(15, 25),
                "afternoon": random.randint(20, 30),
                "evening": random.randint(35, 45),
                "night": random.randint(10, 20)
            },
            primary_segment="evening",
            segment_percentage=random.uniform(35, 45)
        )
        self.db.add(time_demo)

    async def create_genre_analysis(self, author: IndieAuthor, books: list):
        """Create genre analysis data."""
        # Get unique genres from books
        genres = set(book.genre for book in books if book.genre)

        if not genres:
            genres = {random.choice(self.genres)}

        analysis_date = date.today()

        for genre in genres:
            author_books = sum(1 for book in books if book.genre == genre)
            author_borrows = random.randint(100, 300)

            analysis = GenreAnalysis(
                author_id=author.id,
                genre=genre,
                analysis_date=analysis_date,
                period=MetricPeriod.MONTHLY,
                author_books_in_genre=author_books,
                author_total_borrows=author_borrows,
                author_avg_rating=random.uniform(3.8, 4.7),
                author_genre_rank=random.randint(1, 50),
                genre_total_books=random.randint(200, 1000),
                genre_avg_borrows=random.uniform(50, 150),
                genre_avg_rating=random.uniform(3.5, 4.3),
                genre_top_10_avg_borrows=random.uniform(300, 800),
                percentile_rank=random.uniform(60, 95),
                competitive_index=random.uniform(0.8, 1.5),
                genre_growth_rate=random.uniform(-5, 15),
                genre_saturation=random.uniform(0.3, 0.8),
                opportunity_score=random.uniform(0.5, 0.9),
                trending_keywords=[
                    f"keyword_{i}" for i in range(random.randint(3, 8))
                ]
            )

            self.db.add(analysis)

    async def create_recommendations(self, author: IndieAuthor, books: list):
        """Create AI-powered recommendations."""
        recommendations = []

        # Recommendation 1: Promotion timing
        rec1 = RecommendationEngine(
            author_id=author.id,
            ebook_id=None,
            recommendation_type=RecommendationType.PROMOTION,
            priority=1,
            title="Optimal Promotion Timing Identified",
            description="Analysis shows your readers are most active on weekends between "
                       "7-9 PM. Schedule promotional activities during these peak times "
                       "for maximum visibility.",
            action_items=[
                "Schedule social media posts for Friday-Sunday evenings",
                "Run weekend-only promotional discounts",
                "Send newsletter announcements on Friday afternoons"
            ],
            data_points={
                "peak_day": "Saturday",
                "peak_hour": "20:00",
                "engagement_increase": "45%"
            },
            expected_impact="15-25% increase in borrow rate during promotional periods",
            confidence_score=0.87,
            is_active=True,
            generated_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 5)),
            expires_at=datetime.now(timezone.utc) + timedelta(days=25)
        )
        recommendations.append(rec1)

        # Recommendation 2: Content improvement
        if books:
            book = random.choice(books)
            rec2 = RecommendationEngine(
                author_id=author.id,
                ebook_id=book.id,
                recommendation_type=RecommendationType.CONTENT,
                priority=2,
                title=f"Improve Early Engagement for '{book.title}'",
                description="Readers show a 25% drop-off in the first 20% of this book. "
                          "Consider revising the opening chapters to improve hook and pacing.",
                action_items=[
                    "Review reader feedback for chapter 1-3",
                    "Strengthen opening hook in first pages",
                    "Consider adding more action in early chapters"
                ],
                data_points={
                    "dropout_point": "18%",
                    "completion_rate": "62%",
                    "target_completion": "75%"
                },
                expected_impact="Could improve completion rate by 10-15%",
                confidence_score=0.73,
                is_active=True,
                generated_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 3)),
                expires_at=datetime.now(timezone.utc) + timedelta(days=28)
            )
            recommendations.append(rec2)

        # Recommendation 3: Genre targeting
        rec3 = RecommendationEngine(
            author_id=author.id,
            ebook_id=None,
            recommendation_type=RecommendationType.GENRE,
            priority=3,
            title="Expand into Growing Genre Category",
            description="The 'Cozy Mystery' sub-genre shows 23% growth with lower competition. "
                       "Your writing style aligns well with this category.",
            action_items=[
                "Research top cozy mystery titles on platform",
                "Consider writing a cozy mystery for next release",
                "Add cozy mystery tags to relevant existing works"
            ],
            data_points={
                "genre_growth": "23%",
                "competition_level": "low",
                "style_match": "85%"
            },
            expected_impact="Access to growing reader segment with less competition",
            confidence_score=0.68,
            is_active=True,
            generated_at=datetime.now(timezone.utc) - timedelta(days=random.randint(2, 7)),
            expires_at=datetime.now(timezone.utc) + timedelta(days=30)
        )
        recommendations.append(rec3)

        # Recommendation 4: Pricing strategy
        rec4 = RecommendationEngine(
            author_id=author.id,
            ebook_id=None,
            recommendation_type=RecommendationType.PRICING,
            priority=4,
            title="Royalty Optimization Opportunity",
            description="Your borrow-to-review ratio is excellent. Consider strategies to "
                       "increase visibility which typically converts to higher borrows.",
            action_items=[
                "Request featured placement for top-performing title",
                "Engage more with reader reviews and comments",
                "Build author newsletter for direct reader connection"
            ],
            data_points={
                "review_rate": "8.5%",
                "avg_rating": "4.6",
                "visibility_score": "medium"
            },
            expected_impact="20-30% increase in monthly borrows",
            confidence_score=0.79,
            is_active=True,
            generated_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 4)),
            expires_at=datetime.now(timezone.utc) + timedelta(days=27)
        )
        recommendations.append(rec4)

        for rec in recommendations:
            self.db.add(rec)


async def main():
    """Main seeding function."""
    async with async_session_maker() as session:
        seeder = IndieAnalyticsSeeder(session)
        await seeder.seed_all()


if __name__ == "__main__":
    print("=" * 60)
    print("Indie Analytics Seeder")
    print("=" * 60)
    asyncio.run(main())
