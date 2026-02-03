"""
Analytics Service for LSC Library.
Provides circulation, reading, patron engagement, and collection health analytics.
"""

import asyncio
import logging
from datetime import date, datetime, timedelta, timezone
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
    """In-memory cache for analytics data with stampede protection.

    Uses asyncio.Lock per key to prevent multiple concurrent requests from
    regenerating the same cached data simultaneously (thundering herd problem).
    """

    def __init__(self, ttl_seconds: int = 300):
        self._cache: Dict[str, tuple[Any, datetime]] = {}
        self._ttl = ttl_seconds
        self._locks: Dict[str, asyncio.Lock] = {}
        self._locks_lock = asyncio.Lock()  # Lock for managing the locks dict

    def get(self, key: str) -> Optional[Any]:
        """Get cached value if not expired."""
        if key in self._cache:
            value, timestamp = self._cache[key]
            if (datetime.now(timezone.utc) - timestamp).total_seconds() < self._ttl:
                return value
            else:
                del self._cache[key]
        return None

    def set(self, key: str, value: Any) -> None:
        """Cache a value with current timestamp."""
        self._cache[key] = (value, datetime.now(timezone.utc))

    def clear(self) -> None:
        """Clear all cached values."""
        self._cache.clear()

    async def _get_lock(self, key: str) -> asyncio.Lock:
        """Get or create a lock for the given key."""
        async with self._locks_lock:
            if key not in self._locks:
                self._locks[key] = asyncio.Lock()
            return self._locks[key]

    async def get_or_compute(
        self,
        key: str,
        compute_func: Any,
        use_cache: bool = True
    ) -> Any:
        """Get value from cache or compute it with stampede protection.

        Args:
            key: Cache key
            compute_func: Async function to compute the value on cache miss
            use_cache: Whether to use cache (default True)

        Returns:
            Cached or freshly computed value
        """
        if use_cache:
            cached = self.get(key)
            if cached is not None:
                return cached

        # Acquire per-key lock to prevent stampede
        lock = await self._get_lock(key)
        async with lock:
            # Double-check cache after acquiring lock (another request may have populated it)
            if use_cache:
                cached = self.get(key)
                if cached is not None:
                    return cached

            # Compute the value
            value = await compute_func()

            # Store in cache
            if use_cache:
                self.set(key, value)

            return value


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

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating statistics simultaneously.

        Args:
            days: Number of days to analyze (default 30)
            use_cache: Use cached results if available (default True)

        Returns:
            CirculationStats with metrics and trends
        """
        cache_key = f"circulation_stats_{days}"

        async def compute_stats() -> CirculationStats:
            end_date = datetime.now(timezone.utc)
            start_date = end_date - timedelta(days=days)

            # Previous period for trend calculation
            previous_start = start_date - timedelta(days=days)
            today_start = datetime.combine(date.today(), datetime.min.time())
            previous_end = start_date

            # Define all queries for parallel execution
            queries = {
                "total_checkouts": select(func.count(Checkout.id)).where(
                    Checkout.checked_out_at >= start_date
                ),
                "previous_checkouts": select(func.count(Checkout.id)).where(
                    and_(
                        Checkout.checked_out_at >= previous_start,
                        Checkout.checked_out_at < start_date,
                    )
                ),
                "active_checkouts": select(func.count(Checkout.id)).where(
                    Checkout.status == CheckoutStatus.active
                ),
                "checkouts_today": select(func.count(Checkout.id)).where(
                    Checkout.checked_out_at >= today_start
                ),
                "returns_today": select(func.count(Checkout.id)).where(
                    Checkout.returned_at >= today_start
                ),
                "overdue_count": select(func.count(Checkout.id)).where(
                    and_(
                        Checkout.status == CheckoutStatus.active,
                        Checkout.due_date < datetime.now(timezone.utc),
                    )
                ),
                "previous_overdue": select(func.count(Checkout.id)).where(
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
                ),
                "unique_patrons": select(func.count(func.distinct(Checkout.user_id))).where(
                    Checkout.checked_out_at >= start_date
                ),
                "total_items": select(func.count(ItemCopy.id)),
            }

            # Execute all queries in parallel using asyncio.gather
            async def execute_query(name: str, query):
                try:
                    result = await self.db.execute(query)
                    return name, result.scalar() or 0
                except Exception as e:
                    logger.warning(f"Failed to get {name}: {e}")
                    return name, 0

            results = await asyncio.gather(
                *[execute_query(name, query) for name, query in queries.items()]
            )

            # Convert results to dict
            metrics = dict(results)

            # Extract values with defaults
            total_checkouts = metrics.get("total_checkouts", 0)
            previous_checkouts = metrics.get("previous_checkouts", 0)
            active_checkouts = metrics.get("active_checkouts", 0)
            checkouts_today = metrics.get("checkouts_today", 0)
            returns_today = metrics.get("returns_today", 0)
            overdue_count = metrics.get("overdue_count", 0)
            previous_overdue = metrics.get("previous_overdue", 0)
            unique_patrons = metrics.get("unique_patrons", 0)
            total_items = metrics.get("total_items", 0) or 1  # Avoid division by zero

            # Calculate metrics
            avg_daily = total_checkouts / max(days, 1)
            turnover_rate = (
                (total_checkouts / total_items) * 100 if total_items > 0 else 0.0
            )

            # Calculate trends
            checkout_trend = TrendData.calculate(total_checkouts, previous_checkouts)
            overdue_trend = TrendData.calculate(overdue_count, previous_overdue)

            return CirculationStats(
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
                    generated_at=datetime.now(timezone.utc),
                    cached=False,
                    cache_ttl=300,
                    time_window=f"{days}d",
                ),
            )

        return await _analytics_cache.get_or_compute(cache_key, compute_stats, use_cache)


class ReadingAnalytics:
    """Reading activity analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, days: int = 30, use_cache: bool = True) -> ReadingStats:
        """
        Get reading activity statistics.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating statistics simultaneously.

        Args:
            days: Number of days to analyze (0 = all time)
            use_cache: Use cached results if available

        Returns:
            ReadingStats with reading metrics
        """
        cache_key = f"reading_stats_{days}"

        async def compute_stats() -> ReadingStats:
            # Calculate date filter
            if days > 0:
                start_date = datetime.now(timezone.utc) - timedelta(days=days)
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

            return ReadingStats(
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
                    generated_at=datetime.now(timezone.utc),
                    cached=False,
                    cache_ttl=300,
                    time_window=f"{days}d" if days > 0 else "all",
                ),
            )

        return await _analytics_cache.get_or_compute(cache_key, compute_stats, use_cache)


