"""Catalog image upload, listing, reorder, and deletion endpoints."""

import logging
from io import BytesIO

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.file_validation import validate_file_size, validate_file_type
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogImage, CatalogItem
from ....models.user import User
from ....schemas.catalog import (
    CatalogImageListResponse, CatalogImageReorderRequest,
    CatalogImageResponse, CatalogImageUploadResponse,
)
from ....services.storage_service import get_storage
from ..auth import get_current_user
from .common import require_staff_role

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/{item_id}/images", response_model=CatalogImageListResponse)
@limiter.limit("60/minute")
async def list_catalog_images(
    request: Request,
    item_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List all images for a catalog item, ordered by display_order."""
    await get_or_404(db, CatalogItem, item_id, "Item not found")

    result = await db.execute(
        select(CatalogImage)
        .where(CatalogImage.catalog_item_id == item_id)
        .order_by(CatalogImage.display_order, CatalogImage.id)
    )
    images = result.scalars().all()

    return {
        "images": [CatalogImageResponse.model_validate(img) for img in images],
        "total": len(images),
    }


@router.post(
    "/{item_id}/images",
    response_model=CatalogImageUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("30/minute")
async def upload_catalog_image(
    request: Request,
    item_id: int,
    file: UploadFile = File(...),
    is_primary: bool = Query(False, description="Set as primary image"),
    caption: str | None = Query(None, max_length=255, description="Image caption"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Upload an image for a catalog item.

    Accepts PNG, JPEG, GIF, and WebP images up to 10MB.
    Staff-only endpoint.
    """
    await get_or_404(db, CatalogItem, item_id, "Item not found")

    content = await file.read()

    # Magic-byte validation
    content_start = content[:16]
    detected_mime = validate_file_type(content_start, file.filename or "image.jpg")
    if detected_mime is None or not detected_mime.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image. Accepted types: PNG, JPEG, GIF, WebP",
        )

    # File size validation
    if not validate_file_size(len(content), "image"):
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large (max 10MB)",
        )

    from datetime import datetime, timezone

    logger.info(
        "Catalog image upload: user_id=%s filename=%s size=%s mime=%s item_id=%s timestamp=%s",
        current_user.id,
        file.filename,
        len(content),
        detected_mime,
        item_id,
        datetime.now(timezone.utc).isoformat(),
    )

    # Upload to storage
    storage = get_storage()
    storage_key = storage.generate_unique_key(
        prefix=f"catalog-images/{item_id}",
        filename=file.filename or "image.jpg",
    )
    storage_path, _file_hash, file_size = await storage.upload_file(
        file_data=BytesIO(content),
        key=storage_key,
        content_type=detected_mime,
    )

    # If marking as primary, unmark any existing primary image
    if is_primary:
        result = await db.execute(
            select(CatalogImage).where(
                CatalogImage.catalog_item_id == item_id,
                CatalogImage.is_primary == True,
            )
        )
        existing_primary = result.scalar_one_or_none()
        if existing_primary:
            existing_primary.is_primary = False

    # Get next display order
    max_order_result = await db.execute(
        select(func.coalesce(func.max(CatalogImage.display_order), -1)).where(
            CatalogImage.catalog_item_id == item_id
        )
    )
    next_order = (max_order_result.scalar() or 0) + 1

    image = CatalogImage(
        catalog_item_id=item_id,
        image_url=storage_path,
        image_key=storage_key,
        is_primary=is_primary,
        caption=caption,
        display_order=next_order,
        file_size=file_size,
        content_type=detected_mime,
        uploaded_by_id=current_user.id,
    )
    db.add(image)
    await db.commit()
    await db.refresh(image)
    await invalidate_catalog_cache()

    return {
        "success": True,
        "message": "Image uploaded successfully",
        "image": CatalogImageResponse.model_validate(image),
    }


@router.patch("/{item_id}/images/{image_id}", response_model=CatalogImageResponse)
@limiter.limit("30/minute")
async def update_catalog_image(
    request: Request,
    item_id: int,
    image_id: int,
    is_primary: bool | None = Query(None, description="Set as primary image"),
    caption: str | None = Query(None, max_length=255, description="Image caption"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update image metadata (primary status, caption). Staff-only."""
    result = await db.execute(
        select(CatalogImage).where(
            CatalogImage.id == image_id,
            CatalogImage.catalog_item_id == item_id,
        )
    )
    image = result.scalar_one_or_none()
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")

    if is_primary is not None and is_primary:
        # Unmark existing primary
        existing_result = await db.execute(
            select(CatalogImage).where(
                CatalogImage.catalog_item_id == item_id,
                CatalogImage.is_primary == True,
                CatalogImage.id != image_id,
            )
        )
        existing_primary = existing_result.scalar_one_or_none()
        if existing_primary:
            existing_primary.is_primary = False
        image.is_primary = True
    elif is_primary is not None:
        image.is_primary = False

    if caption is not None:
        image.caption = caption

    await db.commit()
    await db.refresh(image)
    await invalidate_catalog_cache()

    return image


@router.put("/{item_id}/images/reorder")
@limiter.limit("30/minute")
async def reorder_catalog_images(
    request: Request,
    item_id: int,
    reorder_request: CatalogImageReorderRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Reorder images for a catalog item. Staff-only."""
    await get_or_404(db, CatalogItem, item_id, "Item not found")

    result = await db.execute(
        select(CatalogImage).where(CatalogImage.catalog_item_id == item_id)
    )
    images_by_id = {img.id: img for img in result.scalars().all()}

    for order, image_id in enumerate(reorder_request.image_ids):
        if image_id in images_by_id:
            images_by_id[image_id].display_order = order

    await db.commit()
    await invalidate_catalog_cache()

    return {"success": True, "message": "Images reordered successfully"}


@router.delete("/{item_id}/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("30/minute")
async def delete_catalog_image(
    request: Request,
    item_id: int,
    image_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Delete an image from a catalog item. Staff-only."""
    result = await db.execute(
        select(CatalogImage).where(
            CatalogImage.id == image_id,
            CatalogImage.catalog_item_id == item_id,
        )
    )
    image = result.scalar_one_or_none()
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")

    # Delete from storage
    storage = get_storage()
    try:
        await storage.delete_file(image.image_key)
    except Exception as e:
        logger.warning(f"Failed to delete image file {image.image_key}: {e}")

    await db.delete(image)
    await db.commit()
    await invalidate_catalog_cache()




