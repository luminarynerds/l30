"""
State Annual Reports API for Little Schitt Creek Library.

Provides endpoints for generating, retrieving, validating, and exporting
state-required annual reports with pre-populated statistical data.

Features:
- Automatic data aggregation from all library modules
- State-specific data requirements and validation
- Multi-format export (PDF, Excel, XML)
- Year-over-year comparison functionality
- Audit trail and change tracking
"""

import io
import json
import logging
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.annual_report import AnnualReport, ReportStatus
from ...models.user import User
from ...services.annual_report_service import AnnualReportService
from .auth import get_current_user
from .dependencies import check_staff_access

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/annual-reports", tags=["annual-reports"])


# ==========================================
# Schema Classes
# ==========================================

class AnnualReportBase:
    """Base response model for annual reports"""
    pass


class AnnualReportCreate:
    """Request model for creating an annual report"""
    fiscal_year: int
    state_code: str
    library_name: str
    library_id: Optional[str] = None


class AnnualReportResponse:
    """Response model for annual reports"""
    id: int
    fiscal_year: int
    state_code: str
    library_name: str
    library_id: Optional[str]
    status: str
    is_validated: bool
    total_checkouts: Optional[int]
    total_registered_patrons: Optional[int]
    total_programs_offered: Optional[int]
    created_at: str
    updated_at: str


# ==========================================
# REPORT GENERATION
# ==========================================

