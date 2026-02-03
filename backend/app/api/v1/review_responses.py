"""API endpoints for review responses.

Provides CRUD endpoints for author/staff responses to reviews on:
- Event reviews
- Cannabis strain reviews
- Indie ebook reviews

Access control ensures only review authors or staff can create responses.
"""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.review_response import (
    EventReviewResponse, StrainReviewResponse, IndieEbookReviewResponse,
    ResponseModerationStatus
)
from ...models.event_review import EventReview
from ...models.cannabis_strain import StrainReview
from ...models.indie_author import IndieEbookBorrow
from ...schemas.review_response import (
    EventReviewResponseCreate, EventReviewResponseResponse,
    EventReviewResponseUpdate, ReviewResponseApprovalRequest,
    StrainReviewResponseCreate, StrainReviewResponseResponse,
    StrainReviewResponseUpdate,
    IndieEbookReviewResponseCreate, IndieEbookReviewResponseResponse,
    IndieEbookReviewResponseUpdate
)
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/review-responses", tags=["review-responses"])


# ============================================================================
# Helper Functions
# ============================================================================

async def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


# ============================================================================
# Event Review Responses
# ============================================================================

@router.post("/event/{review_id}", response_model=EventReviewResponseResponse)
async def create_event_review_response(
    review_id: int,
    response_data: EventReviewResponseCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a response to an event review.

    Only the event author or library staff can create responses.
    """
    # Verify review exists
    result = await db.execute(
        select(EventReview).where(EventReview.id == review_id)
    )
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    # Check authorization - only staff or event organizer can respond
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if not is_staff:
        raise HTTPException(
            status_code=403,
            detail="Only staff can respond to reviews"
        )

    # Create response
    response = EventReviewResponse(
        review_id=review_id,
        author_id=current_user.id,
        content=response_data.content,
        author_name=current_user.first_name,
        author_email=current_user.email,
        is_staff_response=is_staff,
        moderation_status=ResponseModerationStatus.PENDING if not is_staff else ResponseModerationStatus.APPROVED,
    )

    db.add(response)
    await db.commit()
    await db.refresh(response)

    logger.info(f"Event review response created: review={review_id}, author={current_user.id}")

    return response


@router.get("/event/{review_id}", response_model=list[EventReviewResponseResponse])
async def get_event_review_responses(
    review_id: int,
    approved_only: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """Get responses for an event review.

    By default, returns only approved responses. Staff can request all.
    """
    query = select(EventReviewResponse).where(
        EventReviewResponse.review_id == review_id
    )

    if approved_only:
        query = query.where(
            EventReviewResponse.moderation_status == ResponseModerationStatus.APPROVED
        )

    query = query.order_by(EventReviewResponse.created_at)
    result = await db.execute(query)
    responses = result.scalars().all()

    return responses


@router.put("/event-response/{response_id}", response_model=EventReviewResponseResponse)
async def update_event_review_response(
    response_id: int,
    response_data: EventReviewResponseUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update an event review response.

    Only the response author or staff can update.
    """
    result = await db.execute(
        select(EventReviewResponse).where(EventReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to update this response")

    response.content = response_data.content
    response.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(response)

    logger.info(f"Event review response updated: response={response_id}")

    return response


@router.delete("/event-response/{response_id}")
async def delete_event_review_response(
    response_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete an event review response.

    Only the response author or staff can delete.
    """
    result = await db.execute(
        select(EventReviewResponse).where(EventReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to delete this response")

    await db.delete(response)
    await db.commit()

    logger.info(f"Event review response deleted: response={response_id}")

    return {"success": True}


@router.post("/event-response/{response_id}/approve", response_model=EventReviewResponseResponse)
async def approve_event_review_response(
    response_id: int,
    approval_data: ReviewResponseApprovalRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Approve or reject a pending event review response."""
    result = await db.execute(
        select(EventReviewResponse).where(EventReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    response.moderation_status = (
        ResponseModerationStatus.APPROVED if approval_data.approved
        else ResponseModerationStatus.REJECTED
    )
    response.moderated_by_id = staff_user.id
    response.moderated_at = datetime.now(timezone.utc)
    response.moderation_reason = approval_data.reason

    await db.commit()
    await db.refresh(response)

    logger.info(
        f"Event review response {approval_data.approved and 'approved' or 'rejected'}: "
        f"response={response_id}, staff={staff_user.id}"
    )

    return response


# ============================================================================
# Strain Review Responses
# ============================================================================

@router.post("/strain/{review_id}", response_model=StrainReviewResponseResponse)
async def create_strain_review_response(
    review_id: int,
    response_data: StrainReviewResponseCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a response to a cannabis strain review.

    Only library staff can create responses.
    """
    # Verify review exists
    result = await db.execute(
        select(StrainReview).where(StrainReview.id == review_id)
    )
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    # Check authorization - only staff can respond
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if not is_staff:
        raise HTTPException(
            status_code=403,
            detail="Only staff can respond to reviews"
        )

    # Create response
    response = StrainReviewResponse(
        review_id=review_id,
        author_id=current_user.id,
        content=response_data.content,
        author_name=current_user.first_name,
        author_email=current_user.email,
        is_staff_response=True,
        moderation_status=ResponseModerationStatus.APPROVED,
    )

    db.add(response)
    await db.commit()
    await db.refresh(response)

    logger.info(f"Strain review response created: review={review_id}, staff={current_user.id}")

    return response


@router.get("/strain/{review_id}", response_model=list[StrainReviewResponseResponse])
async def get_strain_review_responses(
    review_id: int,
    approved_only: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """Get responses for a strain review.

    By default, returns only approved responses.
    """
    query = select(StrainReviewResponse).where(
        StrainReviewResponse.review_id == review_id
    )

    if approved_only:
        query = query.where(
            StrainReviewResponse.moderation_status == ResponseModerationStatus.APPROVED
        )

    query = query.order_by(StrainReviewResponse.created_at)
    result = await db.execute(query)
    responses = result.scalars().all()

    return responses


@router.put("/strain-response/{response_id}", response_model=StrainReviewResponseResponse)
async def update_strain_review_response(
    response_id: int,
    response_data: StrainReviewResponseUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a strain review response.

    Only the response author or staff can update.
    """
    result = await db.execute(
        select(StrainReviewResponse).where(StrainReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to update this response")

    response.content = response_data.content
    response.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(response)

    logger.info(f"Strain review response updated: response={response_id}")

    return response


@router.get("/strain-response/{response_id}")
@router.delete("/strain-response/{response_id}")
async def delete_strain_review_response(
    response_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a strain review response.

    Only the response author or staff can delete.
    """
    result = await db.execute(
        select(StrainReviewResponse).where(StrainReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to delete this response")

    await db.delete(response)
    await db.commit()

    logger.info(f"Strain review response deleted: response={response_id}")

    return {"success": True}


@router.get("/strain-response/{response_id}/approve", response_model=StrainReviewResponseResponse)
@router.post("/strain-response/{response_id}/approve", response_model=StrainReviewResponseResponse)
async def approve_strain_review_response(
    response_id: int,
    approval_data: ReviewResponseApprovalRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Approve or reject a pending strain review response."""
    result = await db.execute(
        select(StrainReviewResponse).where(StrainReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    response.moderation_status = (
        ResponseModerationStatus.APPROVED if approval_data.approved
        else ResponseModerationStatus.REJECTED
    )
    response.moderated_by_id = staff_user.id
    response.moderated_at = datetime.now(timezone.utc)
    response.moderation_reason = approval_data.reason

    await db.commit()
    await db.refresh(response)

    logger.info(
        f"Strain review response {approval_data.approved and 'approved' or 'rejected'}: "
        f"response={response_id}, staff={staff_user.id}"
    )

    return response


# ============================================================================
# Indie Ebook Review Responses
# ============================================================================

@router.post("/indie-ebook/{borrow_id}", response_model=IndieEbookReviewResponseResponse)
async def create_indie_ebook_review_response(
    borrow_id: int,
    response_data: IndieEbookReviewResponseCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a response to an indie ebook review.

    Only the ebook author or library staff can create responses.
    """
    # Verify borrow/review exists
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook).selectinload(lambda x: x.author))
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail="Review not found")

    # Check authorization - only ebook author or staff can respond
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    is_author = borrow.ebook and borrow.ebook.author and borrow.ebook.author.user_id == current_user.id

    if not (is_staff or is_author):
        raise HTTPException(
            status_code=403,
            detail="Only the book author or staff can respond to reviews"
        )

    # Create response
    response = IndieEbookReviewResponse(
        borrow_id=borrow_id,
        author_id=current_user.id,
        content=response_data.content,
        author_name=current_user.first_name,
        author_email=current_user.email,
        is_staff_response=is_staff,
        moderation_status=ResponseModerationStatus.PENDING if not is_staff else ResponseModerationStatus.APPROVED,
    )

    db.add(response)
    await db.commit()
    await db.refresh(response)

    logger.info(f"Indie ebook review response created: borrow={borrow_id}, author={current_user.id}")

    return response


@router.get("/indie-ebook/{borrow_id}", response_model=list[IndieEbookReviewResponseResponse])
async def get_indie_ebook_review_responses(
    borrow_id: int,
    approved_only: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """Get responses for an indie ebook review.

    By default, returns only approved responses.
    """
    query = select(IndieEbookReviewResponse).where(
        IndieEbookReviewResponse.borrow_id == borrow_id
    )

    if approved_only:
        query = query.where(
            IndieEbookReviewResponse.moderation_status == ResponseModerationStatus.APPROVED
        )

    query = query.order_by(IndieEbookReviewResponse.created_at)
    result = await db.execute(query)
    responses = result.scalars().all()

    return responses


@router.put("/indie-ebook-response/{response_id}", response_model=IndieEbookReviewResponseResponse)
async def update_indie_ebook_review_response(
    response_id: int,
    response_data: IndieEbookReviewResponseUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update an indie ebook review response.

    Only the response author or staff can update.
    """
    result = await db.execute(
        select(IndieEbookReviewResponse).where(IndieEbookReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to update this response")

    response.content = response_data.content
    response.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(response)

    logger.info(f"Indie ebook review response updated: response={response_id}")

    return response


@router.delete("/indie-ebook-response/{response_id}")
async def delete_indie_ebook_review_response(
    response_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete an indie ebook review response.

    Only the response author or staff can delete.
    """
    result = await db.execute(
        select(IndieEbookReviewResponse).where(IndieEbookReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    # Check authorization
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if response.author_id != current_user.id and not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to delete this response")

    await db.delete(response)
    await db.commit()

    logger.info(f"Indie ebook review response deleted: response={response_id}")

    return {"success": True}


@router.post("/indie-ebook-response/{response_id}/approve", response_model=IndieEbookReviewResponseResponse)
async def approve_indie_ebook_review_response(
    response_id: int,
    approval_data: ReviewResponseApprovalRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Approve or reject a pending indie ebook review response."""
    result = await db.execute(
        select(IndieEbookReviewResponse).where(IndieEbookReviewResponse.id == response_id)
    )
    response = result.scalar_one_or_none()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    response.moderation_status = (
        ResponseModerationStatus.APPROVED if approval_data.approved
        else ResponseModerationStatus.REJECTED
    )
    response.moderated_by_id = staff_user.id
    response.moderated_at = datetime.now(timezone.utc)
    response.moderation_reason = approval_data.reason

    await db.commit()
    await db.refresh(response)

    logger.info(
        f"Indie ebook review response {approval_data.approved and 'approved' or 'rejected'}: "
        f"response={response_id}, staff={staff_user.id}"
    )

    return response


@router.get("/event-response/{response_id}")
async def get_event_response__response_id_(
    response_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /event-response/{response_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/event-response/{response_id}/approve")
async def get_event_response__response_id__approve(
    response_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /event-response/{response_id}/approve information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/indie-ebook-response/{response_id}")
async def get_indie_ebook_response__response_id_(
    response_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /indie-ebook-response/{response_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/indie-ebook-response/{response_id}/approve")
async def get_indie_ebook_response__response_id__approve(
    response_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /indie-ebook-response/{response_id}/approve information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")

