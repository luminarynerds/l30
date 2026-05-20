# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""API endpoints for the Book Ban Tracker & Advocacy Hub."""

import logging
from datetime import datetime, timezone
from math import ceil
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.ban_tracker import AdvocacyLetterTemplate, BanReport
from ...models.user import User, UserRole
from ...schemas.ban_tracker import (
    BanAlertResponse,
    BanReportCreate,
    BanReportPublicResponse,
    BanReportResponse,
    BanReportStats,
    BanReportUpdate,
    CivicLookupResponse,
    MostBannedBook,
    RepresentativeInfo,
    LetterTemplateCreate,
    LetterTemplateResponse,
    LetterTemplateUpdate,
    PaginatedBanReports,
    PaginatedPublicBanReports,
)
from ...services.acquisition_rationale_service import RationaleService
from ...services.ban_tracker_service import BanAlertService, BanTrackerService
from ...services.civic_api_service import CivicApiService
from ...services.pen_america_sync_service import PenAmericaSyncService
from .auth import get_current_user
from .dependencies import is_admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ban-tracker", tags=["ban-tracker"])
advocacy_router = APIRouter(prefix="/advocacy", tags=["advocacy"])


def _ensure_staff(current_user: User) -> None:
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin access required",
        )


async def _serialize_with_rationale(
    report: BanReport, rat_svc: RationaleService,
) -> BanReportResponse:
    """Serialize a single ban report and enrich it with rationale fields.

    Anticipation logic: the ban's ``reason_category`` must be present in
    the rationale's ``anticipated_challenge_reasons`` array. If either
    the catalog match is missing or there is no rationale on file, all
    three rationale fields stay at their defaults (False / None).
    """
    base = BanReportResponse.model_validate(report)
    if report.catalog_match_id is None:
        return base
    rationale = await rat_svc.get_by_catalog_item(report.catalog_match_id)
    if rationale is None:
        return base
    anticipated = bool(
        report.reason_category
        and report.reason_category
        in (rationale.anticipated_challenge_reasons or [])
    )
    return base.model_copy(update={
        "rationale_present": True,
        "rationale_anticipated": anticipated,
        "rationale_primary_use_case": rationale.primary_use_case_slug,
    })


async def _serialize_reports_with_rationale(
    reports: list[BanReport], db: AsyncSession,
) -> list[BanReportResponse]:
    rat_svc = RationaleService(db)
    return [await _serialize_with_rationale(r, rat_svc) for r in reports]


# ============================================================================
# Public Endpoints
# ============================================================================


