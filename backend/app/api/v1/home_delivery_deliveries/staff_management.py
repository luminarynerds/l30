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

@router.post("/staff/deliveries", response_model=DeliveryResponse, status_code=status.HTTP_201_CREATED)
async def create_delivery(
    data: DeliveryCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new delivery for a home delivery patron."""
    try:
        delivery = await DeliveryService.create_delivery(
            db=db,
            enrollment_id=data.enrollment_id,
            scheduled_date=data.scheduled_date,
            scheduled_time_start=data.scheduled_time_start,
            scheduled_time_end=data.scheduled_time_end,
            route_id=data.route_id,
            staff_notes=data.staff_notes
        )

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
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/staff/deliveries", response_model=DeliveryListResponse)
async def list_deliveries(
    status: Optional[DeliveryStatus] = Query(None),
    enrollment_id: Optional[int] = Query(None),
    route_id: Optional[int] = Query(None),
    scheduled_from: Optional[date] = Query(None),
    scheduled_to: Optional[date] = Query(None),
    needs_items: bool = Query(False, description="Filter deliveries that need items selected"),
    needs_packing: bool = Query(False, description="Filter deliveries ready to pack"),
    search: Optional[str] = Query(None, description="Search by patron name or card"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all deliveries with filtering options."""
    query = (
        select(Delivery)
        .options(
            joinedload(Delivery.enrollment).joinedload(HomeDeliveryEnrollment.patron),
            joinedload(Delivery.route),
            selectinload(Delivery.feedback)
        )
    )
    count_query = select(func.count(Delivery.id))

    if status:
        query = query.where(Delivery.status == status)
        count_query = count_query.where(Delivery.status == status)

    if enrollment_id:
        query = query.where(Delivery.enrollment_id == enrollment_id)
        count_query = count_query.where(Delivery.enrollment_id == enrollment_id)

    if route_id:
        query = query.where(Delivery.route_id == route_id)
        count_query = count_query.where(Delivery.route_id == route_id)

    if scheduled_from:
        query = query.where(Delivery.scheduled_date >= scheduled_from)
        count_query = count_query.where(Delivery.scheduled_date >= scheduled_from)

    if scheduled_to:
        query = query.where(Delivery.scheduled_date <= scheduled_to)
        count_query = count_query.where(Delivery.scheduled_date <= scheduled_to)

    if needs_items:
        query = query.where(Delivery.status == DeliveryStatus.scheduled)
        count_query = count_query.where(Delivery.status == DeliveryStatus.scheduled)

    if needs_packing:
        query = query.where(Delivery.status == DeliveryStatus.items_selected)
        count_query = count_query.where(Delivery.status == DeliveryStatus.items_selected)

    if search:
        query = (
            query.join(HomeDeliveryEnrollment, Delivery.enrollment_id == HomeDeliveryEnrollment.id)
            .join(User, HomeDeliveryEnrollment.patron_id == User.id)
            .where(
                or_(
                    User.first_name.ilike(f"%{search}%"),
                    User.last_name.ilike(f"%{search}%"),
                    User.library_card.ilike(f"%{search}%")
                )
            )
        )
        count_query = (
            count_query.join(HomeDeliveryEnrollment, Delivery.enrollment_id == HomeDeliveryEnrollment.id)
            .join(User, HomeDeliveryEnrollment.patron_id == User.id)
            .where(
                or_(
                    User.first_name.ilike(f"%{search}%"),
                    User.last_name.ilike(f"%{search}%"),
                    User.library_card.ilike(f"%{search}%")
                )
            )
        )

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(Delivery.scheduled_date.asc()).limit(limit).offset(offset)
    result = await db.execute(query)
    deliveries = result.unique().scalars().all()

    return DeliveryListResponse(
        deliveries=[_build_delivery_response(d) for d in deliveries],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/staff/deliveries/{delivery_id}", response_model=DeliveryDetailResponse)
async def get_delivery(
    delivery_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific delivery with items."""
    result = await db.execute(
        select(Delivery)
        .options(
            joinedload(Delivery.enrollment).joinedload(HomeDeliveryEnrollment.patron),
            joinedload(Delivery.route),
            selectinload(Delivery.items),
            selectinload(Delivery.feedback)
        )
        .where(Delivery.id == delivery_id)
    )
    delivery = result.scalar_one_or_none()

    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    return _build_delivery_detail_response(delivery)


@router.patch("/staff/deliveries/{delivery_id}", response_model=DeliveryResponse)
async def update_delivery(
    delivery_id: int,
    data: DeliveryUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update delivery details."""
    delivery = await get_or_404(db, Delivery, delivery_id, "Delivery not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(delivery, key, value)

    await db.commit()

    # Reload with relationships
    result = await db.execute(
        select(Delivery)
        .options(
            joinedload(Delivery.enrollment).joinedload(HomeDeliveryEnrollment.patron),
            joinedload(Delivery.route)
        )
        .where(Delivery.id == delivery_id)
    )
    delivery = result.scalar_one()

    return _build_delivery_response(delivery)


@router.get("/staff/deliveries/{delivery_id}/status", response_model=DeliveryResponse)
@router.post("/staff/deliveries/{delivery_id}/status", response_model=DeliveryResponse)
async def update_delivery_status(
    delivery_id: int,
    data: DeliveryStatusUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update delivery status (pack, dispatch, deliver, etc.)."""
    try:
        delivery = await DeliveryService.update_delivery_status(
            db=db,
            delivery_id=delivery_id,
            status=data.status,
            staff_id=staff_user.id,
            volunteer_notes=data.volunteer_notes,
            delivery_signature=data.delivery_signature,
            delivery_photo=data.delivery_photo,
            failure_reason=data.failure_reason,
            reschedule_date=data.reschedule_date
        )

        # If delivered, trigger checkout
        if data.status == DeliveryStatus.delivered:
            await DeliveryService.checkout_delivery_items(db=db, delivery_id=delivery_id)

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
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


