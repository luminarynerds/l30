"""Board meeting minutes management API endpoints with lifecycle and approval workflow."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.board import BoardMeeting, BoardMinutes, MinutesStatus
from ....models.user import User, UserRole
from ....schemas.board import (BoardMinutesCreate, BoardMinutesResponse,
                              BoardMinutesUpdate)
from ..auth import get_current_user

router = APIRouter(prefix="/meetings", tags=["board-minutes"])


# ============ Public Minutes Endpoints ============


@router.get("/minutes", response_model=List[BoardMinutesResponse])
async def get_approved_minutes(
    limit: int = Query(20, ge=1, le=100), db: AsyncSession = Depends(get_db)
):
    """Get approved meeting minutes."""
    query = (
        select(BoardMinutes)
        .where(BoardMinutes.approved == True)
        .order_by(BoardMinutes.approved_at.desc())
        .limit(limit)
    )
    result = await db.execute(query)
    return result.scalars().all()


# ============ Authenticated Minutes Management ============


@router.post("/{meeting_id}/minutes", response_model=BoardMinutesResponse)
async def create_minutes(
    meeting_id: int,
    minutes: BoardMinutesCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create or update meeting minutes (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists and is not cancelled
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot create minutes for a cancelled meeting"
        )

    # Check if minutes already exist
    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    existing = result.scalar_one_or_none()

    if existing:
        # Cannot modify approved minutes
        if existing.approved:
            raise HTTPException(
                status_code=400,
                detail="Cannot modify approved minutes. Create an amendment instead.",
            )
        for key, value in minutes.model_dump(exclude_unset=True).items():
            if key != "meeting_id":
                setattr(existing, key, value)
        existing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(existing)
        return existing

    # Create new minutes with meeting_id from path parameter
    minutes_data = minutes.model_dump(exclude={"meeting_id"} if hasattr(minutes, "meeting_id") else set())
    db_minutes = BoardMinutes(
        **minutes_data,
        meeting_id=meeting_id,
        created_by_id=current_user.id,
    )
    db.add(db_minutes)
    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes


@router.get("/{meeting_id}/minutes", response_model=Optional[BoardMinutesResponse])
async def get_meeting_minutes(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Get minutes for a specific meeting.
    Endpoint 8: GET /api/v1/board/meetings/{id}/minutes
    Returns minutes if they exist for this meeting.
    """
    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get minutes if they exist
    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    minutes = result.scalar_one_or_none()

    if not minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    return minutes


@router.post("/{meeting_id}/minutes/approve", response_model=BoardMinutesResponse, status_code=status.HTTP_200_OK)
async def approve_minutes(
    meeting_id: int,
    vote_result: str = Query(..., description="Vote result (e.g., Approved 5-0)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Approve meeting minutes (admin/director with separation of duties).
    Endpoint 9: POST /api/v1/board/meetings/{id}/minutes/approve
    Minutes approval workflow with transaction support.
    """
    # Verify ADMIN, SUPER_ADMIN, or DIRECTOR role
    valid_roles = [UserRole.DIRECTOR, "DIRECTOR", "ADMIN", "SUPER_ADMIN"]
    if current_user.role not in valid_roles:
        raise HTTPException(status_code=403, detail="Director or admin access required for approval")

    # Get minutes by meeting_id (minutes table has unique meeting_id)
    query = select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    result = await db.execute(query)
    db_minutes = result.scalar_one_or_none()

    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    # Prevent re-approval
    if db_minutes.approved:
        raise HTTPException(
            status_code=400, detail="Minutes have already been approved"
        )

    # Separation of duties - approver should not be the creator
    if db_minutes.created_by_id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="Minutes cannot be approved by the same person who created them",
        )

    # Use transaction for approval
    try:
        db_minutes.approved = True
        db_minutes.approved_at = datetime.now(timezone.utc)
        db_minutes.approved_by_id = current_user.id
        db_minutes.approval_vote_result = vote_result
        db_minutes.status = MinutesStatus.APPROVED.value

        await db.commit()
        await db.refresh(db_minutes)
        return db_minutes
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to approve minutes: {str(e)}")


@router.post("/{meeting_id}/cancel", response_model=dict, status_code=status.HTTP_200_OK)
async def cancel_meeting(
    meeting_id: int,
    reason: str = Query(..., description="Cancellation reason"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Cancel a meeting.
    Endpoint 7: POST /api/v1/board/meetings/{id}/cancel
    Requires DIRECTOR or STAFF/ADMIN role.
    """
    valid_roles = [UserRole.DIRECTOR, "DIRECTOR", "STAFF", "ADMIN", "SUPER_ADMIN"]
    if current_user.role not in valid_roles:
        raise HTTPException(status_code=403, detail="Director or staff access required")

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Prevent double-cancellation
    if meeting.is_cancelled:
        raise HTTPException(status_code=400, detail="Meeting is already cancelled")

    # Use transaction for cancellation
    try:
        meeting.is_cancelled = True
        meeting.cancellation_reason = reason
        meeting.updated_at = datetime.now(timezone.utc)

        await db.commit()
        return {"message": "Meeting cancelled successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to cancel meeting: {str(e)}")
