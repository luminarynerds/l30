"""Board governance API endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.board import (AgendaItem, BoardDocument, BoardMeeting,
                             BoardMember, BoardMinutes, BoardVote,
                             BoardVoteCast, MeetingActionItem,
                             MeetingAttendance, BoardMeetingBrief)
from ....models.user import User
from ....schemas.board import (ActionItemCreate, ActionItemResponse,
                              ActionItemStatusUpdate, ActionItemUpdate,
                              AgendaItemBase, AgendaItemCreate,
                              AgendaItemResponse, AgendaItemUpdate,
                              AttendanceCheckIn, AttendanceCreate,
                              AttendanceResponse, AttendanceUpdate,
                              BoardDocumentCreate, BoardDocumentResponse,
                              BoardDocumentUpdate, BoardMeetingCreate,
                              BoardMeetingResponse, BoardMeetingUpdate,
                              BoardMemberCreate, BoardMemberResponse,
                              BoardMemberUpdate, BoardMinutesCreate,
                              BoardMinutesResponse, BoardMinutesUpdate,
                              BoardVoteCreate, BoardVoteResponse,
                              BoardVoteUpdate, BriefResponse, VoteCastCreate,
                              VoteCastResponse, NoticeGenerateRequest,
                              NoticePostRequest, NoticeComplianceStatus,
                              NoticeResponse, NoticePostingLocation)
from ....services.meeting_prep_service import (MeetingPrepService,
                                              get_meeting_prep_service)
from ....services.board_pdf import (
    generate_meeting_agenda_pdf,
    generate_meeting_minutes_pdf,
    generate_public_notice_pdf,
    generate_vote_record_pdf,
    generate_board_packet_pdf,
)
from ....services.board_service import (
    create_board_member, update_board_member,
    create_meeting, update_meeting, cancel_meeting,
    add_agenda_item, create_minutes, approve_minutes,
    record_vote, create_action_item
)
from ..auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/board", tags=["board"])


# ============ Public Endpoints ============


@router.get("/members", response_model=List[BoardMemberResponse])
async def get_board_members(
    current_only: bool = Query(True, description="Only return current board members"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    db: AsyncSession = Depends(get_db),
):
    """Get public board member directory."""
    offset = (page - 1) * per_page
    query = select(BoardMember)
    if current_only:
        query = query.where(BoardMember.is_current == True)
    query = query.order_by(BoardMember.position, BoardMember.full_name).offset(offset).limit(per_page)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/members/{member_id}", response_model=BoardMemberResponse)
async def get_board_member(member_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific board member."""
    member = await get_or_404(db, BoardMember, member_id, "Board member not found")
    return member


