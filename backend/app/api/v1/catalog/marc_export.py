"""MARC record export endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.user import User
from ....services.catalog_marc_service import catalog_marc_service
from ..auth import get_current_user
from .common import require_staff_role

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/export/marc", response_class=Response)
@limiter.limit("10/minute")
async def export_catalog_marc_batch(
    request: Request,
    format: str = Query("binary", description="Export format: binary or marcxml"),
    item_type: ItemType | None = Query(None, description="Filter by item type"),
    status: ItemStatus | None = Query(None, description="Filter by status"),
    location: str | None = Query(None, description="Filter by location"),
    limit: int = Query(100, ge=1, le=1000, description="Max items to export"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Export catalog items as batch MARC21 records."""
    query = select(CatalogItem).order_by(CatalogItem.id)
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
    if status:
        query = query.where(CatalogItem.status == status)
    if location:
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
    query = query.limit(limit)
    result = await db.execute(query)
    items = result.scalars().all()
    if not items:
        raise HTTPException(status_code=404, detail="No items found matching criteria")
    try:
        if format == "binary":
            records = [catalog_marc_service.create_marc_record(item) for item in items]
            marc_data = catalog_marc_service.export_marc21_batch(records)
            return Response(
                content=marc_data,
                media_type="application/marc",
                headers={"Content-Disposition": f"attachment; filename=LSC-catalog-export-{len(items)}-records.mrc"},
            )
        elif format == "marcxml":
            records = [catalog_marc_service.create_marc_record(item) for item in items]
            marc_xml = catalog_marc_service.export_marcxml_batch(records)
            return Response(
                content=marc_xml,
                media_type="application/xml",
                headers={"Content-Disposition": f"attachment; filename=LSC-catalog-export-{len(items)}-records.xml"},
            )
        else:
            raise HTTPException(status_code=400, detail="Invalid format. Use 'binary' or 'marcxml'")
    except Exception:
        logger.exception("Failed to export batch MARC")
        raise InternalServerError(code=ErrorCode.EXTERNAL_SERVICE_ERROR)



@router.get("/{item_id}/marc", response_class=Response)
@limiter.limit("30/minute")
async def export_item_marc(
    request: Request,
    item_id: int,
    format: str = Query("binary", description="Export format: binary, marcxml, or dc"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Export a single catalog item as MARC21 record.

    Staff-only endpoint for exporting catalog records for ILS integration.

    Formats:
    - binary: MARC21 binary format (.mrc)
    - marcxml: MARCXML format
    - dc: Dublin Core XML format
    """
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    try:
        if format == "binary":
            record = catalog_marc_service.create_marc_record(item)
            marc_data = catalog_marc_service.export_marc21(record)
            return Response(
                content=marc_data,
                media_type="application/marc",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}.mrc"
                },
            )
        elif format == "marcxml":
            record = catalog_marc_service.create_marc_record(item)
            marc_xml = catalog_marc_service.export_marcxml(record)
            return Response(
                content=marc_xml,
                media_type="application/xml",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}.xml"
                },
            )
        elif format == "dc":
            dc_xml = catalog_marc_service.export_dublin_core(item)
            return Response(
                content=dc_xml,
                media_type="application/xml",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}-dc.xml"
                },
            )
        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid format. Use 'binary', 'marcxml', or 'dc'",
            )
    except Exception:
        logger.exception(f"Failed to export MARC for item {item_id}")
        raise InternalServerError(code=ErrorCode.EXTERNAL_SERVICE_ERROR)


