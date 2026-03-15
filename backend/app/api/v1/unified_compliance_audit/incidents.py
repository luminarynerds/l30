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

@router.get("/incidents")
async def list_incidents(
    severity: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List compliance incidents."""
    query = select(ComplianceIncident).where(
        ComplianceIncident.organization_id == (current_user.home_library_system_id or 1)
    )
    if severity:
        query = query.where(ComplianceIncident.severity == severity)
    if status_filter:
        query = query.where(ComplianceIncident.status == status_filter)
    if category:
        query = query.where(ComplianceIncident.category == category)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(desc(ComplianceIncident.reported_at))
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    incidents = result.scalars().all()

    items = [
        {
            "id": i.id,
            "incident_number": i.incident_number,
            "category": i.category.value,
            "severity": i.severity.value,
            "status": i.status.value,
            "title": i.title,
            "description": i.description,
            "discovery_date": i.discovery_date.isoformat() if i.discovery_date else None,
            "reported_at": i.reported_at.isoformat() if i.reported_at else None,
            "involves_minors": i.involves_minors,
            "affected_records_count": i.affected_records_count,
            "affected_individuals_count": i.affected_individuals_count,
            "notification_required": i.notification_required,
            "notification_sent": i.notification_sent,
            "notification_deadline": i.notification_deadline.isoformat() if i.notification_deadline else None,
            "assigned_to_id": i.assigned_to_id,
            "resolved_at": i.resolved_at.isoformat() if i.resolved_at else None,
        }
        for i in incidents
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


@router.post("/incidents")
async def create_incident(
    data: IncidentCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new compliance incident report."""
    incident = await UnifiedComplianceService.create_incident(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        reported_by_id=current_user.id,
        category=IncidentCategory(data.category),
        severity=IncidentSeverity(data.severity),
        title=data.title,
        description=data.description,
        discovery_date=data.discovery_date,
        affected_systems=data.affected_systems,
        affected_data_types=data.affected_data_types,
        affected_records_count=data.affected_records_count,
        affected_individuals_count=data.affected_individuals_count,
        involves_minors=data.involves_minors,
        regulations_implicated=data.regulations_implicated,
    )

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="incident_reported",
        action_category="incident_management",
        resource_type="compliance_incident",
        resource_id=str(incident.id),
        resource_description=f"{data.severity}: {data.title}",
    )

    await db.commit()
    return {
        "status": "success",
        "data": {
            "id": incident.id,
            "incident_number": incident.incident_number,
        },
        "message": "Incident reported",
    }


@router.put("/incidents/{incident_id}/status")
async def update_incident_status(
    incident_id: int,
    data: IncidentStatusUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update the status of a compliance incident."""
    await UnifiedComplianceService.update_incident_status(
        db=db,
        incident_id=incident_id,
        new_status=IncidentStatus(data.status),
        updated_by_id=current_user.id,
        notes=data.notes,
    )

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="incident_status_updated",
        action_category="incident_management",
        resource_type="compliance_incident",
        resource_id=str(incident_id),
        new_value={"status": data.status},
    )

    await db.commit()
    return {"status": "success", "message": f"Incident status updated to {data.status}"}