@router.get("/meetings", response_model=List[BoardMeetingResponse])
async def get_public_meetings(
    upcoming_only: bool = Query(False, description="Only return upcoming meetings"),
    limit: int = Query(20, ge=1, le=100),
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
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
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


@router.get("/documents", response_model=List[BoardDocumentResponse])
async def get_public_documents(
    document_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get public board documents."""
    query = select(BoardDocument).where(
        and_(BoardDocument.is_public == True, BoardDocument.status == "published")
    )
    if document_type:
        query = query.where(BoardDocument.document_type == document_type)
    query = query.order_by(BoardDocument.published_date.desc()).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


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


# ============ Authenticated Endpoints (Board Members/Staff) ============


@router.post("/members", response_model=BoardMemberResponse, status_code=status.HTTP_201_CREATED)
async def create_board_member_endpoint(
    member: BoardMemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board member (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")

    # Delegate to service layer
    db_member = await create_board_member(member.model_dump(), db)
    return db_member


@router.put("/members/{member_id}", response_model=BoardMemberResponse)
async def update_board_member_endpoint(
    member_id: int,
    member: BoardMemberUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a board member (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")

    # Delegate to service layer
    db_member = await update_board_member(member_id, member.model_dump(exclude_unset=True), db)
    return db_member


@router.delete("/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_board_member_endpoint(
    member_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a board member (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")

    db_member = await get_or_404(db, BoardMember, member_id, "Board member not found")

    await db.delete(db_member)
    await db.commit()
    return {"message": "Board member deleted"}


@router.post("/meetings", response_model=BoardMeetingResponse)
async def create_meeting_endpoint(
    meeting: BoardMeetingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Delegate to service layer
    from ....services.board_service import create_meeting as create_meeting_svc
    db_meeting = await create_meeting_svc(meeting.model_dump(), current_user.id, db)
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

    db_meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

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

    db_meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    db_meeting.is_cancelled = True
    db_meeting.cancellation_reason = reason
    db_meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Meeting cancelled"}


@router.delete("/meetings/{meeting_id}")
async def delete_meeting(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a meeting (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    await db.delete(db_meeting)
    await db.commit()
    return {"message": "Meeting deleted"}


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
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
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


@router.post("/meetings/{meeting_id}/minutes", response_model=BoardMinutesResponse)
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

    db_minutes = await get_or_404(db, BoardMinutes, meeting_id, "Minutes not found")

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


# ============ Voting Endpoints ============


@router.post("/votes", response_model=BoardVoteResponse)
async def create_vote(
    vote: BoardVoteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new board vote (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_vote = BoardVote(
        **vote.model_dump(), status="upcoming", created_by_id=current_user.id
    )
    db.add(db_vote)
    await db.commit()
    await db.refresh(db_vote)
    return db_vote


@router.get("/votes", response_model=List[BoardVoteResponse])
async def get_votes(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get board votes (authenticated users)."""
    query = select(BoardVote)
    if status:
        query = query.where(BoardVote.status == status)
    query = query.order_by(BoardVote.closes_at.desc())

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/votes/{vote_id}/cast", response_model=VoteCastResponse)
@router.post("/votes/{vote_id}/cast", response_model=VoteCastResponse)
async def cast_vote(
    vote_id: int,
    vote_cast: VoteCastCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cast a vote (board members only)."""
    # Verify user is a current board member
    member_result = await db.execute(
        select(BoardMember).where(
            and_(
                BoardMember.user_id == current_user.id,
                BoardMember.is_current == True,
            )
        )
    )
    board_member = member_result.scalar_one_or_none()
    if not board_member:
        raise HTTPException(
            status_code=403, detail="Only current board members can vote"
        )

    # Check vote exists and is open
    db_vote = await get_or_404(db, BoardVote, vote_id, "Vote not found")
    if db_vote.status != "open":
        raise HTTPException(status_code=400, detail="Vote is not open")

    # Check if already voted
    result = await db.execute(
        select(BoardVoteCast).where(
            and_(
                BoardVoteCast.vote_id == vote_id,
                BoardVoteCast.board_member_id == current_user.id,
            )
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already voted")

    db_cast = BoardVoteCast(
        vote_id=vote_id,
        board_member_id=current_user.id,
        choice=vote_cast.choice,
        comment=vote_cast.comment,
    )
    db.add(db_cast)
    await db.commit()
    await db.refresh(db_cast)
    return db_cast


@router.get("/votes/{vote_id}/open")
@router.post("/votes/{vote_id}/open")
async def open_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Open a vote for voting (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_vote = await get_or_404(db, BoardVote, vote_id, "Vote not found")

    # Validate vote state - can only open from upcoming
    if db_vote.status != "upcoming":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot open vote with status '{db_vote.status}'. Only upcoming votes can be opened.",
        )

    # Enforce vote timing - cannot open before opens_at
    if db_vote.opens_at:
        # Ensure opens_at is timezone-aware for proper comparison
        opens_at_aware = db_vote.opens_at if db_vote.opens_at.tzinfo else db_vote.opens_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) < opens_at_aware:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot open vote before scheduled time: {db_vote.opens_at}",
            )

    db_vote.status = "open"
    db_vote.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Vote opened"}


@router.get("/votes/{vote_id}/close")
@router.post("/votes/{vote_id}/close")
async def close_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Close a vote and tally results (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_vote = await get_or_404(db, BoardVote, vote_id, "Vote not found")

    # Validate vote state - must be open to close
    if db_vote.status != "open":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot close vote with status '{db_vote.status}'. Vote must be open.",
        )

    # Tally votes
    result = await db.execute(
        select(BoardVoteCast).where(BoardVoteCast.vote_id == vote_id)
    )
    votes_cast = result.scalars().all()

    yes_count = sum(1 for v in votes_cast if v.choice == "yes")
    no_count = sum(1 for v in votes_cast if v.choice == "no")
    abstain_count = sum(1 for v in votes_cast if v.choice == "abstain")

    db_vote.status = "closed"
    db_vote.final_tally_yes = yes_count
    db_vote.final_tally_no = no_count
    db_vote.final_tally_abstain = abstain_count
    db_vote.closed_by_id = current_user.id
    db_vote.closed_at_actual = datetime.now(timezone.utc)

    # Determine if passed based on vote type
    # Quorum counts all participants (including abstentions) - members who are present
    members_participating = yes_count + no_count + abstain_count
    # Voting total excludes abstentions for pass/fail calculation
    voting_total = yes_count + no_count

    if members_participating >= db_vote.quorum_required:
        if db_vote.vote_type == "simple_majority":
            db_vote.passed = yes_count > no_count
        elif db_vote.vote_type == "two_thirds":
            # Use integer math to avoid floating point issues: yes >= 2/3 * total
            # Equivalent to: yes * 3 >= total * 2
            db_vote.passed = (yes_count * 3) >= (voting_total * 2) if voting_total > 0 else False
        elif db_vote.vote_type == "unanimous":
            db_vote.passed = no_count == 0 and yes_count > 0
        else:
            # Default to simple majority for unknown vote types
            db_vote.passed = yes_count > no_count
    else:
        db_vote.passed = False  # Failed quorum

    db_vote.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {
        "message": "Vote closed",
        "passed": db_vote.passed,
        "quorum_met": members_participating >= db_vote.quorum_required,
        "members_participating": members_participating,
        "yes": yes_count,
        "no": no_count,
        "abstain": abstain_count,
    }


@router.get("/votes/{vote_id}")
@router.delete("/votes/{vote_id}")
async def delete_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a vote (admin only). Cannot delete closed votes."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_vote = await get_or_404(db, BoardVote, vote_id, "Vote not found")

    if db_vote.status == "closed":
        raise HTTPException(
            status_code=400, detail="Cannot delete a closed vote. Results must be preserved."
        )

    await db.delete(db_vote)
    await db.commit()
    return {"message": "Vote deleted"}


# ============ Document Endpoints ============


@router.post("/documents", response_model=BoardDocumentResponse)
async def upload_document(
    document: BoardDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a board document (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    db_doc = BoardDocument(
        **document.model_dump(), status="draft", created_by_id=current_user.id
    )
    db.add(db_doc)
    await db.commit()
    await db.refresh(db_doc)
    return db_doc


@router.post("/documents/{document_id}/publish")
async def publish_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    db_doc.status = "published"
    db_doc.published_date = datetime.now(timezone.utc)
    db_doc.published_by_id = current_user.id
    db_doc.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Document published"}


@router.post("/documents/{document_id}/archive")
async def archive_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Archive a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    db_doc.status = "archived"
    db_doc.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Document archived"}


@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    await db.delete(db_doc)
    await db.commit()
    return {"message": "Document deleted"}


# ============ AI Meeting Prep Endpoints ============


@router.post("/meetings/{meeting_id}/brief", response_model=BriefResponse)
async def generate_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate an AI brief for a meeting (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        # Check if user is a board member
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Check for existing brief
    result = await db.execute(
        select(BoardMeetingBrief).where(
            BoardMeetingBrief.meeting_id == meeting_id,
            BoardMeetingBrief.status != "failed",
        )
    )
    existing = result.scalar_one_or_none()
    if existing and existing.status == "completed":
        return existing

    # Generate new brief
    service = get_meeting_prep_service(db)
    brief = await service.generate_brief(meeting_id, current_user.id)
    return brief


@router.get("/meetings/{meeting_id}/brief", response_model=Optional[BriefResponse])
async def get_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the AI brief for a meeting if one exists."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    service = get_meeting_prep_service(db)
    brief = await service.get_brief(meeting_id)
    return brief


@router.get("/meetings/{meeting_id}/checklist")
async def get_meeting_checklist(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a pre-meeting checklist for board members."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    service = get_meeting_prep_service(db)
    checklist = await service.get_meeting_checklist(meeting_id)
    return checklist


@router.delete("/meetings/{meeting_id}/brief")
async def delete_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a meeting brief to allow regeneration (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    brief = await get_or_404(db, BoardMeetingBrief, meeting_id, "Brief not found")

    await db.delete(brief)
    await db.commit()
    return {"message": "Brief deleted"}


# ============ Attendance Tracking Endpoints ============


@router.get("/meetings/{meeting_id}/attendance", response_model=List[AttendanceResponse])
async def get_meeting_attendance(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get attendance records for a meeting (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    query = (
        select(MeetingAttendance)
        .where(MeetingAttendance.meeting_id == meeting_id)
        .order_by(MeetingAttendance.created_at)
    )
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/meetings/{meeting_id}/attendance", response_model=AttendanceResponse)
async def add_attendance_record(
    meeting_id: int,
    attendance: AttendanceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add an attendance record for a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists and is not cancelled
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot add attendance to a cancelled meeting"
        )

    # Check if attendance record already exists for this user
    existing_result = await db.execute(
        select(MeetingAttendance).where(
            and_(
                MeetingAttendance.meeting_id == meeting_id,
                MeetingAttendance.user_id == attendance.user_id,
            )
        )
    )
    if existing_result.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="Attendance record already exists for this user"
        )

    db_attendance = MeetingAttendance(
        **attendance.model_dump(),
        meeting_id=meeting_id,
        created_by_id=current_user.id,
    )
    db.add(db_attendance)
    await db.commit()
    await db.refresh(db_attendance)
    return db_attendance


@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/checkin", response_model=AttendanceResponse)
async def check_in_attendee(
    meeting_id: int,
    attendance_id: int,
    checkin: AttendanceCheckIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check in an attendee (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(MeetingAttendance).where(
            and_(
                MeetingAttendance.id == attendance_id,
                MeetingAttendance.meeting_id == meeting_id,
            )
        )
    )
    db_attendance = result.scalar_one_or_none()
    if not db_attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if db_attendance.checked_in_at:
        raise HTTPException(status_code=400, detail="Attendee already checked in")

    db_attendance.attendance_status = checkin.attendance_status
    db_attendance.checked_in_at = datetime.now(timezone.utc)
    db_attendance.attended_remotely = checkin.attended_remotely
    db_attendance.remote_connection_method = checkin.remote_connection_method
    db_attendance.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_attendance)
    return db_attendance


@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/checkout", response_model=AttendanceResponse)
async def check_out_attendee(
    meeting_id: int,
    attendance_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check out an attendee (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(MeetingAttendance).where(
            and_(
                MeetingAttendance.id == attendance_id,
                MeetingAttendance.meeting_id == meeting_id,
            )
        )
    )
    db_attendance = result.scalar_one_or_none()
    if not db_attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if not db_attendance.checked_in_at:
        raise HTTPException(status_code=400, detail="Attendee not checked in yet")

    if db_attendance.checked_out_at:
        raise HTTPException(status_code=400, detail="Attendee already checked out")

    db_attendance.checked_out_at = datetime.now(timezone.utc)
    if db_attendance.attendance_status == "present":
        db_attendance.attendance_status = "left_early"
    db_attendance.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_attendance)
    return db_attendance


@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/absent")
async def mark_absent(
    meeting_id: int,
    attendance_id: int,
    excused: bool = Query(False, description="Whether the absence is excused"),
    reason: Optional[str] = Query(None, description="Reason for absence"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark an attendee as absent (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(MeetingAttendance).where(
            and_(
                MeetingAttendance.id == attendance_id,
                MeetingAttendance.meeting_id == meeting_id,
            )
        )
    )
    db_attendance = result.scalar_one_or_none()
    if not db_attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    db_attendance.attendance_status = "excused" if excused else "absent"
    db_attendance.absence_reason = reason
    if excused:
        db_attendance.excused_by_id = current_user.id
    db_attendance.updated_at = datetime.now(timezone.utc)

    await db.commit()
    return {"message": f"Attendee marked as {'excused' if excused else 'absent'}"}


@router.get("/meetings/{meeting_id}/quorum")
async def check_meeting_quorum(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check if meeting has quorum based on attendance (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    # Count current board members
    member_result = await db.execute(
        select(BoardMember).where(BoardMember.is_current == True)
    )
    total_members = len(member_result.scalars().all())

    # Count present voting members
    attendance_result = await db.execute(
        select(MeetingAttendance).where(
            and_(
                MeetingAttendance.meeting_id == meeting_id,
                MeetingAttendance.attendance_status.in_(["present", "tardy"]),
                MeetingAttendance.is_voting_member == True,
            )
        )
    )
    present_voting = len(attendance_result.scalars().all())

    # Quorum is typically majority of members
    quorum_needed = (total_members // 2) + 1
    quorum_met = present_voting >= quorum_needed

    return {
        "total_board_members": total_members,
        "present_voting_members": present_voting,
        "quorum_needed": quorum_needed,
        "quorum_met": quorum_met,
    }


# ============ Action Item Endpoints ============


@router.get("/meetings/{meeting_id}/action-items", response_model=List[ActionItemResponse])
async def get_meeting_action_items(
    meeting_id: int,
    status: Optional[str] = Query(None, description="Filter by status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get action items for a meeting (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    query = select(MeetingActionItem).where(MeetingActionItem.meeting_id == meeting_id)
    if status:
        query = query.where(MeetingActionItem.status == status)
    query = query.order_by(MeetingActionItem.created_at)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/action-items", response_model=List[ActionItemResponse])
async def get_all_action_items(
    status: Optional[str] = Query(None, description="Filter by status"),
    assigned_to_id: Optional[int] = Query(None, description="Filter by assignee"),
    priority: Optional[str] = Query(None, description="Filter by priority"),
    limit: int = Query(50, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all action items across meetings (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    query = select(MeetingActionItem)
    if status:
        query = query.where(MeetingActionItem.status == status)
    if assigned_to_id:
        query = query.where(MeetingActionItem.assigned_to_id == assigned_to_id)
    if priority:
        query = query.where(MeetingActionItem.priority == priority)
    query = query.order_by(MeetingActionItem.due_date.asc().nullslast()).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/meetings/{meeting_id}/action-items", response_model=ActionItemResponse)
async def create_action_item(
    meeting_id: int,
    action_item: ActionItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create an action item for a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists and is not cancelled
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")
    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot add action items to a cancelled meeting"
        )

    db_action = MeetingActionItem(
        **action_item.model_dump(),
        meeting_id=meeting_id,
        status="not_started",
        assigned_by_id=current_user.id,
        created_by_id=current_user.id,
    )
    db.add(db_action)
    await db.commit()
    await db.refresh(db_action)
    return db_action


@router.get("/action-items/{action_item_id}", response_model=ActionItemResponse)
async def get_action_item(
    action_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific action item details."""
    db_action = await get_or_404(db, MeetingActionItem, action_item_id, "Action item not found")
    return db_action


@router.put("/action-items/{action_item_id}", response_model=ActionItemResponse)
async def update_action_item(
    action_item_id: int,
    action_item: ActionItemUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an action item (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    db_action = await get_or_404(db, MeetingActionItem, action_item_id, "Action item not found")

    for key, value in action_item.model_dump(exclude_unset=True).items():
        setattr(db_action, key, value)
    db_action.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_action)
    return db_action


VALID_STATUS_TRANSITIONS = {
    "not_started": ["in_progress", "cancelled", "on_hold"],
    "in_progress": ["completed", "cancelled", "on_hold", "not_started"],
    "on_hold": ["in_progress", "cancelled", "not_started"],
    "completed": [],  # Cannot transition from completed
    "cancelled": [],  # Cannot transition from cancelled
}


@router.get("/action-items/{action_item_id}/status", response_model=ActionItemResponse)
async def get_action_item_status(
    action_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the current status of an action item."""
    db_action = await get_or_404(db, MeetingActionItem, action_item_id, "Action item not found")
    return db_action


@router.post("/action-items/{action_item_id}/status", response_model=ActionItemResponse)
async def update_action_item_status(
    action_item_id: int,
    status_update: ActionItemStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update action item status with validation (staff/admin/assignee)."""
    db_action = await get_or_404(db, MeetingActionItem, action_item_id, "Action item not found")

    # Check permissions - staff/admin or assignee can update status
    is_assignee = db_action.assigned_to_id == current_user.id
    is_staff = current_user.role in ["STAFF", "ADMIN", "SUPER_ADMIN"]
    if not is_assignee and not is_staff:
        raise HTTPException(
            status_code=403, detail="Only staff or the assignee can update status"
        )

    # Validate status transition
    current_status = db_action.status
    new_status = status_update.status

    if new_status not in VALID_STATUS_TRANSITIONS.get(current_status, []):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status transition from '{current_status}' to '{new_status}'",
        )

    db_action.status = new_status
    if status_update.notes:
        db_action.notes = (db_action.notes or "") + f"\n[{datetime.now(timezone.utc).isoformat()}] {status_update.notes}"

    if new_status == "completed":
        db_action.completed_at = datetime.now(timezone.utc)
        db_action.progress_percentage = 100
    elif new_status == "in_progress" and db_action.progress_percentage == 0:
        db_action.progress_percentage = 10

    db_action.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_action)
    return db_action


@router.delete("/action-items/{action_item_id}")
async def delete_action_item(
    action_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an action item (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    db_action = await get_or_404(db, MeetingActionItem, action_item_id, "Action item not found")

    await db.delete(db_action)
    await db.commit()
    return {"message": "Action item deleted"}


# ============ Public Meeting Notice Compliance Endpoints ============


@router.get("/meetings/{meeting_id}/notice/generate", response_model=NoticeResponse)
@router.post("/meetings/{meeting_id}/notice/generate", response_model=NoticeResponse)
async def generate_meeting_notice(
    meeting_id: int,
    request: NoticeGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a public meeting notice (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Get meeting with agenda items
    result = await db.execute(
        select(BoardMeeting)
        .options(selectinload(BoardMeeting.agenda_items))
        .where(BoardMeeting.id == meeting_id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot generate notice for a cancelled meeting"
        )

    # Generate notice content
    notice_lines = []

    # Header
    if request.custom_header:
        notice_lines.append(request.custom_header)
        notice_lines.append("")
    else:
        notice_lines.append("PUBLIC MEETING NOTICE")
        notice_lines.append("=" * 40)
        notice_lines.append("")

    # Meeting details
    notice_lines.append(f"MEETING: {meeting.title}")
    notice_lines.append(f"TYPE: {meeting.meeting_type.upper()}")
    notice_lines.append(f"DATE: {meeting.scheduled_date.strftime('%A, %B %d, %Y')}")

    if meeting.start_time:
        notice_lines.append(f"TIME: {meeting.start_time.strftime('%I:%M %p')}")
        if meeting.end_time:
            notice_lines.append(f"      to {meeting.end_time.strftime('%I:%M %p')}")

    notice_lines.append("")

    # Location
    if meeting.is_virtual:
        notice_lines.append("LOCATION: Virtual Meeting")
        if meeting.virtual_meeting_url:
            notice_lines.append(f"JOIN URL: {meeting.virtual_meeting_url}")
    elif meeting.location:
        notice_lines.append(f"LOCATION: {meeting.location}")

    notice_lines.append("")

    # Description
    if meeting.description:
        notice_lines.append("DESCRIPTION:")
        notice_lines.append(meeting.description)
        notice_lines.append("")

    # Agenda
    if request.include_agenda and meeting.agenda_items:
        notice_lines.append("AGENDA:")
        notice_lines.append("-" * 40)
        for item in sorted(meeting.agenda_items, key=lambda x: x.sort_order):
            line = f"{item.item_number}. {item.title}"
            if item.presenter:
                line += f" ({item.presenter})"
            if item.estimated_duration_minutes:
                line += f" [{item.estimated_duration_minutes} min]"
            notice_lines.append(line)
            if item.description:
                notice_lines.append(f"   {item.description}")
        notice_lines.append("")

    # Executive session notice
    if meeting.has_executive_session:
        notice_lines.append("EXECUTIVE SESSION NOTICE:")
        notice_lines.append(
            "This meeting may include an executive (closed) session as permitted by law."
        )
        if meeting.executive_session_reason:
            notice_lines.append(f"Purpose: {meeting.executive_session_reason}")
        notice_lines.append("")

    # Public comment
    if meeting.public_comment_enabled:
        notice_lines.append("PUBLIC COMMENT:")
        notice_lines.append("Members of the public are welcome to attend and participate.")
        if meeting.public_comment_instructions:
            notice_lines.append(meeting.public_comment_instructions)
        notice_lines.append("")

    # Accessibility
    if request.include_accessibility_info:
        notice_lines.append("ACCESSIBILITY:")
        if meeting.accessibility_info:
            notice_lines.append(meeting.accessibility_info)
        else:
            notice_lines.append(
                "Reasonable accommodations for individuals with disabilities are available "
                "upon request. Please contact the library at least 48 hours in advance."
            )
        notice_lines.append("")

    # Footer
    if request.custom_footer:
        notice_lines.append(request.custom_footer)
    else:
        notice_lines.append("-" * 40)
        notice_lines.append(f"Notice generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")

    notice_content = "\n".join(notice_lines)

    # Save notice content to meeting
    meeting.notice_content = notice_content
    meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return NoticeResponse(
        meeting_id=meeting_id,
        notice_content=notice_content,
        generated_at=datetime.now(timezone.utc),
        includes_agenda=request.include_agenda and bool(meeting.agenda_items),
        includes_accessibility_info=request.include_accessibility_info,
    )


@router.get("/meetings/{meeting_id}/notice/post")
@router.post("/meetings/{meeting_id}/notice/post")
async def post_meeting_notice(
    meeting_id: int,
    request: NoticePostRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record that a meeting notice has been posted to a location (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot post notice for a cancelled meeting"
        )

    # Add posting location
    posting_locations = meeting.notice_posting_locations or []
    new_location = {
        "location": request.location,
        "url": request.url,
        "posted_at": datetime.now(timezone.utc).isoformat(),
        "notes": request.notes,
    }
    posting_locations.append(new_location)

    meeting.notice_posting_locations = posting_locations

    # Update notice status if this is the first posting
    if meeting.notice_status == "not_posted" or meeting.notice_status == "draft":
        meeting.notice_status = "posted"
        meeting.notice_posted_at = datetime.now(timezone.utc)
        meeting.notice_posted_by_id = current_user.id

    meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return {
        "message": f"Notice posted to {request.location}",
        "notice_status": meeting.notice_status,
        "posting_locations": meeting.notice_posting_locations,
    }


@router.get("/meetings/{meeting_id}/notice/compliance", response_model=NoticeComplianceStatus)
async def check_notice_compliance(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check public meeting notice compliance status (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        # Check if user is a board member
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id, BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=403, detail="Board member or staff access required"
            )

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    compliance_issues = []
    is_compliant = True

    # Calculate lead time
    actual_lead_days = None
    if meeting.notice_posted_at:
        time_diff = meeting.scheduled_date - meeting.notice_posted_at
        actual_lead_days = time_diff.total_seconds() / (24 * 3600)

        if actual_lead_days < meeting.notice_lead_days_required:
            is_compliant = False
            compliance_issues.append(
                f"Notice posted {actual_lead_days:.1f} days before meeting, "
                f"but {meeting.notice_lead_days_required} days required"
            )
    else:
        if meeting.notice_status == "not_posted":
            is_compliant = False
            compliance_issues.append("Notice has not been posted")

    # Check if agenda is published
    agenda_published = meeting.agenda_published_at is not None
    if not agenda_published:
        compliance_issues.append("Agenda has not been published")

    # Check posting locations
    posting_locations = meeting.notice_posting_locations or []
    if len(posting_locations) == 0 and meeting.notice_status != "not_posted":
        compliance_issues.append("No posting locations recorded")

    # Check accessibility info
    has_accessibility_info = bool(meeting.accessibility_info)
    if not has_accessibility_info:
        compliance_issues.append("No accessibility information provided")

    # Executive session without reason
    if meeting.has_executive_session and not meeting.executive_session_reason:
        compliance_issues.append("Executive session marked but no legal reason provided")

    # Convert posting locations to schema format
    location_schemas = [
        NoticePostingLocation(
            location=loc.get("location", ""),
            url=loc.get("url"),
            posted_at=datetime.fromisoformat(loc["posted_at"]) if loc.get("posted_at") else None,
            notes=loc.get("notes"),
        )
        for loc in posting_locations
    ]

    return NoticeComplianceStatus(
        meeting_id=meeting_id,
        meeting_title=meeting.title,
        scheduled_date=meeting.scheduled_date,
        notice_status=meeting.notice_status,
        notice_posted_at=meeting.notice_posted_at,
        notice_lead_days_required=meeting.notice_lead_days_required,
        actual_lead_days=actual_lead_days,
        is_compliant=is_compliant and len(compliance_issues) == 0,
        compliance_issues=compliance_issues,
        posting_locations=location_schemas,
        agenda_published=agenda_published,
        has_accessibility_info=has_accessibility_info,
    )


@router.get("/notices/compliance-report", response_model=List[NoticeComplianceStatus])
async def get_compliance_report(
    upcoming_only: bool = Query(True, description="Only check upcoming meetings"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get compliance report for multiple meetings (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    query = select(BoardMeeting).where(BoardMeeting.is_cancelled == False)
    if upcoming_only:
        query = query.where(BoardMeeting.scheduled_date >= datetime.now(timezone.utc))
    query = query.order_by(BoardMeeting.scheduled_date.asc()).limit(limit)

    result = await db.execute(query)
    meetings = result.scalars().all()

    compliance_reports = []
    for meeting in meetings:
        compliance_issues = []
        is_compliant = True

        # Calculate lead time
        actual_lead_days = None
        if meeting.notice_posted_at:
            time_diff = meeting.scheduled_date - meeting.notice_posted_at
            actual_lead_days = time_diff.total_seconds() / (24 * 3600)

            if actual_lead_days < meeting.notice_lead_days_required:
                is_compliant = False
                compliance_issues.append(
                    f"Notice posted {actual_lead_days:.1f} days before meeting, "
                    f"but {meeting.notice_lead_days_required} days required"
                )
        else:
            if meeting.notice_status == "not_posted":
                is_compliant = False
                compliance_issues.append("Notice has not been posted")

        agenda_published = meeting.agenda_published_at is not None
        if not agenda_published:
            compliance_issues.append("Agenda has not been published")

        posting_locations = meeting.notice_posting_locations or []
        has_accessibility_info = bool(meeting.accessibility_info)

        if meeting.has_executive_session and not meeting.executive_session_reason:
            compliance_issues.append("Executive session marked but no legal reason provided")

        location_schemas = [
            NoticePostingLocation(
                location=loc.get("location", ""),
                url=loc.get("url"),
                posted_at=datetime.fromisoformat(loc["posted_at"]) if loc.get("posted_at") else None,
                notes=loc.get("notes"),
            )
            for loc in posting_locations
        ]

        compliance_reports.append(
            NoticeComplianceStatus(
                meeting_id=meeting.id,
                meeting_title=meeting.title,
                scheduled_date=meeting.scheduled_date,
                notice_status=meeting.notice_status,
                notice_posted_at=meeting.notice_posted_at,
                notice_lead_days_required=meeting.notice_lead_days_required,
                actual_lead_days=actual_lead_days,
                is_compliant=is_compliant and len(compliance_issues) == 0,
                compliance_issues=compliance_issues,
                posting_locations=location_schemas,
                agenda_published=agenda_published,
                has_accessibility_info=has_accessibility_info,
            )
        )

    return compliance_reports


@router.get("/meetings/{meeting_id}/notice/publish")
@router.post("/meetings/{meeting_id}/notice/publish")
async def publish_meeting_notice(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark meeting notice as officially published (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    if meeting.is_cancelled:
        raise HTTPException(
            status_code=400, detail="Cannot publish notice for a cancelled meeting"
        )

    if meeting.notice_status == "not_posted":
        raise HTTPException(
            status_code=400,
            detail="Notice must be posted to at least one location before publishing"
        )

    meeting.notice_status = "published"
    if not meeting.notice_posted_at:
        meeting.notice_posted_at = datetime.now(timezone.utc)
        meeting.notice_posted_by_id = current_user.id
    meeting.updated_at = datetime.now(timezone.utc)

    await db.commit()

    return {
        "message": "Notice published successfully",
        "notice_status": meeting.notice_status,
        "notice_posted_at": meeting.notice_posted_at.isoformat(),
    }


@router.get("/meetings/{meeting_id}/notice/posting/{location}")
@router.delete("/meetings/{meeting_id}/notice/posting/{location}")
async def remove_posting_location(
    meeting_id: int,
    location: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a posting location from a meeting notice (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    if meeting.notice_status == "published":
        raise HTTPException(
            status_code=400,
            detail="Cannot modify posting locations after notice is published"
        )

    posting_locations = meeting.notice_posting_locations or []
    original_count = len(posting_locations)

    # Remove matching locations
    posting_locations = [loc for loc in posting_locations if loc.get("location") != location]

    if len(posting_locations) == original_count:
        raise HTTPException(status_code=404, detail=f"Posting location '{location}' not found")

    meeting.notice_posting_locations = posting_locations

    # If no locations left, reset status
    if len(posting_locations) == 0:
        meeting.notice_status = "not_posted"
        meeting.notice_posted_at = None
        meeting.notice_posted_by_id = None

    meeting.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return {
        "message": f"Posting location '{location}' removed",
        "notice_status": meeting.notice_status,
        "posting_locations": meeting.notice_posting_locations,
    }


# ============ PDF Export Endpoints ============


@router.get("/meetings/{meeting_id}/agenda/pdf")
async def export_meeting_agenda_pdf(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Export meeting agenda as PDF.

    This endpoint is publicly accessible for transparency.
    """
    # Get meeting with agenda items
    result = await db.execute(
        select(BoardMeeting)
        .options(selectinload(BoardMeeting.agenda_items))
        .where(BoardMeeting.id == meeting_id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Sort agenda items by sort_order
    agenda_items = sorted(meeting.agenda_items, key=lambda x: x.sort_order)

    # Get board members for packet
    members_result = await db.execute(
        select(BoardMember).where(BoardMember.is_current == True)
    )
    members = members_result.scalars().all()
    board_members = [
        {"name": f"{m.full_name}", "position": m.position, "email": m.public_email}
        for m in members
    ]

    # Generate PDF
    pdf_bytes = generate_meeting_agenda_pdf(
        meeting=meeting,
        agenda_items=agenda_items,
        board_members=board_members,
    )

    # Create filename
    meeting_date = meeting.scheduled_date.strftime("%Y-%m-%d") if meeting.scheduled_date else "draft"
    filename = f"board-agenda-{meeting_date}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/meetings/{meeting_id}/minutes/pdf")
async def export_meeting_minutes_pdf(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Export meeting minutes as PDF.

    Minutes must be approved or published to be exported.
    """
    # Get meeting with minutes and agenda items
    result = await db.execute(
        select(BoardMeeting)
        .options(
            selectinload(BoardMeeting.minutes),
            selectinload(BoardMeeting.agenda_items)
        )
        .where(BoardMeeting.id == meeting_id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if not meeting.minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    # Check if minutes are ready for export (approved or published)
    if meeting.minutes.status not in ["approved", "published", "draft"]:
        raise HTTPException(
            status_code=400,
            detail="Minutes must be at least in draft status to export"
        )

    # Sort agenda items by sort_order
    agenda_items = sorted(meeting.agenda_items, key=lambda x: x.sort_order)

    # Generate PDF
    pdf_bytes = generate_meeting_minutes_pdf(
        meeting=meeting,
        minutes=meeting.minutes,
        agenda_items=agenda_items,
    )

    # Create filename
    meeting_date = meeting.scheduled_date.strftime("%Y-%m-%d") if meeting.scheduled_date else "draft"
    status_suffix = f"-{meeting.minutes.status}" if meeting.minutes.status != "published" else ""
    filename = f"board-minutes-{meeting_date}{status_suffix}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/meetings/{meeting_id}/notice/pdf")
async def export_public_notice_pdf(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Export public meeting notice as PDF for posting.

    This endpoint is publicly accessible.
    """
    # Get meeting with agenda items
    result = await db.execute(
        select(BoardMeeting)
        .options(selectinload(BoardMeeting.agenda_items))
        .where(BoardMeeting.id == meeting_id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Sort agenda items by sort_order
    agenda_items = sorted(meeting.agenda_items, key=lambda x: x.sort_order)

    # Generate PDF
    pdf_bytes = generate_public_notice_pdf(
        meeting=meeting,
        agenda_items=agenda_items,
        posting_date=datetime.now(timezone.utc),
    )

    # Create filename
    meeting_date = meeting.scheduled_date.strftime("%Y-%m-%d") if meeting.scheduled_date else "draft"
    filename = f"public-notice-{meeting_date}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/votes/{vote_id}/pdf")
async def export_vote_record_pdf(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Export vote record as PDF.

    Requires authentication. Only closed votes can be exported.
    """
    # Get vote with votes cast
    result = await db.execute(
        select(BoardVote)
        .options(
            selectinload(BoardVote.votes_cast).selectinload(BoardVoteCast.board_member),
            selectinload(BoardVote.meeting)
        )
        .where(BoardVote.id == vote_id)
    )
    vote = result.scalar_one_or_none()
    if not vote:
        raise HTTPException(status_code=404, detail="Vote not found")

    if vote.status != "closed":
        raise HTTPException(
            status_code=400,
            detail="Only closed votes can be exported as PDF"
        )

    # Generate PDF
    pdf_bytes = generate_vote_record_pdf(
        vote=vote,
        votes_cast=vote.votes_cast,
    )

    # Create filename
    vote_date = vote.closes_at.strftime("%Y-%m-%d") if vote.closes_at else "record"
    safe_title = "".join(c for c in vote.title[:30] if c.isalnum() or c in " -_").strip().replace(" ", "-")
    filename = f"vote-record-{safe_title}-{vote_date}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/meetings/{meeting_id}/packet/pdf")
async def export_board_packet_pdf(
    meeting_id: int,
    include_previous_minutes: bool = Query(True, description="Include previous meeting minutes"),
    include_action_items: bool = Query(True, description="Include outstanding action items"),
    include_brief: bool = Query(True, description="Include AI meeting brief if available"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Export comprehensive board packet as PDF.

    Includes agenda, board directory, previous minutes, pending votes,
    action items, and meeting brief. Requires authentication.
    """
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN", "BOARD_MEMBER"]:
        raise HTTPException(status_code=403, detail="Staff or board member access required")

    # Get meeting with all related data
    result = await db.execute(
        select(BoardMeeting)
        .options(
            selectinload(BoardMeeting.agenda_items),
            selectinload(BoardMeeting.action_items),
        )
        .where(BoardMeeting.id == meeting_id)
    )
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Sort agenda items
    agenda_items = sorted(meeting.agenda_items, key=lambda x: x.sort_order)

    # Get board members
    members_result = await db.execute(
        select(BoardMember).where(BoardMember.is_current == True)
    )
    members = members_result.scalars().all()
    board_members = [
        {
            "name": m.full_name,
            "position": m.position,
            "email": m.public_email,
            "term_end": m.term_end_date.strftime("%B %Y") if m.term_end_date else None
        }
        for m in members
    ]

    # Get previous meeting minutes if requested
    previous_minutes = None
    if include_previous_minutes:
        prev_meeting_result = await db.execute(
            select(BoardMeeting)
            .options(selectinload(BoardMeeting.minutes))
            .where(
                BoardMeeting.scheduled_date < meeting.scheduled_date,
                BoardMeeting.is_cancelled == False
            )
            .order_by(BoardMeeting.scheduled_date.desc())
            .limit(1)
        )
        prev_meeting = prev_meeting_result.scalar_one_or_none()
        if prev_meeting and prev_meeting.minutes:
            previous_minutes = prev_meeting.minutes

    # Get pending votes for this meeting
    votes_result = await db.execute(
        select(BoardVote).where(
            BoardVote.meeting_id == meeting_id,
            BoardVote.status.in_(["upcoming", "open"])
        )
    )
    pending_votes = votes_result.scalars().all()

    # Get action items if requested
    action_items_list = None
    if include_action_items:
        action_items_result = await db.execute(
            select(MeetingActionItem)
            .options(selectinload(MeetingActionItem.assigned_to))
            .where(MeetingActionItem.status.in_(["not_started", "in_progress"]))
            .order_by(MeetingActionItem.due_date)
            .limit(20)
        )
        items = action_items_result.scalars().all()
        action_items_list = [
            {
                "title": item.title,
                "assigned_to": f"{item.assigned_to.first_name} {item.assigned_to.last_name}" if item.assigned_to else "Unassigned",
                "due_date": item.due_date.strftime("%m/%d/%Y") if item.due_date else "No due date",
                "status": item.status,
            }
            for item in items
        ]

    # Get meeting brief if requested and available
    brief_content = None
    if include_brief:
        brief_result = await db.execute(
            select(BoardMeetingBrief).where(
                BoardMeetingBrief.meeting_id == meeting_id,
                BoardMeetingBrief.status == "completed"
            )
        )
        brief = brief_result.scalar_one_or_none()
        if brief and brief.executive_summary:
            brief_content = brief.executive_summary
            if brief.recommended_prep:
                brief_content += f"\n\nRecommended Preparation:\n{brief.recommended_prep}"

    # Generate PDF
    pdf_bytes = generate_board_packet_pdf(
        meeting=meeting,
        agenda_items=agenda_items,
        board_members=board_members,
        previous_minutes=previous_minutes,
        pending_votes=pending_votes if pending_votes else None,
        action_items=action_items_list,
        brief_content=brief_content,
    )

    # Create filename
    meeting_date = meeting.scheduled_date.strftime("%Y-%m-%d") if meeting.scheduled_date else "draft"
    filename = f"board-packet-{meeting_date}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/documents/{document_id}", response_model=BoardDocumentResponse)
async def get_documents__document_id_(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific board document."""
    document = await get_or_404(db, BoardDocument, document_id, "Document not found")

    # Check if user can view this document (public documents or staff)
    if not document.is_public and current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Access denied to this document")

    return document



@router.get("/documents/{document_id}/archive", response_model=BoardDocumentResponse)
@router.post("/documents/{document_id}/archive", response_model=BoardDocumentResponse)
async def get_documents__document_id__archive(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Archive a board document (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    document = await get_or_404(db, BoardDocument, document_id, "Document not found")

    document.status = "archived"
    await db.commit()
    await db.refresh(document)

    return document



@router.get("/documents/{document_id}/publish", response_model=BoardDocumentResponse)
@router.post("/documents/{document_id}/publish", response_model=BoardDocumentResponse)
async def get_documents__document_id__publish(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Publish a board document (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    document = await get_or_404(db, BoardDocument, document_id, "Document not found")

    document.status = "published"
    document.is_public = True
    document.published_date = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(document)

    return document



@router.get("/meetings/{meeting_id}/attendance/{attendance_id}/absent", response_model=AttendanceResponse)
@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/absent", response_model=AttendanceResponse)
async def get_meetings__meeting_id__attendance__attendance_id__absent(
    meeting_id: int,
    attendance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark attendance as absent (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get attendance record
    result = await db.execute(
        select(MeetingAttendance).where(
            MeetingAttendance.id == attendance_id,
            MeetingAttendance.meeting_id == meeting_id
        )
    )
    attendance = result.scalar_one_or_none()

    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    attendance.status = "absent"
    await db.commit()
    await db.refresh(attendance)

    return attendance



@router.get("/meetings/{meeting_id}/attendance/{attendance_id}/checkin", response_model=AttendanceResponse)
@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/checkin", response_model=AttendanceResponse)
async def get_meetings__meeting_id__attendance__attendance_id__checkin(
    meeting_id: int,
    attendance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check in attendance (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get attendance record
    result = await db.execute(
        select(MeetingAttendance).where(
            MeetingAttendance.id == attendance_id,
            MeetingAttendance.meeting_id == meeting_id
        )
    )
    attendance = result.scalar_one_or_none()

    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    attendance.status = "present"
    attendance.checked_in_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(attendance)

    return attendance



@router.get("/meetings/{meeting_id}/attendance/{attendance_id}/checkout", response_model=AttendanceResponse)
@router.post("/meetings/{meeting_id}/attendance/{attendance_id}/checkout", response_model=AttendanceResponse)
async def get_meetings__meeting_id__attendance__attendance_id__checkout(
    meeting_id: int,
    attendance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check out attendance (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get attendance record
    result = await db.execute(
        select(MeetingAttendance).where(
            MeetingAttendance.id == attendance_id,
            MeetingAttendance.meeting_id == meeting_id
        )
    )
    attendance = result.scalar_one_or_none()

    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    attendance.checked_out_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(attendance)

    return attendance



@router.get("/meetings/{meeting_id}/cancel", response_model=BoardMeetingResponse)
@router.post("/meetings/{meeting_id}/cancel", response_model=BoardMeetingResponse)
async def get_meetings__meeting_id__cancel(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a board meeting (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    meeting.status = "cancelled"
    await db.commit()
    await db.refresh(meeting)

    return meeting



@router.get("/meetings/{meeting_id}/minutes", response_model=BoardMinutesResponse)
async def get_meetings__meeting_id__minutes(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get meeting minutes."""
    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get minutes for this meeting
    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    minutes = result.scalar_one_or_none()

    if not minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    # Check if user can view (public if approved, staff otherwise)
    if not minutes.approved and current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Access denied to these minutes")

    return minutes



@router.get("/meetings/{meeting_id}/minutes/approve", response_model=BoardMinutesResponse)
@router.post("/meetings/{meeting_id}/minutes/approve", response_model=BoardMinutesResponse)
async def get_meetings__meeting_id__minutes_approve(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve meeting minutes (staff only)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    # Verify meeting exists
    meeting = await get_or_404(db, BoardMeeting, meeting_id, "Meeting not found")

    # Get minutes for this meeting
    result = await db.execute(
        select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id)
    )
    minutes = result.scalar_one_or_none()

    if not minutes:
        raise HTTPException(status_code=404, detail="Minutes not found for this meeting")

    minutes.approved = True
    minutes.approved_at = datetime.now(timezone.utc)
    minutes.approved_by_id = current_user.id
    await db.commit()
    await db.refresh(minutes)

    return minutes


# Include sub-routers for organized endpoint management
from . import attendance, documents, minutes

router.include_router(documents.router)
router.include_router(attendance.router)
router.include_router(minutes.router)

