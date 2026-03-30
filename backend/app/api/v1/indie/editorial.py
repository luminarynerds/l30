"""
Editorial Features API.
Staff-authored editorial content (spotlights, interviews, collections).
Public read, staff write.
"""
import logging
from datetime import datetime, timezone as tz

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.user import User
from ....models.indie_engagement import EditorialFeature, EditorialFeatureType
from ....schemas.editorial import (
    EditorialFeatureCreate,
    EditorialFeatureUpdate,
    EditorialFeatureResponse,
    EditorialFeatureTypeCreate,
    EditorialFeatureTypeUpdate,
    EditorialFeatureTypeResponse,
    ReorderRequest,
)
from ..auth import get_current_user
from ..dependencies import require_staff
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/editorial", tags=["indie-editorial"])


# ============================================================================
# Helpers
# ============================================================================

def _build_feature_response(feature: EditorialFeature) -> EditorialFeatureResponse:
    """Build response from ORM object."""
    from ....schemas.editorial import LinkedAuthorBrief, CreatedByBrief, EditorialFeatureTypeResponse

    feature_type = EditorialFeatureTypeResponse(
        id=feature.feature_type.id,
        slug=feature.feature_type.slug,
        label=feature.feature_type.label,
        icon=feature.feature_type.icon,
        description=feature.feature_type.description,
        is_active=feature.feature_type.is_active,
        sort_order=feature.feature_type.sort_order,
    )

    linked_author = None
    if feature.linked_author:
        linked_author = LinkedAuthorBrief(
            id=feature.linked_author.id,
            pen_name=feature.linked_author.pen_name,
            profile_image_url=feature.linked_author.profile_image_url,
        )

    created_by = None
    if feature.created_by:
        created_by = CreatedByBrief(
            id=feature.created_by.id,
            display_name=getattr(feature.created_by, 'full_name', None),
        )

    return EditorialFeatureResponse(
        id=feature.id,
        title=feature.title,
        subtitle=feature.subtitle,
        body=feature.body,
        feature_type=feature_type,
        cover_image_url=feature.cover_image_url,
        linked_author=linked_author,
        linked_ebook_ids=feature.linked_ebook_ids or [],
        liberlibrary_content_ids=feature.liberlibrary_content_ids or [],
        is_published=feature.is_published,
        published_at=feature.published_at,
        display_priority=feature.display_priority,
        expires_at=feature.expires_at,
        created_by=created_by,
        created_at=feature.created_at,
        updated_at=feature.updated_at,
    )


async def _load_feature(feature_id: int, db: AsyncSession) -> EditorialFeature | None:
    result = await db.execute(
        select(EditorialFeature)
        .options(
            selectinload(EditorialFeature.feature_type),
            selectinload(EditorialFeature.linked_author),
            selectinload(EditorialFeature.created_by),
        )
        .where(EditorialFeature.id == feature_id)
    )
    return result.scalar_one_or_none()


# ============================================================================
# Public endpoints
# ============================================================================

@router.get("/", response_model=list[EditorialFeatureResponse])
async def list_published_features(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    type_slug: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List published editorial features (public, paginated, filter by type)."""
    offset = (page - 1) * limit
    now = datetime.now(tz.utc)

    query = (
        select(EditorialFeature)
        .options(
            selectinload(EditorialFeature.feature_type),
            selectinload(EditorialFeature.linked_author),
            selectinload(EditorialFeature.created_by),
        )
        .where(
            EditorialFeature.is_published == True,
        )
    )

    # Exclude expired
    query = query.where(
        (EditorialFeature.expires_at.is_(None)) | (EditorialFeature.expires_at > now)
    )

    if type_slug:
        query = query.join(EditorialFeatureType).where(EditorialFeatureType.slug == type_slug)

    query = query.order_by(
        EditorialFeature.display_priority.desc(),
        EditorialFeature.published_at.desc(),
    ).offset(offset).limit(limit)

    result = await db.execute(query)
    features = result.scalars().all()

    return [_build_feature_response(f) for f in features]


# ============================================================================
# Staff endpoints
# ============================================================================

@router.post("/", response_model=EditorialFeatureResponse, status_code=status.HTTP_201_CREATED)
async def create_feature(
    body: EditorialFeatureCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new editorial feature (staff)."""
    # Verify feature type exists
    type_result = await db.execute(
        select(EditorialFeatureType.id).where(EditorialFeatureType.id == body.feature_type_id)
    )
    if not type_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=error_detail("INVALID_FEATURE_TYPE"))

    feature = EditorialFeature(
        title=body.title,
        subtitle=body.subtitle,
        body=body.body,
        feature_type_id=body.feature_type_id,
        cover_image_url=body.cover_image_url,
        linked_author_id=body.linked_author_id,
        linked_ebook_ids=body.linked_ebook_ids,
        liberlibrary_content_ids=body.liberlibrary_content_ids,
        is_published=body.is_published,
        published_at=datetime.now(tz.utc) if body.is_published else None,
        expires_at=body.expires_at,
        created_by_id=current_user.id,
    )
    db.add(feature)
    await db.commit()

    feature = await _load_feature(feature.id, db)
    return _build_feature_response(feature)


