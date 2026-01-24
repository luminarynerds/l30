"""
Analytics Service for LSC Library.
Provides circulation, reading, patron engagement, and collection health analytics.
Ported from Atlas with improvements and caching.
"""

import logging
from datetime import date, datetime, timedelta
from typing import Any, Dict, Optional

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import (CatalogItem, Checkout, CheckoutStatus, Fine, FineStatus,
                      Hold, HoldStatus, ItemCopy, ReadingLogEntry,
                      ReadingRegistration, User, UserRole)
from ..schemas.analytics import (CirculationStats, CollectionHealthStats,
                                 DormancyBreakdown, FineStats,
                                 PatronEngagementStats, ReadingStats,
                                 StatsMetadata, TrendData)

logger = logging.getLogger(__name__)


class AnalyticsCache:
    """Simple in-memory cache for analytics data."""

    def __init__(self, ttl_seconds: int = 300):
        self._cache: Dict[str, tuple[Any, datetime]] = {}
        self._ttl = ttl_seconds

    def get(self, key: str) -> Optional[Any]:
        """Get cached value if not expired."""
        if key in self._cache:
            value, timestamp = self._cache[key]
            if (datetime.utcnow() - timestamp).total_seconds() < self._ttl:
                return value
            else:
                del self._cache[key]
        return None

    def set(self, key: str, value: Any) -> None:
        """Cache a value with current timestamp."""
        self._cache[key] = (value, datetime.utcnow())

    def clear(self) -> None:
        """Clear all cached values."""
        self._cache.clear()


# Global cache instance (5-minute TTL)
_analytics_cache = AnalyticsCache(ttl_seconds=300)


