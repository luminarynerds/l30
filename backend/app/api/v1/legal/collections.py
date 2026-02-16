"""
API endpoints for legal content collections.

This module handles scenario-based legal collections which are curated
bundles of forms, guides, clinics, and providers for specific legal
situations.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import ResourceNotFoundError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....schemas.legal import (
    LegalCollectionCreate, LegalCollectionUpdate, LegalCollectionResponse,
    LegalCollectionListResponse,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional

router = APIRouter(tags=["legal-documents"])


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

    # Increment view count (async, non-blocking)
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

    # Increment view count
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
    # Validate that referenced resources exist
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
        # Librarian recommendations - Priority 1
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
