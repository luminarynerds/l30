import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....models.unified_compliance_audit import *
from ....models.user import User, UserRole
from ....services.unified_compliance_service import UnifiedComplianceService
from ..dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/requirements")
async def list_requirements(
    regulation_type: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    state_code: Optional[str] = Query(None),
    is_active: bool = Query(True),
    page: int = Query(1, ge=1),
    page_size: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List compliance requirements with filtering."""
    query = select(UnifiedComplianceRequirement).where(
        and_(
            UnifiedComplianceRequirement.organization_id == (current_user.home_library_system_id or 1),
            UnifiedComplianceRequirement.is_active == is_active,
        )
    )

    if regulation_type:
        query = query.where(
            UnifiedComplianceRequirement.regulation_type == regulation_type
        )
    if status_filter:
        query = query.where(UnifiedComplianceRequirement.status == status_filter)
    if state_code:
        query = query.where(UnifiedComplianceRequirement.state_code == state_code)

    # Count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    query = query.order_by(
        UnifiedComplianceRequirement.regulation_type,
        UnifiedComplianceRequirement.requirement_code,
    )
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    requirements = result.scalars().all()

    items = [
        {
            "id": r.id,
            "regulation_type": r.regulation_type.value,
            "regulation_citation": r.regulation_citation,
            "requirement_code": r.requirement_code,
            "requirement_title": r.requirement_title,
            "requirement_description": r.requirement_description,
            "applies_to_minors": r.applies_to_minors,
            "status": r.status.value,
            "implementation_description": r.implementation_description,
            "implementation_date": r.implementation_date.isoformat() if r.implementation_date else None,
            "verification_method": r.verification_method.value if r.verification_method else None,
            "last_verified_date": r.last_verified_date.isoformat() if r.last_verified_date else None,
            "next_verification_due": r.next_verification_due.isoformat() if r.next_verification_due else None,
            "verification_frequency_days": r.verification_frequency_days,
            "risk_score": r.risk_score,
            "state_code": r.state_code,
            "is_active": r.is_active,
        }
        for r in requirements
    ]

    return {
        "status": "success",
        "data": {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/requirements")
async def create_requirement(
    data: ComplianceRequirementCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Create a new compliance requirement."""
    reg_type = RegulationType(data.regulation_type)
    ver_method = VerificationMethod(data.verification_method) if data.verification_method else None

    req = UnifiedComplianceRequirement(
        organization_id=(current_user.home_library_system_id or 1),
        regulation_type=reg_type,
        regulation_citation=data.regulation_citation,
        regulation_url=data.regulation_url,
        requirement_code=data.requirement_code,
        requirement_title=data.requirement_title,
        requirement_description=data.requirement_description,
        applies_to_minors=data.applies_to_minors,
        status=RequirementStatus.not_implemented,
        implementation_description=data.implementation_description,
        verification_method=ver_method,
        verification_frequency_days=data.verification_frequency_days,
        risk_if_non_compliant=data.risk_if_non_compliant,
        penalty_description=data.penalty_description,
        state_code=data.state_code,
        notes=data.notes,
    )
    db.add(req)

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="requirement_created",
        action_category="compliance_management",
        resource_type="compliance_requirement",
        resource_description=f"{data.regulation_type}: {data.requirement_code}",
    )

    await db.commit()
    await db.refresh(req)
    return {"status": "success", "data": {"id": req.id}, "message": "Requirement created"}


@router.put("/requirements/{requirement_id}")
async def update_requirement(
    requirement_id: int,
    data: ComplianceRequirementUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update a compliance requirement."""
    result = await db.execute(
        select(UnifiedComplianceRequirement).where(
            and_(
                UnifiedComplianceRequirement.id == requirement_id,
                UnifiedComplianceRequirement.organization_id == (current_user.home_library_system_id or 1),
            )
        )
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")

    old_status = req.status.value

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key == "status" and value:
            value = RequirementStatus(value)
        if key == "verification_method" and value:
            value = VerificationMethod(value)
        if hasattr(req, key):
            setattr(req, key, value)

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="requirement_updated",
        action_category="compliance_management",
        resource_type="compliance_requirement",
        resource_id=str(requirement_id),
        old_value={"status": old_status},
        new_value=update_data,
    )

    await db.commit()
    return {"status": "success", "message": "Requirement updated"}


@router.post("/requirements/{requirement_id}/verify")
async def verify_requirement(
    requirement_id: int,
    notes: Optional[str] = None,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Record verification of a compliance requirement."""
    result = await db.execute(
        select(UnifiedComplianceRequirement).where(
            and_(
                UnifiedComplianceRequirement.id == requirement_id,
                UnifiedComplianceRequirement.organization_id == (current_user.home_library_system_id or 1),
            )
        )
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")

    today = date.today()
    req.status = RequirementStatus.verified
    req.last_verified_date = today
    req.last_verified_by_id = current_user.id
    req.next_verification_due = today + timedelta(days=req.verification_frequency_days)
    if notes:
        req.notes = notes

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="requirement_verified",
        action_category="compliance_verification",
        resource_type="compliance_requirement",
        resource_id=str(requirement_id),
        resource_description=req.requirement_title,
    )

    await db.commit()
    return {
        "status": "success",
        "message": "Requirement verified",
        "data": {
            "next_verification_due": req.next_verification_due.isoformat(),
        },
    }


