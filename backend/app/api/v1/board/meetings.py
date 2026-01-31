"""Board meeting management endpoints."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import AgendaItem, BoardMeeting, BoardMember
from ....models.notification import NotificationQueue, NotificationType
from ....models.user import User
from ....schemas.board import (AgendaItemBase, AgendaItemResponse,
                               BoardMeetingCreate, BoardMeetingResponse,
                               BoardMeetingUpdate)
from ..auth import get_current_user

router = APIRouter()


# ============ Public Endpoints ============


@router.get("/meetings", response_model=List[BoardMeetingResponse])
async def get_public_meetings(
    upcoming_only: bool = Query(False, description="Only return upcoming meetings"),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get public meeting schedule."""
    query = select(BoardMeeting).where(BoardMeeting.is_cancelled == False)
    if upcoming_only:
        query = query.where(BoardMeeting.scheduled_date >= datetime.now(timezone.utc))
    query = query.order_by(BoardMeeting.scheduled_date.desc()).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/meetings/{meeting_id}", response_model=BoardMeetingResponse)
async def get_public_meeting(meeting_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific meeting."""
    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.get("/meetings/{meeting_id}/agenda", response_model=List[AgendaItemResponse])
async def get_meeting_agenda(meeting_id: int, db: AsyncSession = Depends(get_db)):
    """Get agenda items for a meeting."""
    query = (
        select(AgendaItem)
        .where(AgendaItem.meeting_id == meeting_id)
        .order_by(AgendaItem.sort_order)
    )
    result = await db.execute(query)
    return result.scalars().all()


# ============ Authenticated Endpoints (Board Members/Staff) ============


@router.post("/meetings", response_model=BoardMeetingResponse)
async def create_meeting(
    meeting: BoardMeetingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    db_meeting = BoardMeeting(**meeting.model_dump(), created_by_id=current_user.id)
    db.add(db_meeting)
    await db.commit()
    await db.refresh(db_meeting)
    await queue_meeting_notifications(
        db,
        db_meeting,
        current_user.id,
        NotificationType.BOARD_MEETING_SCHEDULED,
        "Board meeting scheduled",
        "A new board meeting has been scheduled.",
    )
    return db_meeting


@router.put("/meetings/{meeting_id}", response_model=BoardMeetingResponse)
async def update_meeting(
    meeting_id: int,
    meeting: BoardMeetingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    db_meeting = result.scalar_one_or_none()
    if not db_meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    for key, value in meeting.model_dump(exclude_unset=True).items():
        setattr(db_meeting, key, value)
    db_meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_meeting)
    return db_meeting


@router.post("/meetings/{meeting_id}/cancel")
async def cancel_meeting(
    meeting_id: int,
    reason: str = Query(..., description="Cancellation reason"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    db_meeting = result.scalar_one_or_none()
    if not db_meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    db_meeting.is_cancelled = True
    db_meeting.cancellation_reason = reason
    db_meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Meeting cancelled"}


@router.post("/meetings/{meeting_id}/agenda", response_model=AgendaItemResponse)
async def add_agenda_item(
    meeting_id: int,
    item: AgendaItemBase,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add an agenda item to a meeting (staff/admin)."""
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
            status_code=400, detail="Cannot add agenda items to a cancelled meeting"
        )

    db_item = AgendaItem(
        **item.model_dump(), meeting_id=meeting_id, created_by_id=current_user.id
    )
    db.add(db_item)
    await db.commit()
    await db.refresh(db_item)
    return db_item


@router.post("/meetings/{meeting_id}/agenda/publish")
async def publish_agenda(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a meeting agenda and notify board members (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    meeting.agenda_published_at = datetime.now(timezone.utc)
    meeting.agenda_published_by_id = current_user.id
    meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()

    notified = await queue_meeting_notifications(
        db,
        meeting,
        current_user.id,
        NotificationType.BOARD_AGENDA_PUBLISHED,
        "Board meeting agenda published",
        "A meeting agenda is now available for review.",
    )

    return {"message": "Agenda published", "notified": notified}


async def queue_meeting_notifications(
    db: AsyncSession,
    meeting: BoardMeeting,
    actor_id: int,
    notification_type: NotificationType,
    subject: str,
    description: str,
) -> int:
    """Queue notifications for current board members."""
    result = await db.execute(
        select(BoardMember).where(BoardMember.is_current == True)
    )
    members = result.scalars().all()
    if not members:
        return 0

    notifications = []
    for member in members:
        if not member.user_id:
            continue

        recipient_email = member.email
        if member.user and member.user.email:
            recipient_email = member.user.email

        if not recipient_email:
            continue

        notifications.append(
            NotificationQueue(
                user_id=member.user_id,
                notification_type=notification_type,
                recipient_email=recipient_email,
                subject=subject,
                html_body=(
                    f"<p>{description}</p>"
                    f"<p><strong>{meeting.title}</strong> on {meeting.scheduled_date}</p>"
                ),
                context_data={
                    "meeting_id": meeting.id,
                    "meeting_title": meeting.title,
                    "scheduled_date": meeting.scheduled_date.isoformat(),
                    "created_by_id": actor_id,
                },
                scheduled_for=datetime.now(timezone.utc),
            )
        )

    if not notifications:
        return 0

    db.add_all(notifications)
    await db.commit()
    return len(notifications)