class CirculationAnalytics:
    """Circulation analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(
        self, days: int = 30, use_cache: bool = True
    ) -> CirculationStats:
        """
        Get circulation statistics for the specified period.

        Args:
            days: Number of days to analyze (default 30)
            use_cache: Use cached results if available (default True)

        Returns:
            CirculationStats with metrics and trends
        """
        cache_key = f"circulation_stats_{days}"

        if use_cache:
            cached = _analytics_cache.get(cache_key)
            if cached:
                return cached

        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)

        # Previous period for trend calculation
        previous_start = start_date - timedelta(days=days)

        # Current period checkouts
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.checked_out_at >= start_date
                )
            )
            total_checkouts = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total checkouts: {e}")
            total_checkouts = 0

        # Previous period checkouts for trend
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    and_(
                        Checkout.checked_out_at >= previous_start,
                        Checkout.checked_out_at < start_date,
                    )
                )
            )
            previous_checkouts = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get previous checkouts: {e}")
            previous_checkouts = 0

        # Active checkouts (currently checked out)
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.status == CheckoutStatus.active
                )
            )
            active_checkouts = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get active checkouts: {e}")
            active_checkouts = 0

        # Today's checkouts
        today_start = datetime.combine(date.today(), datetime.min.time())
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.checked_out_at >= today_start
                )
            )
            checkouts_today = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get checkouts today: {e}")
            checkouts_today = 0

        # Today's returns
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.returned_at >= today_start
                )
            )
            returns_today = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get returns today: {e}")
            returns_today = 0

        # Overdue items
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    and_(
                        Checkout.status == CheckoutStatus.active,
                        Checkout.due_date < datetime.utcnow(),
                    )
                )
            )
            overdue_count = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get overdue count: {e}")
            overdue_count = 0

        # Previous period overdue for trend
        try:
            previous_end = start_date
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    and_(
                        Checkout.checked_out_at < start_date,
                        Checkout.due_date < previous_end,
                        or_(
                            Checkout.status == CheckoutStatus.active,
                            and_(
                                Checkout.returned_at.isnot(None),
                                Checkout.returned_at > Checkout.due_date,
                            ),
                        ),
                    )
                )
            )
            previous_overdue = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get previous overdue: {e}")
            previous_overdue = 0

        # Unique patrons
        try:
            result = await self.db.execute(
                select(func.count(func.distinct(Checkout.user_id))).where(
                    Checkout.checked_out_at >= start_date
                )
            )
            unique_patrons = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get unique patrons: {e}")
            unique_patrons = 0

        # Total items for turnover calculation
        try:
            result = await self.db.execute(select(func.count(ItemCopy.id)))
            total_items = result.scalar() or 1  # Avoid division by zero
        except Exception as e:
            logger.warning(f"Failed to get total items: {e}")
            total_items = 1

        # Calculate metrics
        avg_daily = total_checkouts / max(days, 1)
        turnover_rate = (
            (total_checkouts / total_items) * 100 if total_items > 0 else 0.0
        )

        # Calculate trends
        checkout_trend = TrendData.calculate(total_checkouts, previous_checkouts)
        overdue_trend = TrendData.calculate(overdue_count, previous_overdue)

        stats = CirculationStats(
            total_checkouts=total_checkouts,
            active_checkouts=active_checkouts,
            checkouts_today=checkouts_today,
            returns_today=returns_today,
            overdue_count=overdue_count,
            checkout_trend=checkout_trend,
            overdue_trend=overdue_trend,
            unique_patrons=unique_patrons,
            avg_daily_checkouts=round(avg_daily, 2),
            turnover_rate=round(turnover_rate, 2),
            metadata=StatsMetadata(
                generated_at=datetime.utcnow(),
                cached=False,
                cache_ttl=300,
                time_window=f"{days}d",
            ),
        )

        if use_cache:
            _analytics_cache.set(cache_key, stats)

        return stats


class ReadingAnalytics:
    """Reading activity analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, days: int = 30, use_cache: bool = True) -> ReadingStats:
        """
        Get reading activity statistics.

        Args:
            days: Number of days to analyze (0 = all time)
            use_cache: Use cached results if available

        Returns:
            ReadingStats with reading metrics
        """
        cache_key = f"reading_stats_{days}"

        if use_cache:
            cached = _analytics_cache.get(cache_key)
            if cached:
                return cached

        # Calculate date filter
        if days > 0:
            start_date = datetime.utcnow() - timedelta(days=days)
            previous_start = start_date - timedelta(days=days)
            date_filter = ReadingLogEntry.logged_at >= start_date
            prev_date_filter = and_(
                ReadingLogEntry.logged_at >= previous_start,
                ReadingLogEntry.logged_at < start_date,
            )
        else:
            date_filter = True  # All time
            prev_date_filter = False

        # Total minutes read
        try:
            result = await self.db.execute(
                select(func.sum(ReadingLogEntry.minutes_read)).where(date_filter)
            )
            total_minutes = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total minutes: {e}")
            total_minutes = 0

        # Previous period minutes for trend
        try:
            if days > 0:
                result = await self.db.execute(
                    select(func.sum(ReadingLogEntry.minutes_read)).where(
                        prev_date_filter
                    )
                )
                previous_minutes = result.scalar() or 0
            else:
                previous_minutes = 0
        except Exception as e:
            logger.warning(f"Failed to get previous minutes: {e}")
            previous_minutes = 0

        # Total books completed
        try:
            result = await self.db.execute(
                select(func.sum(ReadingLogEntry.books_read)).where(date_filter)
            )
            total_books = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total books: {e}")
            total_books = 0

        # Previous period books for trend
        try:
            if days > 0:
                result = await self.db.execute(
                    select(func.sum(ReadingLogEntry.books_read)).where(prev_date_filter)
                )
                previous_books = result.scalar() or 0
            else:
                previous_books = 0
        except Exception as e:
            logger.warning(f"Failed to get previous books: {e}")
            previous_books = 0

        # Total pages read
        try:
            result = await self.db.execute(
                select(func.sum(ReadingLogEntry.pages_read)).where(date_filter)
            )
            total_pages = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total pages: {e}")
            total_pages = 0

        # Total participants (distinct users)
        try:
            result = await self.db.execute(
                select(func.count(func.distinct(ReadingRegistration.user_id)))
            )
            total_participants = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total participants: {e}")
            total_participants = 0

        # Total sessions for averages
        try:
            result = await self.db.execute(
                select(func.count(ReadingLogEntry.id)).where(date_filter)
            )
            total_sessions = result.scalar() or 1  # Avoid division by zero
        except Exception as e:
            logger.warning(f"Failed to get total sessions: {e}")
            total_sessions = 1

        # Average rating
        try:
            result = await self.db.execute(
                select(func.avg(ReadingLogEntry.rating)).where(
                    and_(date_filter, ReadingLogEntry.rating.isnot(None))
                )
            )
            avg_rating = result.scalar()
            avg_rating = round(float(avg_rating), 2) if avg_rating else None
        except Exception as e:
            logger.warning(f"Failed to get average rating: {e}")
            avg_rating = None

        # Calculate metrics
        avg_minutes_per_session = total_minutes / max(total_sessions, 1)
        avg_pages_per_session = total_pages / max(total_sessions, 1)

        # Calculate trends
        minutes_trend = (
            TrendData.calculate(total_minutes, previous_minutes) if days > 0 else None
        )
        books_trend = (
            TrendData.calculate(total_books, previous_books) if days > 0 else None
        )

        stats = ReadingStats(
            total_minutes_read=total_minutes,
            total_books_completed=total_books,
            total_pages_read=total_pages,
            total_participants=total_participants,
            avg_minutes_per_session=round(avg_minutes_per_session, 2),
            avg_pages_per_session=round(avg_pages_per_session, 2),
            avg_rating=avg_rating,
            minutes_trend=minutes_trend,
            books_trend=books_trend,
            metadata=StatsMetadata(
                generated_at=datetime.utcnow(),
                cached=False,
                cache_ttl=300,
                time_window=f"{days}d" if days > 0 else "all",
            ),
        )

        if use_cache:
            _analytics_cache.set(cache_key, stats)

        return stats


