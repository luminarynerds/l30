"""
State Compliance API Endpoints.

Provides access to state-specific compliance requirements including:
- Patron confidentiality laws
- Data retention periods
- Law enforcement response requirements
- State library reporting
- ID verification requirements
"""

import logging
from datetime import date
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....services.state_compliance_service import StateComplianceService
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()



@router.get("/vpat/current", response_model=dict)
async def get_current_vpat(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get the current VPAT report.

    Returns the most recent VPAT (Voluntary Product Accessibility Template)
    accessibility conformance report.
    """
    service = StateComplianceService(db)
    vpat = await service.get_current_vpat()

    if not vpat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No VPAT report found"
        )

    return {
        "id": vpat.id,
        "report_name": vpat.report_name,
        "report_version": vpat.report_version,
        "product_name": vpat.product_name,
        "product_version": vpat.product_version,
        "evaluation_date": vpat.evaluation_date.isoformat(),
        "overall_conformance": vpat.overall_conformance.value,
        "wcag_version": vpat.wcag_version,
        "wcag_level": vpat.wcag_level,
        "is_current": vpat.is_current,
    }


@router.get("/vpat/{vpat_id}/document", response_model=dict)
async def get_vpat_document(
    vpat_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Generate a complete VPAT document.

    Returns the full VPAT document structure that can be rendered
    to HTML, PDF, or other formats.
    """
    service = StateComplianceService(db)
    try:
        return await service.generate_vpat_document(vpat_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


class CreateVPATRequest(BaseModel):
    """Request to create a new VPAT report."""
    report_name: str = Field(..., min_length=1, max_length=255)
    report_version: str = Field(..., min_length=1, max_length=20)
    evaluation_date: date
    product_version: Optional[str] = None
    evaluator_name: Optional[str] = None
    evaluator_organization: Optional[str] = None
    wcag_version: str = "2.1"
    wcag_level: str = "AA"
    initialize_criteria: bool = True


@router.get("/vpat", status_code=status.HTTP_201_CREATED, response_model=dict)
@router.post("/vpat", status_code=status.HTTP_201_CREATED, response_model=dict)
async def create_vpat_report(
    request: CreateVPATRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Create a new VPAT report.

    Creates a new VPAT accessibility conformance report. If initialize_criteria
    is True, populates the report with all WCAG 2.1 AA criteria.

    Requires DIRECTOR or higher access.
    """
    from ...models.state_compliance import VPATConformanceLevel

    service = StateComplianceService(db)
    vpat = await service.create_vpat_report(
        report_name=request.report_name,
        report_version=request.report_version,
        evaluation_date=request.evaluation_date,
        created_by_id=current_user.id,
        product_version=request.product_version,
        evaluator_name=request.evaluator_name,
        evaluator_organization=request.evaluator_organization,
        wcag_version=request.wcag_version,
        wcag_level=request.wcag_level,
    )

    criteria_count = 0
    if request.initialize_criteria:
        criteria_count = await service.initialize_vpat_with_default_criteria(
            vpat_report_id=vpat.id,
            default_conformance=VPATConformanceLevel.NOT_EVALUATED,
        )

    return {
        "id": vpat.id,
        "report_name": vpat.report_name,
        "report_version": vpat.report_version,
        "criteria_initialized": criteria_count,
        "message": f"VPAT report created with {criteria_count} criteria",
    }


@router.get("/vpat/{vpat_id}/criteria", response_model=List[dict])
async def get_vpat_criteria(
    vpat_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get all criteria for a VPAT report.

    Returns the evaluation status for each WCAG criterion.
    """
    service = StateComplianceService(db)
    criteria = await service.get_vpat_criteria(vpat_id)

    return [
        {
            "id": c.id,
            "standard": c.standard,
            "criterion_id": c.criterion_id,
            "criterion_name": c.criterion_name,
            "level": c.level,
            "conformance_level": c.conformance_level.value,
            "remarks": c.remarks,
        }
        for c in criteria
    ]


class UpdateVPATCriterionRequest(BaseModel):
    """Request to update a VPAT criterion."""
    conformance_level: str = Field(..., description="supports, partially_supports, does_not_support, not_applicable")
    remarks: Optional[str] = None


@router.get("/vpat/criteria/{criterion_id}", response_model=dict)
@router.put("/vpat/criteria/{criterion_id}", response_model=dict)
async def update_vpat_criterion(
    criterion_id: int,
    request: UpdateVPATCriterionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Update a VPAT criterion evaluation.

    Sets the conformance level and remarks for a specific criterion.
    Requires DIRECTOR or higher access.
    """
    from sqlalchemy import select
    from ...models.state_compliance import VPATConformanceLevel, VPATCriterion

    try:
        conformance = VPATConformanceLevel(request.conformance_level)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid conformance level: {request.conformance_level}"
        )

    result = await db.execute(
        select(VPATCriterion).where(VPATCriterion.id == criterion_id)
    )
    criterion = result.scalar_one_or_none()

    if not criterion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Criterion {criterion_id} not found"
        )

    criterion.conformance_level = conformance
    criterion.remarks = request.remarks
    await db.commit()

    return {
        "id": criterion.id,
        "criterion_id": criterion.criterion_id,
        "conformance_level": criterion.conformance_level.value,
        "remarks": criterion.remarks,
        "message": "Criterion updated",
    }


@router.get("/dashboard/config", response_model=dict)
async def get_dashboard_config(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """Get the current user's compliance dashboard configuration."""
    service = StateComplianceService(db)
    config = await service.get_dashboard_config(user_id=current_user.id)
    if not config:
        return {
            "configured": False,
            "enabled_widgets": [],
            "email_alerts_enabled": False,
            "alert_frequency": "weekly",
        }
    return {
        "configured": True,
        "enabled_widgets": config.enabled_widgets,
        "email_alerts_enabled": config.email_alerts_enabled,
        "alert_frequency": config.alert_frequency,
    }




