from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload
from ....core.database import get_db
from ....models.home_delivery import *
from ....models.user import User
from ....schemas.home_delivery import *
from ....services.home_delivery_service import *
from ..auth import get_current_user
from ..dependencies import require_authenticated, require_staff

router = APIRouter()

# ============================================================================

@router.post("/staff/enrollments", response_model=HomeDeliveryEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def create_enrollment(
    data: HomeDeliveryEnrollmentCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create enrollment from approved application."""
    try:
        overrides = {
            "delivery_address": data.delivery_address,
            "delivery_instructions": data.delivery_instructions,
            "contact_phone": data.contact_phone,
            "delivery_frequency": data.delivery_frequency,
            "preferred_day": data.preferred_day,
            "preferred_time_start": data.preferred_time_start,
            "preferred_time_end": data.preferred_time_end,
            "assigned_volunteer_id": data.assigned_volunteer_id,
            "next_scheduled_delivery": data.next_scheduled_delivery
        }

        enrollment = await HomeDeliveryEnrollmentService.create_enrollment(
            db=db,
            application_id=data.application_id,
            enrolled_by_id=staff_user.id,
            overrides=overrides
        )

        # Reload with relationships
        result = await db.execute(
            select(HomeDeliveryEnrollment)
            .options(
                joinedload(HomeDeliveryEnrollment.patron),
                selectinload(HomeDeliveryEnrollment.reading_preferences),
                selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
            )
            .where(HomeDeliveryEnrollment.id == enrollment.id)
        )
        enrollment = result.scalar_one()

        return _build_enrollment_response(enrollment)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/staff/enrollments", response_model=HomeDeliveryEnrollmentListResponse)
async def list_enrollments(
    status: Optional[HomeDeliveryEnrollmentStatus] = Query(None),
    search: Optional[str] = Query(None),
    volunteer_id: Optional[int] = Query(None),
    upcoming_delivery: bool = Query(False, description="Filter by upcoming delivery date"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all home delivery enrollments."""
    query = (
        select(HomeDeliveryEnrollment)
        .options(
            joinedload(HomeDeliveryEnrollment.patron),
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
    )
    count_query = select(func.count(HomeDeliveryEnrollment.id))

    if status:
        query = query.where(HomeDeliveryEnrollment.status == status)
        count_query = count_query.where(HomeDeliveryEnrollment.status == status)

    if volunteer_id:
        query = query.where(HomeDeliveryEnrollment.assigned_volunteer_id == volunteer_id)
        count_query = count_query.where(HomeDeliveryEnrollment.assigned_volunteer_id == volunteer_id)

    if upcoming_delivery:
        today = date.today()
        next_week = today + timedelta(days=7)
        query = query.where(
            HomeDeliveryEnrollment.next_scheduled_delivery.between(today, next_week)
        )
        count_query = count_query.where(
            HomeDeliveryEnrollment.next_scheduled_delivery.between(today, next_week)
        )

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.library_card.ilike(f"%{search}%")
        )
        query = query.join(User, HomeDeliveryEnrollment.patron_id == User.id).where(search_filter)
        count_query = count_query.join(User, HomeDeliveryEnrollment.patron_id == User.id).where(search_filter)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(HomeDeliveryEnrollment.next_scheduled_delivery.asc().nulls_last()).limit(limit).offset(offset)
    result = await db.execute(query)
    enrollments = result.unique().scalars().all()

    return HomeDeliveryEnrollmentListResponse(
        enrollments=[_build_enrollment_response(e) for e in enrollments],
        total=total,
        limit=limit,
        offset=offset
    )


from datetime import timedelta


@router.get("/staff/enrollments/{enrollment_id}", response_model=HomeDeliveryEnrollmentResponse)
async def get_enrollment(
    enrollment_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific enrollment."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            joinedload(HomeDeliveryEnrollment.patron),
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(HomeDeliveryEnrollment.id == enrollment_id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found")

    return _build_enrollment_response(enrollment)


@router.patch("/staff/enrollments/{enrollment_id}", response_model=HomeDeliveryEnrollmentResponse)
async def update_enrollment(
    enrollment_id: int,
    data: HomeDeliveryEnrollmentUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update enrollment details."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.id == enrollment_id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(enrollment, key, value)

    await db.commit()

    # Reload with relationships
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            joinedload(HomeDeliveryEnrollment.patron),
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(HomeDeliveryEnrollment.id == enrollment_id)
    )
    enrollment = result.scalar_one()

    return _build_enrollment_response(enrollment)


@router.get("/staff/enrollments/{enrollment_id}/status", response_model=HomeDeliveryEnrollmentResponse)
@router.post("/staff/enrollments/{enrollment_id}/status", response_model=HomeDeliveryEnrollmentResponse)
async def update_enrollment_status(
    enrollment_id: int,
    data: HomeDeliveryEnrollmentStatusUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update enrollment status (pause, resume, terminate)."""
    try:
        enrollment = await HomeDeliveryEnrollmentService.update_enrollment_status(
            db=db,
            enrollment_id=enrollment_id,
            status=data.status,
            pause_reason=data.pause_reason,
            pause_until=data.pause_until,
            termination_reason=data.termination_reason
        )

        # Reload with relationships
        result = await db.execute(
            select(HomeDeliveryEnrollment)
            .options(
                joinedload(HomeDeliveryEnrollment.patron),
                selectinload(HomeDeliveryEnrollment.reading_preferences),
                selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
            )
            .where(HomeDeliveryEnrollment.id == enrollment.id)
        )
        enrollment = result.scalar_one()

        return _build_enrollment_response(enrollment)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


