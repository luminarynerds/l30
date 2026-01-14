"""Board governance API endpoints."""
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from .auth import get_current_user, get_current_user_optional
from ...models.user import User
from ...models.board import (
    BoardMember, BoardMeeting, AgendaItem, BoardMinutes,
    BoardDocument, BoardVote, BoardVoteCast, MeetingActionItem, MeetingAttendance
)
from ...models.board.brief import BoardMeetingBrief
from ...services.meeting_prep_service import MeetingPrepService, get_meeting_prep_service


router = APIRouter(prefix="/board", tags=["board"])


# ============ Pydantic Schemas ============

class BoardMemberBase(BaseModel):
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    position: str = "member"
    term_start_date: datetime
    term_end_date: Optional[datetime] = None
    is_current: bool = True
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    public_email: Optional[str] = None
    office_hours: Optional[str] = None


class BoardMemberCreate(BoardMemberBase):
    pass


class BoardMemberResponse(BoardMemberBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class BoardMeetingBase(BaseModel):
    meeting_type: str = "regular"
    title: str
    description: Optional[str] = None
    scheduled_date: datetime
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = None
    is_virtual: bool = False
    virtual_meeting_url: Optional[str] = None


class BoardMeetingCreate(BoardMeetingBase):
    pass


class BoardMeetingResponse(BoardMeetingBase):
    id: int
    is_cancelled: bool = False
    cancellation_reason: Optional[str] = None
    quorum_met: Optional[bool] = None
    minutes_approved: bool = False
    created_at: datetime
    created_by_id: int

    class Config:
        from_attributes = True


class AgendaItemBase(BaseModel):
    item_number: str
    title: str
    description: Optional[str] = None
    presenter: Optional[str] = None
    estimated_duration_minutes: Optional[int] = None
    sort_order: int = 0
    requires_action: bool = False
    action_type: Optional[str] = None


class AgendaItemCreate(AgendaItemBase):
    meeting_id: int


class AgendaItemResponse(AgendaItemBase):
    id: int
    meeting_id: int
    action_taken: Optional[str] = None
    vote_result: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BoardMinutesBase(BaseModel):
    status: str = "not_started"
    sections: Optional[list] = []
    meeting_called_to_order_at: Optional[datetime] = None
    meeting_adjourned_at: Optional[datetime] = None
    members_present: Optional[list] = []
    members_absent: Optional[list] = []
    members_excused: Optional[list] = []
    guests_present: Optional[list] = []
    quorum_met: Optional[bool] = None
    quorum_count: Optional[str] = None
    recording_url: Optional[str] = None
    notes: Optional[str] = None


class BoardMinutesCreate(BoardMinutesBase):
    meeting_id: int


class BoardMinutesResponse(BoardMinutesBase):
    id: int
    meeting_id: int
    approved: bool = False
    approved_at: Optional[datetime] = None
    approval_vote_result: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BoardDocumentBase(BaseModel):
    document_type: str
    title: str
    description: Optional[str] = None
    filename: str
    file_path: str
    file_size_bytes: Optional[int] = None
    mime_type: Optional[str] = None
    is_public: bool = True


class BoardDocumentCreate(BoardDocumentBase):
    meeting_id: Optional[int] = None


class BoardDocumentResponse(BoardDocumentBase):
    id: int
    meeting_id: Optional[int] = None
    status: str
    published_date: Optional[datetime] = None
    view_count: int = 0
    download_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class BoardVoteBase(BaseModel):
    title: str
    description: str
    vote_type: str = "simple_majority"
    opens_at: datetime
    closes_at: datetime
    quorum_required: int = 4


class BoardVoteCreate(BoardVoteBase):
    meeting_id: Optional[int] = None


class BoardVoteResponse(BoardVoteBase):
    id: int
    meeting_id: Optional[int] = None
    status: str
    passed: Optional[bool] = None
    final_tally_yes: int = 0
    final_tally_no: int = 0
    final_tally_abstain: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class VoteCastCreate(BaseModel):
    choice: str  # yes, no, abstain
    comment: Optional[str] = None


class VoteCastResponse(BaseModel):
    id: int
    vote_id: int
    board_member_id: int
    choice: str
    comment: Optional[str] = None
    cast_at: datetime

    class Config:
        from_attributes = True


# ============ Public Endpoints ============

@router.get("/members", response_model=List[BoardMemberResponse])
async def get_board_members(
    current_only: bool = Query(True, description="Only return current board members"),
    db: AsyncSession = Depends(get_db)
):
    """Get public board member directory."""
    query = select(BoardMember)
    if current_only:
        query = query.where(BoardMember.is_current == True)
    query = query.order_by(BoardMember.position, BoardMember.full_name)
    
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/members/{member_id}", response_model=BoardMemberResponse)
async def get_board_member(
    member_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific board member."""
    result = await db.execute(select(BoardMember).where(BoardMember.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Board member not found")
    return member


@router.get("/meetings", response_model=List[BoardMeetingResponse])
async def get_public_meetings(
    upcoming_only: bool = Query(False, description="Only return upcoming meetings"),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get public meeting schedule."""
    query = select(BoardMeeting).where(BoardMeeting.is_cancelled == False)
    if upcoming_only:
        query = query.where(BoardMeeting.scheduled_date >= datetime.utcnow())
    query = query.order_by(BoardMeeting.scheduled_date.desc()).limit(limit)
    
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/meetings/{meeting_id}", response_model=BoardMeetingResponse)
async def get_public_meeting(
    meeting_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific meeting."""
    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.get("/meetings/{meeting_id}/agenda", response_model=List[AgendaItemResponse])
async def get_meeting_agenda(
    meeting_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get agenda items for a meeting."""
    query = select(AgendaItem).where(AgendaItem.meeting_id == meeting_id).order_by(AgendaItem.sort_order)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/documents", response_model=List[BoardDocumentResponse])
async def get_public_documents(
    document_type: Optional[str] = None,
    limit: int = Query(50, le=100),
    db: AsyncSession = Depends(get_db)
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
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get approved meeting minutes."""
    query = select(BoardMinutes).where(BoardMinutes.approved == True).order_by(BoardMinutes.approved_at.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


# ============ Authenticated Endpoints (Board Members/Staff) ============

@router.post("/members", response_model=BoardMemberResponse)
async def create_board_member(
    member: BoardMemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new board member (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    db_member = BoardMember(**member.model_dump())
    db.add(db_member)
    await db.commit()
    await db.refresh(db_member)
    return db_member


@router.put("/members/{member_id}", response_model=BoardMemberResponse)
async def update_board_member(
    member_id: int,
    member: BoardMemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a board member (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(BoardMember).where(BoardMember.id == member_id))
    db_member = result.scalar_one_or_none()
    if not db_member:
        raise HTTPException(status_code=404, detail="Board member not found")
    
    for key, value in member.model_dump().items():
        setattr(db_member, key, value)
    db_member.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(db_member)
    return db_member


@router.post("/meetings", response_model=BoardMeetingResponse)
async def create_meeting(
    meeting: BoardMeetingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new board meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    
    db_meeting = BoardMeeting(**meeting.model_dump(), created_by_id=current_user.id)
    db.add(db_meeting)
    await db.commit()
    await db.refresh(db_meeting)
    return db_meeting


@router.put("/meetings/{meeting_id}", response_model=BoardMeetingResponse)
async def update_meeting(
    meeting_id: int,
    meeting: BoardMeetingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    
    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    db_meeting = result.scalar_one_or_none()
    if not db_meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    for key, value in meeting.model_dump().items():
        setattr(db_meeting, key, value)
    db_meeting.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(db_meeting)
    return db_meeting


@router.post("/meetings/{meeting_id}/cancel")
async def cancel_meeting(
    meeting_id: int,
    reason: str = Query(..., description="Cancellation reason"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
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
    db_meeting.updated_at = datetime.utcnow()
    await db.commit()
    return {"message": "Meeting cancelled"}


@router.post("/meetings/{meeting_id}/agenda", response_model=AgendaItemResponse)
async def add_agenda_item(
    meeting_id: int,
    item: AgendaItemBase,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Add an agenda item to a meeting (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    
    db_item = AgendaItem(**item.model_dump(), meeting_id=meeting_id, created_by_id=current_user.id)
    db.add(db_item)
    await db.commit()
    await db.refresh(db_item)
    return db_item


@router.post("/meetings/{meeting_id}/minutes", response_model=BoardMinutesResponse)
async def create_minutes(
    meeting_id: int,
    minutes: BoardMinutesBase,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create or update meeting minutes (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    
    # Check if minutes already exist
    result = await db.execute(select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id))
    existing = result.scalar_one_or_none()
    
    if existing:
        for key, value in minutes.model_dump().items():
            setattr(existing, key, value)
        existing.updated_at = datetime.utcnow()
        await db.commit()
        await db.refresh(existing)
        return existing
    
    db_minutes = BoardMinutes(**minutes.model_dump(), meeting_id=meeting_id, created_by_id=current_user.id)
    db.add(db_minutes)
    await db.commit()
    await db.refresh(db_minutes)
    return db_minutes


@router.post("/meetings/{meeting_id}/minutes/approve")
async def approve_minutes(
    meeting_id: int,
    vote_result: str = Query(..., description="Vote result (e.g., Approved 5-0)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Approve meeting minutes (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(BoardMinutes).where(BoardMinutes.meeting_id == meeting_id))
    db_minutes = result.scalar_one_or_none()
    if not db_minutes:
        raise HTTPException(status_code=404, detail="Minutes not found")
    
    db_minutes.approved = True
    db_minutes.approved_at = datetime.utcnow()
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
    db: AsyncSession = Depends(get_db)
):
    """Create a new board vote (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    db_vote = BoardVote(**vote.model_dump(), status="upcoming", created_by_id=current_user.id)
    db.add(db_vote)
    await db.commit()
    await db.refresh(db_vote)
    return db_vote


@router.get("/votes", response_model=List[BoardVoteResponse])
async def get_votes(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get board votes (authenticated users)."""
    query = select(BoardVote)
    if status:
        query = query.where(BoardVote.status == status)
    query = query.order_by(BoardVote.closes_at.desc())
    
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/votes/{vote_id}/cast", response_model=VoteCastResponse)
async def cast_vote(
    vote_id: int,
    vote_cast: VoteCastCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Cast a vote (board members only)."""
    # Check vote exists and is open
    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    if db_vote.status != "open":
        raise HTTPException(status_code=400, detail="Vote is not open")
    
    # Check if already voted
    result = await db.execute(
        select(BoardVoteCast).where(
            and_(BoardVoteCast.vote_id == vote_id, BoardVoteCast.board_member_id == current_user.id)
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already voted")
    
    db_cast = BoardVoteCast(
        vote_id=vote_id,
        board_member_id=current_user.id,
        choice=vote_cast.choice,
        comment=vote_cast.comment
    )
    db.add(db_cast)
    await db.commit()
    await db.refresh(db_cast)
    return db_cast


@router.post("/votes/{vote_id}/open")
async def open_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Open a vote for voting (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    
    db_vote.status = "open"
    db_vote.updated_at = datetime.utcnow()
    await db.commit()
    return {"message": "Vote opened"}


@router.post("/votes/{vote_id}/close")
async def close_vote(
    vote_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Close a vote and tally results (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(BoardVote).where(BoardVote.id == vote_id))
    db_vote = result.scalar_one_or_none()
    if not db_vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    
    # Tally votes
    result = await db.execute(select(BoardVoteCast).where(BoardVoteCast.vote_id == vote_id))
    votes_cast = result.scalars().all()
    
    yes_count = sum(1 for v in votes_cast if v.choice == "yes")
    no_count = sum(1 for v in votes_cast if v.choice == "no")
    abstain_count = sum(1 for v in votes_cast if v.choice == "abstain")
    
    db_vote.status = "closed"
    db_vote.final_tally_yes = yes_count
    db_vote.final_tally_no = no_count
    db_vote.final_tally_abstain = abstain_count
    db_vote.closed_by_id = current_user.id
    db_vote.closed_at_actual = datetime.utcnow()
    
    # Determine if passed based on vote type
    total_votes = yes_count + no_count  # abstains dont count
    if total_votes >= db_vote.quorum_required:
        if db_vote.vote_type == "simple_majority":
            db_vote.passed = yes_count > no_count
        elif db_vote.vote_type == "two_thirds":
            db_vote.passed = yes_count >= (total_votes * 2 / 3)
        elif db_vote.vote_type == "unanimous":
            db_vote.passed = no_count == 0 and yes_count > 0
    else:
        db_vote.passed = False  # Failed quorum
    
    db_vote.updated_at = datetime.utcnow()
    await db.commit()
    return {
        "message": "Vote closed",
        "passed": db_vote.passed,
        "yes": yes_count,
        "no": no_count,
        "abstain": abstain_count
    }


# ============ Document Endpoints ============

@router.post("/documents", response_model=BoardDocumentResponse)
async def upload_document(
    document: BoardDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload a board document (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    
    db_doc = BoardDocument(**document.model_dump(), status="draft", created_by_id=current_user.id)
    db.add(db_doc)
    await db.commit()
    await db.refresh(db_doc)
    return db_doc


@router.post("/documents/{document_id}/publish")
async def publish_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Publish a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(BoardDocument).where(BoardDocument.id == document_id))
    db_doc = result.scalar_one_or_none()
    if not db_doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    db_doc.status = "published"
    db_doc.published_date = datetime.utcnow()
    db_doc.published_by_id = current_user.id
    db_doc.updated_at = datetime.utcnow()
    await db.commit()
    return {"message": "Document published"}


# ============ AI Meeting Prep Endpoints ============



class BriefResponse(BaseModel):
    id: int
    meeting_id: int
    status: str
    brief_content: Optional[str] = None
    key_discussion_points: Optional[list] = None
    recommended_questions: Optional[list] = None
    background_context: Optional[str] = None
    model_used: Optional[str] = None
    generation_time_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


@router.post("/meetings/{meeting_id}/brief", response_model=BriefResponse)
async def generate_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Generate an AI brief for a meeting (staff/admin/board members)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        # Check if user is a board member
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id,
                BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=403, detail="Board member or staff access required")
    
    # Verify meeting exists
    result = await db.execute(select(BoardMeeting).where(BoardMeeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # Check for existing brief
    result = await db.execute(
        select(BoardMeetingBrief).where(
            BoardMeetingBrief.meeting_id == meeting_id,
            BoardMeetingBrief.status != "failed"
        )
    )
    existing = result.scalar_one_or_none()
    if existing and existing.status == "completed":
        return existing
    
    # Generate new brief
    service = get_meeting_prep_service()
    brief = await service.generate_brief(db, meeting_id, current_user.id)
    return brief


@router.get("/meetings/{meeting_id}/brief", response_model=Optional[BriefResponse])
async def get_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get the AI brief for a meeting if one exists."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id,
                BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=403, detail="Board member or staff access required")
    
    service = get_meeting_prep_service()
    brief = await service.get_brief(db, meeting_id)
    return brief


@router.get("/meetings/{meeting_id}/checklist")
async def get_meeting_checklist(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a pre-meeting checklist for board members."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        result = await db.execute(
            select(BoardMember).where(
                BoardMember.user_id == current_user.id,
                BoardMember.is_current == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=403, detail="Board member or staff access required")
    
    service = get_meeting_prep_service()
    checklist = await service.get_meeting_checklist(db, meeting_id)
    return checklist


@router.delete("/meetings/{meeting_id}/brief")
async def delete_meeting_brief(
    meeting_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a meeting brief to allow regeneration (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(
        select(BoardMeetingBrief).where(BoardMeetingBrief.meeting_id == meeting_id)
    )
    brief = result.scalar_one_or_none()
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    
    await db.delete(brief)
    await db.commit()
    return {"message": "Brief deleted"}
