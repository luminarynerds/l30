"""Community features: discussions, Q&A, events, journal, consumption log, strain lists, tolerance."""

from typing import List, Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.cannabis_strain import DiscussionCategory, EventType
from ....models.user import User, UserRole
from ....schemas.cannabis_strain import (
    CannabisEventCreate, CannabisEventResponse,
    ConsumptionLogCreate, ConsumptionLogResponse,
    DiscussionReplyCreate, DiscussionReplyResponse,
    DiscussionThreadCreate, DiscussionThreadResponse, DiscussionThreadSummary,
    JournalEntryCreate, JournalEntryResponse, JournalEntryUpdate,
    StaffQAAnswer, StaffQAQuestionCreate, StaffQAResponse,
    StrainListCreate, StrainListItemAdd, StrainListResponse,
    CannabisStrainSummary,
    TolerancePreferencesResponse, TolerancePreferencesUpdate,
    UsageReportResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ....services.privacy_audit import PrivacyAuditLogger
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import (
    PaginatedDiscussionsResponse, PaginatedJournalResponse,
    require_seed_library_enabled, require_staff,
)

router = APIRouter()

# ============================================================================


@router.post("/consumption-log", response_model=ConsumptionLogResponse, status_code=status.HTTP_201_CREATED)
async def log_consumption(
    log_data: ConsumptionLogCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Quick consumption log.

    This is private data that can be deleted at any time.
    Requires age verification (21+).
    """
    

    log = await CannabisStrainService.log_consumption(
        db=db,
        user_id=verified_user.id,
        data=log_data.model_dump(),
    )
    return ConsumptionLogResponse.model_validate(log)


@router.get("/consumption-log", response_model=List[ConsumptionLogResponse])
async def get_consumption_logs(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your consumption logs."""
    

    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=verified_user.id,
        page=page,
        per_page=per_page,
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]


@router.delete("/consumption-log/all", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_consumption_logs(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete all consumption logs (privacy feature)."""
    

    await CannabisStrainService.delete_all_consumption_logs(
        db=db,
        user_id=verified_user.id,
    )
    return None


# ============================================================================
# STRAIN LISTS (FAVORITES, WANT TO TRY, ETC.)
# ============================================================================


@router.post("/lists", response_model=StrainListResponse, status_code=status.HTTP_201_CREATED)
async def create_strain_list(
    list_data: StrainListCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Create a new strain list."""
    

    strain_list = await CannabisStrainService.create_strain_list(
        db=db,
        user_id=verified_user.id,
        data=list_data.model_dump(),
    )
    return StrainListResponse.model_validate(strain_list)


@router.get("/lists", response_model=List[StrainListResponse])
async def get_my_strain_lists(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your strain lists."""
    

    lists = await CannabisStrainService.get_user_strain_lists(db, verified_user.id)
    return [StrainListResponse.model_validate(lst) for lst in lists]


@router.get("/lists/{list_id}", response_model=StrainListResponse)
async def get_strain_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get a strain list by ID."""
    

    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StrainListResponse.model_validate(strain_list)


@router.patch("/lists/{list_id}", response_model=StrainListResponse)
async def update_strain_list(
    list_id: int,
    data: StrainListCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update a strain list (name, description, privacy settings).

    Privacy changes are logged in the audit trail for compliance.
    """
    # Use service method for update
    strain_list = await CannabisStrainService.update_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        data=data.model_dump(),
        privacy_audit_logger=PrivacyAuditLogger,
    )

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StrainListResponse.model_validate(strain_list)


@router.post("/lists/{list_id}/strains", status_code=status.HTTP_201_CREATED)
async def add_strain_to_list(
    list_id: int,
    item_data: StrainListItemAdd,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Add a strain to a list."""
    

    item = await CannabisStrainService.add_strain_to_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        strain_id=item_data.strain_id,
        notes=item_data.notes,
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not add strain to list")

    return {"message": "Strain added to list"}


@router.delete("/lists/{list_id}/strains/{strain_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_strain_from_list(
    list_id: int,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Remove a strain from a list."""
    

    success = await CannabisStrainService.remove_strain_from_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        strain_id=strain_id,
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found in list")

    return None



# ============================================================================
# EDUCATIONAL CONTENT
# ============================================================================


@router.get("/education", response_model=PaginatedEducationResponse)
@limiter.limit("60/minute")
async def list_education_resources(
    request: Request,
    topic: Optional[EducationTopic] = Query(None),
    resource_type: Optional[EducationResourceType] = Query(None),
    youth_appropriate: Optional[bool] = Query(None, description="Filter for youth-appropriate content"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    List educational resources.

    Youth-appropriate content (legal info, brain development, etc.) is available
    without age verification. Other content requires age verification.
    """
    # If requesting non-youth content, require age verification
    if youth_appropriate is not True and current_user:
        age_verified = await verify_age_for_user(db, current_user)
    else:
        age_verified = False

    resources, total = await CannabisStrainService.get_education_resources(
        db=db,
        topic=topic.value if topic else None,
        resource_type=resource_type.value if resource_type else None,
        age_verification_required=False if not age_verified else None,
        is_youth_appropriate=youth_appropriate,
        page=page,
        per_page=per_page,
    )

    return PaginatedEducationResponse(
        items=[EducationResourceSummary.model_validate(r) for r in resources],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/education/{resource_id}", response_model=EducationResourceResponse)
@limiter.limit("120/minute")
async def get_education_resource(
    request: Request,
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get a specific educational resource."""
    resource = await CannabisStrainService.get_education_resource(db, resource_id=resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    # Check age verification if required
    if resource.age_verification_required:
        if current_user:
            is_age_verified = await verify_age_for_user(db, current_user)
            if not is_age_verified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Age verification required to access this content"
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Age verification required to access this content"
            )

    # Increment view count
    await CannabisStrainService.increment_resource_view(db, resource_id)

    return EducationResourceResponse.model_validate(resource)


@router.post("/education", response_model=EducationResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_education_resource(
    resource_data: EducationResourceCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Create educational content (staff only)."""
    require_staff(verified_user)

    resource = await CannabisStrainService.create_education_resource(
        db=db,
        data=resource_data.model_dump(),
        created_by=verified_user,
    )
    return EducationResourceResponse.model_validate(resource)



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



@router.get("/consumption-log/all", response_model=List[ConsumptionLogResponse])
async def get_consumption_log_all(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get all consumption logs for the current user.

    Returns all logged consumption entries without pagination.
    Private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    

    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=verified_user.id,
        page=1,
        per_page=10000,  # Fetch all logs
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]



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



