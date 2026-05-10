# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unified Reports API.

Provides a single set of endpoints for generating, exporting, and tracking
reports via the consolidated ReportFactory. All report types (circulation,
financial, patron activity, collection, compliance) use the same interface.

Existing domain-specific endpoints (financial_reports.py, reports.py, etc.)
remain functional for backwards compatibility; this module adds the new
unified multi-format export and async generation capabilities.
"""

import io
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, status
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.cache import get_redis
from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.user import User
from ...services import operations_audit_service as ops_audit
from ...services.reports.base import OutputFormat, ReportFilters
from ...services.reports.factory import ReportFactory, ReportType
from .auth import get_current_user
from .dependencies import check_staff_access

router = APIRouter(prefix="/unified-reports", tags=["unified-reports"])
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Content-type mapping
# ---------------------------------------------------------------------------

_CONTENT_TYPES = {
    OutputFormat.JSON: "application/json",
    OutputFormat.CSV: "text/csv",
    OutputFormat.EXCEL: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    OutputFormat.PDF: "application/pdf",
}

_FILE_EXTENSIONS = {
    OutputFormat.JSON: "json",
    OutputFormat.CSV: "csv",
    OutputFormat.EXCEL: "xlsx",
    OutputFormat.PDF: "pdf",
}


# ---------------------------------------------------------------------------
# Helper: build factory from request deps
# ---------------------------------------------------------------------------

async def _get_factory(db: AsyncSession) -> ReportFactory:
    redis = None
    try:
        redis = await get_redis()
    except Exception:
        logger.debug("Redis not available; report caching disabled")
    return ReportFactory(db, redis)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/types")
async def list_report_types(
    current_user: User = Depends(get_current_user),
):
    """List all available report types and output formats."""
    return {
        "report_types": [t.value for t in ReportType],
        "output_formats": [f.value for f in OutputFormat],
    }


@router.get("/generate/{report_type}")
@limiter.limit("10/minute")
async def generate_report(
    request: Request,
    report_type: ReportType = Path(..., description="Report type"),
    format: OutputFormat = Query(OutputFormat.JSON, description="Output format"),
    start_date: Optional[str] = Query(None, description="Start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="End date (ISO format)"),
    fiscal_year: Optional[int] = Query(None, description="Fiscal year (for compliance)"),
    state_code: Optional[str] = Query(None, description="State code (for compliance)"),
    branch_id: Optional[int] = Query(None, description="Branch ID filter"),
    use_cache: bool = Query(True, description="Use cached results if available"),
    cache_ttl: Optional[int] = Query(None, description="Override cache TTL (seconds)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a report synchronously and return it in the requested format.

    Supported report types: circulation, financial, patron_activity, collection, compliance.
    Supported formats: json, csv, excel, pdf.

    **Access**: Staff only
    """
    check_staff_access(current_user)

    try:
        start = _parse_date(start_date) if start_date else None
        end = _parse_date(end_date) if end_date else None
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS).",
        )

    filters = ReportFilters(
        start_date=start,
        end_date=end,
        fiscal_year=fiscal_year,
        state_code=state_code,
        branch_id=branch_id,
    )

    factory = await _get_factory(db)

    try:
        result_bytes, cache_hit = await factory.generate_with_meta(
            report_type,
            filters,
            format,
            use_cache=use_cache,
            cache_ttl=cache_ttl,
        )
    except Exception as e:
        logger.error("Report generation failed: %s", e, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate {report_type.value} report",
        )

    # Audit-log every fresh generation (cache hits don't touch the DB or builders).
    if not cache_hit:
        await _audit_report_generated(
            db, user=current_user, report_type=report_type, output=format, filters=filters
        )

    content_type = _CONTENT_TYPES[format]
    ext = _FILE_EXTENSIONS[format]
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"{report_type.value}_report_{timestamp}.{ext}"
    cache_header = {
        "X-Cache-Hit": "1" if cache_hit else "0",
        "Access-Control-Expose-Headers": "X-Cache-Hit, Content-Disposition",
    }

    if format == OutputFormat.JSON:
        return Response(content=result_bytes, media_type=content_type, headers=cache_header)

    return Response(
        content=result_bytes,
        media_type=content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            **cache_header,
        },
    )


