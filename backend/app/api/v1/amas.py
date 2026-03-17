"""Author AMA (Ask Me Anything) API endpoints."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.ama_session import AmaSession, AmaSessionStatus, QuestionModerationStatus
from ...models.user import User, UserRole
from ...services.ama_service import AmaService
from ...schemas.ama import (
    AmaSessionCreate, AmaSessionUpdate, AmaStatusUpdate,
    AmaSessionResponse, AmaSessionListResponse, AmaSessionListItem,
    AmaDetailResponse, AmaQuestionResponse, AuthorSummary,
    QuestionSubmit, QuestionModerate, QuestionAnswer, QuestionReorder,
)
from .auth import get_current_user

router = APIRouter(tags=["author-amas"])

STAFF_ROLES = {UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR}


# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------

def _require_staff(current_user: User) -> None:
    """Raise 403 if user is not staff."""
    if current_user.role not in STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")


def _build_author_summary(session: AmaSession) -> AuthorSummary:
    if session.indie_author_id and session.indie_author:
        return AuthorSummary(
            id=session.indie_author_id,
            name=session.indie_author.pen_name or "Author",
            bio=session.indie_author.bio,
            photo_url=session.indie_author.profile_image_url,
            is_guest=False,
        )
    return AuthorSummary(
        name=session.guest_author_name or "Guest Author",
        bio=session.guest_author_bio,
        photo_url=session.guest_author_photo_url,
        is_guest=True,
    )


def _build_session_response(session: AmaSession) -> AmaSessionResponse:
    return AmaSessionResponse(
        id=session.id,
        event_id=session.event_id,
        event_title=session.event.title if session.event else "Unknown Event",
        event_start_time=session.event.start_time if session.event else None,
        event_end_time=session.event.end_time if session.event else None,
        event_image_url=session.event.image_url if session.event else None,
        status=session.status.value if hasattr(session.status, "value") else str(session.status),
        author=_build_author_summary(session),
        grace_period_hours=session.grace_period_hours,
        grace_period_ends_at=session.grace_period_ends_at,
        total_questions=session.total_questions or 0,
        total_answered=session.total_answered or 0,
        created_at=session.created_at,
    )


def _build_list_item(session: AmaSession) -> AmaSessionListItem:
    return AmaSessionListItem(
        id=session.id,
        event_id=session.event_id,
        event_title=session.event.title if session.event else "Unknown Event",
        event_start_time=session.event.start_time if session.event else None,
        event_end_time=session.event.end_time if session.event else None,
        event_image_url=session.event.image_url if session.event else None,
        status=session.status.value if hasattr(session.status, "value") else str(session.status),
        author=_build_author_summary(session),
        total_questions=session.total_questions or 0,
        total_answered=session.total_answered or 0,
        created_at=session.created_at,
    )


def _build_question_response(q_data: dict) -> AmaQuestionResponse:
    q = q_data["question"]
    asked_by_name = None
    if q.asked_by:
        asked_by_name = q.asked_by.first_name or "Patron"
    return AmaQuestionResponse(
        id=q.id,
        question_text=q.question_text,
        asked_by_name=asked_by_name,
        moderation_status=q.moderation_status.value if hasattr(q.moderation_status, "value") else str(q.moderation_status),
        answer_text=q.answer_text,
        answered_at=q.answered_at,
        upvote_count=q.upvote_count or 0,
        is_featured=q.is_featured,
        display_order=q.display_order,
        user_has_upvoted=q_data.get("user_has_upvoted", False),
        created_at=q.created_at,
    )


def _build_pending_question_response(q) -> AmaQuestionResponse:
    """Build response for a pending question (no upvote context)."""
    asked_by_name = None
    if q.asked_by:
        asked_by_name = q.asked_by.first_name or "Patron"
    return AmaQuestionResponse(
        id=q.id,
        question_text=q.question_text,
        asked_by_name=asked_by_name,
        moderation_status=q.moderation_status.value if hasattr(q.moderation_status, "value") else str(q.moderation_status),
        answer_text=q.answer_text,
        answered_at=q.answered_at,
        upvote_count=q.upvote_count or 0,
        is_featured=q.is_featured,
        display_order=q.display_order,
        user_has_upvoted=False,
        created_at=q.created_at,
    )


# ------------------------------------------------------------------
# Public (authenticated) endpoints
# ------------------------------------------------------------------

@router.get("/", response_model=AmaSessionListResponse)
async def list_amas(
    status: Optional[str] = Query(None, description="Filter by status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List AMA sessions with optional status filter."""
    sessions, total = await AmaService.list_sessions(db, status=status, limit=limit, offset=offset)
    return AmaSessionListResponse(
        items=[_build_list_item(s) for s in sessions],
        total=total,
    )


