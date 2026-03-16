"""
Discussions, Q&A, curated lists, events, social sharing,
content reporting, and moderation endpoints.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.cannabis_strain import DiscussionCategory, EventType
from ....models.user import User
from ....schemas.cannabis_strain import (
    CannabisEventCreate,
    CannabisEventResponse,
    ContentReportCreate,
    DiscussionReplyCreate,
    DiscussionReplyResponse,
    DiscussionThreadCreate,
    DiscussionThreadResponse,
    DiscussionThreadSummary,
    ModerationQueueItem,
    ReviewModerationAction,
    StaffQAAnswer,
    StaffQAQuestionCreate,
    StaffQAResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import (
    PaginatedDiscussionsResponse,
    require_staff,
)

router = APIRouter()


# ============================================================================
# DISCUSSIONS
# ============================================================================


@router.get("/discussions", response_model=PaginatedDiscussionsResponse)
@limiter.limit("60/minute")
async def list_discussions(
    request: Request,
    category: Optional[DiscussionCategory] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    List discussion threads.

    Requires age verification (21+).
    """


    threads, total = await CannabisStrainService.get_discussion_threads(
        db=db,
        category=category.value if category else None,
        page=page,
        per_page=per_page,
    )

    return PaginatedDiscussionsResponse(
        items=[DiscussionThreadSummary.model_validate(t) for t in threads],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("/discussions", response_model=DiscussionThreadResponse, status_code=status.HTTP_201_CREATED)
async def create_discussion(
    thread_data: DiscussionThreadCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Create a discussion thread.

    Threads are moderated before publication.
    Requires age verification (21+).
    """


    thread = await CannabisStrainService.create_discussion_thread(
        db=db,
        user_id=verified_user.id,
        data=thread_data.model_dump(),
    )
    return DiscussionThreadResponse.model_validate(thread)


@router.get("/discussions/{thread_id}", response_model=DiscussionThreadResponse)
async def get_discussion(
    thread_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get a discussion thread with replies."""


    thread = await CannabisStrainService.get_discussion_thread(db, thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")

    return DiscussionThreadResponse.model_validate(thread)


@router.get("/discussions/{thread_id}/replies", response_model=List[DiscussionReplyResponse])
async def get_discussions__thread_id__replies(
    thread_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get all replies to a discussion thread.

    Returns paginated list of approved replies to the specified thread.
    Requires age verification (21+).
    """


    # Verify thread exists first
    thread = await CannabisStrainService.get_discussion_thread(db, thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")

    # Fetch paginated replies from the thread
    # The replies are already loaded via relationships on the thread object
    replies = thread.replies

    # Apply pagination manually since replies are already in memory
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    paginated_replies = replies[start_idx:end_idx]

    return [DiscussionReplyResponse.model_validate(r) for r in paginated_replies]


@router.post("/discussions/{thread_id}/replies", response_model=DiscussionReplyResponse, status_code=status.HTTP_201_CREATED)
async def create_reply(
    thread_id: int,
    reply_data: DiscussionReplyCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Reply to a discussion thread."""


    reply = await CannabisStrainService.create_discussion_reply(
        db=db,
        thread_id=thread_id,
        user_id=verified_user.id,
        data=reply_data.model_dump(),
    )
    return DiscussionReplyResponse.model_validate(reply)


# ============================================================================
# Q&A WITH STAFF
# ============================================================================


@router.get("/questions", response_model=StaffQAResponse, status_code=status.HTTP_201_CREATED)
@router.post("/questions", response_model=StaffQAResponse, status_code=status.HTTP_201_CREATED)
async def submit_question(
    question_data: StaffQAQuestionCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Submit a question to library staff.

    Staff provide general informational answers, not recommendations.
    Requires age verification (21+).
    """


    question = await CannabisStrainService.create_question(
        db=db,
        user_id=verified_user.id,
        data=question_data.model_dump(),
    )
    return StaffQAResponse.model_validate(question)


@router.get("/questions/faq", response_model=List[StaffQAResponse])
@limiter.limit("60/minute")
async def get_faq(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get published Q&A (FAQ)."""
    questions, _ = await CannabisStrainService.get_published_qa(
        db=db,
        page=page,
        per_page=per_page,
    )
    return [StaffQAResponse.model_validate(q) for q in questions]


@router.get("/questions/{question_id}/answer", response_model=StaffQAResponse)
@router.post("/questions/{question_id}/answer", response_model=StaffQAResponse)
async def answer_question(
    question_id: int,
    answer_data: StaffQAAnswer,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Answer a patron question (staff only)."""
    require_staff(verified_user)

    question = await CannabisStrainService.answer_question(
        db=db,
        question_id=question_id,
        staff_user_id=verified_user.id,
        answer=answer_data.answer,
        is_published=answer_data.is_published,
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    return StaffQAResponse.model_validate(question)


# ============================================================================
# EVENTS
# ============================================================================


@router.get("/events", response_model=List[CannabisEventResponse])
@limiter.limit("60/minute")
async def list_upcoming_events(
    request: Request,
    event_type: Optional[EventType] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """List upcoming cannabis education events."""
    events, _ = await CannabisStrainService.get_upcoming_events(
        db=db,
        event_type=event_type.value if event_type else None,
        page=page,
        per_page=per_page,
    )
    return [CannabisEventResponse.model_validate(e) for e in events]


@router.get("/events/{event_id}/register", response_model=CannabisEventResponse)
async def get_events__event_id__register(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get event details for registration purposes.

    Retrieves full event information to prepare for registration.
    Public endpoint - age verification only required if event requires it.
    """
    # Fetch the event
    events, _ = await CannabisStrainService.get_upcoming_events(
        db=db,
        event_type=None,
        page=1,
        per_page=1000,  # Fetch enough to find the event
    )

    # Find the specific event
    event = next((e for e in events if e.id == event_id), None)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # Check age verification if event requires it
    if event.requires_age_verification:
        if current_user:
            is_age_verified = await verify_age_for_user(db, current_user)
            if not is_age_verified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Age verification required to view this event"
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Age verification required to view this event"
            )

    return CannabisEventResponse.model_validate(event)


@router.post("/events/{event_id}/register")
async def register_for_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Register for an event."""
    # Check age verification if event requires it
    await CannabisStrainService.get_upcoming_events(db)
    # Find the specific event
    registration = await CannabisStrainService.register_for_event(
        db=db,
        event_id=event_id,
        user_id=verified_user.id,
    )
    if not registration:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not register for event")

    return {"message": "Successfully registered for event"}


@router.post("/events", response_model=CannabisEventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_data: CannabisEventCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Create a cannabis education event (staff only)."""
    require_staff(verified_user)

    event = await CannabisStrainService.create_event(
        db=db,
        data=event_data.model_dump(),
        created_by=verified_user,
    )
    return CannabisEventResponse.model_validate(event)


# ============================================================================
# CONTENT REPORTING
# ============================================================================


@router.get("/report")
@router.post("/report")
async def report_content(
    report_data: ContentReportCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Report content for moderation."""


    await CannabisStrainService.report_content(
        db=db,
        reporter_id=verified_user.id,
        content_type=report_data.content_type,
        content_id=report_data.content_id,
        reason=report_data.reason,
        description=report_data.description,
    )
    return {"message": "Report submitted"}


# ============================================================================
# MODERATION (STAFF)
# ============================================================================


@router.get("/moderation/queue", response_model=List[ModerationQueueItem])
async def get_moderation_queue(
    content_type: Optional[str] = Query(None, pattern="^(review|thread|reply)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get content moderation queue (staff only)."""
    require_staff(verified_user)

    items, _ = await CannabisStrainService.get_moderation_queue(
        db=db,
        content_type=content_type,
        page=page,
        per_page=per_page,
    )
    return [ModerationQueueItem.model_validate(item) for item in items]


@router.get("/moderation/reviews/{review_id}")
@router.post("/moderation/reviews/{review_id}")
async def moderate_review(
    review_id: int,
    action_data: ReviewModerationAction,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Moderate a review (staff only)."""
    require_staff(verified_user)

    review = await CannabisStrainService.moderate_review(
        db=db,
        review_id=review_id,
        moderator_id=verified_user.id,
        action=action_data.action,
        rejection_reason=action_data.rejection_reason,
        moderation_notes=action_data.moderation_notes,
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    return {"message": f"Review {action_data.action.value}"}