@router.post("/generate-async/{report_type}")
@limiter.limit("5/minute")
async def generate_report_async(
    request: Request,
    report_type: ReportType = Path(..., description="Report type"),
    format: OutputFormat = Query(OutputFormat.JSON, description="Output format"),
    start_date: Optional[str] = Query(None, description="Start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="End date (ISO format)"),
    fiscal_year: Optional[int] = Query(None, description="Fiscal year (for compliance)"),
    state_code: Optional[str] = Query(None, description="State code (for compliance)"),
    branch_id: Optional[int] = Query(None, description="Branch ID filter"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Start async report generation and return a tracking ID.

    Use ``GET /unified-reports/progress/{report_id}`` to poll progress.
    Use ``GET /unified-reports/result/{report_id}`` to download when complete.

    **Access**: Staff only
    """
    check_staff_access(current_user)

    try:
        start = _parse_date(start_date) if start_date else None
        end = _parse_date(end_date) if end_date else None
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format.",
        )

    filters = ReportFilters(
        start_date=start,
        end_date=end,
        fiscal_year=fiscal_year,
        state_code=state_code,
        branch_id=branch_id,
    )

    factory = await _get_factory(db)
    report_id = await factory.generate_async(report_type, filters, format)

    await _audit_report_generated(
        db, user=current_user, report_type=report_type, output=format, filters=filters
    )

    return {
        "report_id": report_id,
        "report_type": report_type.value,
        "format": format.value,
        "status": "pending",
        "progress_url": f"/api/v1/unified-reports/progress/{report_id}",
        "result_url": f"/api/v1/unified-reports/result/{report_id}",
    }


@router.get("/progress/{report_id}")
async def get_report_progress(
    report_id: str = Path(..., description="Report tracking ID"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get progress for an async report generation."""
    check_staff_access(current_user)

    factory = await _get_factory(db)
    progress = await factory.get_progress(report_id)

    if progress is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report {report_id} not found",
        )

    return progress


@router.get("/result/{report_id}")
async def get_report_result(
    report_id: str = Path(..., description="Report tracking ID"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download the completed async report."""
    check_staff_access(current_user)

    factory = await _get_factory(db)

    progress = await factory.get_progress(report_id)
    if progress is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report {report_id} not found",
        )

    if progress.get("status") != "completed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Report not ready. Status: {progress.get('status')}",
        )

    result = await factory.get_async_result(report_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report result expired or not available",
        )

    return Response(
        content=result,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="report_{report_id}"'},
    )


@router.post("/cache/invalidate")
@limiter.limit("5/minute")
async def invalidate_report_cache(
    request: Request,
    report_type: Optional[ReportType] = Query(None, description="Specific type to invalidate (or all)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clear cached reports."""
    check_staff_access(current_user)

    factory = await _get_factory(db)
    count = await factory.invalidate_cache(report_type)

    return {
        "status": "success",
        "invalidated": count,
        "scope": report_type.value if report_type else "all",
    }


@router.delete("/cache/{report_type}")
@limiter.limit("10/minute")
async def delete_report_cache(
    request: Request,
    report_type: ReportType = Path(..., description="Report type cache to clear"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clear cached reports for a specific type. Used by the frontend Refresh button."""
    check_staff_access(current_user)

    factory = await _get_factory(db)
    count = await factory.invalidate_cache(report_type)

    return {
        "status": "success",
        "invalidated": count,
        "scope": report_type.value,
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _parse_date(value: str) -> datetime:
    """Parse an ISO date string into a timezone-aware datetime."""
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


async def _audit_report_generated(
    db: AsyncSession,
    *,
    user: User,
    report_type: ReportType,
    output: OutputFormat,
    filters: ReportFilters,
) -> None:
    """Record a fresh report generation to the operations audit log.

    Failures here never propagate — audit logging must not break report delivery.
    """
    from ...models.operations_audit_log import OperationType

    details = {
        "report_type": report_type.value,
        "output": output.value,
        "start_date": filters.start_date.isoformat() if filters.start_date else None,
        "end_date": filters.end_date.isoformat() if filters.end_date else None,
        "branch_id": filters.branch_id,
        "fiscal_year": filters.fiscal_year,
        "state_code": filters.state_code,
    }
    try:
        await ops_audit.log_system_operation(
            db,
            operation_type=OperationType.SYSTEM_REPORT_GENERATED,
            details=details,
            staff=user,
        )
    except Exception:
        logger.exception("Failed to audit-log report generation")
