"""
API endpoints for legal document resources and collections.

This module handles legal topics, glossary terms, collections,
feedback, and staff guidelines.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import ResourceNotFoundError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....schemas.legal import (
    LegalTopicCreate, LegalTopicUpdate, LegalTopicResponse,
    LegalTopicTreeResponse, LegalTopicListResponse,
    LegalGlossaryTermCreate, LegalGlossaryTermUpdate,
    LegalGlossaryTermResponse, LegalGlossaryListResponse,
    LegalContentFeedbackCreate, LegalContentFeedbackResponse,
    LegalStaffGuidelineResponse,
    LegalCollectionCreate, LegalCollectionUpdate, LegalCollectionResponse,
    LegalCollectionListResponse,
    LegalDisclaimerResponse,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional

router = APIRouter()


# ============================================================================
# Standard Disclaimer (required on every response)
# ============================================================================

LEGAL_DISCLAIMER = {
    "disclaimer_text": (
        "IMPORTANT: This is legal INFORMATION, not legal ADVICE. "
        "Using these resources does not create an attorney-client relationship. "
        "Laws change frequently - verify current requirements with the court. "
        "Complex legal situations require consultation with a licensed attorney. "
        "The library is not responsible for outcomes based on this information. "
        "For emergency situations, call 911 or contact the appropriate crisis line."
    ),
    "emergency_contacts": [
        {"name": "Emergency Services", "phone": "911", "description": "Life-threatening emergencies"},
        {"name": "National Domestic Violence Hotline", "phone": "1-800-799-7233", "is_24_7": True},
        {"name": "National Crisis Line", "phone": "988", "is_24_7": True},
    ],
    "quick_exit_enabled": True
}


@router.get("/disclaimer", response_model=LegalDisclaimerResponse)
async def get_disclaimer():
    """Get the standard legal disclaimer for all legal resource pages."""
    return LEGAL_DISCLAIMER


# ============================================================================
# Legal Topics
# ============================================================================

@router.get("/topics", response_model=LegalTopicListResponse)
async def list_topics(
    parent_id: Optional[int] = Query(None, description="Filter by parent topic ID"),
    is_active: bool = Query(True, description="Filter by active status"),
    is_featured: Optional[bool] = Query(None, description="Filter by featured status"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal topics with optional filtering.

    By default returns root-level topics (no parent).
    Set parent_id to get children of a specific topic.
    """
    topics, total = await legal_service.list_topics(
        db, parent_id=parent_id, is_active=is_active,
        is_featured=is_featured, skip=offset, limit=limit
    )
    return {
        "topics": [_topic_to_response(t) for t in topics],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/topics/tree", response_model=list[LegalTopicTreeResponse])
async def get_topic_tree(
    is_active: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """Get the complete hierarchical topic tree."""
    topics = await legal_service.get_topic_tree(db, is_active=is_active)
    return [_topic_to_tree_response(t) for t in topics]


@router.get("/topics/{topic_id}", response_model=LegalTopicResponse)
async def get_topic(
    topic_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal topic by ID."""
    topic = await legal_service.get_topic_by_id(db, topic_id)
    if not topic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal topic not found"
        )

    await legal_service.increment_topic_views(db, topic_id)
    return _topic_to_response(topic)


@router.get("/topics/slug/{slug}", response_model=LegalTopicResponse)
async def get_topic_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal topic by slug."""
    topic = await legal_service.get_topic_by_slug(db, slug)
    if not topic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal topic not found"
        )

    await legal_service.increment_topic_views(db, topic.id)
    return _topic_to_response(topic)


@router.post("/topics", response_model=LegalTopicResponse, status_code=status.HTTP_201_CREATED)
async def create_topic(
    topic_data: LegalTopicCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal topic. Requires staff access."""
    topic = await legal_service.create_topic(
        db, topic_data.model_dump(), created_by_id=current_user.id
    )
    return _topic_to_response(topic)


@router.patch("/topics/{topic_id}", response_model=LegalTopicResponse)
async def update_topic(
    topic_id: int,
    topic_data: LegalTopicUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal topic. Requires staff access."""
    topic = await legal_service.update_topic(
        db, topic_id, topic_data.model_dump(exclude_unset=True)
    )
    return _topic_to_response(topic)


# ============================================================================
# Legal Glossary
# ============================================================================

@router.get("/glossary", response_model=LegalGlossaryListResponse)
async def list_glossary_terms(
    query: Optional[str] = Query(None, description="Search terms"),
    letter: Optional[str] = Query(None, description="Filter by first letter"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal glossary terms.

    Includes plain language definitions and pronunciation guides.
    """
    terms, total = await legal_service.list_glossary_terms(
        db, query=query, letter=letter, skip=offset, limit=limit
    )
    return {
        "terms": [_glossary_to_summary(t) for t in terms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/glossary/{slug}", response_model=LegalGlossaryTermResponse)
async def get_glossary_term(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get a glossary term definition.

    Includes simple definition, standard definition, and legal definition.
    """
    term = await legal_service.get_glossary_term(db, slug)
    if not term:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Glossary term not found"
        )
    return _glossary_to_response(term)


@router.post("/glossary", response_model=LegalGlossaryTermResponse, status_code=status.HTTP_201_CREATED)
async def create_glossary_term(
    term_data: LegalGlossaryTermCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new glossary term. Requires staff access."""
    term = await legal_service.create_glossary_term(db, term_data.model_dump())
    return _glossary_to_response(term)


# ============================================================================
# Content Feedback
# ============================================================================

@router.post("/feedback", response_model=LegalContentFeedbackResponse, status_code=status.HTTP_201_CREATED)
async def submit_feedback(
    feedback_data: LegalContentFeedbackCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Submit feedback on legal content.

    Help us improve by reporting outdated information, broken links,
    or suggesting new content.
    """
    feedback = await legal_service.submit_feedback(db, feedback_data.model_dump())
    return _feedback_to_response(feedback)


# ============================================================================
# Staff Guidelines (Staff Only)
# ============================================================================

@router.get("/staff/guidelines", response_model=list[LegalStaffGuidelineResponse])
async def list_staff_guidelines(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List staff guidelines for legal resource assistance.

    Includes what staff CAN and CANNOT do, scripts, and referral guidance.
    """
    guidelines = await legal_service.list_staff_guidelines(db, category=category)
    return [_guideline_to_response(g) for g in guidelines]


@router.get("/staff/guidelines/{slug}", response_model=LegalStaffGuidelineResponse)
async def get_staff_guideline(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific staff guideline."""
    guideline = await legal_service.get_staff_guideline(db, slug)
    if not guideline:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Staff guideline not found"
        )
    return _guideline_to_response(guideline)


# ============================================================================
# Legal Collections (Phase 1 Expansion)
# ============================================================================

@router.get("/collections", response_model=LegalCollectionListResponse)
async def list_collections(
    situation: Optional[str] = Query(None, description="Filter by situation"),
    is_featured: Optional[bool] = Query(None, description="Filter by featured status"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List scenario-based legal collections.

    Collections are curated bundles of forms, guides, clinics, and providers
    for specific legal situations (e.g., "I'm Facing Eviction").
    """
    collections, total = await legal_service.list_collections(
        db,
        situation=situation,
        is_published=True,
        is_featured=is_featured,
        skip=offset,
        limit=limit
    )
    return {
        "collections": [_collection_to_response(c) for c in collections],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/collections/{collection_id}", response_model=LegalCollectionResponse)
async def get_collection(
    collection_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal collection by ID."""
    collection = await legal_service.get_collection_by_id(db, collection_id)
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )

    await legal_service.increment_collection_views(db, collection_id)
    return _collection_to_response(collection)


@router.get("/collections/slug/{slug}", response_model=LegalCollectionResponse)
async def get_collection_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal collection by slug."""
    collection = await legal_service.get_collection_by_slug(db, slug)
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )

    if collection:
        await legal_service.increment_collection_views(db, collection.id)

    return _collection_to_response(collection)


@router.post("/collections", response_model=LegalCollectionResponse, status_code=status.HTTP_201_CREATED)
async def create_collection(
    collection_data: LegalCollectionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal collection. Requires staff access."""
    collection = await legal_service.create_collection(
        db,
        collection_data.model_dump(),
        created_by_id=current_user.id
    )
    return _collection_to_response(collection)


@router.patch("/collections/{collection_id}", response_model=LegalCollectionResponse)
async def update_collection(
    collection_id: int,
    collection_data: LegalCollectionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal collection. Requires staff access."""
    collection = await legal_service.update_collection(
        db,
        collection_id,
        collection_data.model_dump(exclude_unset=True)
    )
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )
    return _collection_to_response(collection)


@router.post("/collections/{collection_id}/helpful")
async def record_collection_helpful(
    collection_id: int,
    helpful_data: dict,
    db: AsyncSession = Depends(get_db)
):
    """Record helpful/not helpful feedback for a collection."""
    await legal_service.record_collection_helpful(
        db,
        collection_id,
        was_helpful=helpful_data.get("was_helpful", False)
    )
    await db.commit()
    return {"status": "recorded"}


# ============================================================================
# Helper Functions
# ============================================================================

def _topic_to_response(topic) -> dict:
    """Convert topic model to response dict."""
    return {
        "id": topic.id,
        "name": topic.name,
        "slug": topic.slug,
        "description": topic.description,
        "parent_id": topic.parent_id,
        "display_order": topic.display_order,
        "icon": topic.icon,
        "color": topic.color,
        "is_active": topic.is_active,
        "is_featured": topic.is_featured,
        "keywords": topic.keywords or [],
        "meta_description": topic.meta_description,
        "related_resources": topic.related_resources or [],
        "view_count": topic.view_count,
        "created_at": topic.created_at,
        "updated_at": topic.updated_at,
        "created_by_id": topic.created_by_id
    }


def _topic_to_tree_response(topic) -> dict:
    """Convert topic model to tree response dict."""
    response = _topic_to_response(topic)
    response["children"] = [_topic_to_tree_response(c) for c in topic.children]
    return response


def _glossary_to_summary(term) -> dict:
    """Convert glossary term to summary response dict."""
    return {
        "id": term.id,
        "term": term.term,
        "slug": term.slug,
        "definition_standard": term.definition_standard,
        "is_active": term.is_active
    }


def _glossary_to_response(term) -> dict:
    """Convert glossary term to full response dict."""
    return {
        "id": term.id,
        "term": term.term,
        "slug": term.slug,
        "definition_simple": term.definition_simple,
        "definition_standard": term.definition_standard,
        "definition_legal": term.definition_legal,
        "pronunciation": term.pronunciation,
        "pronunciation_audio_url": term.pronunciation_audio_url,
        "related_term_slugs": term.related_term_slugs or [],
        "see_also": term.see_also or [],
        "usage_example": term.usage_example,
        "context_notes": term.context_notes,
        "translations": term.translations or {},
        "translated_definitions": term.translated_definitions or {},
        "topic_ids": term.topic_ids or [],
        "is_active": term.is_active,
        "view_count": term.view_count,
        "created_at": term.created_at,
        "updated_at": term.updated_at
    }


def _feedback_to_response(feedback) -> dict:
    """Convert feedback to response dict."""
    return {
        "id": feedback.id,
        "content_type": feedback.content_type,
        "content_id": feedback.content_id,
        "feedback_type": feedback.feedback_type,
        "was_helpful": feedback.was_helpful,
        "comments": feedback.comments,
        "staff_reviewed": feedback.staff_reviewed,
        "resolved": feedback.resolved,
        "created_at": feedback.created_at
    }


def _guideline_to_response(guideline) -> dict:
    """Convert staff guideline to response dict."""
    return {
        "id": guideline.id,
        "title": guideline.title,
        "slug": guideline.slug,
        "category": guideline.category,
        "content": guideline.content,
        "can_do_examples": guideline.can_do_examples or [],
        "cannot_do_examples": guideline.cannot_do_examples or [],
        "scripts": guideline.scripts or [],
        "referral_tree": guideline.referral_tree,
        "is_active": guideline.is_active
    }


def _collection_to_response(collection) -> dict:
    """Convert legal collection to response dict."""
    return {
        "id": collection.id,
        "title": collection.title,
        "slug": collection.slug,
        "description": collection.description,
        "situation": collection.situation,
        "guide_ids": collection.guide_ids or [],
        "form_ids": collection.form_ids or [],
        "clinic_ids": collection.clinic_ids or [],
        "provider_ids": collection.provider_ids or [],
        "glossary_term_ids": collection.glossary_term_ids or [],
        "estimated_time_minutes": collection.estimated_time_minutes,
        "complexity_level": collection.complexity_level,
        "success_outcomes": collection.success_outcomes or [],
        "reading_level": collection.reading_level,
        "step_by_step_summary": collection.step_by_step_summary or [],
        "icon": collection.icon,
        "color_code": collection.color_code,
        "available_languages": collection.available_languages or [],
        "estimated_cost_min": collection.estimated_cost_min,
        "estimated_cost_max": collection.estimated_cost_max,
        "cost_description": collection.cost_description,
        "fee_waiver_available": collection.fee_waiver_available,
        "resource_details": collection.resource_details or [],
        "last_reviewed_date": collection.last_reviewed_date,
        "view_count": collection.view_count,
        "click_through_count": collection.click_through_count,
        "completion_count": collection.completion_count,
        "helpful_count": collection.helpful_count,
        "unhelpful_count": collection.unhelpful_count,
        "is_published": collection.is_published,
        "is_featured": collection.is_featured,
        "display_order": collection.display_order,
        "created_at": collection.created_at,
        "updated_at": collection.updated_at,
        "created_by_id": collection.created_by_id
    }
