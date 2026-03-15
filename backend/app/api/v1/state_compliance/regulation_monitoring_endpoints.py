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



@router.get("/regulations", response_model=List[dict])
async def list_regulations(
    jurisdiction_type: Optional[str] = Query(None, description="federal, state, or local"),
    jurisdiction_code: Optional[str] = Query(None, description="State code for state/local"),
    status: Optional[str] = Query(None, description="proposed, pending, enacted, effective, repealed"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    List tracked regulations with optional filters.

    Returns regulations being monitored for compliance changes.
    """
    from ...models.state_compliance import RegulationChangeStatus

    status_enum = None
    if status:
        try:
            status_enum = RegulationChangeStatus(status)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status}"
            )

    service = StateComplianceService(db)
    regulations = await service.get_active_regulations(
        jurisdiction_type=jurisdiction_type,
        jurisdiction_code=jurisdiction_code,
        status=status_enum,
    )

    return [
        {
            "id": r.id,
            "regulation_name": r.regulation_name,
            "regulation_number": r.regulation_number,
            "jurisdiction_type": r.jurisdiction_type,
            "jurisdiction_code": r.jurisdiction_code,
            "source": r.source.value,
            "status": r.status.value,
            "effective_date": r.effective_date.isoformat() if r.effective_date else None,
            "priority": r.priority,
            "requires_action": r.requires_action,
            "action_deadline": r.action_deadline.isoformat() if r.action_deadline else None,
        }
        for r in regulations
    ]


@router.get("/regulations/requiring-action", response_model=List[dict])
async def list_regulations_requiring_action(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    List regulations that require action.

    Returns regulations with pending action items that haven't been reviewed.
    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    regulations = await service.get_regulations_requiring_action()

    return [
        {
            "id": r.id,
            "regulation_name": r.regulation_name,
            "regulation_number": r.regulation_number,
            "jurisdiction_type": r.jurisdiction_type,
            "priority": r.priority,
            "action_deadline": r.action_deadline.isoformat() if r.action_deadline else None,
            "action_notes": r.action_notes,
            "affects": {
                "patron_privacy": r.affects_patron_privacy,
                "data_retention": r.affects_data_retention,
                "law_enforcement": r.affects_law_enforcement,
                "accessibility": r.affects_accessibility,
            },
        }
        for r in regulations
    ]


@router.get("/regulations/deadlines", response_model=List[dict])
async def get_regulation_deadlines(
    days_ahead: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get upcoming regulation action deadlines.

    Returns deadlines within the specified number of days, including overdue items.
    """
    service = StateComplianceService(db)
    return await service.check_regulation_deadlines(days_ahead)


@router.get("/alerts", response_model=List[dict])
async def list_unresolved_alerts(
    priority: Optional[str] = Query(None, description="critical, high, medium, low"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    List unresolved regulation alerts.

    Returns alerts that haven't been resolved, optionally filtered by priority.
    """
    service = StateComplianceService(db)
    alerts = await service.get_unresolved_alerts(priority=priority)

    return [
        {
            "id": a.id,
            "regulation_monitor_id": a.regulation_monitor_id,
            "alert_type": a.alert_type,
            "title": a.title,
            "description": a.description,
            "priority": a.priority,
            "assigned_to_id": a.assigned_to_id,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in alerts
    ]


@router.post("/alerts/{alert_id}/resolve")
async def resolve_regulation_alert(
    alert_id: int,
    resolution_notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Mark a regulation alert as resolved.

    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    try:
        alert = await service.resolve_alert(
            alert_id=alert_id,
            resolved_by_id=current_user.id,
            resolution_notes=resolution_notes,
        )
        return {
            "message": "Alert resolved",
            "alert_id": alert.id,
            "resolved_at": alert.resolved_at.isoformat(),
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


