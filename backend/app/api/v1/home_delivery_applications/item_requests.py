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

@router.post("/item-requests", response_model=HomeDeliveryItemRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_item_request(
    data: HomeDeliveryItemRequestCreate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Create an item request for next delivery (patron-facing)."""
    # Get patron's enrollment
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(
            HomeDeliveryEnrollment.patron_id == current_user.id,
            HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.active
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active home delivery enrollment found")

    request = HomeDeliveryItemRequest(
        enrollment_id=enrollment.id,
        **data.model_dump()
    )
    db.add(request)
    await db.commit()
    await db.refresh(request)

    return HomeDeliveryItemRequestResponse(
        **{k: v for k, v in request.__dict__.items() if not k.startswith("_")}
    )


@router.get("/item-requests/my", response_model=HomeDeliveryItemRequestListResponse)
async def get_my_item_requests(
    fulfilled: Optional[bool] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's item requests."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        return HomeDeliveryItemRequestListResponse(requests=[], total=0, limit=limit, offset=offset)

    query = select(HomeDeliveryItemRequest).where(HomeDeliveryItemRequest.enrollment_id == enrollment.id)
    count_query = select(func.count(HomeDeliveryItemRequest.id)).where(
        HomeDeliveryItemRequest.enrollment_id == enrollment.id
    )

    if fulfilled is not None:
        query = query.where(HomeDeliveryItemRequest.fulfilled == fulfilled)
        count_query = count_query.where(HomeDeliveryItemRequest.fulfilled == fulfilled)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(HomeDeliveryItemRequest.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    requests = result.scalars().all()

    return HomeDeliveryItemRequestListResponse(
        requests=[
            HomeDeliveryItemRequestResponse(
                **{k: v for k, v in req.__dict__.items() if not k.startswith("_")}
            )
            for req in requests
        ],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/staff/enrollments/{enrollment_id}/item-requests", response_model=HomeDeliveryItemRequestListResponse)
async def get_enrollment_item_requests(
    enrollment_id: int,
    fulfilled: Optional[bool] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get item requests for an enrollment (staff-facing)."""
    query = (
        select(HomeDeliveryItemRequest)
        .options(joinedload(HomeDeliveryItemRequest.item))
        .where(HomeDeliveryItemRequest.enrollment_id == enrollment_id)
    )
    count_query = select(func.count(HomeDeliveryItemRequest.id)).where(
        HomeDeliveryItemRequest.enrollment_id == enrollment_id
    )

    if fulfilled is not None:
        query = query.where(HomeDeliveryItemRequest.fulfilled == fulfilled)
        count_query = count_query.where(HomeDeliveryItemRequest.fulfilled == fulfilled)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(HomeDeliveryItemRequest.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    requests = result.unique().scalars().all()

    return HomeDeliveryItemRequestListResponse(
        requests=[
            HomeDeliveryItemRequestResponse(
                **{k: v for k, v in req.__dict__.items() if not k.startswith("_")},
                item_title=req.item.title if req.item else None
            )
            for req in requests
        ],
        total=total,
        limit=limit,
        offset=offset
    )