@router.get("/authors/{author_id}", response_model=List[AmaSessionResponse])
async def get_author_ama_history(
    author_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get AMA history for a specific indie author."""
    sessions = await AmaService.get_author_sessions(db, author_id)
    return [_build_session_response(s) for s in sessions]


@router.post("/questions/{question_id}/upvote")
async def toggle_upvote(
    question_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Toggle upvote on a question."""
    try:
        is_upvoted, new_count = await AmaService.toggle_upvote(db, question_id, current_user)
        return {"is_upvoted": is_upvoted, "upvote_count": new_count}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/{session_id}", response_model=AmaDetailResponse)
async def get_ama_detail(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get full AMA detail with approved questions."""
    session = await AmaService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")

    questions = await AmaService.get_approved_questions(db, session_id, current_user_id=current_user.id)
    return AmaDetailResponse(
        session=_build_session_response(session),
        questions=[_build_question_response(q) for q in questions],
    )


@router.post("/{session_id}/questions", response_model=AmaQuestionResponse, status_code=status.HTTP_201_CREATED)
async def submit_question(
    session_id: int,
    data: QuestionSubmit,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a question to an AMA session (patron+)."""
    try:
        question = await AmaService.submit_question(db, session_id, current_user, data.question_text)
        return AmaQuestionResponse(
            id=question.id,
            question_text=question.question_text,
            asked_by_name=current_user.first_name or "Patron",
            moderation_status=question.moderation_status.value,
            answer_text=question.answer_text,
            answered_at=question.answered_at,
            upvote_count=question.upvote_count or 0,
            is_featured=question.is_featured,
            display_order=question.display_order,
            user_has_upvoted=False,
            created_at=question.created_at,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ------------------------------------------------------------------
# Staff-only endpoints
# ------------------------------------------------------------------

@router.post("/", response_model=AmaSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_ama(
    data: AmaSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create an AMA session linked to an event (staff only)."""
    _require_staff(current_user)
    try:
        session = await AmaService.create_ama(
            db,
            event_id=data.event_id,
            created_by=current_user,
            indie_author_id=data.indie_author_id,
            guest_author_name=data.guest_author_name,
            guest_author_bio=data.guest_author_bio,
            guest_author_photo_url=data.guest_author_photo_url,
            grace_period_hours=data.grace_period_hours,
        )
        # Reload with relationships
        session = await AmaService.get_session(db, session.id)
        return _build_session_response(session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{session_id}", response_model=AmaSessionResponse)
async def update_ama(
    session_id: int,
    data: AmaSessionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update AMA session details (staff only)."""
    _require_staff(current_user)
    update_fields = data.model_dump(exclude_unset=True)
    session = await AmaService.update_session(db, session_id, **update_fields)
    if not session:
        raise HTTPException(status_code=404, detail="AMA session not found")
    # Reload with relationships
    session = await AmaService.get_session(db, session.id)
    return _build_session_response(session)


@router.put("/{session_id}/status", response_model=AmaSessionResponse)
async def update_ama_status(
    session_id: int,
    data: AmaStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Transition AMA session status (staff only)."""
    _require_staff(current_user)
    try:
        new_status = AmaSessionStatus(data.status)
        session = await AmaService.update_status(db, session_id, new_status, current_user)
        # Reload with relationships
        session = await AmaService.get_session(db, session.id)
        return _build_session_response(session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{session_id}/questions/pending", response_model=List[AmaQuestionResponse])
async def get_pending_questions(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get pending questions for moderation (staff only)."""
    _require_staff(current_user)
    questions = await AmaService.get_pending_questions(db, session_id)
    return [_build_pending_question_response(q) for q in questions]


@router.put("/questions/{question_id}/moderate", response_model=AmaQuestionResponse)
async def moderate_question(
    question_id: int,
    data: QuestionModerate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve or reject a question (staff only)."""
    _require_staff(current_user)
    try:
        action = QuestionModerationStatus(data.action)
        question = await AmaService.moderate_question(db, question_id, current_user, action, data.reason)
        return _build_pending_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/questions/{question_id}/feature", response_model=AmaQuestionResponse)
async def toggle_featured(
    question_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Toggle featured status on a question (staff only)."""
    _require_staff(current_user)
    try:
        question = await AmaService.feature_question(db, question_id)
        return _build_pending_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.put("/questions/{question_id}/reorder", response_model=AmaQuestionResponse)
async def reorder_question(
    question_id: int,
    data: QuestionReorder,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Set display order for a question (staff only)."""
    _require_staff(current_user)
    try:
        question = await AmaService.reorder_question(db, question_id, data.display_order)
        return _build_pending_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ------------------------------------------------------------------
# Author-only endpoint
# ------------------------------------------------------------------

@router.put("/questions/{question_id}/answer", response_model=AmaQuestionResponse)
async def answer_question(
    question_id: int,
    data: QuestionAnswer,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    x_guest_token: Optional[str] = Header(None, alias="X-Guest-Token"),
):
    """Answer a question (indie author or guest via X-Guest-Token header)."""
    try:
        question = await AmaService.answer_question(
            db,
            question_id=question_id,
            answer_text=data.answer_text,
            author_user_id=current_user.id if not x_guest_token else None,
            guest_token=x_guest_token,
        )
        return _build_pending_question_response(question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
