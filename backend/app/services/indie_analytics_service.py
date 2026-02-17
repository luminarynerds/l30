"""
Indie Analytics Service

Business logic for analytics calculations, performance comparisons,
recommendation generation, and data export functionality.
"""

import csv
import json
import logging
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from typing import Dict, List, Optional, Any
from io import StringIO, BytesIO

from sqlalchemy import select, func, and_, or_, desc, case
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi.responses import StreamingResponse, FileResponse

from ..models.indie_author import IndieAuthor, IndieEbook, IndieEbookBorrow, BorrowStatus
from ..models.indie_analytics import (
    AuthorDashboard, AuthorMetrics, BookAnalytics,
    ContentPerformance, AudienceDemographics, GenreAnalysis,
    AnalyticsReport, RecommendationEngine, ExportJob,
    MetricPeriod, PerformanceTrend, DemographicType,
    ReportFormat, ReportStatus, RecommendationType
)

logger = logging.getLogger(__name__)


class IndieAnalyticsService:
    """Service for indie author analytics operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ========================================================================
    # Dashboard & Overview
    # ========================================================================

    async def get_dashboard_overview(self, author_id: int) -> Dict[str, Any]:
        """
        Get complete dashboard overview with current metrics and insights.
        """
        # Get or create dashboard
        query = select(AuthorDashboard).where(AuthorDashboard.author_id == author_id)
        result = await self.db.execute(query)
        dashboard = result.scalar_one_or_none()

        if not dashboard:
            dashboard = AuthorDashboard(author_id=author_id)
            self.db.add(dashboard)
            await self.db.commit()
            await self.db.refresh(dashboard)

        # Get latest metrics
        metrics_query = select(AuthorMetrics).where(
            AuthorMetrics.author_id == author_id
        ).order_by(desc(AuthorMetrics.start_date)).limit(1)

        metrics_result = await self.db.execute(metrics_query)
        latest_metrics = metrics_result.scalar_one_or_none()

        # Get book count
        book_query = select(func.count(IndieEbook.id)).where(IndieEbook.author_id == author_id)
        book_result = await self.db.execute(book_query)
        book_count = book_result.scalar()

        # Get active recommendations count
        rec_query = select(func.count(RecommendationEngine.id)).where(
            and_(
                RecommendationEngine.author_id == author_id,
                RecommendationEngine.is_active == True,
                RecommendationEngine.is_dismissed == False
            )
        )
        rec_result = await self.db.execute(rec_query)
        active_recommendations = rec_result.scalar()

        return {
            "dashboard_id": dashboard.id,
            "config": {
                "default_period": dashboard.default_period,
                "show_revenue": dashboard.show_revenue,
                "show_readership": dashboard.show_readership,
                "show_engagement": dashboard.show_engagement,
                "show_comparisons": dashboard.show_comparisons,
                "widget_config": dashboard.widget_config
            },
            "latest_metrics": self._metrics_to_dict(latest_metrics) if latest_metrics else None,
            "summary": {
                "total_books": book_count,
                "active_recommendations": active_recommendations,
                "last_viewed": dashboard.last_viewed_at.isoformat() if dashboard.last_viewed_at else None
            }
        }

    def _metrics_to_dict(self, metrics: AuthorMetrics) -> Dict[str, Any]:
        """Convert metrics object to dictionary."""
        return {
            "period": metrics.period,
            "start_date": metrics.start_date.isoformat(),
            "end_date": metrics.end_date.isoformat(),
            "total_borrows": metrics.total_borrows,
            "unique_readers": metrics.unique_readers,
            "total_reading_time_minutes": metrics.total_reading_time_minutes,
            "avg_reading_time_minutes": metrics.avg_reading_time_minutes,
            "total_royalties": float(metrics.total_royalties),
            "avg_royalty_per_book": float(metrics.avg_royalty_per_book),
            "completion_rate": metrics.completion_rate,
            "review_count": metrics.review_count,
            "avg_rating": metrics.avg_rating,
            "favorite_count": metrics.favorite_count,
            "borrow_growth_rate": metrics.borrow_growth_rate,
            "reader_growth_rate": metrics.reader_growth_rate,
            "trend": metrics.trend
        }

    # ========================================================================
    # Book Comparison
    # ========================================================================

    async def compare_books(self, ebook_ids: List[int], period: MetricPeriod) -> Dict[str, Any]:
        """
        Compare performance across multiple books.
        """
        comparisons = []

        for ebook_id in ebook_ids:
            # Get book info
            book_query = select(IndieEbook).where(IndieEbook.id == ebook_id)
            book_result = await self.db.execute(book_query)
            book = book_result.scalar_one_or_none()

            if not book:
                continue

            # Get latest analytics for this period
            analytics_query = select(BookAnalytics).where(
                and_(
                    BookAnalytics.ebook_id == ebook_id,
                    BookAnalytics.period == period
                )
            ).order_by(desc(BookAnalytics.start_date)).limit(1)

            analytics_result = await self.db.execute(analytics_query)
            analytics = analytics_result.scalar_one_or_none()

            comparison_data = {
                "ebook_id": ebook_id,
                "title": book.title,
                "genre": book.genre,
                "published_date": book.created_at.date().isoformat() if book.created_at else None
            }

            if analytics:
                comparison_data.update({
                    "total_borrows": analytics.total_borrows,
                    "unique_readers": analytics.unique_readers,
                    "avg_rating": analytics.avg_rating,
                    "completion_rate": analytics.completion_rate,
                    "genre_rank": analytics.genre_rank,
                    "platform_rank": analytics.platform_rank
                })
            else:
                comparison_data.update({
                    "total_borrows": 0,
                    "unique_readers": 0,
                    "avg_rating": 0.0,
                    "completion_rate": 0.0,
                    "genre_rank": None,
                    "platform_rank": None
                })

            comparisons.append(comparison_data)

        # Calculate rankings within comparison set
        comparisons.sort(key=lambda x: x["total_borrows"], reverse=True)
        for idx, comp in enumerate(comparisons, 1):
            comp["comparison_rank"] = idx

        return {
            "period": period,
            "book_count": len(comparisons),
            "comparisons": comparisons
        }

    # ========================================================================
    # Retention Analysis
    # ========================================================================

    async def calculate_retention_metrics(
        self,
        author_id: int,
        ebook_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Calculate reader retention metrics.
        """
        query = select(ContentPerformance).where(
            ContentPerformance.author_id == author_id
        )

        if ebook_id:
            query = query.where(ContentPerformance.ebook_id == ebook_id)

        query = query.order_by(desc(ContentPerformance.analysis_date))
        result = await self.db.execute(query)
        performance_data = result.scalars().all()

        if not performance_data:
            return {
                "message": "No retention data available",
                "retention_metrics": {}
            }

        # Aggregate retention data
        total_records = len(performance_data)
        avg_day_1 = sum(p.day_1_retention for p in performance_data) / total_records
        avg_day_7 = sum(p.day_7_retention for p in performance_data) / total_records
        avg_day_30 = sum(p.day_30_retention for p in performance_data) / total_records

        return {
            "scope": "book" if ebook_id else "author",
            "data_points": total_records,
            "retention_metrics": {
                "day_1_retention": round(avg_day_1, 2),
                "day_7_retention": round(avg_day_7, 2),
                "day_30_retention": round(avg_day_30, 2),
                "retention_curve": {
                    "day_1": round(avg_day_1, 2),
                    "day_7": round(avg_day_7, 2),
                    "day_30": round(avg_day_30, 2)
                }
            },
            "insights": self._generate_retention_insights(avg_day_1, avg_day_7, avg_day_30)
        }

    def _generate_retention_insights(self, day_1: float, day_7: float, day_30: float) -> List[str]:
        """Generate insights from retention data."""
        insights = []

        if day_1 < 40:
            insights.append("Low initial retention - consider improving book opening/hook")
        elif day_1 > 70:
            insights.append("Strong initial retention - readers are engaged from the start")

        if day_7 / day_1 < 0.5 if day_1 > 0 else False:
            insights.append("Significant drop-off in first week - check mid-story engagement")

        if day_30 > 50:
            insights.append("Excellent long-term retention - readers are completing your book")

        return insights

    # ========================================================================
    # Trending Insights
    # ========================================================================

    async def get_trending_insights(self, author_id: int, days: int = 30) -> Dict[str, Any]:
        """
        Get trending insights for author's content.
        """
        cutoff_date = date.today() - timedelta(days=days)

        # Get recent book analytics
        query = select(BookAnalytics).where(
            and_(
                BookAnalytics.author_id == author_id,
                BookAnalytics.start_date >= cutoff_date
            )
        ).order_by(desc(BookAnalytics.total_borrows))

        result = await self.db.execute(query)
        analytics = result.scalars().all()

        if not analytics:
            return {
                "period_days": days,
                "message": "No trending data available"
            }

        # Group by book and calculate trends
        book_performance = {}
        for a in analytics:
            if a.ebook_id not in book_performance:
                book_performance[a.ebook_id] = []
            book_performance[a.ebook_id].append(a)

        trending_up = []
        trending_down = []
        stable = []

        for ebook_id, records in book_performance.items():
            if len(records) < 2:
                continue

            # Sort by date
            records.sort(key=lambda x: x.start_date)
            recent = records[-1]
            older = records[0]

            borrow_change = recent.total_borrows - older.total_borrows
            change_pct = (borrow_change / older.total_borrows * 100) if older.total_borrows > 0 else 0

            book_data = {
                "ebook_id": ebook_id,
                "borrow_change": borrow_change,
                "change_percentage": round(change_pct, 1),
                "current_borrows": recent.total_borrows
            }

            if change_pct > 10:
                trending_up.append(book_data)
            elif change_pct < -10:
                trending_down.append(book_data)
            else:
                stable.append(book_data)

        return {
            "period_days": days,
            "trending_up": sorted(trending_up, key=lambda x: x["change_percentage"], reverse=True),
            "trending_down": sorted(trending_down, key=lambda x: x["change_percentage"]),
            "stable": stable,
            "summary": {
                "books_trending_up": len(trending_up),
                "books_trending_down": len(trending_down),
                "books_stable": len(stable)
            }
        }

    # ========================================================================
    # Report Generation
    # ========================================================================

    async def generate_report(self, report_id: int):
        """
        Generate analytics report in background.
        """
        try:
            # Get report
            query = select(AnalyticsReport).where(AnalyticsReport.id == report_id)
            result = await self.db.execute(query)
            report = result.scalar_one_or_none()

            if not report:
                logger.error(f"Report {report_id} not found")
                return

            # Update status
            report.status = ReportStatus.PROCESSING
            await self.db.commit()

            # Generate based on format
            if report.format == ReportFormat.CSV:
                file_path = await self._generate_csv_report(report)
            elif report.format == ReportFormat.JSON:
                file_path = await self._generate_json_report(report)
            elif report.format == ReportFormat.PDF:
                file_path = await self._generate_pdf_report(report)
            else:
                file_path = await self._generate_csv_report(report)

            # Update report
            report.status = ReportStatus.COMPLETED
            report.file_path = file_path
            report.generated_at = datetime.now(timezone.utc)

            # Calculate file size (simulated)
            report.file_size_bytes = 1024 * 10  # Placeholder

            await self.db.commit()

        except Exception as e:
            logger.error(f"Error generating report {report_id}: {str(e)}")
            report.status = ReportStatus.FAILED
            report.error_message = str(e)
            await self.db.commit()

    async def _generate_csv_report(self, report: AnalyticsReport) -> str:
        """Generate CSV format report."""
        # Get metrics data
        query = select(AuthorMetrics).where(
            and_(
                AuthorMetrics.author_id == report.author_id,
                AuthorMetrics.start_date >= report.start_date,
                AuthorMetrics.end_date <= report.end_date
            )
        ).order_by(AuthorMetrics.start_date)

        result = await self.db.execute(query)
        metrics = result.scalars().all()

        # Generate CSV
        output = StringIO()
        writer = csv.writer(output)

        # Header
        writer.writerow([
            'Period', 'Start Date', 'End Date', 'Total Borrows', 'Unique Readers',
            'Reading Time (min)', 'Total Royalties', 'Completion Rate',
            'Avg Rating', 'Review Count', 'Trend'
        ])

        # Data rows
        for m in metrics:
            writer.writerow([
                m.period, m.start_date, m.end_date, m.total_borrows, m.unique_readers,
                m.total_reading_time_minutes, float(m.total_royalties), m.completion_rate,
                m.avg_rating, m.review_count, m.trend
            ])

        # Simulated file path (in production, would save to storage)
        file_path = f"/tmp/reports/author_{report.author_id}_report_{report.id}.csv"

        return file_path

    async def _generate_json_report(self, report: AnalyticsReport) -> str:
        """Generate JSON format report."""
        # Get metrics data
        query = select(AuthorMetrics).where(
            and_(
                AuthorMetrics.author_id == report.author_id,
                AuthorMetrics.start_date >= report.start_date,
                AuthorMetrics.end_date <= report.end_date
            )
        ).order_by(AuthorMetrics.start_date)

        result = await self.db.execute(query)
        metrics = result.scalars().all()

        # Convert to JSON structure
        data = {
            "report_info": {
                "report_id": report.id,
                "report_name": report.report_name,
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "period": {
                    "start_date": report.start_date.isoformat(),
                    "end_date": report.end_date.isoformat()
                }
            },
            "metrics": [self._metrics_to_dict(m) for m in metrics]
        }

        file_path = f"/tmp/reports/author_{report.author_id}_report_{report.id}.json"

        return file_path

    async def _generate_pdf_report(self, report: AnalyticsReport) -> str:
        """Generate PDF format report (placeholder)."""
        # In production, would use reportlab or similar
        # For now, just return a placeholder path
        file_path = f"/tmp/reports/author_{report.author_id}_report_{report.id}.pdf"
        return file_path

    async def serve_report_file(self, report: AnalyticsReport):
        """Serve report file for download."""
        # In production, would read from actual storage
        # For now, generate on-the-fly

        if report.format == ReportFormat.CSV:
            content = await self._generate_csv_content(report)
            media_type = "text/csv"
            filename = f"analytics_report_{report.id}.csv"
        elif report.format == ReportFormat.JSON:
            content = await self._generate_json_content(report)
            media_type = "application/json"
            filename = f"analytics_report_{report.id}.json"
        else:
            raise ValueError(f"Unsupported format: {report.format}")

        return StreamingResponse(
            iter([content]),
            media_type=media_type,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    async def _generate_csv_content(self, report: AnalyticsReport) -> str:
        """Generate CSV content for download."""
        query = select(AuthorMetrics).where(
            and_(
                AuthorMetrics.author_id == report.author_id,
                AuthorMetrics.start_date >= report.start_date,
                AuthorMetrics.end_date <= report.end_date
            )
        ).order_by(AuthorMetrics.start_date)

        result = await self.db.execute(query)
        metrics = result.scalars().all()

        output = StringIO()
        writer = csv.writer(output)

        writer.writerow([
            'Period', 'Start Date', 'End Date', 'Total Borrows', 'Unique Readers',
            'Reading Time', 'Royalties', 'Completion Rate', 'Avg Rating', 'Reviews'
        ])

        for m in metrics:
            writer.writerow([
                m.period, m.start_date, m.end_date, m.total_borrows, m.unique_readers,
                m.total_reading_time_minutes, float(m.total_royalties), m.completion_rate,
                m.avg_rating, m.review_count
            ])

        return output.getvalue()

    async def _generate_json_content(self, report: AnalyticsReport) -> str:
        """Generate JSON content for download."""
        query = select(AuthorMetrics).where(
            and_(
                AuthorMetrics.author_id == report.author_id,
                AuthorMetrics.start_date >= report.start_date,
                AuthorMetrics.end_date <= report.end_date
            )
        ).order_by(AuthorMetrics.start_date)

        result = await self.db.execute(query)
        metrics = result.scalars().all()

        data = {
            "report": {
                "id": report.id,
                "name": report.report_name,
                "period": {
                    "start": report.start_date.isoformat(),
                    "end": report.end_date.isoformat()
                }
            },
            "metrics": [self._metrics_to_dict(m) for m in metrics]
        }

        return json.dumps(data, indent=2)

    # ========================================================================
    # Recommendations
    # ========================================================================

    async def generate_recommendations(self, author_id: int):
        """
        Generate AI-powered recommendations for author.
        """
        try:
            # Deactivate old recommendations
            query = select(RecommendationEngine).where(
                RecommendationEngine.author_id == author_id
            )
            result = await self.db.execute(query)
            old_recs = result.scalars().all()

            for rec in old_recs:
                if rec.is_active and not rec.is_read:
                    rec.is_active = False

            # Get recent metrics
            metrics_query = select(AuthorMetrics).where(
                AuthorMetrics.author_id == author_id
            ).order_by(desc(AuthorMetrics.start_date)).limit(3)

            metrics_result = await self.db.execute(metrics_query)
            recent_metrics = metrics_result.scalars().all()

            if not recent_metrics:
                return

            # Analyze trends and generate recommendations
            recommendations = []

            # Check for declining borrows
            if len(recent_metrics) >= 2:
                latest = recent_metrics[0]
                previous = recent_metrics[1]

                if latest.borrow_growth_rate < -10:
                    recommendations.append(
                        self._create_recommendation(
                            author_id=author_id,
                            rec_type=RecommendationType.PROMOTION,
                            title="Increase Promotional Activity",
                            description="Your borrow rate has decreased by "
                                      f"{abs(latest.borrow_growth_rate):.1f}% in the last period. "
                                      "Consider running a promotion or updating book descriptions.",
                            priority=1,
                            confidence=0.85,
                            data_points={
                                "growth_rate": latest.borrow_growth_rate,
                                "previous_borrows": previous.total_borrows,
                                "current_borrows": latest.total_borrows
                            },
                            expected_impact="Could increase borrows by 15-25%"
                        )
                    )

            # Check completion rate
            latest = recent_metrics[0]
            if latest.completion_rate < 50:
                recommendations.append(
                    self._create_recommendation(
                        author_id=author_id,
                        rec_type=RecommendationType.CONTENT,
                        title="Improve Reader Completion Rate",
                        description=f"Only {latest.completion_rate:.1f}% of readers are "
                                  "completing your books. Consider reviewing pacing and "
                                  "reader feedback.",
                        priority=2,
                        confidence=0.75,
                        data_points={
                            "completion_rate": latest.completion_rate,
                            "abandon_rate": 100 - latest.completion_rate
                        },
                        expected_impact="Higher completion rates lead to better reviews"
                    )
                )

            # Save recommendations
            for rec in recommendations:
                self.db.add(rec)

            await self.db.commit()

        except Exception as e:
            logger.error(f"Error generating recommendations for author {author_id}: {str(e)}")
            await self.db.rollback()

    def _create_recommendation(
        self,
        author_id: int,
        rec_type: RecommendationType,
        title: str,
        description: str,
        priority: int,
        confidence: float,
        data_points: Dict[str, Any],
        expected_impact: str,
        ebook_id: Optional[int] = None
    ) -> RecommendationEngine:
        """Create a recommendation object."""
        return RecommendationEngine(
            author_id=author_id,
            ebook_id=ebook_id,
            recommendation_type=rec_type,
            priority=priority,
            title=title,
            description=description,
            confidence_score=confidence,
            data_points=data_points,
            expected_impact=expected_impact,
            expires_at=datetime.now(timezone.utc) + timedelta(days=30)
        )

    # ========================================================================
    # Data Export
    # ========================================================================

    async def export_data(
        self,
        author_id: int,
        start_date: date,
        end_date: date,
        format: ReportFormat
    ) -> Dict[str, Any]:
        """
        Export raw analytics data.
        """
        # Get all metrics in date range
        query = select(AuthorMetrics).where(
            and_(
                AuthorMetrics.author_id == author_id,
                AuthorMetrics.start_date >= start_date,
                AuthorMetrics.end_date <= end_date
            )
        ).order_by(AuthorMetrics.start_date)

        result = await self.db.execute(query)
        metrics = result.scalars().all()

        if format == ReportFormat.CSV:
            return await self._export_csv_immediate(metrics)
        elif format == ReportFormat.JSON:
            return await self._export_json_immediate(metrics)
        else:
            raise ValueError(f"Unsupported export format: {format}")

    async def _export_csv_immediate(self, metrics: List[AuthorMetrics]) -> StreamingResponse:
        """Export metrics as CSV for immediate download."""
        output = StringIO()
        writer = csv.writer(output)

        writer.writerow([
            'Period', 'Start Date', 'End Date', 'Borrows', 'Readers',
            'Reading Minutes', 'Royalties', 'Completion %', 'Rating', 'Reviews'
        ])

        for m in metrics:
            writer.writerow([
                m.period, m.start_date, m.end_date, m.total_borrows, m.unique_readers,
                m.total_reading_time_minutes, float(m.total_royalties), m.completion_rate,
                m.avg_rating, m.review_count
            ])

        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=analytics_export.csv"}
        )

    async def _export_json_immediate(self, metrics: List[AuthorMetrics]) -> Dict[str, Any]:
        """Export metrics as JSON."""
        return {
            "export_date": datetime.now(timezone.utc).isoformat(),
            "record_count": len(metrics),
            "data": [self._metrics_to_dict(m) for m in metrics]
        }
