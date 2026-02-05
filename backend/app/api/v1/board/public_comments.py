"""Board public comment management API endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import PublicComment, PublicCommentPeriod, BoardMeeting, AgendaItem
from ....models.user import User
from ....schemas.board import (
    PublicCommentCreate, PublicCommentUpdate, PublicCommentResponse,
    PublicCommentModerate, PublicCommentReadIntoRecord, PublicCommentStaffResponse,
    PublicCommentSubmit, CommentPeriodCreate, CommentPeriodUpdate, CommentPeriodResponse,
)
from ..auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/board", tags=["board-public-comments"])


# ============ Public Comment Submission (Public Endpoints) ============


@router.get("/meetings/{meeting_id}/comment-periods", response_model=List[CommentPeriodResponse])
async def get_meeting_comment_periods(
    meeting_id: int,
    active_only: bool = Query(True, description="Only return active periods"),
    db: AsyncSession = Depends(get_db),
):
    """Get public comment periods for a meeting (public endpoint)."""
    # Verify meeting exists
    meeting_result = await db.execute(
        select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    )
    if not meeting_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Meeting not found")

    query = select(PublicCommentPeriod).where(
        PublicCommentPeriod.meeting_id == meeting_id
    )

    if active_only:
        query = query.where(PublicCommentPeriod.is_active == True)

    query = query.order_by(PublicCommentPeriod.opens_at)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/meetings/{meeting_id}/public-comments/submit", response_model=PublicCommentResponse)
@router.post("/meetings/{meeting_id}/public-comments/submit", response_model=PublicCommentResponse)
async def submit_public_comment(
    meeting_id: int,
    comment: PublicCommentSubmit,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Submit a public comment for a meeting (public endpoint).

    Comments are submitted in 'pending' status and require moderation.
    """
    # Verify meeting exists and accepts comments
    meeting_result = await db.execute(
        select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    )
    meeting = meeting_result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if meeting.is_cancelled:
        raise HTTPException(status_code=400, detail="Cannot submit comments for a cancelled meeting")

    if not meeting.public_comment_enabled:
        raise HTTPException(status_code=400, detail="Public comments are not enabled for this meeting")

    # Check if there's an open comment period
    now = datetime.now(timezone.utc)
    period_result = await db.execute(
        select(PublicCommentPeriod).where(
            PublicCommentPeriod.meeting_id == meeting_id,
            PublicCommentPeriod.is_active == True,
            PublicCommentPeriod.opens_at <= now,
            PublicCommentPeriod.closes_at >= now,
            PublicCommentPeriod.allow_written == True,
        )
    )
    period = period_result.scalar_one_or_none()

    if not period:
        # Check if there are any periods configured
        any_period_result = await db.execute(
            select(PublicCommentPeriod).where(
                PublicCommentPeriod.meeting_id == meeting_id,
            )
        )
        if any_period_result.scalar_one_or_none():
            raise HTTPException(
                status_code=400,
                detail="Public comment period is not currently open for this meeting"
            )
        # If no periods configured, allow submission (backwards compatibility)

    # Validate agenda item if provided
    if comment.agenda_item_id:
        agenda_result = await db.execute(
            select(AgendaItem).where(
                AgendaItem.id == comment.agenda_item_id,
                AgendaItem.meeting_id == meeting_id
            )
        )
        if not agenda_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Agenda item not found for this meeting")

    # Check max comments limit if period is set
    if period and period.max_comments:
        count_result = await db.execute(
            select(PublicComment).where(
                PublicComment.meeting_id == meeting_id,
                PublicComment.comment_type == "written"
            )
        )
        current_count = len(count_result.scalars().all())
        if current_count >= period.max_comments:
            raise HTTPException(
                status_code=400,
                detail="Maximum number of comments has been reached for this meeting"
            )

    # Get client IP for spam prevention
    client_ip = request.client.host if request.client else None

    db_comment = PublicComment(
        meeting_id=meeting_id,
        agenda_item_id=comment.agenda_item_id,
        comment_type="written",
        status="pending",
        commenter_name=comment.commenter_name,
        commenter_email=comment.commenter_email,
        commenter_phone=comment.commenter_phone,
        organization=comment.organization,
        is_resident=comment.is_resident,
        subject=comment.subject,
        comment_text=comment.comment_text,
        ip_address=client_ip,
    )
    db.add(db_comment)
    await db.commit()
    await db.refresh(db_comment)
    return db_comment


# ============ Staff/Admin Comment Management ============


