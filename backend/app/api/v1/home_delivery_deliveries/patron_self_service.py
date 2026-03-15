from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogItem
from ....models.home_delivery import *
from ....models.inventory import ItemCopy
from ....models.user import User
from ....schemas.home_delivery import *
from ....services.home_delivery_service import *
from ..auth import get_current_user
from ..dependencies import require_authenticated, require_staff

router = APIRouter()

# ============================================================================

@router.post("/deliveries/my/{delivery_id}/reschedule", response_model=DeliveryResponse)
async def reschedule_my_delivery(
    delivery_id: int,
    new_date: date = Query(..., description="New delivery date"),
    reason: Optional[str] = Query(None, max_length=500, description="Reason for rescheduling"),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Request to reschedule a delivery (patron-facing)."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No enrollment found")

    # Get delivery
    result = await db.execute(
        select(Delivery)
        .where(
            Delivery.id == delivery_id,
            Delivery.enrollment_id == enrollment.id
        )
    )
    delivery = result.scalar_one_or_none()

    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    # Only allow rescheduling deliveries that haven't been packed yet
    if delivery.status not in [DeliveryStatus.scheduled, DeliveryStatus.items_selected]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reschedule delivery in {delivery.status} status"
        )

    # Validate new date is in the future
    from datetime import date as date_type
    if new_date <= date_type.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New date must be in the future"
        )

    # Update delivery
    delivery.scheduled_date = new_date
    if reason:
        delivery.patron_notes = f"Rescheduled by patron: {reason}"

    await db.commit()

    # Reload with relationships
    result = await db.execute(
        select(Delivery)
        .options(
            joinedload(Delivery.enrollment).joinedload(HomeDeliveryEnrollment.patron),
            joinedload(Delivery.route)
        )
        .where(Delivery.id == delivery.id)
    )
    delivery = result.scalar_one()

    return _build_delivery_response(delivery)


@router.get("/deliveries/my/tracking/{delivery_id}")
async def track_my_delivery(
    delivery_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get mobile-friendly tracking info for a delivery."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No enrollment found")

    # Get delivery with route and volunteer info
    result = await db.execute(
        select(Delivery)
        .options(
            joinedload(Delivery.route).joinedload(DeliveryRoute.volunteer).joinedload(DeliveryVolunteer.user),
            selectinload(Delivery.items)
        )
        .where(
            Delivery.id == delivery_id,
            Delivery.enrollment_id == enrollment.id
        )
    )
    delivery = result.unique().scalar_one_or_none()

    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    # Build timeline
    timeline = _build_delivery_timeline(delivery)

    # Format time window
    time_window = None
    if delivery.scheduled_time_start and delivery.scheduled_time_end:
        time_window = f"{delivery.scheduled_time_start} - {delivery.scheduled_time_end}"
    elif delivery.scheduled_time_start:
        time_window = f"after {delivery.scheduled_time_start}"
    elif delivery.scheduled_time_end:
        time_window = f"before {delivery.scheduled_time_end}"

    # Get volunteer name if route is assigned
    volunteer_name = None
    if delivery.route and delivery.route.volunteer and delivery.route.volunteer.user:
        volunteer_name = delivery.route.volunteer.user.first_name

    # Status display mapping
    status_display_map = {
        DeliveryStatus.scheduled: "Scheduled",
        DeliveryStatus.items_selected: "Items Being Selected",
        DeliveryStatus.packed: "Ready for Delivery",
        DeliveryStatus.out_for_delivery: "Out for Delivery",
        DeliveryStatus.delivered: "Delivered",
        DeliveryStatus.delivery_failed: "Delivery Unsuccessful",
        DeliveryStatus.picked_up: "Items Picked Up",
        DeliveryStatus.cancelled: "Cancelled"
    }

    return {
        "delivery_id": delivery.id,
        "status": delivery.status,
        "status_display": status_display_map.get(delivery.status, delivery.status.value),
        "scheduled_date": delivery.scheduled_date,
        "time_window": time_window,
        "delivery_address": delivery.delivery_address,
        "items_count": delivery.items_count or 0,
        "estimated_arrival": time_window,  # Could be enhanced with real-time tracking
        "volunteer_name": volunteer_name,
        "is_out_for_delivery": delivery.status == DeliveryStatus.out_for_delivery,
        "can_reschedule": delivery.status in [DeliveryStatus.scheduled, DeliveryStatus.items_selected],
        "timeline": timeline
    }


@router.get("/deliveries/my/upcoming")
async def get_my_upcoming_deliveries(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get upcoming deliveries for mobile dashboard."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        return {"upcoming": [], "next_delivery": None}

    # Get upcoming deliveries (scheduled in the future)
    from datetime import date as date_type
    today = date_type.today()

    result = await db.execute(
        select(Delivery)
        .options(joinedload(Delivery.route))
        .where(
            Delivery.enrollment_id == enrollment.id,
            Delivery.scheduled_date >= today,
            Delivery.status.in_([
                DeliveryStatus.scheduled,
                DeliveryStatus.items_selected,
                DeliveryStatus.packed,
                DeliveryStatus.out_for_delivery
            ])
        )
        .order_by(Delivery.scheduled_date.asc())
        .limit(5)
    )
    deliveries = result.unique().scalars().all()

    upcoming = []
    for d in deliveries:
        time_window = None
        if d.scheduled_time_start and d.scheduled_time_end:
            time_window = f"{d.scheduled_time_start} - {d.scheduled_time_end}"

        upcoming.append({
            "id": d.id,
            "scheduled_date": d.scheduled_date,
            "time_window": time_window,
            "status": d.status,
            "items_count": d.items_count or 0,
            "is_out_for_delivery": d.status == DeliveryStatus.out_for_delivery
        })

    return {
        "upcoming": upcoming,
        "next_delivery": upcoming[0] if upcoming else None,
        "enrollment_status": enrollment.status,
        "total_deliveries": enrollment.total_deliveries
    }


def _build_delivery_timeline(delivery: Delivery) -> list[dict]:
    """Build a timeline of delivery events."""
    timeline = []

    # Scheduled
    timeline.append({
        "event": "scheduled",
        "timestamp": delivery.created_at,
        "description": f"Delivery scheduled for {delivery.scheduled_date}",
        "completed": True
    })

    # Items selected
    if delivery.status != DeliveryStatus.scheduled:
        timeline.append({
            "event": "items_selected",
            "timestamp": None,
            "description": f"{delivery.items_count or 0} items selected",
            "completed": delivery.status not in [DeliveryStatus.scheduled]
        })

    # Packed
    timeline.append({
        "event": "packed",
        "timestamp": delivery.packed_at,
        "description": "Items packed and ready",
        "completed": delivery.packed_at is not None
    })

    # Out for delivery
    timeline.append({
        "event": "out_for_delivery",
        "timestamp": delivery.out_for_delivery_at,
        "description": "Out for delivery",
        "completed": delivery.out_for_delivery_at is not None
    })

    # Delivered or failed
    if delivery.status == DeliveryStatus.delivered:
        timeline.append({
            "event": "delivered",
            "timestamp": delivery.delivered_at,
            "description": "Delivered successfully",
            "completed": True
        })
    elif delivery.status == DeliveryStatus.delivery_failed:
        timeline.append({
            "event": "delivery_failed",
            "timestamp": delivery.delivery_failed_at,
            "description": f"Delivery unsuccessful: {delivery.failure_reason or 'Unknown reason'}",
            "completed": True
        })
    else:
        timeline.append({
            "event": "delivered",
            "timestamp": None,
            "description": "Awaiting delivery",
            "completed": False
        })

    return timeline


