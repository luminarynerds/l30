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

@router.get("/staff/applications", response_model=HomeDeliveryApplicationListResponse)
async def list_applications(
    status: Optional[HomeDeliveryApplicationStatus] = Query(None),
    search: Optional[str] = Query(None, description="Search by patron name or card"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all home delivery applications (staff-facing)."""
    query = (
        select(HomeDeliveryApplication)
        .options(
            joinedload(HomeDeliveryApplication.patron),
            joinedload(HomeDeliveryApplication.reviewer)
        )
    )
    count_query = select(func.count(HomeDeliveryApplication.id))

    if status:
        query = query.where(HomeDeliveryApplication.status == status)
        count_query = count_query.where(HomeDeliveryApplication.status == status)

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.library_card.ilike(f"%{search}%")
        )
        query = query.join(User, HomeDeliveryApplication.patron_id == User.id).where(search_filter)
        count_query = count_query.join(User, HomeDeliveryApplication.patron_id == User.id).where(search_filter)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(HomeDeliveryApplication.submitted_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    applications = result.unique().scalars().all()

    return HomeDeliveryApplicationListResponse(
        applications=[
            HomeDeliveryApplicationResponse(
                **{k: v for k, v in app.__dict__.items() if not k.startswith("_")},
                patron_name=app.patron.full_name if app.patron else None,
                patron_library_card=app.patron.library_card if app.patron else None,
                reviewed_by_name=app.reviewer.full_name if app.reviewer else None
            )
            for app in applications
        ],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/staff/applications/{application_id}", response_model=HomeDeliveryApplicationResponse)
async def get_application(
    application_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific application."""
    result = await db.execute(
        select(HomeDeliveryApplication)
        .options(
            joinedload(HomeDeliveryApplication.patron),
            joinedload(HomeDeliveryApplication.reviewer)
        )
        .where(HomeDeliveryApplication.id == application_id)
    )
    application = result.scalar_one_or_none()

    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    return HomeDeliveryApplicationResponse(
        **{k: v for k, v in application.__dict__.items() if not k.startswith("_")},
        patron_name=application.patron.full_name if application.patron else None,
        patron_library_card=application.patron.library_card if application.patron else None,
        reviewed_by_name=application.reviewer.full_name if application.reviewer else None
    )


@router.get("/staff/applications/{application_id}/review", response_model=HomeDeliveryApplicationResponse)
@router.post("/staff/applications/{application_id}/review", response_model=HomeDeliveryApplicationResponse)
async def review_application(
    application_id: int,
    data: HomeDeliveryApplicationReview,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Review and update application status."""
    try:
        application = await HomeDeliveryApplicationService.review_application(
            db=db,
            application_id=application_id,
            reviewer_id=staff_user.id,
            status=data.status,
            review_notes=data.review_notes,
            denial_reason=data.denial_reason
        )

        # Reload with relationships
        result = await db.execute(
            select(HomeDeliveryApplication)
            .options(
                joinedload(HomeDeliveryApplication.patron),
                joinedload(HomeDeliveryApplication.reviewer)
            )
            .where(HomeDeliveryApplication.id == application.id)
        )
        application = result.scalar_one()

        return HomeDeliveryApplicationResponse(
            **{k: v for k, v in application.__dict__.items() if not k.startswith("_")},
            patron_name=application.patron.full_name if application.patron else None,
            patron_library_card=application.patron.library_card if application.patron else None,
            reviewed_by_name=application.reviewer.full_name if application.reviewer else None
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