class PatronEngagementAnalytics:
    """Patron engagement analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(
        self, days: int = 30, use_cache: bool = True
    ) -> PatronEngagementStats:
        """
        Get patron engagement statistics.

        Args:
            days: Number of days for activity window
            use_cache: Use cached results if available

        Returns:
            PatronEngagementStats with engagement metrics
        """
        cache_key = f"patron_engagement_stats_{days}"

        if use_cache:
            cached = _analytics_cache.get(cache_key)
            if cached:
                return cached

        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        previous_start = start_date - timedelta(days=days)
        dormant_cutoff = end_date - timedelta(days=180)

        # Total patrons (exclude CHILD role for this metric)
        try:
            result = await self.db.execute(
                select(func.count(User.id)).where(
                    and_(
                        User.is_active == True,
                        User.role.in_(
                            [UserRole.PATRON, UserRole.ADMIN, UserRole.STAFF]
                        ),
                    )
                )
            )
            total_patrons = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total patrons: {e}")
            total_patrons = 0

        # Active patrons (with checkout activity in period)
        try:
            result = await self.db.execute(
                select(func.count(func.distinct(Checkout.user_id))).where(
                    Checkout.checked_out_at >= start_date
                )
            )
            active_patrons = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get active patrons: {e}")
            active_patrons = 0

        # Previous period active for trend
        try:
            result = await self.db.execute(
                select(func.count(func.distinct(Checkout.user_id))).where(
                    and_(
                        Checkout.checked_out_at >= previous_start,
                        Checkout.checked_out_at < start_date,
                    )
                )
            )
            previous_active = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get previous active patrons: {e}")
            previous_active = 0

        # New patrons (registered in period)
        try:
            result = await self.db.execute(
                select(func.count(User.id)).where(
                    and_(
                        User.created_at >= start_date,
                        User.role.in_([UserRole.PATRON, UserRole.CHILD]),
                    )
                )
            )
            new_patrons = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get new patrons: {e}")
            new_patrons = 0

        # Previous period new patrons for trend
        try:
            result = await self.db.execute(
                select(func.count(User.id)).where(
                    and_(
                        User.created_at >= previous_start,
                        User.created_at < start_date,
                        User.role.in_([UserRole.PATRON, UserRole.CHILD]),
                    )
                )
            )
            previous_new = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get previous new patrons: {e}")
            previous_new = 0

        # Dormant patrons (no activity in 180+ days)
        try:
            # Get users with no checkouts after dormant_cutoff
            result = await self.db.execute(
                select(func.count(User.id)).where(
                    and_(
                        User.is_active == True,
                        User.role.in_([UserRole.PATRON, UserRole.CHILD]),
                        ~User.id.in_(
                            select(Checkout.user_id).where(
                                Checkout.checked_out_at >= dormant_cutoff
                            )
                        ),
                    )
                )
            )
            dormant_patrons = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get dormant patrons: {e}")
            dormant_patrons = 0

        # Calculate metrics
        engagement_rate = (active_patrons / max(total_patrons, 1)) * 100
        avg_checkouts = 0.0

        # Average checkouts per active patron
        try:
            result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.checked_out_at >= start_date
                )
            )
            total_checkouts = result.scalar() or 0
            avg_checkouts = total_checkouts / max(active_patrons, 1)
        except Exception as e:
            logger.warning(f"Failed to calculate avg checkouts: {e}")

        # Retention rate (active this period who were active last period)
        retention_rate = (
            (previous_active / max(total_patrons, 1)) * 100
            if previous_active > 0
            else 0.0
        )

        # Calculate trends
        engagement_trend = TrendData.calculate(active_patrons, previous_active)
        new_patrons_trend = TrendData.calculate(new_patrons, previous_new)

        stats = PatronEngagementStats(
            total_patrons=total_patrons,
            active_patrons=active_patrons,
            new_patrons=new_patrons,
            dormant_patrons=dormant_patrons,
            engagement_rate=round(engagement_rate, 2),
            avg_checkouts_per_patron=round(avg_checkouts, 2),
            retention_rate=round(retention_rate, 2),
            engagement_trend=engagement_trend,
            new_patrons_trend=new_patrons_trend,
            metadata=StatsMetadata(
                generated_at=datetime.utcnow(),
                cached=False,
                cache_ttl=300,
                time_window=f"{days}d",
            ),
        )

        if use_cache:
            _analytics_cache.set(cache_key, stats)

        return stats


class CollectionHealthAnalytics:
    """Collection health analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, use_cache: bool = True) -> CollectionHealthStats:
        """
        Get collection health statistics.

        Args:
            use_cache: Use cached results if available

        Returns:
            CollectionHealthStats with collection metrics
        """
        cache_key = "collection_health_stats"

        if use_cache:
            cached = _analytics_cache.get(cache_key)
            if cached:
                return cached

        now = datetime.utcnow()
        active_cutoff = now - timedelta(days=90)
        drifting_cutoff = now - timedelta(days=180)

        # Total items
        try:
            result = await self.db.execute(select(func.count(ItemCopy.id)))
            total_items = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get total items: {e}")
            total_items = 0

        # Available items
        try:
            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    ItemCopy.last_checkout_date.is_(None)
                )
            )
            total_available = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get available items: {e}")
            total_available = 0

        # Active items (checkout < 90 days ago)
        try:
            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    ItemCopy.last_checkout_date >= active_cutoff
                )
            )
            active_count = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get active items: {e}")
            active_count = 0

        # Drifting items (checkout 90-180 days ago)
        try:
            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    and_(
                        ItemCopy.last_checkout_date < active_cutoff,
                        ItemCopy.last_checkout_date >= drifting_cutoff,
                    )
                )
            )
            drifting_count = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get drifting items: {e}")
            drifting_count = 0

        # Dormant items (no checkout in 180+ days or never)
        try:
            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    or_(
                        ItemCopy.last_checkout_date < drifting_cutoff,
                        ItemCopy.last_checkout_date.is_(None),
                    )
                )
            )
            dormant_count = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get dormant items: {e}")
            dormant_count = 0

        # Calculate percentages
        total_for_percentage = max(total_items, 1)
        active_pct = (active_count / total_for_percentage) * 100
        drifting_pct = (drifting_count / total_for_percentage) * 100
        dormant_pct = (dormant_count / total_for_percentage) * 100

        # Never checked out
        try:
            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    ItemCopy.last_checkout_date.is_(None)
                )
            )
            never_checked_out = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get never checked out: {e}")
            never_checked_out = 0

        # Damaged items (items in DAMAGED condition)
        try:
            from ..models.inventory import ItemCondition

            result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    ItemCopy.condition == ItemCondition.DAMAGED
                )
            )
            damaged_items = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get damaged items: {e}")
            damaged_items = 0

        # Missing items (items in WITHDRAWN condition or lost checkouts)
        try:
            from ..models.inventory import ItemCondition

            # Count withdrawn items (marked as withdrawn from collection)
            withdrawn_result = await self.db.execute(
                select(func.count(ItemCopy.id)).where(
                    ItemCopy.condition == ItemCondition.WITHDRAWN
                )
            )
            withdrawn_count = withdrawn_result.scalar() or 0

            # Count lost checkouts (items marked as lost)
            lost_result = await self.db.execute(
                select(func.count(Checkout.id)).where(
                    Checkout.status == CheckoutStatus.lost
                )
            )
            lost_count = lost_result.scalar() or 0

            # Combine both counts for total missing items
            missing_items = withdrawn_count + lost_count
        except Exception as e:
            logger.warning(f"Failed to get missing items: {e}")
            missing_items = 0

        # Utilization rate
        in_use = total_items - total_available
        utilization_rate = (in_use / total_for_percentage) * 100

        # Average checkouts per item
        try:
            result = await self.db.execute(select(func.count(Checkout.id)))
            total_checkouts = result.scalar() or 0
            avg_checkouts = total_checkouts / total_for_percentage
        except Exception as e:
            logger.warning(f"Failed to calculate avg checkouts per item: {e}")
            avg_checkouts = 0.0

        stats = CollectionHealthStats(
            total_items=total_items,
            total_available=total_available,
            dormancy=DormancyBreakdown(
                active_count=active_count,
                active_percentage=round(active_pct, 2),
                drifting_count=drifting_count,
                drifting_percentage=round(drifting_pct, 2),
                dormant_count=dormant_count,
                dormant_percentage=round(dormant_pct, 2),
            ),
            utilization_rate=round(utilization_rate, 2),
            avg_checkouts_per_item=round(avg_checkouts, 2),
            never_checked_out=never_checked_out,
            damaged_items=damaged_items,
            missing_items=missing_items,
            metadata=StatsMetadata(
                generated_at=datetime.utcnow(),
                cached=False,
                cache_ttl=300,
                time_window="all",
            ),
        )

        if use_cache:
            _analytics_cache.set(cache_key, stats)

        return stats


