"""Board minutes management endpoints."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import BoardMeeting, BoardMinutes
from ....models.user import User
from ....schemas.board import (BoardMinutesCreate, BoardMinutesPublish,
                               BoardMinutesResponse, BoardMinutesUpdate)
from ..auth import get_current_user

router = APIRouter()


# ============ Public Endpoints ============


@router.get("/minutes", response_model=List[BoardMinutesResponse])
async def get_approved_minutes(
    limit: int = Query(20, le=100), db: AsyncSession = Depends(get_db)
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


# ============ Authenticated Endpoints (Board Members/Staff) ============


async def create_or_update_minutes(
    meeting_id: int,
    minutes: BoardMinutesCreate,
    current_user: User,
    db: AsyncSession,
):
    """Create or update meeting minutes (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists and is not cancelled
    meeting_result = await db.execute(
        select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    )
    meeting = meeting_result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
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
    minutes_data = minutes.model_dump(
        exclude={"meeting_id"} if hasattr(minutes, "meeting_id") else set()
    )
    db_minutes = BoardMinutes(
        **minutes_data,
        meeting_id=meeting_id,
        created_by_id=current_user.id,
    )
    db.add(db_minutes)
    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes


@router.post("/minutes", response_model=BoardMinutesResponse)
async def create_minutes_from_body(
    minutes: BoardMinutesCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create or update meeting minutes (staff/admin)."""
    return await create_or_update_minutes(
        minutes.meeting_id,
        minutes,
        current_user,
        db,
    )


@router.post("/meetings/{meeting_id}/minutes", response_model=BoardMinutesResponse)
async def create_minutes(
    meeting_id: int,
    minutes: BoardMinutesCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create or update meeting minutes (staff/admin)."""
    return await create_or_update_minutes(
        meeting_id,
        minutes,
        current_user,
        db,
    )


@router.post("/meetings/{meeting_id}/minutes/approve")
async def approve_minutes(
    meeting_id: int,
    vote_result: str = Query(..., description="Vote result (e.g., Approved 5-0)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Approve meeting minutes (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    db_minutes = result.scalar_one_or_none()
    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found")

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

    db_minutes.approved = True
    db_minutes.approved_at = datetime.now(timezone.utc)
    db_minutes.approved_by_id = current_user.id
    db_minutes.approval_vote_result = vote_result
    db_minutes.status = "approved"
    await db.commit()
    return {"message": "Minutes approved"}


@router.post("/meetings/{meeting_id}/minutes/publish")
async def publish_minutes(
    meeting_id: int,
    payload: BoardMinutesPublish,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish meeting minutes with optional redactions (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    db_minutes = result.scalar_one_or_none()
    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found")

    if not db_minutes.approved:
        raise HTTPException(
            status_code=400, detail="Minutes must be approved before publishing"
        )

    db_minutes.public_notes = payload.public_notes
    db_minutes.published_at = datetime.now(timezone.utc)
    db_minutes.published_by_id = current_user.id
    db_minutes.status = "published"
    await db.commit()
    return {"message": "Minutes published"}


@router.delete("/meetings/{meeting_id}/minutes")
async def delete_minutes(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete meeting minutes (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    db_minutes = result.scalar_one_or_none()
    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found")

    # Cannot delete approved minutes
    if db_minutes.approved:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete approved minutes",
        )

    await db.delete(db_minutes)
    await db.commit()
    return {"message": "Minutes deleted"}
