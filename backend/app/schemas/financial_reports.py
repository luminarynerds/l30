"""
Financial Reports Schema Definitions

Defines request and response schemas for financial reporting endpoints.
"""

from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# ==================== Revenue Summary Schemas ====================


class RevenueByCategoryItem(BaseModel):
    """Revenue by category breakdown."""
    count: int = Field(..., description="Number of fine payments")
    total: float = Field(..., description="Total amount collected")


class PeriodRange(BaseModel):
    """Date range for report period."""
    start_date: str = Field(..., description="Report start date (ISO format)")
    end_date: str = Field(..., description="Report end date (ISO format)")


class MonthlyBreakdownItem(BaseModel):
    """Monthly revenue breakdown."""
    month: str = Field(..., description="Month in YYYY-MM format")
    revenue: float = Field(..., description="Revenue for the month")


class RevenueSummaryResponse(BaseModel):
    """Response for revenue summary report."""
    total_revenue: float = Field(..., description="Total revenue collected")
    by_type: Dict[str, RevenueByCategoryItem] = Field(
        ..., description="Revenue breakdown by fine type"
    )
    monthly_breakdown: List[MonthlyBreakdownItem] = Field(
        ..., description="Monthly revenue breakdown"
    )
    period: PeriodRange = Field(..., description="Report period")


# ==================== Fine Trends Schemas ====================


class DailyCollectionDataPoint(BaseModel):
    """Daily fine collection data point."""
    date: str = Field(..., description="Date (YYYY-MM-DD)")
    fines_collected_count: int = Field(..., description="Number of fines collected")
    fines_collected_amount: float = Field(..., description="Total amount collected")


class OutstandingBalanceDataPoint(BaseModel):
    """Outstanding balance data point."""
    date: str = Field(..., description="Date (YYYY-MM-DD)")
    balance: float = Field(..., description="Total outstanding balance")


class FineTrendsResponse(BaseModel):
    """Response for fine trends report."""
    daily_collection: List[DailyCollectionDataPoint] = Field(
        ..., description="Daily fine collection trend"
    )
    outstanding_balance: List[OutstandingBalanceDataPoint] = Field(
        ..., description="Outstanding balance trend"
    )
    period_days: int = Field(..., description="Number of days analyzed")


# ==================== Payment Methods Schemas ====================


class PaymentMethodDetail(BaseModel):
    """Details for a payment method."""
    count: int = Field(..., description="Number of payments using this method")
    total: float = Field(..., description="Total amount collected via this method")
    percentage: float = Field(..., description="Percentage of total collected")


class PaymentMethodsResponse(BaseModel):
    """Response for payment methods report."""
    payment_methods: Dict[str, PaymentMethodDetail] = Field(
        ..., description="Breakdown by payment method"
    )
    total_collected: float = Field(..., description="Total amount collected")
    period: PeriodRange = Field(..., description="Report period")


# ==================== Waived Fines Schemas ====================


class WaivedFineDetail(BaseModel):
    """Details for a waived fine."""
    id: int = Field(..., description="Fine ID")
    patron_id: Optional[int] = Field(None, description="Patron ID")
    fine_type: str = Field(..., description="Type of fine")
    amount: float = Field(..., description="Fine amount waived")
    waived_at: Optional[str] = Field(None, description="Date waived (ISO format)")
    waived_by_id: Optional[int] = Field(None, description="ID of staff who waived")
    notes: Optional[str] = Field(None, description="Reason for waiving")


class WaivedFinesSummary(BaseModel):
    """Summary statistics for waived fines."""
    total_waived_count: int = Field(..., description="Total waived fines in period")
    total_waived_amount: float = Field(..., description="Total amount waived")


class PaginationInfo(BaseModel):
    """Pagination information."""
    limit: int = Field(..., description="Records per page")
    offset: int = Field(..., description="Offset for current page")
    total: int = Field(..., description="Total records available")


class WaivedFinesResponse(BaseModel):
    """Response for waived fines report."""
    fines: List[WaivedFineDetail] = Field(..., description="List of waived fines")
    summary: WaivedFinesSummary = Field(..., description="Summary statistics")
    pagination: PaginationInfo = Field(..., description="Pagination info")
    period: PeriodRange = Field(..., description="Report period")


# ==================== Outstanding Balances Schemas ====================


class OutstandingFineDetail(BaseModel):
    """Details for an outstanding fine."""
    id: int = Field(..., description="Fine ID")
    patron_id: Optional[int] = Field(None, description="Patron ID")
    fine_type: str = Field(..., description="Type of fine")
    original_amount: float = Field(..., description="Original fine amount")
    amount_paid: float = Field(..., description="Amount paid so far")
    balance: float = Field(..., description="Remaining balance")
    created_at: str = Field(..., description="Date fine was created")
    days_outstanding: int = Field(..., description="Days since fine created")


class AgingCategorySummary(BaseModel):
    """Summary for an aging category."""
    count: int = Field(..., description="Number of fines in category")
    total: float = Field(..., description="Total balance in category")


class AgingCategory(BaseModel):
    """Aging category with fines and summary."""
    fines: List[OutstandingFineDetail] = Field(..., description="Fines in this category")
    summary: AgingCategorySummary = Field(..., description="Category summary")


class AgingReport(BaseModel):
    """Aging report breakdown."""
    current_0_30_days: AgingCategory = Field(
        ..., description="Fines 0-30 days old"
    )
    days_31_60: AgingCategory = Field(..., description="Fines 31-60 days old")
    days_61_90: AgingCategory = Field(..., description="Fines 61-90 days old")
    days_90_plus: AgingCategory = Field(..., description="Fines 90+ days old")


class OutstandingBalancesResponse(BaseModel):
    """Response for outstanding balances report."""
    aging_report: AgingReport = Field(..., description="Aging breakdown")
    pagination: PaginationInfo = Field(..., description="Pagination info")


# ==================== Budget vs Actual Schemas ====================


class BudgetVsActualResponse(BaseModel):
    """Response for budget vs actual analysis."""
    note: Optional[str] = Field(None, description="Additional notes")
    monthly_actual: Dict[str, float] = Field(
        ..., description="Actual revenue by month"
    )
    year: int = Field(..., description="Year analyzed")


# ==================== Export Response Schemas ====================


class ExportResponse(BaseModel):
    """Response for export requests."""
    status: str = Field(..., description="Export status")
    format: str = Field(..., description="Export format (csv, json, etc)")
    report_type: str = Field(..., description="Type of report exported")
    generated_at: str = Field(..., description="Timestamp of export")


# ==================== Cache Clear Response ====================


class CacheClearResponse(BaseModel):
    """Response for cache clear operation."""
    status: str = Field(..., description="Operation status")
    message: str = Field(..., description="Detailed message")
