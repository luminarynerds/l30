# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""FAQ Chatbot API - Smart FAQ handling and patron support."""

from datetime import datetime
from typing import List, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.knowledge_base import (
    FAQChatbotConversation, FAQAnalytics, FAQPattern,
    SeasonalFAQ, PatronChatbotContext, KnowledgeEntry
)
from ...models.user import User
from ...services.faq_chatbot_service import FAQChatbotService
from .auth import get_current_user, get_optional_user
from .dependencies import is_admin, is_staff_or_admin

router = APIRouter(prefix="/faq-chatbot", tags=["faq-chatbot"])


# ============================================================================
# Schemas
# ============================================================================


class ChatbotQuestionRequest(BaseModel):
    """Patron question to the chatbot."""
    question: str = Field(..., min_length=1, max_length=500)
    device_type: str = "web"
    location: str = "homepage"


class ChatbotResponseData(BaseModel):
    """Chatbot response data."""
    id: int
    question: str
    answer: Optional[str] = None
    category: Optional[str] = None
    confidence_score: int  # 0-100
    faq_id: Optional[int] = None
    has_answer: bool  # Whether an FAQ was found

    class Config:
        from_attributes = True


class ChatbotFeedbackRequest(BaseModel):
    """Feedback on chatbot response."""
    was_helpful: bool = Field(..., description="Did the patron find the answer helpful?")
    escalate: bool = False


class FAQAnalyticsResponse(BaseModel):
    """FAQ analytics data."""
    question_text: str
    ask_count: int
    satisfaction_rate: int
    category: Optional[str] = None
    is_trending: bool
    trend_score: int

    class Config:
        from_attributes = True


class PatronContextResponse(BaseModel):
    """Patron chatbot context for staff."""
    last_question: Optional[str] = None
    last_interaction_at: Optional[datetime] = None
    total_interactions: int
    questions_resolved_count: int
    questions_escalated_count: int
    current_unresolved_question: Optional[str] = None

    class Config:
        from_attributes = True


class SeasonalFAQResponse(BaseModel):
    """Seasonal FAQ information."""
    id: int
    knowledge_entry_id: int
    season: str
    start_date: str
    end_date: str
    seasonal_note: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


# ============================================================================
# Routes
# ============================================================================


@router.post("/chat", response_model=ChatbotResponseData, status_code=201)
async def chat_with_faq(  # noqa: role-check -- public FAQ chat, optional auth
    request: ChatbotQuestionRequest,
    db: AsyncSession = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user)
) -> ChatbotResponseData:
    """
    Chat with the FAQ chatbot.

    The chatbot:
    - Matches patron questions to FAQs using pattern matching
    - Returns relevant FAQ answers with confidence scores
    - Tracks conversations for analytics
    - Escalates to support if no match found
    """
    # Block patrons whose accounts cannot be used (e.g., minors awaiting
    # parental consent). Mirrors the minor-gating policy used by /ai-tools.
    if user is not None and getattr(user, "requires_parental_consent", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A parent or guardian must give consent before you can use the chatbot.",
        )

    service = FAQChatbotService()
    session_id = str(uuid4())

    # Try to find matching FAQ
    match_result = await service.find_matching_faq(db, request.question)

    if match_result:
        faq_entry, faq_pattern, confidence = match_result
        has_answer = True
    else:
        faq_entry = None
        faq_pattern = None
        confidence = 0
        has_answer = False

    # Record the conversation
    conversation = await service.record_conversation(
        db=db,
        user_id=user.id if user else None,
        session_id=session_id,
        question=request.question,
        faq_entry=faq_entry,
        faq_pattern=faq_pattern,
        confidence_score=confidence,
        device_type=request.device_type,
        location=request.location
    )

    await db.commit()

    return ChatbotResponseData(
        id=conversation.id,
        question=request.question,
        answer=faq_entry.content if faq_entry else None,
        category=faq_entry.category if faq_entry else None,
        confidence_score=confidence,
        faq_id=faq_entry.id if faq_entry else None,
        has_answer=has_answer
    )