@router.get("/public/reports", response_model=PaginatedPublicBanReports)
async def list_public_reports(
    state: str | None = Query(None, description="Filter by US state code (2-letter)"),
    ban_type: str | None = Query(None, description="Filter by ban type"),
    reason_category: str | None = Query(None, description="Filter by reason category"),
    source: str | None = Query(None, description="Filter by source (PEN_AMERICA, ALA, STAFF_ENTRY, NEWS)"),
    search: str | None = Query(None, description="Search by title or author"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List ban reports publicly (sanitized view)."""
    reports, total = await BanTrackerService.list_reports(
        db,
        state=state,
        ban_type=ban_type,
        source=source,
        reason_category=reason_category,
        search=search,
        page=page,
        per_page=per_page,
    )

    public_items = [
        BanReportPublicResponse(
            id=r.id,
            title=r.title,
            author=r.author,
            state=r.state,
            district=r.district,
            ban_type=r.ban_type.value if hasattr(r.ban_type, "value") else r.ban_type,
            reason_category=r.reason_category,
            source=r.source.value if hasattr(r.source, "value") else r.source,
            source_url=r.source_url,
            date_reported=r.date_reported,
            date_enacted=r.date_enacted,
            has_in_catalog=r.catalog_match_id is not None,
            catalog_item_id=r.catalog_match_id,
            cover_url=r.catalog_match.cover_url if r.catalog_match else None,
        )
        for r in reports
    ]

    return PaginatedPublicBanReports(
        items=public_items,
        total=total,
        page=page,
        per_page=per_page,
        pages=ceil(total / per_page) if total > 0 else 1,
    )


@router.get("/public/catalog-matches", response_model=list[BanReportPublicResponse])
async def list_public_catalog_matches(
    db: AsyncSession = Depends(get_db),
):
    """List all ban reports that match items in the library catalog (public)."""
    reports = await BanTrackerService.get_all_catalog_matches(db)
    return [
        BanReportPublicResponse(
            id=r.id,
            title=r.title,
            author=r.author,
            state=r.state,
            district=r.district,
            ban_type=r.ban_type.value if hasattr(r.ban_type, "value") else r.ban_type,
            reason_category=r.reason_category,
            source=r.source.value if hasattr(r.source, "value") else r.source,
            source_url=r.source_url,
            date_reported=r.date_reported,
            date_enacted=r.date_enacted,
            has_in_catalog=True,
            catalog_item_id=r.catalog_match_id,
            cover_url=r.catalog_match.cover_url if r.catalog_match else None,
        )
        for r in reports
    ]


@router.get("/public/stats", response_model=BanReportStats)
async def get_public_stats(
    db: AsyncSession = Depends(get_db),
):
    """Get public aggregate statistics for ban reports."""
    stats = await BanTrackerService.get_statistics(db)
    return BanReportStats(**stats)


@router.get("/public/most-banned", response_model=list[MostBannedBook])
async def get_most_banned(
    limit: int = Query(10, ge=1, le=50, description="Number of top books to return"),
    db: AsyncSession = Depends(get_db),
):
    """Get the most frequently banned/challenged books, aggregated by title+author."""
    rows = await BanTrackerService.get_most_banned(db, limit=limit)
    return [MostBannedBook(**r) for r in rows]


# ============================================================================
# Staff Endpoints
# ============================================================================


@router.get("/reports/stats", response_model=BanReportStats)
async def get_report_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Detailed ban report stats (staff only)."""
    _ensure_staff(current_user)
    stats = await BanTrackerService.get_statistics(db)
    return BanReportStats(**stats)


@router.get("/reports/matches", response_model=PaginatedBanReports)
async def list_catalog_matched_reports(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List ban reports that have a catalog match (staff only)."""
    _ensure_staff(current_user)
    reports, total = await BanTrackerService.get_catalog_matches(
        db,
        page=page,
        per_page=per_page,
    )
    return PaginatedBanReports(
        items=await _serialize_reports_with_rationale(reports, db),
        total=total,
        page=page,
        per_page=per_page,
        pages=ceil(total / per_page) if total > 0 else 1,
    )


@router.get("/reports", response_model=PaginatedBanReports)
async def list_reports(
    state: str | None = Query(None),
    ban_type: str | None = Query(None),
    source: str | None = Query(None),
    reason_category: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all ban reports with full detail (staff only)."""
    _ensure_staff(current_user)
    reports, total = await BanTrackerService.list_reports(
        db,
        state=state,
        ban_type=ban_type,
        source=source,
        reason_category=reason_category,
        search=search,
        page=page,
        per_page=per_page,
    )
    return PaginatedBanReports(
        items=await _serialize_reports_with_rationale(reports, db),
        total=total,
        page=page,
        per_page=per_page,
        pages=ceil(total / per_page) if total > 0 else 1,
    )


@router.post("/reports", response_model=BanReportResponse, status_code=status.HTTP_201_CREATED)
async def create_report(
    report_data: BanReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a manual ban report entry (staff only)."""
    _ensure_staff(current_user)
    data = report_data.model_dump()
    data["created_by_id"] = current_user.id
    report = await BanTrackerService.create_report(db, data)
    return BanReportResponse.model_validate(report)


@router.get("/reports/{report_id}", response_model=BanReportResponse)
async def get_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single ban report (staff only)."""
    _ensure_staff(current_user)
    report = await BanTrackerService.get_report(db, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ban report not found")
    return await _serialize_with_rationale(report, RationaleService(db))


@router.put("/reports/{report_id}", response_model=BanReportResponse)
async def update_report(
    report_id: int,
    update_data: BanReportUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a ban report (staff only)."""
    _ensure_staff(current_user)
    report = await BanTrackerService.update_report(
        db, report_id, update_data.model_dump(exclude_unset=True)
    )
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ban report not found")
    return BanReportResponse.model_validate(report)


@router.delete("/reports/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a ban report (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required to delete reports",
        )
    success = await BanTrackerService.delete_report(db, report_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ban report not found")


# ============================================================================
# Alert Endpoints
# ============================================================================


@router.get("/alerts", response_model=list[BanAlertResponse])
async def get_my_alerts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get unseen ban alerts for the current user."""
    alerts = await BanAlertService.get_unseen_alerts(db, current_user.id)
    return [BanAlertResponse.model_validate(a) for a in alerts]


@router.get("/alerts/count")
async def get_alert_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, int]:
    """Get count of unseen ban alerts for the current user."""
    count = await BanAlertService.get_unseen_count(db, current_user.id)
    return {"count": count}


@router.post("/alerts/{alert_id}/seen", response_model=BanAlertResponse)
async def mark_alert_seen(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a single ban alert as seen."""
    alert = await BanAlertService.mark_seen(db, alert_id, current_user.id)
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    return BanAlertResponse.model_validate(alert)


@router.post("/alerts/mark-all-seen")
async def mark_all_alerts_seen(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, int]:
    """Mark all unseen alerts as seen for the current user."""
    count = await BanAlertService.mark_all_seen(db, current_user.id)
    return {"marked_seen": count}


# ============================================================================
# Sync Endpoints
# ============================================================================


@router.post("/sync")
async def trigger_sync(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Trigger a manual PEN America data sync (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    result = await BanTrackerService.trigger_pen_america_sync(db)
    return result


@router.post("/sync/csv")
async def upload_csv_sync(
    file: UploadFile = File(..., description="CSV file exported from PEN America's index"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Upload a PEN America CSV file to import ban reports (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are accepted",
        )
    contents = await file.read()
    csv_text = contents.decode("utf-8-sig")
    result = await PenAmericaSyncService.sync_from_csv(db, csv_text)
    return result


@router.get("/sync/status")
async def get_sync_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Get status of the last PEN America sync (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    status_info = await BanTrackerService.get_sync_status(db)
    return status_info


# ============================================================================
# Advocacy Router - Public Endpoints
# ============================================================================


@advocacy_router.get("/reps", response_model=CivicLookupResponse)
async def lookup_reps(
    address: str = Query(..., description="Street address for representative lookup"),
):
    """Look up elected representatives by address."""
    officials, not_configured = await CivicApiService.lookup_reps(address)
    return CivicLookupResponse(
        address=address,
        officials=[RepresentativeInfo(**o) for o in officials],
        not_configured=not_configured,
    )


@advocacy_router.get("/letter-templates", response_model=list[LetterTemplateResponse])
async def list_letter_templates(
    db: AsyncSession = Depends(get_db),
):
    """List all active advocacy letter templates (public)."""
    stmt = (
        select(AdvocacyLetterTemplate)
        .where(AdvocacyLetterTemplate.is_active == True)  # noqa: E712
        .order_by(AdvocacyLetterTemplate.id)
    )
    result = await db.execute(stmt)
    templates = result.scalars().all()
    return [LetterTemplateResponse.model_validate(t) for t in templates]


@advocacy_router.get("/letter-templates/{template_id}", response_model=LetterTemplateResponse)
async def get_letter_template(
    template_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a single advocacy letter template."""
    stmt = select(AdvocacyLetterTemplate).where(AdvocacyLetterTemplate.id == template_id)
    result = await db.execute(stmt)
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter template not found",
        )
    return LetterTemplateResponse.model_validate(template)


# ============================================================================
# Advocacy Router - Staff Endpoints
# ============================================================================


@advocacy_router.post(
    "/letter-templates",
    response_model=LetterTemplateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_letter_template(
    template_data: LetterTemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new advocacy letter template (staff only)."""
    _ensure_staff(current_user)
    template = AdvocacyLetterTemplate(**template_data.model_dump())
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return LetterTemplateResponse.model_validate(template)


@advocacy_router.put("/letter-templates/{template_id}", response_model=LetterTemplateResponse)
async def update_letter_template(
    template_id: int,
    update_data: LetterTemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an advocacy letter template (staff only)."""
    _ensure_staff(current_user)
    stmt = select(AdvocacyLetterTemplate).where(AdvocacyLetterTemplate.id == template_id)
    result = await db.execute(stmt)
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter template not found",
        )
    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(template, field, value)
    await db.commit()
    await db.refresh(template)
    return LetterTemplateResponse.model_validate(template)


@advocacy_router.delete("/letter-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_letter_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an advocacy letter template (staff only)."""
    _ensure_staff(current_user)
    stmt = select(AdvocacyLetterTemplate).where(AdvocacyLetterTemplate.id == template_id)
    result = await db.execute(stmt)
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter template not found",
        )
    await db.delete(template)
    await db.commit()
