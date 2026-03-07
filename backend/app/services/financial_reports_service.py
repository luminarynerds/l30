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

from ..models.fine import Fine, FineStatus, FineType, FinePaymentHistory, PaymentMethod
from ..models.user import User
from ..models.circulation import Checkout
from ..models.acquisition import Fund, FundStatus, PurchaseOrder, PurchaseOrderStatus, PurchaseOrderItem, Vendor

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
        """Remove expired entries and enforce max size.

        Also cleans up locks for entries that are no longer in cache
        to prevent unbounded _locks dictionary growth.
        """
        now = datetime.now(timezone.utc)
        expired_keys = [
            key
            for key, (_, timestamp) in self._cache.items()
            if (now - timestamp).total_seconds() >= self._ttl
        ]
        for key in expired_keys:
            del self._cache[key]

        while len(self._cache) > self._max_entries:
            removed_key = self._cache.popitem(last=False)[0]
            # Clean up lock for removed entry
            self._locks.pop(removed_key, None)

        # Clean up locks for any expired cache entries
        expired_lock_keys = [k for k in self._locks if k not in self._cache]
        for key in expired_lock_keys:
            del self._locks[key]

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

    async def get_fund_overview(self) -> Dict[str, Any]:
        """Get board fund balances and allocations.

        Returns overview of all library funds including:
        - Fund name and descriptions
        - Current balance
        - Total allocated
        - Spending to date
        - Remaining balance
        """
        cache_key = "fund_overview"

        async def compute_fund_overview() -> Dict[str, Any]:
            query = select(Fund).order_by(Fund.fiscal_year.desc(), Fund.name)
            result = await self.db.execute(query)
            funds = result.scalars().all()

            funds_list = []
            totals = {
                "total_allocated": Decimal("0"),
                "total_encumbered": Decimal("0"),
                "total_spent": Decimal("0"),
                "total_available": Decimal("0"),
            }

            for fund in funds:
                allocated = Decimal(str(fund.allocated_amount or 0))
                encumbered = Decimal(str(fund.encumbered_amount or 0))
                spent = Decimal(str(fund.spent_amount or 0))
                available = allocated - encumbered - spent

                utilization = float(
                    ((encumbered + spent) / allocated * 100) if allocated > 0 else 0
                )

                funds_list.append({
                    "id": fund.id,
                    "code": fund.code,
                    "name": fund.name,
                    "description": fund.description,
                    "fiscal_year": fund.fiscal_year,
                    "status": fund.status.value if fund.status else "unknown",
                    "allocated_amount": float(allocated),
                    "encumbered_amount": float(encumbered),
                    "spent_amount": float(spent),
                    "available_amount": float(available),
                    "utilization_percentage": round(utilization, 1),
                })

                if fund.status == FundStatus.ACTIVE:
                    totals["total_allocated"] += allocated
                    totals["total_encumbered"] += encumbered
                    totals["total_spent"] += spent
                    totals["total_available"] += available

            active_count = sum(1 for f in funds_list if f["status"] == "active")
            overall_utilization = float(
                ((totals["total_encumbered"] + totals["total_spent"])
                 / totals["total_allocated"] * 100)
                if totals["total_allocated"] > 0 else 0
            )

            return {
                "funds": funds_list,
                "summary": {
                    "total_funds": len(funds_list),
                    "active_funds": active_count,
                    "total_allocated": float(totals["total_allocated"]),
                    "total_encumbered": float(totals["total_encumbered"]),
                    "total_spent": float(totals["total_spent"]),
                    "total_available": float(totals["total_available"]),
                    "overall_utilization_percentage": round(overall_utilization, 1),
                },
            }

        return await _financial_cache.get_or_compute(cache_key, compute_fund_overview)

    async def get_acquisition_spending(self, year: Optional[int] = None) -> Dict[str, Any]:
        """Get acquisition spending analysis by category and vendor.

        Returns:
        - Spending by material category
        - Top vendors by spending
        - Monthly trends
        - Budget utilization
        """
        if year is None:
            year = datetime.now(timezone.utc).year

        cache_key = f"acquisition_spending_{year}"

        async def compute_acquisition_spending() -> Dict[str, Any]:
            start_date = date(year, 1, 1)
            end_date = date(year, 12, 31)

            # Spending by vendor
            vendor_query = (
                select(
                    Vendor.id,
                    Vendor.name,
                    func.count(PurchaseOrder.id).label("order_count"),
                    func.sum(PurchaseOrder.total_amount).label("total_spent"),
                )
                .join(PurchaseOrder, PurchaseOrder.vendor_id == Vendor.id)
                .where(
                    and_(
                        PurchaseOrder.order_date >= start_date,
                        PurchaseOrder.order_date <= end_date,
                        PurchaseOrder.status.notin_([
                            PurchaseOrderStatus.DRAFT,
                            PurchaseOrderStatus.REJECTED,
                            PurchaseOrderStatus.CANCELLED,
                        ]),
                    )
                )
                .group_by(Vendor.id, Vendor.name)
                .order_by(func.sum(PurchaseOrder.total_amount).desc())
            )
            result = await self.db.execute(vendor_query)
            vendor_data = result.all()

            top_vendors = [
                {
                    "vendor_id": vid,
                    "vendor_name": vname,
                    "order_count": ocount,
                    "total_spent": float(total or Decimal("0")),
                }
                for vid, vname, ocount, total in vendor_data
            ]

            # Spending by fund
            fund_query = (
                select(
                    Fund.id,
                    Fund.code,
                    Fund.name,
                    Fund.allocated_amount,
                    func.sum(PurchaseOrder.total_amount).label("total_spent"),
                    func.count(PurchaseOrder.id).label("order_count"),
                )
                .join(PurchaseOrder, PurchaseOrder.fund_id == Fund.id)
                .where(
                    and_(
                        PurchaseOrder.order_date >= start_date,
                        PurchaseOrder.order_date <= end_date,
                        PurchaseOrder.status.notin_([
                            PurchaseOrderStatus.DRAFT,
                            PurchaseOrderStatus.REJECTED,
                            PurchaseOrderStatus.CANCELLED,
                        ]),
                    )
                )
                .group_by(Fund.id, Fund.code, Fund.name, Fund.allocated_amount)
                .order_by(func.sum(PurchaseOrder.total_amount).desc())
            )
            result = await self.db.execute(fund_query)
            fund_data = result.all()

            by_fund = []
            for fid, fcode, fname, allocated, spent, ocount in fund_data:
                allocated_dec = Decimal(str(allocated or 0))
                spent_dec = Decimal(str(spent or 0))
                utilization = float(
                    (spent_dec / allocated_dec * 100) if allocated_dec > 0 else 0
                )
                by_fund.append({
                    "fund_id": fid,
                    "fund_code": fcode,
                    "fund_name": fname,
                    "allocated": float(allocated_dec),
                    "spent": float(spent_dec),
                    "order_count": ocount,
                    "utilization_percentage": round(utilization, 1),
                })

            # Monthly trend
            monthly_query = (
                select(
                    extract("month", PurchaseOrder.order_date).label("month"),
                    func.count(PurchaseOrder.id).label("order_count"),
                    func.sum(PurchaseOrder.total_amount).label("total_spent"),
                )
                .where(
                    and_(
                        PurchaseOrder.order_date >= start_date,
                        PurchaseOrder.order_date <= end_date,
                        PurchaseOrder.status.notin_([
                            PurchaseOrderStatus.DRAFT,
                            PurchaseOrderStatus.REJECTED,
                            PurchaseOrderStatus.CANCELLED,
                        ]),
                    )
                )
                .group_by(extract("month", PurchaseOrder.order_date))
                .order_by(extract("month", PurchaseOrder.order_date))
            )
            result = await self.db.execute(monthly_query)
            monthly_data = result.all()

            monthly_trends = [
                {
                    "month": f"{year}-{int(m):02d}",
                    "order_count": ocount,
                    "total_spent": float(total or Decimal("0")),
                }
                for m, ocount, total in monthly_data
            ]

            grand_total = sum(v["total_spent"] for v in top_vendors)

            # Order status breakdown
            status_query = (
                select(
                    PurchaseOrder.status,
                    func.count(PurchaseOrder.id).label("count"),
                    func.sum(PurchaseOrder.total_amount).label("total"),
                )
                .where(
                    and_(
                        PurchaseOrder.order_date >= start_date,
                        PurchaseOrder.order_date <= end_date,
                    )
                )
                .group_by(PurchaseOrder.status)
            )
            result = await self.db.execute(status_query)
            status_data = result.all()

            by_status = {
                s.value: {"count": c, "total": float(t or Decimal("0"))}
                for s, c, t in status_data
            }

            return {
                "year": year,
                "grand_total_spent": grand_total,
                "top_vendors": top_vendors,
                "by_fund": by_fund,
                "monthly_trends": monthly_trends,
                "by_status": by_status,
            }

        return await _financial_cache.get_or_compute(cache_key, compute_acquisition_spending)

    async def get_financial_health_metrics(self) -> Dict[str, Any]:
        """Get overall financial health metrics and indicators.

        Returns key performance indicators including:
        - Cash flow status
        - Collection effectiveness
        - Days sales outstanding
        - Liquidity ratios
        - Fund utilization rates
        """
        cache_key = "financial_health_metrics"

        async def compute_health() -> Dict[str, Any]:
            # Revenue collected in last 90 days
            revenue = await self.get_revenue_summary(None, None, use_cache=True)
            total_collected = Decimal(str(revenue.get("total_revenue", 0)))

            # Outstanding balances
            balances = await self.get_outstanding_balances(Decimal("0.01"), limit=10000)
            aging = balances.get("aging_report", {})

            outstanding_by_bucket = {}
            total_outstanding = Decimal("0")
            for bucket_key, bucket_data in aging.items():
                summary = bucket_data.get("summary", {})
                bucket_total = Decimal(str(summary.get("total", 0)))
                bucket_count = summary.get("count", 0)
                outstanding_by_bucket[bucket_key] = {
                    "count": bucket_count,
                    "total": float(bucket_total),
                }
                total_outstanding += bucket_total

            total_receivable = total_collected + total_outstanding

            collection_rate = float(
                (total_collected / total_receivable * 100)
                if total_receivable > 0 else 0
            )
            days_outstanding = 30 if collection_rate > 80 else 60 if collection_rate > 60 else 90

            # Fund utilization
            try:
                fund_data = await self.get_fund_overview()
                fund_summary = fund_data.get("summary", {})
                fund_utilization = fund_summary.get("overall_utilization_percentage", 0)
            except Exception:
                fund_utilization = 0

            overall_score = (
                (collection_rate / 100) * 0.4 +
                (1 - min(float(total_outstanding) / max(float(total_receivable), 1), 1)) * 0.3 +
                min(float(total_collected) / 50000, 1) * 0.2 +
                min(fund_utilization / 100, 1) * 0.1
            ) * 100

            return {
                "collection_effectiveness": {
                    "rate": round(collection_rate, 1),
                    "status": (
                        "Excellent" if collection_rate >= 90
                        else "Good" if collection_rate >= 80
                        else "Fair" if collection_rate >= 60
                        else "Poor"
                    ),
                },
                "days_sales_outstanding": days_outstanding,
                "cash_flow_status": {
                    "collected": float(total_collected),
                    "outstanding": float(total_outstanding),
                    "receivables": float(total_receivable),
                },
                "liquidity_indicators": {
                    "current_ratio": round(float(total_collected) / max(float(total_outstanding), 1), 2),
                    "quick_ratio": round(float(total_collected) / max(float(total_outstanding) * 0.8, 1), 2),
                },
                "delinquency_status": outstanding_by_bucket,
                "fund_utilization_percentage": fund_utilization,
                "overall_health_score": round(overall_score, 1),
            }

        try:
            return await _financial_cache.get_or_compute(cache_key, compute_health)
        except Exception as e:
            logger.error(f"Error getting financial health metrics: {e}")
            return {
                "collection_effectiveness": {"rate": 0, "status": "Unknown"},
                "days_sales_outstanding": 0,
                "cash_flow_status": {"collected": 0, "outstanding": 0, "receivables": 0},
                "liquidity_indicators": {"current_ratio": 0, "quick_ratio": 0},
                "delinquency_status": {},
                "fund_utilization_percentage": 0,
                "overall_health_score": 0,
            }

    async def generate_monthly_report(self, year: int, month: int) -> str:
        """Generate a comprehensive monthly financial report.

        Returns report ID that can be used to download/retrieve the report.
        """
        try:
            # Create a unique report ID based on year-month
            report_id = f"{year}-{month:02d}-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"

            # Generate report data
            report_data = {
                "report_id": report_id,
                "year": year,
                "month": month,
                "generated_date": datetime.now(timezone.utc).isoformat(),
                "revenue_summary": await self.get_revenue_summary(None, None, use_cache=False),
                "fine_trends": await self.get_fine_trends(90, use_cache=False),
                "payment_methods": await self.get_payment_methods(None, None, use_cache=False),
                "outstanding_balances": await self.get_outstanding_balances(Decimal("0.01"), use_cache=False),
                "budget_vs_actual": await self.get_budget_vs_actual(year, use_cache=False),
                "financial_health": await self.get_financial_health_metrics(),
            }

            # Store report (placeholder - would need database storage implementation)
            _financial_cache.set(f"report_{report_id}", report_data)

            logger.info(f"Generated monthly report {report_id}")
            return report_id
        except Exception as e:
            logger.error(f"Error generating monthly report: {e}")
            raise

    async def list_monthly_reports(
        self, year: Optional[int] = None, limit: int = 12, offset: int = 0
    ) -> List[Dict[str, Any]]:
        """List available monthly reports from cache.

        Returns list of previously generated reports with metadata.
        """
        reports = []
        for key, (value, timestamp) in _financial_cache._cache.items():
            if not key.startswith("report_"):
                continue
            report_data = value
            if year and report_data.get("year") != year:
                continue
            reports.append({
                "report_id": report_data.get("report_id"),
                "year": report_data.get("year"),
                "month": report_data.get("month"),
                "generated_date": report_data.get("generated_date"),
                "cached_at": timestamp.isoformat(),
            })

        reports.sort(key=lambda r: r.get("generated_date", ""), reverse=True)
        return reports[offset:offset + limit]

    async def get_monthly_report(self, report_id: str, format: str = "pdf") -> Any:
        """Get a monthly report in specified format.

        Returns the report content in PDF, CSV, or JSON format.
        """
        try:
            # Retrieve report from cache/database
            report_data = _financial_cache.get(f"report_{report_id}")

            if not report_data:
                raise ValueError(f"Report {report_id} not found")

            if format == "json":
                return report_data

            elif format == "pdf":
                # Generate PDF (placeholder - would use ReportLab)
                return self._generate_monthly_report_pdf(report_data)

            elif format == "csv":
                # Generate CSV
                return self._generate_monthly_report_csv(report_data)

            else:
                raise ValueError(f"Invalid format: {format}")

        except Exception as e:
            logger.error(f"Error getting monthly report: {e}")
            raise

    def _generate_monthly_report_pdf(self, report_data: Dict[str, Any]) -> bytes:
        """Generate PDF version of monthly report using ReportLab."""
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.lib import colors
        from reportlab.platypus import (
            SimpleDocTemplate,
            Paragraph,
            Spacer,
            Table,
            TableStyle,
        )

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=0.75 * inch,
            leftMargin=0.75 * inch,
            topMargin=0.75 * inch,
            bottomMargin=0.75 * inch,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Title"],
            fontSize=18,
            spaceAfter=6,
        )
        heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            fontSize=13,
            spaceBefore=12,
            spaceAfter=4,
            textColor=colors.HexColor("#2c4a7c"),
        )
        normal_style = styles["Normal"]

        month_num = report_data.get("month", 0)
        year = report_data.get("year", "")
        try:
            month_name = datetime(int(year), int(month_num), 1).strftime("%B")
        except (ValueError, TypeError):
            month_name = str(month_num)
        generated_date = report_data.get("generated_date", "")

        story = []

        # Title
        story.append(Paragraph("Monthly Financial Report", title_style))
        story.append(Paragraph(f"{month_name} {year}", styles["Heading2"]))
        story.append(Paragraph(f"Generated: {generated_date}", normal_style))
        story.append(Spacer(1, 0.2 * inch))

        table_style_base = TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2c4a7c")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
            ("TOPPADDING", (0, 0), (-1, 0), 6),
            ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f5f5f5")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4fb")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 1), (-1, -1), 9),
            ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ])

        # Revenue Summary
        revenue = report_data.get("revenue_summary", {})
        story.append(Paragraph("Revenue Summary", heading_style))
        rev_data = [
            ["Metric", "Value"],
            ["Total Revenue", f"${revenue.get('total_revenue', 0):,.2f}"],
            ["Transaction Count", str(revenue.get("count", 0))],
        ]
        rev_table = Table(rev_data, colWidths=[3.5 * inch, 2 * inch])
        rev_table.setStyle(table_style_base)
        story.append(rev_table)
        story.append(Spacer(1, 0.15 * inch))

        # Fine Collection Trends
        trends = report_data.get("fine_trends", {})
        story.append(Paragraph("Fine Collection Trends", heading_style))
        collection_rate = trends.get("collection_rate", 0)
        try:
            collection_rate_pct = f"{float(collection_rate) * 100:.1f}%"
        except (TypeError, ValueError):
            collection_rate_pct = str(collection_rate)
        trend_data = [
            ["Metric", "Value"],
            ["Total Collected", f"${trends.get('total_collected', 0):,.2f}"],
            ["Total Outstanding", f"${trends.get('total_outstanding', 0):,.2f}"],
            ["Collection Rate", collection_rate_pct],
        ]
        trend_table = Table(trend_data, colWidths=[3.5 * inch, 2 * inch])
        trend_table.setStyle(table_style_base)
        story.append(trend_table)
        story.append(Spacer(1, 0.15 * inch))

        # Payment Methods
        methods = report_data.get("payment_methods", {})
        method_list = methods.get("methods", [])
        if method_list:
            story.append(Paragraph("Payment Methods", heading_style))
            pm_data = [["Method", "Count", "Amount"]]
            for m in method_list:
                pm_data.append([
                    str(m.get("method", "")),
                    str(m.get("count", 0)),
                    f"${m.get('amount', 0):,.2f}",
                ])
            pm_table = Table(pm_data, colWidths=[2.5 * inch, 1.5 * inch, 1.5 * inch])
            pm_table.setStyle(table_style_base)
            story.append(pm_table)
            story.append(Spacer(1, 0.15 * inch))

        # Financial Health
        health = report_data.get("financial_health", {})
        story.append(Paragraph("Financial Health", heading_style))
        effectiveness = health.get("collection_effectiveness", {})
        try:
            eff_rate = f"{float(effectiveness.get('rate', 0)):.1f}%"
        except (TypeError, ValueError):
            eff_rate = str(effectiveness.get("rate", 0))
        eff_status = effectiveness.get("status", "Unknown")
        health_data = [
            ["Metric", "Value"],
            ["Collection Effectiveness", f"{eff_rate} ({eff_status})"],
            ["Days Sales Outstanding", str(health.get("days_sales_outstanding", 0))],
            ["Overall Health Score", f"{health.get('overall_health_score', 0):.1f}/100"],
        ]
        health_table = Table(health_data, colWidths=[3.5 * inch, 2 * inch])
        health_table.setStyle(table_style_base)
        story.append(health_table)

        doc.build(story)
        return buffer.getvalue()

    def _generate_monthly_report_csv(self, report_data: Dict[str, Any]) -> str:
        """Generate CSV version of monthly report."""
        output = io.StringIO()
        writer = csv.writer(output)

        # Header
        writer.writerow(["Monthly Financial Report"])
        writer.writerow([
            f"Month: {report_data['month']}/{report_data['year']}",
            f"Generated: {report_data['generated_date']}",
        ])
        writer.writerow([])

        # Revenue Summary
        revenue = report_data.get("revenue_summary", {})
        writer.writerow(["REVENUE SUMMARY"])
        writer.writerow(["Total Revenue", revenue.get("total_revenue", 0)])
        writer.writerow(["Count", revenue.get("count", 0)])
        writer.writerow([])

        # Fine Trends
        trends = report_data.get("fine_trends", {})
        writer.writerow(["FINE COLLECTION TRENDS"])
        writer.writerow(["Total Collected", trends.get("total_collected", 0)])
        writer.writerow(["Total Outstanding", trends.get("total_outstanding", 0)])
        writer.writerow(["Collection Rate", f"{trends.get('collection_rate', 0) * 100:.1f}%"])
        writer.writerow([])

        # Payment Methods
        methods = report_data.get("payment_methods", {})
        writer.writerow(["PAYMENT METHODS"])
        if methods.get("methods"):
            writer.writerow(["Method", "Count", "Amount"])
            for method in methods.get("methods", []):
                writer.writerow([
                    method.get("method"),
                    method.get("count"),
                    method.get("amount"),
                ])
        writer.writerow([])

        # Financial Health
        health = report_data.get("financial_health", {})
        writer.writerow(["FINANCIAL HEALTH"])
        effectiveness = health.get("collection_effectiveness", {})
        writer.writerow(["Collection Effectiveness", f"{effectiveness.get('rate', 0):.1f}% ({effectiveness.get('status', 'Unknown')})"])
        writer.writerow(["Days Sales Outstanding", health.get("days_sales_outstanding", 0)])
        writer.writerow(["Overall Health Score", f"{health.get('overall_health_score', 0):.1f}/100"])

        return output.getvalue()

    async def clear_cache(self) -> None:
        """Clear the cache."""
        _financial_cache.clear()
