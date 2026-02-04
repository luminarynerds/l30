"""
Advanced Analytics Service

Provides detailed analytics for authors and admins:
- Trending books and seasonal patterns
- Growth trends and projections
- Reader demographics and engagement
- Performance benchmarking
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List
from collections import defaultdict

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    IndieAuthor, IndieEbook, RoyaltyTransaction,
    IndieEbookBorrow
)

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Service for advanced earnings and engagement analytics."""

    @staticmethod
    async def get_trending_books(
        author_id: int,
        db: AsyncSession,
        days: int = 30
    ) -> List[Dict]:
        """Get trending books for an author (most checkouts recently)."""
        cutoff_date = datetime.now(timezone.utc) - timedelta(days=days)

        result = await db.execute(
            select(
                IndieEbook.id,
                IndieEbook.title,
                func.count(RoyaltyTransaction.id).label('checkouts'),
                func.sum(RoyaltyTransaction.amount).label('earnings')
            ).join(
                RoyaltyTransaction,
                RoyaltyTransaction.ebook_id == IndieEbook.id
            ).where(
                and_(
                    IndieEbook.author_id == author_id,
                    RoyaltyTransaction.transaction_date >= cutoff_date
                )
            ).group_by(IndieEbook.id, IndieEbook.title)
            .order_by(func.count(RoyaltyTransaction.id).desc())
        )

        rows = result.all()

        return [
            {
                "ebook_id": row[0],
                "title": row[1],
                "checkouts": row[2] or 0,
                "earnings": float(row[3]) if row[3] else 0.0,
                "growth_period_days": days
            }
            for row in rows
        ]

    @staticmethod
    async def get_earnings_projection(
        author_id: int,
        db: AsyncSession,
        months_ahead: int = 3
    ) -> Dict:
        """Project future earnings based on historical trend."""
        result = await db.execute(
            select(RoyaltyTransaction).join(
                IndieEbook,
                RoyaltyTransaction.ebook_id == IndieEbook.id
            ).where(
                IndieEbook.author_id == author_id
            ).order_by(RoyaltyTransaction.transaction_date.asc())
        )

        transactions = result.scalars().all()

        # Organize by month
        monthly_data = defaultdict(lambda: {"checkouts": 0, "earnings": 0.0})

        for txn in transactions:
            if txn.transaction_date:
                month_key = txn.transaction_date.strftime("%Y-%m")
                monthly_data[month_key]["checkouts"] += 1
                monthly_data[month_key]["earnings"] += txn.amount

        sorted_months = sorted(monthly_data.items())[-6:]

        if len(sorted_months) < 2:
            return {"available": False, "reason": "Not enough historical data"}

        # Simple linear trend
        latest_earnings = sorted_months[-1][1]["earnings"]
        previous_earnings = sorted_months[-2][1]["earnings"]
        monthly_change = latest_earnings - previous_earnings

        projections = []
        for month_offset in range(1, months_ahead + 1):
            projected = latest_earnings + (monthly_change * month_offset)
            projections.append({
                "months_ahead": month_offset,
                "projected_earnings": max(0.0, float(projected))
            })

        return {
            "available": True,
            "basis": "6-month linear trend",
            "latest_month_earnings": float(latest_earnings),
            "monthly_trend": float(monthly_change),
            "projections": projections
        }
