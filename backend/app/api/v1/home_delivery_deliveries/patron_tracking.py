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

@router.get("/deliveries/my", response_model=DeliveryListResponse)
async def get_my_deliveries(
    status: Optional[DeliveryStatus] = Query(None),
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's deliveries."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        return DeliveryListResponse(deliveries=[], total=0, limit=limit, offset=offset)

    query = (
        select(Delivery)
        .options(selectinload(Delivery.feedback))
        .where(Delivery.enrollment_id == enrollment.id)
    )
    count_query = select(func.count(Delivery.id)).where(
        Delivery.enrollment_id == enrollment.id
    )

    if status:
        query = query.where(Delivery.status == status)
        count_query = count_query.where(Delivery.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(Delivery.scheduled_date.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    deliveries = result.unique().scalars().all()

    return DeliveryListResponse(
        deliveries=[
            DeliveryResponse(
                id=d.id,
                enrollment_id=d.enrollment_id,
                patron_id=current_user.id,
                patron_name=current_user.full_name,
                patron_library_card=current_user.library_card,
                route_id=d.route_id,
                status=d.status,
                scheduled_date=d.scheduled_date,
                scheduled_time_start=d.scheduled_time_start,
                scheduled_time_end=d.scheduled_time_end,
                delivery_address=d.delivery_address,
                delivery_instructions=d.delivery_instructions,
                packed_at=d.packed_at,
                out_for_delivery_at=d.out_for_delivery_at,
                delivered_at=d.delivered_at,
                delivery_failed_at=d.delivery_failed_at,
                failure_reason=d.failure_reason,
                reschedule_date=d.reschedule_date,
                pickup_requested=d.pickup_requested,
                picked_up_at=d.picked_up_at,
                items_count=d.items_count,
                items_delivered=d.items_delivered,
                items_picked_up=d.items_picked_up,
                patron_notes=d.patron_notes,
                has_feedback=d.feedback is not None,
                created_at=d.created_at
            )
            for d in deliveries
        ],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/deliveries/my/{delivery_id}", response_model=DeliveryDetailResponse)
async def get_my_delivery(
    delivery_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific delivery (patron-facing)."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    result = await db.execute(
        select(Delivery)
        .options(
            selectinload(Delivery.items),
            selectinload(Delivery.feedback)
        )
        .where(
            Delivery.id == delivery_id,
            Delivery.enrollment_id == enrollment.id
        )
    )
    delivery = result.scalar_one_or_none()

    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    # Build response (hide some staff-only fields)
    return DeliveryDetailResponse(
        id=delivery.id,
        enrollment_id=delivery.enrollment_id,
        patron_id=current_user.id,
        patron_name=current_user.full_name,
        patron_library_card=current_user.library_card,
        route_id=delivery.route_id,
        status=delivery.status,
        scheduled_date=delivery.scheduled_date,
        scheduled_time_start=delivery.scheduled_time_start,
        scheduled_time_end=delivery.scheduled_time_end,
        delivery_address=delivery.delivery_address,
        delivery_instructions=delivery.delivery_instructions,
        packed_at=delivery.packed_at,
        out_for_delivery_at=delivery.out_for_delivery_at,
        delivered_at=delivery.delivered_at,
        delivery_failed_at=delivery.delivery_failed_at,
        failure_reason=delivery.failure_reason,
        reschedule_date=delivery.reschedule_date,
        pickup_requested=delivery.pickup_requested,
        picked_up_at=delivery.picked_up_at,
        items_count=delivery.items_count,
        items_delivered=delivery.items_delivered,
        items_picked_up=delivery.items_picked_up,
        patron_notes=delivery.patron_notes,
        has_feedback=delivery.feedback is not None,
        created_at=delivery.created_at,
        items=[DeliveryItemResponse.model_validate(item) for item in delivery.items],
        feedback=DeliveryFeedbackResponse.model_validate(delivery.feedback) if delivery.feedback else None
    )


