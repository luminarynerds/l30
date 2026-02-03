"""Financial Reports Service for LSC Library.

Provides comprehensive financial analytics and reporting including:
- Revenue summary breakdown
- Fine trends over time
- Payment method analysis
- Waived/adjusted fines tracking
- Outstanding balances aging report
- Budget vs actual analysis
- CSV/Excel/PDF export capabilities
"""

import asyncio
import csv
import io
import json
import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, extract
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ..models.fine import Fine, FineStatus, FineType, FinePaymentHistory, PaymentMethod, PaymentPlan
from ..models.user import User
from ..models.circulation import Checkout

logger = logging.getLogger(__name__)


class FinancialReportsCache:
    """In-memory cache for financial reports data with stampede protection.

    Uses asyncio.Lock per key to prevent multiple concurrent requests from
    regenerating the same cached data simultaneously (thundering herd problem).
    """

    def __init__(self, ttl_seconds: int = 300):
        self._cache: "OrderedDict[str, Tuple[Any, datetime]]" = OrderedDict()
        self._ttl = ttl_seconds
        self._max_entries = 500
        self._locks: Dict[str, asyncio.Lock] = {}
        self._locks_lock = asyncio.Lock()  # Lock for managing the locks dict

    def get(self, key: str) -> Optional[Any]:
        """Get cached value if not expired."""
        if key in self._cache:
            value, timestamp = self._cache[key]
            if (datetime.now(timezone.utc) - timestamp).total_seconds() < self._ttl:
                self._cache.move_to_end(key)
                return value
            else:
                del self._cache[key]
        return None

    def set(self, key: str, value: Any) -> None:
        """Cache a value with current timestamp."""
        self._cache[key] = (value, datetime.now(timezone.utc))
        self._cache.move_to_end(key)
        self._prune()

    def clear(self) -> None:
        """Clear all cached values."""
        self._cache.clear()

    def _prune(self) -> None:
        """Remove expired entries and enforce max size."""
        now = datetime.now(timezone.utc)
        expired_keys = [
            key
            for key, (_, timestamp) in self._cache.items()
            if (now - timestamp).total_seconds() >= self._ttl
        ]
        for key in expired_keys:
            del self._cache[key]

        while len(self._cache) > self._max_entries:
            self._cache.popitem(last=False)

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
_financial_cache = FinancialReportsCache(ttl_seconds=300)


