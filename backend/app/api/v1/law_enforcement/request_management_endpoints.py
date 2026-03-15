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
    "/requests",
    response_model=LawEnforcementRequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new law enforcement request",
    description="Log a new law enforcement request for patron data. Creates checklist items and audit trail.",
)
async def create_request(
    request: Request,
    data: LawEnforcementRequestCreate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Create a new law enforcement request."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.create_request(
        data=data,
        created_by=current_user,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    # Get checklist progress
    progress = await service.get_checklist_progress(le_request.id)

    response = LawEnforcementRequestResponse(
        **{k: v for k, v in le_request.__dict__.items() if not k.startswith("_")},
        checklist_progress=progress,
    )

    if le_request.patron:
        response.patron = PatronSummary(
            id=le_request.patron.id,
            first_name=le_request.patron.first_name,
            last_name=le_request.patron.last_name,
            library_card=le_request.patron.library_card,
        )

    return response


@router.get(
    "/requests",
    response_model=LawEnforcementRequestListResponse,
    summary="List law enforcement requests",
    description="List all law enforcement requests with optional filters.",
)
async def list_requests(
    request: Request,
    skip: int = 0,
    limit: int = 50,
    request_type: Optional[RequestType] = None,
    workflow_status: Optional[WorkflowStatus] = None,
    legal_review_status: Optional[LegalReviewStatus] = None,
    year: Optional[int] = None,
    patron_id: Optional[int] = None,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """List law enforcement requests with pagination and filters."""
    service = LawEnforcementService(db)
    requests, total = await service.list_requests(
        skip=skip,
        limit=limit,
        request_type=request_type,
        workflow_status=workflow_status,
        legal_review_status=legal_review_status,
        year=year,
        patron_id=patron_id,
    )

    items = [
        LawEnforcementRequestListItem(
            id=r.id,
            tracking_number=r.tracking_number,
            requesting_agency=r.requesting_agency,
            request_type=r.request_type,
            date_received=r.date_received,
            date_due=r.date_due,
            patron_name_on_request=r.patron_name_on_request,
            legal_review_status=r.legal_review_status,
            workflow_status=r.workflow_status,
            created_at=r.created_at,
        )
        for r in requests
    ]

    return LawEnforcementRequestListResponse(
        items=items,
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/requests/{request_id}",
    response_model=LawEnforcementRequestResponse,
    summary="Get a law enforcement request",
    description="Get detailed information about a specific law enforcement request.",
)
async def get_request(
    request: Request,
    request_id: int,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific law enforcement request by ID."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.get_request(
        request_id=request_id,
        viewer=current_user,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    if not le_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Law enforcement request not found",
        )

    # Get checklist progress
    progress = await service.get_checklist_progress(le_request.id)

    response = LawEnforcementRequestResponse(
        **{k: v for k, v in le_request.__dict__.items() if not k.startswith("_")},
        checklist_progress=progress,
    )

    if le_request.patron:
        response.patron = PatronSummary(
            id=le_request.patron.id,
            first_name=le_request.patron.first_name,
            last_name=le_request.patron.last_name,
            library_card=le_request.patron.library_card,
        )

    return response


@router.patch(
    "/requests/{request_id}",
    response_model=LawEnforcementRequestResponse,
    summary="Update a law enforcement request",
    description="Update details of a law enforcement request.",
)
async def update_request(
    request: Request,
    request_id: int,
    data: LawEnforcementRequestUpdate,
    current_user: User = Depends(require_law_enforcement_access),
    db: AsyncSession = Depends(get_db),
):
    """Update a law enforcement request."""
    ip_address, user_agent = get_request_metadata(request)

    service = LawEnforcementService(db)
    le_request = await service.update_request(
        request_id=request_id,
        data=data,
        updated_by=current_user,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    if not le_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Law enforcement request not found",
        )

    progress = await service.get_checklist_progress(le_request.id)

    return LawEnforcementRequestResponse(
        **{k: v for k, v in le_request.__dict__.items() if not k.startswith("_")},
        checklist_progress=progress,
    )


