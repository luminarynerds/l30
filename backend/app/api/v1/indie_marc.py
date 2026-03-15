"""
Indie Author MARC Cataloging API Endpoints

Provides endpoints for:
- MARC data viewing and editing
- MARC record export (MARC21, MARCXML, Dublin Core)
- Batch export
- Pending cataloging queue
"""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.user import User, UserRole
from ...models.indie_author import IndieEbook, EbookSubmissionStatus
from ...schemas.indie_author import (
    MARCEnhancementRequest, MARCDataResponse, MARCExportRequest,
    BatchMARCFieldUpdateRequest, BatchMARCFieldUpdateResponse
)
from ...services.marc_service import marc_service
from .auth import get_current_user
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-marc"])


# ============================================================================
# Helper Functions
# ============================================================================

async def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


# ============================================================================
# MARC Cataloging Endpoints
# ============================================================================

@router.get("/staff/ebooks/{ebook_id}/marc", response_model=MARCDataResponse)
async def get_ebook_marc_data(
    ebook_id: int,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get MARC cataloging data for an ebook.
    Staff can view and prepare MARC data for export.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author), selectinload(IndieEbook.cataloged_by))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    return MARCDataResponse(
        ebook_id=ebook.id,
        title=ebook.title,
        author_pen_name=ebook.author.pen_name,
        control_number=f"LSC-INDIE-{ebook.id:08d}",
        leader=marc_service.generate_leader(ebook),
        field_008=marc_service.generate_008(ebook),
        lcsh_subjects=ebook.lcsh_subjects or [],
        lc_call_number=ebook.lc_call_number,
        dewey_number=ebook.dewey_number,
        marc_notes=ebook.marc_notes or [],
        cataloged_by=ebook.cataloged_by.name if ebook.cataloged_by else None,
        cataloged_at=ebook.cataloged_at,
        marc_exported=ebook.marc_exported,
        marc_exported_at=ebook.marc_exported_at,
    )


