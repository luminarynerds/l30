"""Equipment alert endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....models.equipment import (
    Equipment, EquipmentAgreement, EquipmentAlert, EquipmentCheckout,
    EquipmentCondition, EquipmentStatus, EquipmentType,
    MaintenanceStatus, MaintenanceType,
)
from ....models.user import User
from ....services import equipment_service
from ..auth import get_current_user, get_optional_user
from ..dependencies import is_staff_or_admin, require_patron, require_staff

from ....schemas.equipment import AlertAcknowledge, AlertListResponse, AlertResolve, AlertResponse

router = APIRouter()

# ============================================================================


@router.get("/alerts", response_model=AlertListResponse)
async def get_active_alerts(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    priority: Optional[str] = Query(None),
    alert_type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get active equipment alerts. Staff only."""
    alerts, total = await equipment_service.get_active_alerts(
        db=db,
        page=page,
        per_page=per_page,
        priority=priority,
        alert_type=alert_type,
    )

    items = []
    for alert in alerts:
        equipment = await equipment_service.get_equipment(db, alert.equipment_id) if alert.equipment_id else None
        patron = await db.get(User, alert.user_id) if alert.user_id else None

        items.append(AlertResponse(
            id=alert.id,
            alert_type=alert.alert_type,
            priority=alert.priority,
            status=alert.status,
            equipment_id=alert.equipment_id,
            checkout_id=alert.checkout_id,
            reservation_id=alert.reservation_id,
            user_id=alert.user_id,
            title=alert.title,
            message=alert.message,
            days_overdue=alert.days_overdue,
            escalation_level=alert.escalation_level,
            created_at=alert.created_at,
            acknowledged_at=alert.acknowledged_at,
            resolved_at=alert.resolved_at,
            equipment_name=equipment.name if equipment else None,
            equipment_barcode=equipment.barcode if equipment else None,
            patron_name=patron.full_name if patron else None,
            patron_email=patron.email if patron else None,
            patron_phone=patron.phone if patron else None,
        ))

    return AlertListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total > 0 else 0,
    )


@router.get("/alerts/{alert_id}/acknowledge", response_model=AlertResponse)
async def check_alert_acknowledgeable(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Check if an alert can be acknowledged."""
    alert = await get_or_404(db, EquipmentAlert, alert_id, "Alert not found")

    equipment = await equipment_service.get_equipment(db, alert.equipment_id) if alert.equipment_id else None
    patron = await db.get(User, alert.user_id) if alert.user_id else None

    return AlertResponse(
        id=alert.id,
        alert_type=alert.alert_type,
        priority=alert.priority,
        status=alert.status,
        equipment_id=alert.equipment_id,
        checkout_id=alert.checkout_id,
        reservation_id=alert.reservation_id,
        user_id=alert.user_id,
        title=alert.title,
        message=alert.message,
        days_overdue=alert.days_overdue,
        escalation_level=alert.escalation_level,
        created_at=alert.created_at,
        acknowledged_at=alert.acknowledged_at,
        resolved_at=alert.resolved_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
        patron_phone=patron.phone if patron else None,
    )


@router.post("/alerts/{alert_id}/acknowledge", response_model=AlertResponse)
async def acknowledge_alert(
    alert_id: int,
    ack_in: AlertAcknowledge,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Acknowledge an alert. Staff only."""
    alert = await equipment_service.acknowledge_alert(
        db=db,
        alert_id=alert_id,
        staff_id=current_user.id,
        notes=ack_in.notes,
    )

    equipment = await equipment_service.get_equipment(db, alert.equipment_id) if alert.equipment_id else None
    patron = await db.get(User, alert.user_id) if alert.user_id else None

    return AlertResponse(
        id=alert.id,
        alert_type=alert.alert_type,
        priority=alert.priority,
        status=alert.status,
        equipment_id=alert.equipment_id,
        checkout_id=alert.checkout_id,
        reservation_id=alert.reservation_id,
        user_id=alert.user_id,
        title=alert.title,
        message=alert.message,
        days_overdue=alert.days_overdue,
        escalation_level=alert.escalation_level,
        created_at=alert.created_at,
        acknowledged_at=alert.acknowledged_at,
        resolved_at=alert.resolved_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
        patron_phone=patron.phone if patron else None,
    )


@router.get("/alerts/{alert_id}/resolve", response_model=AlertResponse)
async def check_alert_resolvable(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Check if an alert can be resolved."""
    alert = await get_or_404(db, EquipmentAlert, alert_id, "Alert not found")

    equipment = await equipment_service.get_equipment(db, alert.equipment_id) if alert.equipment_id else None
    patron = await db.get(User, alert.user_id) if alert.user_id else None

    return AlertResponse(
        id=alert.id,
        alert_type=alert.alert_type,
        priority=alert.priority,
        status=alert.status,
        equipment_id=alert.equipment_id,
        checkout_id=alert.checkout_id,
        reservation_id=alert.reservation_id,
        user_id=alert.user_id,
        title=alert.title,
        message=alert.message,
        days_overdue=alert.days_overdue,
        escalation_level=alert.escalation_level,
        created_at=alert.created_at,
        acknowledged_at=alert.acknowledged_at,
        resolved_at=alert.resolved_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
        patron_phone=patron.phone if patron else None,
    )


@router.post("/alerts/{alert_id}/resolve", response_model=AlertResponse)
async def resolve_alert(
    alert_id: int,
    resolve_in: AlertResolve,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Resolve an alert. Staff only."""
    alert = await equipment_service.resolve_alert(
        db=db,
        alert_id=alert_id,
        staff_id=current_user.id,
        resolution_notes=resolve_in.resolution_notes,
    )

    equipment = await equipment_service.get_equipment(db, alert.equipment_id) if alert.equipment_id else None
    patron = await db.get(User, alert.user_id) if alert.user_id else None

    return AlertResponse(
        id=alert.id,
        alert_type=alert.alert_type,
        priority=alert.priority,
        status=alert.status,
        equipment_id=alert.equipment_id,
        checkout_id=alert.checkout_id,
        reservation_id=alert.reservation_id,
        user_id=alert.user_id,
        title=alert.title,
        message=alert.message,
        days_overdue=alert.days_overdue,
        escalation_level=alert.escalation_level,
        created_at=alert.created_at,
        acknowledged_at=alert.acknowledged_at,
        resolved_at=alert.resolved_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
        patron_phone=patron.phone if patron else None,
    )


@router.get("/alerts/process-overdue")
async def check_overdue_processing_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Check the status of overdue alert processing."""
    # Get count of existing overdue alerts
    result = await db.execute(
        select(func.count(EquipmentAlert.id)).where(
            EquipmentAlert.alert_type == "overdue"
        )
    )
    overdue_count = result.scalar() or 0
    return {
        "overdue_alerts_pending": overdue_count,
        "status": "ready_to_process" if overdue_count == 0 else "processing_needed"
    }


@router.post("/alerts/process-overdue")
async def process_overdue_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create/update alerts for overdue equipment. Staff only."""
    count = await equipment_service.create_overdue_alerts(db)
    return {"alerts_created": count}