class PatronEngagementAnalytics:
    """Patron engagement analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(
        self, days: int = 30, use_cache: bool = True
    ) -> PatronEngagementStats:
        """
        Get patron engagement statistics.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating statistics simultaneously.

        Args:
            days: Number of days for activity window
            use_cache: Use cached results if available

        Returns:
            PatronEngagementStats with engagement metrics
        """
        cache_key = f"patron_engagement_stats_{days}"

        async def compute_stats() -> PatronEngagementStats:
            end_date = datetime.now(timezone.utc)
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

            return PatronEngagementStats(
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
                    generated_at=datetime.now(timezone.utc),
                    cached=False,
                    cache_ttl=300,
                    time_window=f"{days}d",
                ),
            )

        return await _analytics_cache.get_or_compute(cache_key, compute_stats, use_cache)


class CollectionHealthAnalytics:
    """Collection health analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, use_cache: bool = True) -> CollectionHealthStats:
        """
        Get collection health statistics.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating statistics simultaneously.

        Args:
            use_cache: Use cached results if available

        Returns:
            CollectionHealthStats with collection metrics
        """
        cache_key = "collection_health_stats"

        async def compute_stats() -> CollectionHealthStats:
            now = datetime.now(timezone.utc)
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

            return CollectionHealthStats(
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
                    generated_at=datetime.now(timezone.utc),
                    cached=False,
                    cache_ttl=300,
                    time_window="all",
                ),
            )

        return await _analytics_cache.get_or_compute(cache_key, compute_stats, use_cache)


class FineAnalytics:
    """Fine/fee analytics service."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_stats(self, days: int = 30, use_cache: bool = True) -> FineStats:
        """
        Get fine statistics.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating statistics simultaneously.

        Args:
            days: Number of days for collection metrics
            use_cache: Use cached results if available

        Returns:
            FineStats with fine metrics
        """
        cache_key = f"fine_stats_{days}"

        async def compute_stats() -> FineStats:
            end_date = datetime.now(timezone.utc)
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

            return FineStats(
                outstanding_total=round(outstanding_total, 2),
                patrons_with_fines=patrons_with_fines,
                paid_this_month=round(paid_this_month, 2),
                waived_this_month=round(waived_this_month, 2),
                collection_rate=round(collection_rate, 2),
                outstanding_trend=outstanding_trend,
                metadata=StatsMetadata(
                    generated_at=datetime.now(timezone.utc),
                    cached=False,
                    cache_ttl=300,
                    time_window=f"{days}d",
                ),
            )

        return await _analytics_cache.get_or_compute(cache_key, compute_stats, use_cache)