class FineAnalytics:
    """Fine/fee analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, days: int = 30, use_cache: bool = True) -> FineStats:
        """
        Get fine statistics.

        Args:
            days: Number of days for collection metrics
            use_cache: Use cached results if available

        Returns:
            FineStats with fine metrics
        """
        cache_key = f"fine_stats_{days}"

        if use_cache:
            cached = _analytics_cache.get(cache_key)
            if cached:
                return cached

        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        previous_start = start_date - timedelta(days=days)
        month_start = date.today().replace(day=1)

        # Outstanding fines
        try:
            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(Fine.status == FineStatus.unpaid)
            )
            outstanding = result.scalar() or 0
            outstanding_total = float(outstanding)
        except Exception as e:
            logger.warning(f"Failed to get outstanding fines: {e}")
            outstanding_total = 0.0

        # Previous period outstanding for trend
        try:
            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(
                    and_(Fine.created_at < start_date, Fine.status == FineStatus.unpaid)
                )
            )
            previous_outstanding = result.scalar() or 0
            previous_outstanding = float(previous_outstanding)
        except Exception as e:
            logger.warning(f"Failed to get previous outstanding: {e}")
            previous_outstanding = 0.0

        # Patrons with fines
        try:
            result = await self.db.execute(
                select(func.count(func.distinct(Fine.user_id))).where(
                    Fine.status == FineStatus.unpaid
                )
            )
            patrons_with_fines = result.scalar() or 0
        except Exception as e:
            logger.warning(f"Failed to get patrons with fines: {e}")
            patrons_with_fines = 0

        # Paid this month
        try:
            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(
                    and_(
                        Fine.status == FineStatus.paid,
                        func.date(Fine.paid_at) >= month_start,
                    )
                )
            )
            paid = result.scalar() or 0
            paid_this_month = float(paid)
        except Exception as e:
            logger.warning(f"Failed to get paid this month: {e}")
            paid_this_month = 0.0

        # Waived this month
        try:
            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(
                    and_(
                        Fine.status == FineStatus.waived,
                        func.date(Fine.waived_at) >= month_start,
                    )
                )
            )
            waived = result.scalar() or 0
            waived_this_month = float(waived)
        except Exception as e:
            logger.warning(f"Failed to get waived this month: {e}")
            waived_this_month = 0.0

        # Collection rate (paid / total issued in period)
        try:
            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(Fine.created_at >= start_date)
            )
            issued = result.scalar() or 0
            issued_total = float(issued)

            result = await self.db.execute(
                select(func.sum(Fine.amount)).where(
                    and_(Fine.created_at >= start_date, Fine.status == FineStatus.paid)
                )
            )
            collected = result.scalar() or 0
            collected_total = float(collected)

            collection_rate = (
                (collected_total / issued_total * 100) if issued_total > 0 else 0.0
            )
        except Exception as e:
            logger.warning(f"Failed to calculate collection rate: {e}")
            collection_rate = 0.0

        # Calculate trend
        outstanding_trend = TrendData.calculate(outstanding_total, previous_outstanding)

        stats = FineStats(
            outstanding_total=round(outstanding_total, 2),
            patrons_with_fines=patrons_with_fines,
            paid_this_month=round(paid_this_month, 2),
            waived_this_month=round(waived_this_month, 2),
            collection_rate=round(collection_rate, 2),
            outstanding_trend=outstanding_trend,
            metadata=StatsMetadata(
                generated_at=datetime.utcnow(),
                cached=False,
                cache_ttl=300,
                time_window=f"{days}d",
            ),
        )

        if use_cache:
            _analytics_cache.set(cache_key, stats)

        return stats