class FinancialReportsService:
    """Service for generating comprehensive financial reports."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_revenue_summary(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Get comprehensive revenue summary breakdown.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating the same report simultaneously.

        Revenue includes:
        - Fine revenue (paid fines)
        - Lost item fees
        - Damaged item fees
        - Membership/registration fees

        Args:
            start_date: Start date for report (default: 90 days ago)
            end_date: End date for report (default: today)
            use_cache: Use cached results if available

        Returns:
            Dictionary with revenue breakdown by category
        """
        if start_date is None:
            start_date = datetime.now(timezone.utc) - timedelta(days=90)
        if end_date is None:
            end_date = datetime.now(timezone.utc)

        cache_key = f"revenue_summary_{start_date.date()}_{end_date.date()}"

        async def compute_summary() -> Dict[str, Any]:
            # Query paid fines by type
            fine_query = select(
                FineType,
                func.count(Fine.id).label("count"),
                func.sum(Fine.amount_paid).label("total"),
            ).where(
                and_(
                    Fine.status.in_([FineStatus.paid, FineStatus.partial]),
                    Fine.paid_at >= start_date,
                    Fine.paid_at <= end_date,
                )
            ).group_by(FineType)

            result = await self.db.execute(fine_query)
            fine_data = result.all()

            # Build revenue summary
            revenue_by_type = {}
            total_revenue = Decimal("0")

            for fine_type, count, total in fine_data:
                amount = total or Decimal("0")
                revenue_by_type[fine_type.value] = {
                    "count": count,
                    "total": float(amount),
                }
                total_revenue += amount

            # Get monthly breakdown
            monthly_query = select(
                extract("year", Fine.paid_at).label("year"),
                extract("month", Fine.paid_at).label("month"),
                func.sum(Fine.amount_paid).label("total"),
            ).where(
                and_(
                    Fine.status.in_([FineStatus.paid, FineStatus.partial]),
                    Fine.paid_at >= start_date,
                    Fine.paid_at <= end_date,
                )
            ).group_by("year", "month").order_by("year", "month")

            result = await self.db.execute(monthly_query)
            monthly_data = result.all()

            monthly_breakdown = [
                {
                    "month": f"{int(year)}-{int(month):02d}",
                    "revenue": float(total or Decimal("0")),
                }
                for year, month, total in monthly_data
            ]

            return {
                "total_revenue": float(total_revenue),
                "by_type": revenue_by_type,
                "monthly_breakdown": monthly_breakdown,
                "period": {
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat(),
                },
            }

        return await _financial_cache.get_or_compute(cache_key, compute_summary, use_cache)

    async def get_fine_trends(
        self,
        days: int = 90,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Get fine collection trends over specified period.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating the same report simultaneously.

        Tracks:
        - Daily fine collection
        - Outstanding balance trends
        - Aging of unpaid fines

        Args:
            days: Number of days to analyze
            use_cache: Use cached results if available

        Returns:
            Dictionary with trend data and analysis
        """
        cache_key = f"fine_trends_{days}"

        async def compute_trends() -> Dict[str, Any]:
            end_date = datetime.now(timezone.utc)
            start_date = end_date - timedelta(days=days)

            # Daily fine collection trend
            daily_query = select(
                extract("date", Fine.paid_at).label("date"),
                func.count(Fine.id).label("count"),
                func.sum(Fine.amount_paid).label("total"),
            ).where(
                and_(
                    Fine.status.in_([FineStatus.paid, FineStatus.partial]),
                    Fine.paid_at >= start_date,
                    Fine.paid_at <= end_date,
                )
            ).group_by(extract("date", Fine.paid_at)).order_by(
                extract("date", Fine.paid_at)
            )

            result = await self.db.execute(daily_query)
            daily_data = result.all()

            # Get outstanding balance trend (daily snapshot)
            outstanding_query = select(
                extract("date", Fine.created_at).label("date"),
                func.sum(Fine.amount - Fine.amount_paid).label("balance"),
            ).where(
                and_(
                    Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
                    Fine.created_at >= start_date,
                    Fine.created_at <= end_date,
                )
            ).group_by(extract("date", Fine.created_at)).order_by(
                extract("date", Fine.created_at)
            )

            result = await self.db.execute(outstanding_query)
            outstanding_data = result.all()

            return {
                "daily_collection": [
                    {
                        "date": str(rec_date),
                        "fines_collected_count": count,
                        "fines_collected_amount": float(total or Decimal("0")),
                    }
                    for rec_date, count, total in daily_data
                ],
                "outstanding_balance": [
                    {
                        "date": str(rec_date),
                        "balance": float(balance or Decimal("0")),
                    }
                    for rec_date, balance in outstanding_data
                ],
                "period_days": days,
            }

        return await _financial_cache.get_or_compute(cache_key, compute_trends, use_cache)

    async def get_payment_methods(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Analyze payment method usage for fine payments.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating the same report simultaneously.

        Args:
            start_date: Start date for report
            end_date: End date for report
            use_cache: Use cached results if available

        Returns:
            Dictionary with payment method breakdown
        """
        if start_date is None:
            start_date = datetime.now(timezone.utc) - timedelta(days=90)
        if end_date is None:
            end_date = datetime.now(timezone.utc)

        cache_key = f"payment_methods_{start_date.date()}_{end_date.date()}"

        async def compute_payment_methods() -> Dict[str, Any]:
            # Query payment methods
            query = select(
                PaymentMethod,
                func.count(FinePaymentHistory.id).label("count"),
                func.sum(FinePaymentHistory.amount).label("total"),
            ).where(
                and_(
                    FinePaymentHistory.created_at >= start_date,
                    FinePaymentHistory.created_at <= end_date,
                )
            ).group_by(PaymentMethod)

            result = await self.db.execute(query)
            data = result.all()

            methods = {}
            total_amount = Decimal("0")

            for method, count, total in data:
                amount = total or Decimal("0")
                methods[method.value] = {
                    "count": count,
                    "total": float(amount),
                    "percentage": 0.0,  # Will be calculated below
                }
                total_amount += amount

            # Calculate percentages
            if total_amount > 0:
                for method in methods.values():
                    method["percentage"] = (method["total"] / float(total_amount)) * 100

            return {
                "payment_methods": methods,
                "total_collected": float(total_amount),
                "period": {
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat(),
                },
            }

        return await _financial_cache.get_or_compute(cache_key, compute_payment_methods, use_cache)

    async def get_waived_fines(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Get waived/adjusted fines with tracking details.

        Args:
            start_date: Start date for report
            end_date: End date for report
            limit: Maximum number of records
            offset: Pagination offset
            use_cache: Use cached results if available

        Returns:
            Dictionary with waived fine details
        """
        if start_date is None:
            start_date = datetime.now(timezone.utc) - timedelta(days=90)
        if end_date is None:
            end_date = datetime.now(timezone.utc)

        # Query waived fines
        query = select(Fine).where(
            and_(
                Fine.status == FineStatus.waived,
                Fine.waived_at >= start_date,
                Fine.waived_at <= end_date,
            )
        ).order_by(Fine.waived_at.desc()).limit(limit).offset(offset)

        result = await self.db.execute(query)
        waived_fines = result.scalars().all()

        # Get total count for pagination
        count_query = select(func.count(Fine.id)).where(
            and_(
                Fine.status == FineStatus.waived,
                Fine.waived_at >= start_date,
                Fine.waived_at <= end_date,
            )
        )
        count_result = await self.db.execute(count_query)
        total_count = count_result.scalar() or 0

        # Get waived summary
        summary_query = select(
            func.count(Fine.id).label("count"),
            func.sum(Fine.amount).label("total_waived"),
        ).where(
            and_(
                Fine.status == FineStatus.waived,
                Fine.waived_at >= start_date,
                Fine.waived_at <= end_date,
            )
        )
        summary_result = await self.db.execute(summary_query)
        count, total = summary_result.first() or (0, Decimal("0"))

        waived_details = []
        for fine in waived_fines:
            waived_details.append({
                "id": fine.id,
                "patron_id": fine.user_id,
                "fine_type": fine.fine_type.value,
                "amount": float(fine.amount),
                "waived_at": fine.waived_at.isoformat() if fine.waived_at else None,
                "waived_by_id": fine.waived_by_id,
                "notes": fine.notes,
            })

        return {
            "fines": waived_details,
            "summary": {
                "total_waived_count": count,
                "total_waived_amount": float(total or Decimal("0")),
            },
            "pagination": {
                "limit": limit,
                "offset": offset,
                "total": total_count,
            },
            "period": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
            },
        }

    async def get_outstanding_balances(
        self,
        minimum_balance: Decimal = Decimal("0.01"),
        limit: int = 100,
        offset: int = 0,
    ) -> Dict[str, Any]:
        """
        Get aging report for outstanding fine balances.

        Categorizes by days outstanding:
        - Current (0-30 days)
        - 31-60 days
        - 61-90 days
        - 90+ days

        Args:
            minimum_balance: Only show fines with balance >= this amount
            limit: Maximum number of records
            offset: Pagination offset

        Returns:
            Dictionary with outstanding balances by age
        """
        now = datetime.now(timezone.utc)

        # Get unpaid/partial fines
        query = select(Fine).where(
            and_(
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
                (Fine.amount - Fine.amount_paid) >= minimum_balance,
            )
        ).order_by(Fine.created_at).limit(limit).offset(offset)

        result = await self.db.execute(query)
        fines = result.scalars().all()

        # Categorize by age
        current = []
        days_31_60 = []
        days_61_90 = []
        days_90_plus = []

        for fine in fines:
            balance = fine.amount - fine.amount_paid
            days_old = (now - fine.created_at).days

            fine_data = {
                "id": fine.id,
                "patron_id": fine.user_id,
                "fine_type": fine.fine_type.value,
                "original_amount": float(fine.amount),
                "amount_paid": float(fine.amount_paid),
                "balance": float(balance),
                "created_at": fine.created_at.isoformat(),
                "days_outstanding": days_old,
            }

            if days_old <= 30:
                current.append(fine_data)
            elif days_old <= 60:
                days_31_60.append(fine_data)
            elif days_old <= 90:
                days_61_90.append(fine_data)
            else:
                days_90_plus.append(fine_data)

        # Calculate totals for each category
        def calc_totals(fines_list):
            total = sum(Decimal(str(f["balance"])) for f in fines_list)
            return {"count": len(fines_list), "total": float(total)}

        return {
            "aging_report": {
                "current_0_30_days": {
                    "fines": current,
                    "summary": calc_totals(current),
                },
                "days_31_60": {
                    "fines": days_31_60,
                    "summary": calc_totals(days_31_60),
                },
                "days_61_90": {
                    "fines": days_61_90,
                    "summary": calc_totals(days_61_90),
                },
                "days_90_plus": {
                    "fines": days_90_plus,
                    "summary": calc_totals(days_90_plus),
                },
            },
            "pagination": {
                "limit": limit,
                "offset": offset,
                "total": len(fines),
            },
        }

    async def get_budget_vs_actual(
        self,
        year: int = None,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Get budget vs actual analysis.

        Uses stampede protection to prevent multiple concurrent requests from
        regenerating the same report simultaneously.

        Currently returns actual fine revenue data.
        Budget data would need to be added to the database schema.

        Args:
            year: Year to analyze (default: current year)
            use_cache: Use cached results if available

        Returns:
            Dictionary with budget vs actual comparison
        """
        if year is None:
            year = datetime.now(timezone.utc).year

        cache_key = f"budget_vs_actual_{year}"

        async def compute_budget_vs_actual() -> Dict[str, Any]:
            start_date = datetime(year, 1, 1, tzinfo=timezone.utc)
            end_date = datetime(year, 12, 31, 23, 59, 59, tzinfo=timezone.utc)

            # Get monthly actual revenue
            query = select(
                extract("month", Fine.paid_at).label("month"),
                func.sum(Fine.amount_paid).label("total"),
            ).where(
                and_(
                    Fine.status.in_([FineStatus.paid, FineStatus.partial]),
                    Fine.paid_at >= start_date,
                    Fine.paid_at <= end_date,
                )
            ).group_by(extract("month", Fine.paid_at)).order_by(
                extract("month", Fine.paid_at)
            )

            result = await self.db.execute(query)
            monthly_data = result.all()

            # Build monthly breakdown
            monthly_actual = {}
            for month, total in monthly_data:
                month_key = f"month_{int(month):02d}"
                monthly_actual[month_key] = float(total or Decimal("0"))

            # Note: Budget data would come from a Budget table in production
            return {
                "note": "Budget data not configured. Showing actual revenue only.",
                "monthly_actual": monthly_actual,
                "year": year,
            }

        return await _financial_cache.get_or_compute(cache_key, compute_budget_vs_actual, use_cache)

    async def export_to_csv(
        self,
        report_type: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
    ) -> str:
        """
        Export financial report to CSV format.

        Args:
            report_type: Type of report (revenue_summary, fine_trends, etc.)
            start_date: Start date for report
            end_date: End date for report

        Returns:
            CSV-formatted string
        """
        output = io.StringIO()
        writer = csv.writer(output)

        if report_type == "revenue_summary":
            data = await self.get_revenue_summary(start_date, end_date, use_cache=False)
            writer.writerow(["Revenue Summary", f"From {data['period']['start_date']} to {data['period']['end_date']}"])
            writer.writerow([])
            writer.writerow(["Category", "Count", "Amount"])
            for category, info in data["by_type"].items():
                writer.writerow([category, info["count"], info["total"]])
            writer.writerow([])
            writer.writerow(["Total Revenue", "", data["total_revenue"]])

        elif report_type == "payment_methods":
            data = await self.get_payment_methods(start_date, end_date, use_cache=False)
            writer.writerow(["Payment Methods Report", f"From {data['period']['start_date']} to {data['period']['end_date']}"])
            writer.writerow([])
            writer.writerow(["Method", "Count", "Amount", "Percentage"])
            for method, info in data["payment_methods"].items():
                writer.writerow([method, info["count"], info["total"], f"{info['percentage']:.1f}%"])
            writer.writerow([])
            writer.writerow(["Total Collected", "", data["total_collected"], "100%"])

        elif report_type == "outstanding_balances":
            data = await self.get_outstanding_balances(limit=10000, use_cache=False)
            writer.writerow(["Outstanding Balances Report"])
            writer.writerow([])

            for category, category_data in data["aging_report"].items():
                writer.writerow([category.replace("_", " ").title()])
                writer.writerow(["Fine ID", "Patron ID", "Type", "Balance", "Days Outstanding"])
                for fine in category_data["fines"]:
                    writer.writerow([
                        fine["id"],
                        fine["patron_id"],
                        fine["fine_type"],
                        fine["balance"],
                        fine["days_outstanding"],
                    ])
                writer.writerow([f"Subtotal: {category_data['summary']['count']} fines, ${category_data['summary']['total']}"])
                writer.writerow([])

        return output.getvalue()

    async def clear_cache(self) -> None:
        """Clear the cache."""
        _financial_cache.clear()