@router.post(
    "/generate",
    status_code=status.HTTP_201_CREATED,
    summary="Generate Annual Report",
    description="Generate a comprehensive annual report for a fiscal year with all statistical fields pre-populated.",
)
@limiter.limit("10/hour")
async def generate_annual_report(
    request: Request,
    fiscal_year: int = Query(..., ge=2000, le=2099, description="Fiscal year (e.g., 2025)"),
    state_code: str = Query(..., min_length=2, max_length=2, description="State code (e.g., CA, TX)"),
    library_name: str = Query(..., min_length=1, description="Library name"),
    library_id: Optional[str] = Query(None, description="Optional state library ID"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate a comprehensive state annual report.

    Aggregates data from all library modules:
    - Circulation statistics (checkouts, renewals, holds)
    - Patron registration and demographics
    - Program attendance and events
    - Collection size and acquisitions
    - Financial figures from budget module
    - Staff FTE calculations
    - Hours open calculations
    - Building square footage
    - Technology counts
    - Visitor statistics and reference questions

    Returns pre-populated report with all statistical fields calculated.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)

        # Generate the report
        report = await service.generate_annual_report(
            fiscal_year=fiscal_year,
            state_code=state_code,
            library_name=library_name,
            library_id=library_id,
            user_id=current_user.id,
        )

        logger.info(f"Annual report generated: ID {report.id}, FY{fiscal_year}, {state_code}")

        return {
            "id": report.id,
            "fiscal_year": report.fiscal_year,
            "state_code": report.state_code,
            "library_name": report.library_name,
            "status": report.status.value,
            "is_validated": report.is_validated,
            "total_checkouts": report.total_checkouts,
            "total_registered_patrons": report.total_registered_patrons,
            "total_programs_offered": report.total_programs_offered,
            "created_at": report.created_at.isoformat(),
        }

    except Exception as e:
        logger.error(f"Error generating annual report: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate annual report",
        )


# ==========================================
# REPORT RETRIEVAL
# ==========================================

@router.get(
    "/{report_id}",
    summary="Get Annual Report",
    description="Retrieve a specific annual report by ID.",
)
@limiter.limit("30/minute")
async def get_annual_report(
    request: Request,
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieve a specific annual report with all data fields.

    Returns complete report including:
    - All statistical fields
    - Validation status and errors
    - Year-over-year comparisons
    - Export file paths
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        report = await service.get_report(report_id)

        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Annual report not found",
            )

        return {
            "id": report.id,
            "fiscal_year": report.fiscal_year,
            "state_code": report.state_code,
            "library_name": report.library_name,
            "library_id": report.library_id,
            "status": report.status.value,
            "is_validated": report.is_validated,
            "validation_errors": report.validation_errors,
            # Circulation
            "total_checkouts": report.total_checkouts,
            "total_renewals": report.total_renewals,
            "total_returns": report.total_returns,
            "checkouts_by_item_type": report.checkouts_by_item_type,
            "total_holds_placed": report.total_holds_placed,
            "total_holds_filled": report.total_holds_filled,
            "collection_turnover_rate": float(report.collection_turnover_rate) if report.collection_turnover_rate else None,
            # Patron
            "total_registered_patrons": report.total_registered_patrons,
            "active_patrons": report.active_patrons,
            "new_patrons_registered": report.new_patrons_registered,
            "patrons_by_age_group": report.patrons_by_age_group,
            "resident_patrons": report.resident_patrons,
            "non_resident_patrons": report.non_resident_patrons,
            # Collection
            "total_items_owned": report.total_items_owned,
            "total_titles_owned": report.total_titles_owned,
            "items_by_format": report.items_by_format,
            "items_added_during_year": report.items_added_during_year,
            "items_withdrawn_during_year": report.items_withdrawn_during_year,
            "electronic_titles": report.electronic_titles,
            "total_collection_value": float(report.total_collection_value) if report.total_collection_value else None,
            # Programs
            "total_programs_offered": report.total_programs_offered,
            "total_program_attendance": report.total_program_attendance,
            "avg_attendance_per_program": float(report.avg_attendance_per_program) if report.avg_attendance_per_program else None,
            # Facility
            "total_hours_open_per_year": report.total_hours_open_per_year,
            "days_open_per_week": report.days_open_per_week,
            "building_square_footage": report.building_square_footage,
            "number_of_locations": report.number_of_locations,
            # Technology
            "public_computer_stations": report.public_computer_stations,
            "wifi_enabled": report.wifi_enabled,
            # Financial
            "total_operating_revenue": float(report.total_operating_revenue) if report.total_operating_revenue else None,
            "total_operating_expenditure": float(report.total_operating_expenditure) if report.total_operating_expenditure else None,
            "personnel_expenditure": float(report.personnel_expenditure) if report.personnel_expenditure else None,
            # Staff
            "total_staff_fte": float(report.total_staff_fte) if report.total_staff_fte else None,
            # Visitor
            "total_library_visits": report.total_library_visits,
            "reference_questions_answered": report.reference_questions_answered,
            # Year-over-year
            "checkout_growth_percent": float(report.checkout_growth_percent) if report.checkout_growth_percent else None,
            "patron_growth_percent": float(report.patron_growth_percent) if report.patron_growth_percent else None,
            "visit_growth_percent": float(report.visit_growth_percent) if report.visit_growth_percent else None,
            "created_at": report.created_at.isoformat(),
            "updated_at": report.updated_at.isoformat() if report.updated_at else None,
            "submitted_to_state_at": report.submitted_to_state_at.isoformat() if report.submitted_to_state_at else None,
            "submission_status": report.submission_status,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving annual report: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve annual report",
        )


# ==========================================
# REPORT LISTING
# ==========================================

@router.get(
    "",
    summary="List Annual Reports",
    description="List annual reports with optional filtering by fiscal year or state code.",
)
@limiter.limit("30/minute")
async def list_annual_reports(
    request: Request,
    fiscal_year: Optional[int] = Query(None, description="Filter by fiscal year"),
    state_code: Optional[str] = Query(None, description="Filter by state code"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List annual reports.

    Optional filters:
    - `fiscal_year`: Filter by fiscal year
    - `state_code`: Filter by state code
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        reports = await service.list_reports(
            fiscal_year=fiscal_year,
            state_code=state_code,
        )

        return {
            "reports": [
                {
                    "id": r.id,
                    "fiscal_year": r.fiscal_year,
                    "state_code": r.state_code,
                    "library_name": r.library_name,
                    "status": r.status.value,
                    "is_validated": r.is_validated,
                    "created_at": r.created_at.isoformat(),
                    "submitted_to_state_at": r.submitted_to_state_at.isoformat() if r.submitted_to_state_at else None,
                }
                for r in reports
            ],
            "count": len(reports),
        }

    except Exception as e:
        logger.error(f"Error listing annual reports: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list annual reports",
        )


# ==========================================
# VALIDATION
# ==========================================

@router.post(
    "/{report_id}/validate",
    summary="Validate Annual Report",
    description="Validate an annual report against state-specific data requirements.",
)
@limiter.limit("30/minute")
async def validate_annual_report(
    request: Request,
    report_id: int,
    state_code: Optional[str] = Query(None, description="Override state code for validation"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Validate an annual report.

    Checks all required fields against state-specific validation rules.
    Returns validation status and any errors.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        is_valid, errors = await service.validate_report(report_id, state_code)

        return {
            "report_id": report_id,
            "is_valid": is_valid,
            "errors": errors,
            "error_count": len(errors),
        }

    except Exception as e:
        logger.error(f"Error validating annual report: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to validate annual report",
        )


# ==========================================
# EXPORT
# ==========================================

@router.get(
    "/{report_id}/export/excel",
    summary="Export as Excel",
    description="Export annual report in Excel format.",
)
@limiter.limit("20/hour")
async def export_annual_report_excel(
    request: Request,
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export annual report in Excel format.

    Includes all statistical data formatted for state submission.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        report = await service.get_report(report_id)

        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Annual report not found",
            )

        # TODO: Implement Excel export using openpyxl or similar
        # For now, return a placeholder response
        return {
            "message": "Excel export functionality coming soon",
            "report_id": report_id,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting annual report: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to export annual report",
        )


@router.get(
    "/{report_id}/export/pdf",
    summary="Export as PDF",
    description="Export annual report in PDF format.",
)
@limiter.limit("20/hour")
async def export_annual_report_pdf(
    request: Request,
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export annual report in PDF format.

    Includes all statistical data with professional formatting.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        report = await service.get_report(report_id)

        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Annual report not found",
            )

        # TODO: Implement PDF export using ReportLab
        # For now, return a placeholder response
        return {
            "message": "PDF export functionality coming soon",
            "report_id": report_id,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting annual report to PDF: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to export annual report",
        )


@router.get(
    "/{report_id}/export/xml",
    summary="Export as XML",
    description="Export annual report in XML format for state submission.",
)
@limiter.limit("20/hour")
async def export_annual_report_xml(
    request: Request,
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export annual report in XML format.

    Formatted according to state library requirements.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        report = await service.get_report(report_id)

        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Annual report not found",
            )

        # TODO: Implement XML export
        # For now, return a placeholder response
        return {
            "message": "XML export functionality coming soon",
            "report_id": report_id,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting annual report to XML: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to export annual report",
        )


# ==========================================
# COMPARISON
# ==========================================

@router.get(
    "/{report_id}/comparison",
    summary="Year-over-Year Comparison",
    description="Get year-over-year comparison data for an annual report.",
)
@limiter.limit("30/minute")
async def get_yoy_comparison(
    request: Request,
    report_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get year-over-year comparison metrics.

    Shows growth percentages and changes in key metrics compared to prior year.
    """
    try:
        check_staff_access(current_user)

        service = AnnualReportService(db)
        report = await service.get_report(report_id)

        if not report:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Annual report not found",
            )

        return {
            "report_id": report_id,
            "current_year": {
                "total_checkouts": report.total_checkouts,
                "total_patrons": report.total_registered_patrons,
                "total_visits": report.total_library_visits,
                "total_programs": report.total_programs_offered,
                "total_expenditure": float(report.total_operating_expenditure) if report.total_operating_expenditure else None,
            },
            "prior_year": {
                "total_checkouts": report.prior_year_total_checkouts,
                "total_patrons": report.prior_year_total_patrons,
                "total_visits": report.prior_year_total_visits,
                "total_programs": report.prior_year_total_programs,
                "total_expenditure": float(report.prior_year_total_expenditure) if report.prior_year_total_expenditure else None,
            },
            "growth_percent": {
                "checkouts": float(report.checkout_growth_percent) if report.checkout_growth_percent else None,
                "patrons": float(report.patron_growth_percent) if report.patron_growth_percent else None,
                "visits": float(report.visit_growth_percent) if report.visit_growth_percent else None,
                "programs": float(report.program_growth_percent) if report.program_growth_percent else None,
            },
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting year-over-year comparison: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get year-over-year comparison",
        )
