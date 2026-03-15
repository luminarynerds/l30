"""Catalog bulk update endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem, ItemStatus
from ....models.user import User
from ....schemas.catalog import BulkUpdateRequest, BulkUpdateResponse
from ..auth import get_current_user
from .common import require_staff_role

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/bulk-update", response_model=BulkUpdateResponse)
@limiter.limit("10/minute")
async def bulk_update_catalog_items(
    request: Request,
    bulk_request: BulkUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Bulk update multiple catalog items.

    Supports updating: status, location, subjects.
    Maximum 100 items per request.

    Staff-only endpoint.
    """
    allowed_fields = {"status", "location", "subjects"}

    # Validate update fields
    invalid_fields = set(bulk_request.updates.keys()) - allowed_fields
    if invalid_fields:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid fields for bulk update: {', '.join(invalid_fields)}. Allowed: {', '.join(allowed_fields)}"
        )

    if not bulk_request.updates:
        raise HTTPException(status_code=400, detail="No updates provided")

    # Validate status if provided
    if "status" in bulk_request.updates:
        try:
            ItemStatus(bulk_request.updates["status"])
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status: {bulk_request.updates['status']}"
            )

    success_count = 0
    failure_count = 0
    errors = []

    # Batch-load all items in a single query to avoid N+1
    result = await db.execute(
        select(CatalogItem).where(CatalogItem.id.in_(bulk_request.item_ids))
    )
    items_by_id = {item.id: item for item in result.scalars().all()}

    for item_id in bulk_request.item_ids:
        try:
            item = items_by_id.get(item_id)

            if not item:
                failure_count += 1
                errors.append({"id": item_id, "error": "Item not found"})
                continue

            # Apply updates
            for field, value in bulk_request.updates.items():
                if field == "status":
                    item.status = ItemStatus(value)
                else:
                    setattr(item, field, value)

            success_count += 1

        except Exception as e:
            failure_count += 1
            errors.append({"id": item_id, "error": str(e)})
            logger.error(f"Error updating item {item_id}: {e}")

    if success_count > 0:
        await db.commit()
        await invalidate_catalog_cache()

    return BulkUpdateResponse(
        success_count=success_count,
        failure_count=failure_count,
        errors=errors,
    )


