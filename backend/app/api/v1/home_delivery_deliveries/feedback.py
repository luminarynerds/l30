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

@router.post("/deliveries/{delivery_id}/feedback", response_model=DeliveryFeedbackResponse, status_code=status.HTTP_201_CREATED)
async def submit_feedback(
    delivery_id: int,
    data: DeliveryFeedbackCreate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Submit feedback for a delivery (patron-facing)."""
    # Verify patron owns this delivery
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    delivery_result = await db.execute(
        select(Delivery)
        .where(
            Delivery.id == delivery_id,
            Delivery.enrollment_id == enrollment.id
        )
    )
    if not delivery_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")

    try:
        feedback = await HomeDeliveryFeedbackService.submit_feedback(
            db=db,
            delivery_id=delivery_id,
            data=data.model_dump()
        )

        return DeliveryFeedbackResponse.model_validate(feedback)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/staff/feedback/requiring-followup", response_model=list[DeliveryFeedbackResponse])
async def get_feedback_requiring_followup(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all feedback requiring follow-up."""
    result = await db.execute(
        select(DeliveryFeedback)
        .options(joinedload(DeliveryFeedback.follow_up_by))
        .where(
            DeliveryFeedback.requires_follow_up == True,
            DeliveryFeedback.follow_up_completed == False
        )
        .order_by(DeliveryFeedback.submitted_at.asc())
    )
    feedbacks = result.unique().scalars().all()

    return [
        DeliveryFeedbackResponse(
            **{k: v for k, v in f.__dict__.items() if not k.startswith("_")},
            follow_up_by_name=f.follow_up_by.full_name if f.follow_up_by else None
        )
        for f in feedbacks
    ]


@router.get("/staff/feedback/{feedback_id}/follow-up", response_model=DeliveryFeedbackResponse)
@router.post("/staff/feedback/{feedback_id}/follow-up", response_model=DeliveryFeedbackResponse)
async def complete_feedback_followup(
    feedback_id: int,
    data: DeliveryFeedbackFollowUp,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Complete follow-up for feedback."""
    try:
        feedback = await HomeDeliveryFeedbackService.complete_follow_up(
            db=db,
            feedback_id=feedback_id,
            staff_id=staff_user.id,
            notes=data.follow_up_notes
        )

        return DeliveryFeedbackResponse(
            **{k: v for k, v in feedback.__dict__.items() if not k.startswith("_")},
            follow_up_by_name=staff_user.full_name
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


