"""
Analytics Aggregation Service
Populates AuthorMetrics and BookAnalytics from borrow/transaction data.
"""
from datetime import date
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_analytics import (
    AuthorDashboard,
    AuthorMetrics,
    BookAnalytics,
    MetricPeriod,
    PerformanceTrend,
)
from ..models.indie_author import IndieEbook, RoyaltyTransaction


def _period_enum(period: str) -> MetricPeriod:
    return MetricPeriod(period.lower())


async def _get_or_create_dashboard(db: AsyncSession, author_id: int) -> int:
    """Get the author's dashboard ID, creating one if it doesn't exist."""
    result = await db.execute(
        select(AuthorDashboard.id).where(AuthorDashboard.author_id == author_id)
    )
    dashboard_id = result.scalar_one_or_none()
    if dashboard_id is not None:
        return dashboard_id

    dashboard = AuthorDashboard(author_id=author_id)
    db.add(dashboard)
    await db.flush()
    return dashboard.id


async def aggregate_author_metrics(
    db: AsyncSession,
    author_id: int,
    start_date: date,
    end_date: date,
    period: str = "monthly",
) -> AuthorMetrics:
    ebook_result = await db.execute(
        select(IndieEbook.id).where(IndieEbook.author_id == author_id)
    )
    ebook_ids = [r[0] for r in ebook_result.all()]

    total_borrows = 0
    total_royalties = 0.0
    if ebook_ids:
        borrow_result = await db.execute(
            select(func.count(RoyaltyTransaction.id)).where(
                RoyaltyTransaction.author_id == author_id,
                RoyaltyTransaction.transaction_date >= start_date,
                RoyaltyTransaction.transaction_date <= end_date,
            )
        )
        total_borrows = borrow_result.scalar() or 0

        royalty_result = await db.execute(
            select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0)).where(
                RoyaltyTransaction.author_id == author_id,
                RoyaltyTransaction.transaction_date >= start_date,
                RoyaltyTransaction.transaction_date <= end_date,
            )
        )
        total_royalties = float(royalty_result.scalar() or 0)

    dashboard_id = await _get_or_create_dashboard(db, author_id)

    existing = await db.execute(
        select(AuthorMetrics).where(
            AuthorMetrics.author_id == author_id,
            AuthorMetrics.period == _period_enum(period),
            AuthorMetrics.start_date == start_date,
            AuthorMetrics.end_date == end_date,
        )
    )
    metrics = existing.scalar_one_or_none()

    if metrics:
        metrics.total_borrows = total_borrows
        metrics.total_royalties = total_royalties
    else:
        metrics = AuthorMetrics(
            dashboard_id=dashboard_id,
            author_id=author_id,
            period=_period_enum(period),
            start_date=start_date,
            end_date=end_date,
            total_borrows=total_borrows,
            total_royalties=total_royalties,
            unique_readers=total_borrows,
            avg_royalty_per_book=total_royalties / max(total_borrows, 1),
            trend=PerformanceTrend.STABLE,
        )
        db.add(metrics)

    await db.flush()
    return metrics


async def aggregate_book_analytics(
    db: AsyncSession,
    ebook_id: int,
    author_id: int,
    start_date: date,
    end_date: date,
    period: str = "monthly",
) -> BookAnalytics:
    borrow_result = await db.execute(
        select(func.count(RoyaltyTransaction.id)).where(
            RoyaltyTransaction.ebook_id == ebook_id,
            RoyaltyTransaction.transaction_date >= start_date,
            RoyaltyTransaction.transaction_date <= end_date,
        )
    )
    total_borrows = borrow_result.scalar() or 0

    existing = await db.execute(
        select(BookAnalytics).where(
            BookAnalytics.ebook_id == ebook_id,
            BookAnalytics.period == _period_enum(period),
            BookAnalytics.start_date == start_date,
            BookAnalytics.end_date == end_date,
        )
    )
    analytics = existing.scalar_one_or_none()

    if analytics:
        analytics.total_borrows = total_borrows
    else:
        analytics = BookAnalytics(
            ebook_id=ebook_id,
            author_id=author_id,
            period=_period_enum(period),
            start_date=start_date,
            end_date=end_date,
            total_borrows=total_borrows,
            unique_readers=total_borrows,
        )
        db.add(analytics)

    await db.flush()
    return analytics


async def aggregate_all_authors(
    db: AsyncSession,
    start_date: date,
    end_date: date,
    period: str = "monthly",
) -> int:
    from ..models.indie_author import IndieAuthor

    authors_result = await db.execute(
        select(IndieAuthor.id).where(IndieAuthor.approved_books > 0)
    )
    author_ids = [r[0] for r in authors_result.all()]

    for author_id in author_ids:
        await aggregate_author_metrics(db, author_id, start_date, end_date, period)
        ebook_result = await db.execute(
            select(IndieEbook.id).where(IndieEbook.author_id == author_id)
        )
        for (ebook_id,) in ebook_result.all():
            await aggregate_book_analytics(
                db, ebook_id, author_id, start_date, end_date, period
            )

    await db.commit()
    return len(author_ids)