@router.put("/{feature_id}", response_model=EditorialFeatureResponse)
async def update_feature(
    feature_id: int,
    body: EditorialFeatureUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update an editorial feature (staff)."""
    feature = await _load_feature(feature_id, db)
    if not feature:
        raise HTTPException(status_code=404, detail=error_detail("FEATURE_NOT_FOUND"))

    update_data = body.model_dump(exclude_unset=True)

    # Set published_at on first publish
    if "is_published" in update_data and update_data["is_published"] and not feature.published_at:
        feature.published_at = datetime.now(tz.utc)

    for key, value in update_data.items():
        setattr(feature, key, value)

    await db.commit()

    feature = await _load_feature(feature_id, db)
    return _build_feature_response(feature)


@router.delete("/{feature_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_feature(
    feature_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete an editorial feature (staff)."""
    result = await db.execute(
        select(EditorialFeature).where(EditorialFeature.id == feature_id)
    )
    feature = result.scalar_one_or_none()
    if not feature:
        raise HTTPException(status_code=404, detail=error_detail("FEATURE_NOT_FOUND"))

    await db.delete(feature)
    await db.commit()
    return None


@router.put("/reorder")
async def reorder_features(
    body: ReorderRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Bulk update display_priority for editorial features (staff)."""
    for item in body.items:
        await db.execute(
            update(EditorialFeature)
            .where(EditorialFeature.id == item.id)
            .values(display_priority=item.display_priority)
        )
    await db.commit()
    return {"status": "reordered", "count": len(body.items)}


# ============================================================================
# Feature type management (staff)
# ============================================================================

@router.get("/types", response_model=list[EditorialFeatureTypeResponse])
async def list_feature_types(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all editorial feature types (staff)."""
    result = await db.execute(
        select(EditorialFeatureType).order_by(EditorialFeatureType.sort_order.asc())
    )
    return result.scalars().all()


@router.post("/types", response_model=EditorialFeatureTypeResponse, status_code=status.HTTP_201_CREATED)
async def create_feature_type(
    body: EditorialFeatureTypeCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new editorial feature type (staff)."""
    ft = EditorialFeatureType(**body.model_dump())
    db.add(ft)
    await db.commit()
    await db.refresh(ft)
    return ft


@router.put("/types/{type_id}", response_model=EditorialFeatureTypeResponse)
async def update_feature_type(
    type_id: int,
    body: EditorialFeatureTypeUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update an editorial feature type (staff)."""
    result = await db.execute(
        select(EditorialFeatureType).where(EditorialFeatureType.id == type_id)
    )
    ft = result.scalar_one_or_none()
    if not ft:
        raise HTTPException(status_code=404, detail=error_detail("FEATURE_TYPE_NOT_FOUND"))

    update_data = body.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(ft, key, value)

    await db.commit()
    await db.refresh(ft)
    return ft


# ============================================================================
# Dynamic path routes (MUST be last to avoid catching /types, /reorder, etc.)
# ============================================================================

@router.get("/{feature_id}", response_model=EditorialFeatureResponse)
async def get_feature_detail(
    feature_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a single editorial feature detail (public)."""
    feature = await _load_feature(feature_id, db)
    if not feature:
        raise HTTPException(status_code=404, detail=error_detail("FEATURE_NOT_FOUND"))

    # Only show published features to public
    if not feature.is_published:
        raise HTTPException(status_code=404, detail=error_detail("FEATURE_NOT_FOUND"))

    return _build_feature_response(feature)
