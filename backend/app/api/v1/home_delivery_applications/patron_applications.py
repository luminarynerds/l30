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

@router.get("/applications", response_model=list[HomeDeliveryApplicationResponse])
async def list_applications(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List applications (returns current user's applications)."""
    result = await db.execute(
        select(HomeDeliveryApplication)
        .options(joinedload(HomeDeliveryApplication.patron))
        .where(HomeDeliveryApplication.patron_id == current_user.id)
        .order_by(HomeDeliveryApplication.submitted_at.desc())
    )
    applications = result.unique().scalars().all()

    return [
        HomeDeliveryApplicationResponse(
            **{k: v for k, v in app.__dict__.items() if not k.startswith("_")},
            patron_name=app.patron.full_name if app.patron else None,
            patron_library_card=app.patron.library_card if app.patron else None
        )
        for app in applications
    ]


@router.post("/applications", response_model=HomeDeliveryApplicationResponse, status_code=status.HTTP_201_CREATED)
async def create_application(
    data: HomeDeliveryApplicationCreate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Submit an application for home delivery service (patron-facing)."""
    try:
        application = await HomeDeliveryApplicationService.create_application(
            db=db,
            patron_id=current_user.id,
            data=data.model_dump()
        )

        # Reload with relationships
        result = await db.execute(
            select(HomeDeliveryApplication)
            .options(joinedload(HomeDeliveryApplication.patron))
            .where(HomeDeliveryApplication.id == application.id)
        )
        application = result.scalar_one()

        return HomeDeliveryApplicationResponse(
            **{k: v for k, v in application.__dict__.items() if not k.startswith("_")},
            patron_name=application.patron.full_name if application.patron else None,
            patron_library_card=application.patron.library_card if application.patron else None
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/applications/my", response_model=list[HomeDeliveryApplicationResponse])
async def get_my_applications(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's home delivery applications."""
    result = await db.execute(
        select(HomeDeliveryApplication)
        .where(HomeDeliveryApplication.patron_id == current_user.id)
        .order_by(HomeDeliveryApplication.submitted_at.desc())
    )
    applications = result.scalars().all()

    return [
        HomeDeliveryApplicationResponse(
            **{k: v for k, v in app.__dict__.items() if not k.startswith("_")},
            patron_name=current_user.full_name,
            patron_library_card=current_user.library_card
        )
        for app in applications
    ]


@router.get("/enrollment/my", response_model=Optional[HomeDeliveryEnrollmentResponse])
async def get_my_enrollment(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's home delivery enrollment status."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        return None

    return _build_enrollment_response(enrollment, current_user)