@router.patch("/staff/ebooks/{ebook_id}/marc", response_model=MARCDataResponse)
async def update_ebook_marc_data(
    ebook_id: int,
    marc_data: MARCEnhancementRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Update MARC cataloging data for an ebook.
    Staff can add LCSH subjects, call numbers, and notes before export.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Only allow cataloging of approved ebooks
    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(
            status_code=400,
            detail="Only approved ebooks can be cataloged"
        )

    # Update fields
    if marc_data.lcsh_subjects is not None:
        ebook.lcsh_subjects = marc_data.lcsh_subjects
    if marc_data.lc_call_number is not None:
        ebook.lc_call_number = marc_data.lc_call_number
    if marc_data.dewey_number is not None:
        ebook.dewey_number = marc_data.dewey_number
    if marc_data.marc_notes is not None:
        ebook.marc_notes = [n.model_dump() for n in marc_data.marc_notes]

    ebook.cataloged_by_id = staff.id
    ebook.cataloged_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(ebook)

    logger.info(f"MARC data updated for ebook {ebook_id} by staff {staff.id}")

    return MARCDataResponse(
        ebook_id=ebook.id,
        title=ebook.title,
        author_pen_name=ebook.author.pen_name,
        control_number=f"LSC-INDIE-{ebook.id:08d}",
        leader=marc_service.generate_leader(ebook),
        field_008=marc_service.generate_008(ebook),
        lcsh_subjects=ebook.lcsh_subjects or [],
        lc_call_number=ebook.lc_call_number,
        dewey_number=ebook.dewey_number,
        marc_notes=ebook.marc_notes or [],
        cataloged_by=staff.name,
        cataloged_at=ebook.cataloged_at,
        marc_exported=ebook.marc_exported,
        marc_exported_at=ebook.marc_exported_at,
    )


@router.get("/staff/ebooks/{ebook_id}/marc/export")
@limiter.limit("20/hour")
async def export_single_marc_record(
    request: Request,
    ebook_id: int,
    format: str = Query("marc21", pattern=r"^(marc21|marcxml|dublin_core)$"),
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Export a single ebook's MARC record.

    Formats:
    - marc21: Binary MARC21 format (.mrc)
    - marcxml: MARC XML format (.xml)
    - dublin_core: Dublin Core XML format (.xml)

    Rate Limit: 20 requests per hour (MARC file generation is CPU-intensive)
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        raise HTTPException(
            status_code=400,
            detail="Only approved ebooks can be exported"
        )

    if format == "dublin_core":
        content = marc_service.export_dublin_core(ebook, ebook.author)
        content_type = "application/xml"
        filename = f"lsc-indie-{ebook.id}-dc.xml"
    else:
        record = marc_service.create_marc_record(ebook, ebook.author)
        if format == "marcxml":
            content = marc_service.export_marcxml(record)
            content_type = "application/xml"
            filename = f"lsc-indie-{ebook.id}.xml"
        else:  # marc21
            content = marc_service.export_marc21(record)
            content_type = "application/marc"
            filename = f"lsc-indie-{ebook.id}.mrc"

    # Mark as exported
    ebook.marc_exported = True
    ebook.marc_exported_at = datetime.now(timezone.utc)
    await db.commit()

    logger.info(f"MARC export: ebook={ebook_id}, format={format}, by staff={staff.id}")

    if isinstance(content, str):
        content = content.encode("utf-8")

    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/staff/marc/export-batch")
@limiter.limit("10/hour")
@router.post("/staff/marc/export-batch")
@limiter.limit("10/hour")
async def export_batch_marc_records(
    request: Request,
    export_request: MARCExportRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Export multiple ebook MARC records in a single file.

    Useful for bulk import into ILS systems.

    Rate Limit: 10 requests per hour (batch MARC file generation is CPU and memory-intensive)
    """
    # Fetch all requested ebooks
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id.in_(export_request.ebook_ids),
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebooks = result.scalars().all()

    if not ebooks:
        raise HTTPException(
            status_code=404,
            detail="No approved ebooks found for the given IDs"
        )

    format = export_request.format
    now = datetime.now(timezone.utc)

    if format == "dublin_core":
        # Dublin Core doesn't really support batch in a single file
        # Return as a collection
        contents = []
        for ebook in ebooks:
            contents.append(marc_service.export_dublin_core(ebook, ebook.author))
        content = "\n\n".join(contents)
        content_type = "application/xml"
        filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}-dc.xml"
    else:
        records = [marc_service.create_marc_record(ebook, ebook.author) for ebook in ebooks]
        if format == "marcxml":
            content = marc_service.export_marcxml_batch(records)
            content_type = "application/xml"
            filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}.xml"
        else:  # marc21
            content = marc_service.export_marc21_batch(records)
            content_type = "application/marc"
            filename = f"lsc-indie-batch-{now.strftime('%Y%m%d%H%M%S')}.mrc"

    # Mark all as exported
    for ebook in ebooks:
        ebook.marc_exported = True
        ebook.marc_exported_at = now
    await db.commit()

    logger.info(f"Batch MARC export: count={len(ebooks)}, format={format}, by staff={staff.id}")

    if isinstance(content, str):
        content = content.encode("utf-8")

    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/staff/marc/pending-cataloging")
async def get_pending_cataloging(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get approved ebooks that haven't been cataloged or exported yet.

    Helps staff find ebooks that need MARC enhancement before ILS import.
    """
    # Base query for approved ebooks not yet exported
    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.marc_exported == False
        )
        .order_by(IndieEbook.approved_at.desc())
    )

    # Count total
    count_query = select(func.count()).select_from(
        query.subquery()
    )
    total = (await db.execute(count_query)).scalar() or 0

    # Get page
    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    ebooks = result.scalars().all()

    items = []
    for ebook in ebooks:
        items.append({
            "ebook_id": ebook.id,
            "title": ebook.title,
            "author_pen_name": ebook.author.pen_name,
            "genre": ebook.genre,
            "approved_at": ebook.approved_at.isoformat() if ebook.approved_at else None,
            "has_lcsh": bool(ebook.lcsh_subjects),
            "has_call_number": bool(ebook.lc_call_number or ebook.dewey_number),
            "cataloged_at": ebook.cataloged_at.isoformat() if ebook.cataloged_at else None,
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page
    }


# ============================================================================
# Batch Field Operations
# ============================================================================

@router.post("/staff/marc/batch-field-update")
@limiter.limit("20/hour")
async def batch_update_marc_fields(
    request: Request,
    update_request: MARCEnhancementRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Batch update MARC fields across multiple ebook records.

    Supports:
    - Adding LCSH subjects (650)
    - Replacing call numbers (050, 082)
    - Adding custom notes (5xx fields)

    Protected fields (9XX) and local modifications are skipped by default.

    Rate Limit: 20 requests per hour
    """
    from ...services.field_protection_service import batch_field_update_service
    from ...schemas.indie_author import BatchMARCFieldUpdateRequest, BatchMARCFieldUpdateResponse

    # For now, this endpoint works with the existing MARCEnhancementRequest
    # In production, you would use BatchMARCFieldUpdateRequest for more control
    logger.warning("Using batch endpoint - implement full BatchMARCFieldUpdateRequest in production")

    return {
        "success": False,
        "message": "Batch field update endpoint requires migration to BatchMARCFieldUpdateRequest"
    }


@router.post("/staff/marc/batch-update")
@limiter.limit("10/hour")
async def batch_update_records_with_field(
    request: Request,
    batch_request: "BatchMARCFieldUpdateRequest",
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Advanced batch MARC field update endpoint.

    Operations:
    - add: Add field/value to all records
    - replace: Replace field value in all records
    - delete: Remove field from all records

    Protected fields are automatically skipped by default.

    Rate Limit: 10 requests per hour

    Example:
    {
        "ebook_ids": [1, 2, 3, 4, 5],
        "operation": "add",
        "field_tag": "650",
        "value": "Science Fiction",
        "skip_protected": true
    }
    """
    from ...services.field_protection_service import batch_field_update_service
    from ...schemas.indie_author import BatchMARCFieldUpdateRequest

    try:
        result = await batch_field_update_service.batch_update_fields(
            db=db,
            ebook_ids=batch_request.ebook_ids,
            operation=batch_request.operation,
            field_tag=batch_request.field_tag,
            value=batch_request.value,
            subfield=batch_request.subfield,
            condition=batch_request.condition,
            skip_protected=batch_request.skip_protected,
            user_id=staff.id
        )

        logger.info(
            f"Batch {batch_request.operation} completed: {result['success_count']} updated, "
            f"{result['failure_count']} failed, {result['skipped_count']} skipped"
        )

        return result

    except Exception as e:
        logger.error(f"Batch update error: {e}", exc_info=True)
        raise HTTPException(
            status_code=400,
            detail="Batch update failed"
        )
