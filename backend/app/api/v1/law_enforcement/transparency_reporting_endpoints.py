"""
Law Enforcement Request API Endpoints.

SECURITY NOTICE: These endpoints are STRICTLY restricted to users with
DIRECTOR or LEGAL roles. Access attempts by other roles will be logged
and rejected.

This module handles:
- Law enforcement request tracking and management
- Legal review workflow
- Patron data export for compliance
- Immutable audit logging
- Transparency reporting
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.law_enforcement_request import (
    ChecklistItemType,
    LegalReviewStatus,
    RequestType,
    WorkflowStatus,
)
from ....models.user import User, UserRole
from ....schemas.law_enforcement_request import (
    AddNoteRequest,
    AuditLogResponse,
    ChecklistItemResponse,
    ChecklistItemUpdate,
    LawEnforcementRequestCreate,
    LawEnforcementRequestListItem,
    LawEnforcementRequestListResponse,
    LawEnforcementRequestResponse,
    LawEnforcementRequestUpdate,
    LawEnforcementStatsResponse,
    LegalReviewUpdate,
    PatronDataExportRequest,
    PatronDataExportResponse,
    PatronNotificationRecord,
    PatronSummary,
    RenderedTemplate,
    ResponseTemplateCreate,
    ResponseTemplateResponse,
    ResponseTemplateUpdate,
    ResponseUpdate,
    TransparencyReport,
    TransparencyReportRequest,
    WorkflowStatusUpdate,
)
from ....core.authorization import has_permission
from ....services.law_enforcement_service import LawEnforcementService
from ..auth import get_current_user

logger = logging.getLogger(__name__)


router = APIRouter()



@router.post(
    "/reports/transparency",
    response_model=TransparencyReport,
    summary="Generate transparency report",
    description="Generate an annual transparency report for law enforcement requests.",
)
async def generate_transparency_report(
    data: TransparencyReportRequest,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Generate annual transparency report."""
    service = LawEnforcementService(db)
    report = await service.generate_transparency_report(
        year=data.year,
        include_details=data.include_details,
    )
    return report


@router.get(
    "/reports/transparency/{year}",
    response_model=TransparencyReport,
    summary="Get transparency report for year",
    description="Get the transparency report for a specific year.",
)
async def get_transparency_report(
    year: int,
    include_details: bool = False,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Get transparency report for a specific year."""
    service = LawEnforcementService(db)
    report = await service.generate_transparency_report(
        year=year,
        include_details=include_details,
    )
    return report