@router.post("/chat/{conversation_id}/feedback", status_code=204)
async def submit_feedback(  # noqa: role-check -- public FAQ feedback, optional auth
    conversation_id: int,
    feedback: ChatbotFeedbackRequest,
    db: AsyncSession = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user)
) -> None:
    """
    Submit feedback on a chatbot response.

    Helps track which answers are helpful and identify questions
    that need staff attention.
    """
    service = FAQChatbotService()

    await service.record_feedback(
        db=db,
        conversation_id=conversation_id,
        was_helpful=feedback.was_helpful,
        escalated=feedback.escalate
    )

    await db.commit()


@router.get("/trending", response_model=List[dict])
async def get_trending_questions(
    days: int = Query(7, ge=1, le=90),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
) -> List[dict]:
    """
    Get trending FAQ questions from the last N days.

    Used to identify frequently asked questions and topics
    that patrons struggle with.
    """
    service = FAQChatbotService()
    trending = await service.get_trending_questions(db, days=days, limit=limit)

    return [
        {"question": q, "ask_count": count}
        for q, count in trending
    ]


@router.get("/signage-suggestions", response_model=List[FAQAnalyticsResponse])
async def get_signage_suggestions(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
) -> List[FAQAnalyticsResponse]:
    """
    Get questions that should be added to library signage.

    Staff use this to identify which FAQ topics are asked most
    frequently and have the lowest satisfaction rates.
    """
    # Verify staff access
    if not is_staff_or_admin(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

    service = FAQChatbotService()
    suggestions = await service.suggest_signage_updates(db)

    return [
        FAQAnalyticsResponse(
            question_text=s.question_text,
            ask_count=s.ask_count,
            satisfaction_rate=s.satisfaction_rate,
            category=s.category,
            is_trending=s.is_trending,
            trend_score=s.trend_score
        )
        for s in suggestions
    ]


@router.get("/patron-context/{patron_id}", response_model=Optional[PatronContextResponse])
async def get_patron_context(
    patron_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
) -> Optional[PatronContextResponse]:
    """
    Get chatbot context for a patron (staff view).

    Helps staff understand if patron already used the chatbot
    and what questions they asked. Shows context like:
    - Total chatbot interactions
    - Questions resolved
    - Current unresolved question
    """
    # Verify staff access
    if not is_staff_or_admin(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

    service = FAQChatbotService()
    context = await service.get_patron_context(db, patron_id)

    if not context:
        return None

    return PatronContextResponse(
        last_question=context.last_question,
        last_interaction_at=context.last_interaction_at,
        total_interactions=context.total_interactions,
        questions_resolved_count=context.questions_resolved_count,
        questions_escalated_count=context.questions_escalated_count,
        current_unresolved_question=context.current_unresolved_question
    )


@router.get("/seasonal", response_model=List[SeasonalFAQResponse])
async def get_seasonal_faqs(
    db: AsyncSession = Depends(get_db)
) -> List[SeasonalFAQResponse]:
    """
    Get seasonal FAQs active for the current date.

    Includes temporary FAQs like:
    - Tax form questions (tax season)
    - Summer reading program questions
    - Holiday hours and closures
    """
    service = FAQChatbotService()
    seasonal_faqs = await service.get_seasonal_faqs(db)

    # Get seasonal metadata
    stmt = select(SeasonalFAQ).where(SeasonalFAQ.knowledge_entry_id.in_(
        [f.id for f in seasonal_faqs]
    ))
    result = await db.execute(stmt)
    seasonal_entries = result.scalars().all()

    seasonal_map = {s.knowledge_entry_id: s for s in seasonal_entries}

    return [
        SeasonalFAQResponse(
            id=seasonal_map[f.id].id,
            knowledge_entry_id=f.id,
            season=seasonal_map[f.id].season,
            start_date=seasonal_map[f.id].start_date,
            end_date=seasonal_map[f.id].end_date,
            seasonal_note=seasonal_map[f.id].seasonal_note,
            is_active=seasonal_map[f.id].is_active
        )
        for f in seasonal_faqs
        if f.id in seasonal_map
    ]


@router.post("/patterns", status_code=201)
async def create_faq_pattern(
    faq_id: int = Query(...),
    pattern_text: str = Query(..., min_length=1, max_length=500),
    match_type: str = Query("keyword", pattern="^(exact|keyword|semantic)$"),
    priority: int = Query(1, ge=1, le=10),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
) -> dict:
    """
    Create a new FAQ pattern for question matching.

    Admin staff can define how variations of questions should match.
    Pattern types:
    - exact: Exact text match
    - keyword: Match based on keywords
    - semantic: Semantic similarity (future)
    """
    if not is_admin(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

    # Verify FAQ exists
    stmt = select(KnowledgeEntry).where(KnowledgeEntry.id == faq_id)
    result = await db.execute(stmt)
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="FAQ not found")

    pattern = FAQPattern(
        knowledge_entry_id=faq_id,
        pattern_text=pattern_text,
        match_type=match_type,
        priority=priority
    )

    db.add(pattern)
    await db.commit()

    return {"id": pattern.id, "created_at": pattern.created_at}


@router.get("/patterns/{faq_id}", response_model=List[dict])
async def get_faq_patterns(
    faq_id: int,
    db: AsyncSession = Depends(get_db)
) -> List[dict]:
    """Get all patterns for a specific FAQ."""
    stmt = select(FAQPattern).where(
        FAQPattern.knowledge_entry_id == faq_id
    ).order_by(FAQPattern.priority.desc())

    result = await db.execute(stmt)
    patterns = result.scalars().all()

    return [
        {
            "id": p.id,
            "pattern_text": p.pattern_text,
            "match_type": p.match_type,
            "priority": p.priority,
            "match_count": p.match_count,
            "is_active": p.is_active
        }
        for p in patterns
    ]


@router.get("/analytics/top-questions", response_model=List[FAQAnalyticsResponse])
async def get_top_questions(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
) -> List[FAQAnalyticsResponse]:
    """
    Get top asked questions with analytics.

    Shows which questions are asked most frequently and their
    satisfaction rates. Used for identifying improvement areas.
    """
    if not is_staff_or_admin(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

    stmt = select(FAQAnalytics).where(
        FAQAnalytics.ask_count > 0
    ).order_by(FAQAnalytics.ask_count.desc()).limit(limit)

    result = await db.execute(stmt)
    analytics = result.scalars().all()

    return [
        FAQAnalyticsResponse(
            question_text=a.question_text,
            ask_count=a.ask_count,
            satisfaction_rate=a.satisfaction_rate,
            category=a.category,
            is_trending=a.is_trending,
            trend_score=a.trend_score
        )
        for a in analytics
    ]


# ============================================================================
# Librarian Handoff
# ============================================================================


class LibrarianHandoffRequest(BaseModel):
    """Request to escalate chatbot conversation to a librarian."""
    message: str = Field(..., min_length=1, max_length=1000)
    contact_method: str = Field("email", pattern="^(email|phone|in_person)$")
    patron_name: Optional[str] = Field(None, max_length=100)
    conversation_context: List[dict] = Field(default_factory=list)


class LibrarianHandoffResponse(BaseModel):
    success: bool
    message: str
    estimated_wait: str


@router.post("/handoff", response_model=LibrarianHandoffResponse)
async def request_librarian_handoff(  # noqa: role-check -- public librarian handoff request, optional auth
    request: LibrarianHandoffRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """
    Escalate a chatbot conversation to a librarian.
    Creates a staff notification for follow-up.
    """
    import logging
    logger = logging.getLogger(__name__)

    patron_info = {}
    if current_user:
        patron_info = {
            "patron_id": current_user.id,
            "name": f"{current_user.first_name} {current_user.last_name}",
            "email": current_user.email,
        }
    elif request.patron_name:
        patron_info = {"name": request.patron_name}

    logger.info(
        "Librarian handoff requested",
        extra={
            "patron": patron_info,
            "contact_method": request.contact_method,
            "message_preview": request.message[:100],
            "context_length": len(request.conversation_context),
        },
    )

    # Store as a conversation with escalation flag
    conversation = FAQChatbotConversation(
        session_id=str(uuid4()),
        question=f"[HANDOFF] {request.message}",
        matched_faq_id=None,
        confidence_score=0,
        was_helpful=False,
        device_type="web",
        patron_id=current_user.id if current_user else None,
    )
    db.add(conversation)
    await db.flush()

    return LibrarianHandoffResponse(
        success=True,
        message="Your request has been sent to our librarians. Someone will follow up with you soon.",
        estimated_wait="Within 1 business day",
    )