@router.get("/meetings/{meeting_id}/public-comments", response_model=List[PublicCommentResponse])
async def get_meeting_comments(
    meeting_id: int,
    status_filter: Optional[str] = Query(None, description="Filter by status"),
    comment_type: Optional[str] = Query(None, description="Filter by type"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all public comments for a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    query = select(PublicComment).where(PublicComment.meeting_id == meeting_id)

    if status_filter:
        query = query.where(PublicComment.status == status_filter)

    if comment_type:
        query = query.where(PublicComment.comment_type == comment_type)

    query = query.order_by(PublicComment.submitted_at)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/public-comments/pending", response_model=List[PublicCommentResponse])
async def get_pending_comments(
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all pending comments across meetings (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    query = (
        select(PublicComment)
        .where(PublicComment.status == "pending")
        .order_by(PublicComment.submitted_at)
        .limit(limit)
    )

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/public-comments/{comment_id}/moderate", response_model=PublicCommentResponse)
@router.post("/public-comments/{comment_id}/moderate", response_model=PublicCommentResponse)
async def moderate_comment(
    comment_id: int,
    moderation: PublicCommentModerate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Moderate a public comment (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    if db_comment.status != "pending":
        raise HTTPException(status_code=400, detail="Comment has already been moderated")

    db_comment.status = moderation.status
    db_comment.moderated_by_id = current_user.id
    db_comment.moderated_at = datetime.now(timezone.utc)
    db_comment.moderation_notes = moderation.moderation_notes

    if moderation.status == "rejected":
        db_comment.rejection_reason = moderation.rejection_reason

    db_comment.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_comment)
    return db_comment


@router.get("/public-comments/{comment_id}/read-into-record", response_model=PublicCommentResponse)
@router.post("/public-comments/{comment_id}/read-into-record", response_model=PublicCommentResponse)
async def mark_comment_read_into_record(
    comment_id: int,
    reading: PublicCommentReadIntoRecord,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a comment as read into the record (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    if db_comment.status != "approved":
        raise HTTPException(status_code=400, detail="Comment must be approved before reading into record")

    db_comment.status = "read_into_record"
    db_comment.read_at = datetime.now(timezone.utc)
    db_comment.read_by_id = current_user.id
    db_comment.reading_notes = reading.reading_notes
    db_comment.time_allocated_seconds = reading.time_allocated_seconds
    db_comment.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_comment)
    return db_comment


@router.get("/public-comments/{comment_id}/staff-response", response_model=PublicCommentResponse)
@router.post("/public-comments/{comment_id}/staff-response", response_model=PublicCommentResponse)
async def add_staff_response(
    comment_id: int,
    response_data: PublicCommentStaffResponse,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a staff response to a comment (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    db_comment.staff_response = response_data.staff_response
    db_comment.staff_response_by_id = current_user.id
    db_comment.staff_response_at = datetime.now(timezone.utc)
    db_comment.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_comment)
    return db_comment


@router.put("/public-comments/{comment_id}", response_model=PublicCommentResponse)
async def update_comment(
    comment_id: int,
    comment: PublicCommentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update comment settings (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    for key, value in comment.model_dump(exclude_unset=True).items():
        setattr(db_comment, key, value)

    db_comment.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_comment)
    return db_comment


@router.get("/public-comments/{comment_id}")
@router.delete("/public-comments/{comment_id}")
async def delete_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a public comment (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    await db.delete(db_comment)
    await db.commit()
    return {"message": "Comment deleted"}


# ============ In-Person/Virtual Comment Registration ============


@router.get("/meetings/{meeting_id}/public-comments/register-speaker", response_model=PublicCommentResponse)
@router.post("/meetings/{meeting_id}/public-comments/register-speaker", response_model=PublicCommentResponse)
async def register_speaker(
    meeting_id: int,
    comment: PublicCommentSubmit,
    comment_type: str = Query("in_person", description="Type: in_person or virtual"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register a speaker for in-person or virtual comment (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    if comment_type not in ["in_person", "virtual"]:
        raise HTTPException(status_code=400, detail="Invalid comment type")

    # Verify meeting exists
    meeting_result = await db.execute(
        select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    )
    meeting = meeting_result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Get current speaker count to assign order
    count_result = await db.execute(
        select(PublicComment).where(
            PublicComment.meeting_id == meeting_id,
            PublicComment.comment_type.in_(["in_person", "virtual"])
        )
    )
    current_speakers = count_result.scalars().all()
    speaker_order = len(current_speakers) + 1

    db_comment = PublicComment(
        meeting_id=meeting_id,
        agenda_item_id=comment.agenda_item_id,
        comment_type=comment_type,
        status="approved",  # Pre-approved for in-person/virtual
        commenter_name=comment.commenter_name,
        commenter_email=comment.commenter_email,
        commenter_phone=comment.commenter_phone,
        organization=comment.organization,
        is_resident=comment.is_resident,
        subject=comment.subject,
        comment_text=comment.comment_text,
        speaker_order=speaker_order,
    )
    db.add(db_comment)
    await db.commit()
    await db.refresh(db_comment)
    return db_comment


@router.get("/public-comments/{comment_id}/start-speaking")
@router.post("/public-comments/{comment_id}/start-speaking")
async def start_speaking(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark when a speaker starts speaking (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    if db_comment.comment_type not in ["in_person", "virtual"]:
        raise HTTPException(status_code=400, detail="Only for in-person/virtual speakers")

    db_comment.actual_start_time = datetime.now(timezone.utc)
    db_comment.updated_at = datetime.now(timezone.utc)

    await db.commit()
    return {"message": "Speaker started", "start_time": db_comment.actual_start_time}


@router.get("/public-comments/{comment_id}/stop-speaking")
@router.post("/public-comments/{comment_id}/stop-speaking")
async def stop_speaking(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark when a speaker stops speaking (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicComment).where(PublicComment.id == comment_id)
    )
    db_comment = result.scalar_one_or_none()
    if not db_comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    if db_comment.comment_type not in ["in_person", "virtual"]:
        raise HTTPException(status_code=400, detail="Only for in-person/virtual speakers")

    db_comment.actual_end_time = datetime.now(timezone.utc)
    db_comment.status = "read_into_record"
    db_comment.read_at = datetime.now(timezone.utc)
    db_comment.read_by_id = current_user.id

    # Calculate actual speaking time
    if db_comment.actual_start_time:
        duration = (db_comment.actual_end_time - db_comment.actual_start_time).total_seconds()
        db_comment.time_allocated_seconds = int(duration)

    db_comment.updated_at = datetime.now(timezone.utc)

    await db.commit()
    return {
        "message": "Speaker finished",
        "end_time": db_comment.actual_end_time,
        "duration_seconds": db_comment.time_allocated_seconds
    }


# ============ Comment Period Management ============


@router.post("/meetings/{meeting_id}/comment-periods", response_model=CommentPeriodResponse, status_code=status.HTTP_201_CREATED)
async def create_comment_period(
    meeting_id: int,
    period: CommentPeriodCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a comment period for a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists
    meeting_result = await db.execute(
        select(BoardMeeting).where(BoardMeeting.id == meeting_id)
    )
    if not meeting_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Validate dates
    if period.closes_at <= period.opens_at:
        raise HTTPException(status_code=400, detail="Close time must be after open time")

    db_period = PublicCommentPeriod(
        meeting_id=meeting_id,
        **period.model_dump(exclude={"meeting_id"}),
        created_by_id=current_user.id,
    )
    db.add(db_period)
    await db.commit()
    await db.refresh(db_period)
    return db_period


@router.put("/comment-periods/{period_id}", response_model=CommentPeriodResponse)
async def update_comment_period(
    period_id: int,
    period: CommentPeriodUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a comment period (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicCommentPeriod).where(PublicCommentPeriod.id == period_id)
    )
    db_period = result.scalar_one_or_none()
    if not db_period:
        raise HTTPException(status_code=404, detail="Comment period not found")

    for key, value in period.model_dump(exclude_unset=True).items():
        setattr(db_period, key, value)

    db_period.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_period)
    return db_period


@router.post("/comment-periods/{period_id}/start")
async def start_comment_period(
    period_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark actual start time of a comment period during meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicCommentPeriod).where(PublicCommentPeriod.id == period_id)
    )
    db_period = result.scalar_one_or_none()
    if not db_period:
        raise HTTPException(status_code=404, detail="Comment period not found")

    db_period.actual_start_time = datetime.now(timezone.utc)
    db_period.updated_at = datetime.now(timezone.utc)

    await db.commit()
    return {"message": "Comment period started", "start_time": db_period.actual_start_time}


@router.post("/comment-periods/{period_id}/end")
async def end_comment_period(
    period_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark actual end time of a comment period during meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(PublicCommentPeriod).where(PublicCommentPeriod.id == period_id)
    )
    db_period = result.scalar_one_or_none()
    if not db_period:
        raise HTTPException(status_code=404, detail="Comment period not found")

    db_period.actual_end_time = datetime.now(timezone.utc)
    db_period.updated_at = datetime.now(timezone.utc)

    await db.commit()
    return {"message": "Comment period ended", "end_time": db_period.actual_end_time}


@router.delete("/comment-periods/{period_id}")
async def delete_comment_period(
    period_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a comment period (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(PublicCommentPeriod).where(PublicCommentPeriod.id == period_id)
    )
    db_period = result.scalar_one_or_none()
    if not db_period:
        raise HTTPException(status_code=404, detail="Comment period not found")

    await db.delete(db_period)
    await db.commit()
    return {"message": "Comment period deleted"}


@router.get("/comment-periods/{period_id}")
async def get_comment_periods__period_id_(
    period_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /comment-periods/{period_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/comment-periods/{period_id}/end")
async def get_comment_periods__period_id__end_status(
    period_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /comment-periods/{period_id}/end action."""
    # TODO: Implement based on domain logic
    return {"eligible": True, "reason": None}



@router.get("/comment-periods/{period_id}/start")
async def get_comment_periods__period_id__start_status(
    period_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /comment-periods/{period_id}/start action."""
    # TODO: Implement based on domain logic
    return {"eligible": True, "reason": None}

