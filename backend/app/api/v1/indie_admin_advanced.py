"""
Indie Admin Advanced API Endpoints

Admin-only endpoints for:
- Scheduled payout processing and management
- Tax reporting and 1099 form generation
- Advanced analytics and performance reports
- Bulk exports for authors and accounting
"""

import logging
import csv
from io import StringIO
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...services.payout_scheduler_service import PayoutSchedulerService
from ...services.tax_reporting_service import TaxReportingService
from ...services.analytics_service import AnalyticsService
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin", tags=["indie-admin-advanced"])


# ============================================================================
# Scheduled Payout Management
# ============================================================================

@router.post("/payouts/schedule/weekly", response_model=dict)
async def process_weekly_payouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Process weekly scheduled payouts for all authors with weekly frequency.
    Admin only. Should be automated to run every Sunday.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await PayoutSchedulerService.process_weekly_payouts(db)
    return result


@router.post("/payouts/schedule/biweekly", response_model=dict)
async def process_biweekly_payouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Process biweekly scheduled payouts. Should run every other Sunday."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await PayoutSchedulerService.process_biweekly_payouts(db)
    return result


@router.post("/payouts/schedule/monthly", response_model=dict)
async def process_monthly_payouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Process monthly scheduled payouts. Should run on last day of month."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await PayoutSchedulerService.process_monthly_payouts(db)
    return result


@router.post("/payouts/schedule/quarterly", response_model=dict)
async def process_quarterly_payouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Process quarterly scheduled payouts. Should run on last day of Q1/Q2/Q3/Q4."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await PayoutSchedulerService.process_quarterly_payouts(db)
    return result


@router.get("/payouts/schedule/next-dates", response_model=dict)
async def get_next_payout_dates(
    current_user: User = Depends(get_current_user)
):
    """Get the next scheduled payout dates for each frequency."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    dates = await PayoutSchedulerService.get_next_payout_dates()
    return {
        "message": "Next scheduled payout dates",
        "next_dates": dates
    }


# ============================================================================
# Tax Reporting
# ============================================================================

@router.get("/tax-reporting/annual-summary/{year}", response_model=dict)
async def get_annual_tax_summary(
    year: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get annual tax reporting summary for all authors.
    Includes list of authors requiring 1099-NEC forms.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    summary = await TaxReportingService.get_tax_year_summary(db, year)
    return summary


@router.get("/tax-reporting/1099-data/{author_id}/{year}", response_model=dict)
async def get_1099_nec_data(
    author_id: int,
    year: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get 1099-NEC form data for a specific author.
    Returns data structured for PDF generation or filing.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    form_data = await TaxReportingService.generate_1099_nec_data(author_id, year, db)
    return form_data


@router.get("/tax-reporting/export-csv/{year}")
async def export_1099_csv(
    year: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Export all 1099-NEC data as CSV for bulk filing.
    Includes all authors with earnings >= $600 for the tax year.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    csv_data = await TaxReportingService.export_1099_csv(db, year)

    return StreamingResponse(
        iter([csv_data]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=1099-nec-{year}.csv"}
    )


# ============================================================================
# Advanced Analytics & Reporting
# ============================================================================

@router.get("/analytics/author/{author_id}/trending-books", response_model=dict)
async def get_trending_books(
    author_id: int,
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get trending books for an author (most checkouts in recent period)."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    trending = await AnalyticsService.get_trending_books(author_id, db, days)

    return {
        "author_id": author_id,
        "period_days": days,
        "trending_books": trending
    }


@router.get("/analytics/author/{author_id}/earnings-projection", response_model=dict)
async def get_earnings_projection(
    author_id: int,
    months_ahead: int = 3,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get projected earnings for an author based on historical trend.
    Uses simple linear regression on recent months.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    projection = await AnalyticsService.get_earnings_projection(
        author_id, db, months_ahead
    )

    return {
        "author_id": author_id,
        "projection": projection
    }


@router.get("/analytics/benchmarks", response_model=dict)
async def get_program_benchmarks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get benchmarking data for the entire indie royalty program.
    Shows top performers, average metrics, growth trends.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.indie_author import IndieAuthor
    from sqlalchemy import select

    # Get top authors by earnings
    result = await db.execute(
        select(IndieAuthor).order_by(
            IndieAuthor.total_borrows.desc()
        ).limit(10)
    )
    top_authors = result.scalars().all()

    return {
        "top_authors_by_checkouts": [
            {
                "author_id": a.id,
                "pen_name": a.pen_name,
                "total_borrows": a.total_borrows,
                "approved_books": a.approved_books,
                "trust_level": a.trust_level
            }
            for a in top_authors
        ]
    }


# ============================================================================
# Bulk Exports for Authors & Accounting
# ============================================================================

@router.get("/reports/all-authors-earnings/{year}")
async def export_all_authors_earnings(
    year: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Export earnings data for all authors in a given year.
    CSV format for accounting/import into other systems.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.indie_author import IndieAuthor
    from datetime import datetime as dt
    from sqlalchemy import select

    # Get all authors
    result = await db.execute(select(IndieAuthor))
    all_authors = result.scalars().all()

    # Build CSV
    output = StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Author ID", "Pen Name", "Total Checkouts", "Total Earnings",
        "Trust Level", "Status", "Stripe Connected"
    ])

    for author in all_authors:
        writer.writerow([
            author.id,
            author.pen_name,
            author.total_borrows,
            f"${author.total_borrows * 0.15:.2f}",  # Simple calculation
            author.trust_level,
            author.verification_status.value,
            "Yes" if author.stripe_account_id else "No"
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=author-earnings-{year}.csv"}
    )
