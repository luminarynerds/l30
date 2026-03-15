import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogItem
from ....models.inventory import *
from ....models.lifecycle import LifecycleEventType
from ....models.user import User, UserRole
from ....schemas.inventory import *
from ..auth import get_current_user
from ..dependencies import require_staff
from ..lifecycle import create_lifecycle_event

router = APIRouter()

# ============ Inventory Audits ============


@router.get("/audits", response_model=AuditListResponse)
async def list_audits(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List inventory audits"""
    await require_staff(current_user)

    query = select(InventoryAudit).options(selectinload(InventoryAudit.created_by))
    count_query = select(func.count(InventoryAudit.id))

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        query.offset(offset).limit(per_page).order_by(InventoryAudit.started_at.desc())
    )

    result = await db.execute(query)
    audits = result.scalars().all()

    items = []
    for audit in audits:
        item_dict = AuditResponse.model_validate(audit).model_dump()
        item_dict["created_by_name"] = (
            audit.created_by.full_name if audit.created_by else None
        )
        items.append(item_dict)

    return AuditListResponse(items=items, total=total, page=page, per_page=per_page)


@router.post("/audits", response_model=AuditResponse, status_code=status.HTTP_201_CREATED)
async def create_audit(
    audit_in: AuditCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new inventory audit"""
    await require_staff(current_user)

    # Count expected items
    count_query = select(func.count(ItemCopy.id)).where(
        ItemCopy.condition != ItemCondition.WITHDRAWN
    )
    if audit_in.location_filter:
        count_query = count_query.where(
            ItemCopy.location.ilike(f"%{audit_in.location_filter}%")
        )

    count_result = await db.execute(count_query)
    expected = count_result.scalar() or 0

    audit = InventoryAudit(
        **audit_in.model_dump(),
        items_expected=expected,
        created_by_id=current_user.id,
    )
    db.add(audit)
    await db.commit()
    await db.refresh(audit)
    return audit


@router.get("/audits/{audit_id}", response_model=AuditResponse)
async def get_audit(
    audit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get audit details"""
    await require_staff(current_user)

    result = await db.execute(
        select(InventoryAudit)
        .where(InventoryAudit.id == audit_id)
        .options(selectinload(InventoryAudit.created_by))
    )
    audit = result.scalar_one_or_none()
    if not audit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit not found")

    response = AuditResponse.model_validate(audit)
    response.created_by_name = audit.created_by.full_name if audit.created_by else None
    return response


@router.get("/audits/{audit_id}/scan", response_model=dict)
async def get_scan_status(
    audit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the current scan status for an audit."""
    await require_staff(current_user)

    result = await db.execute(
        select(InventoryAudit)
        .where(InventoryAudit.id == audit_id)
    )
    audit = result.scalar_one_or_none()
    if not audit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit not found")

    return {
        "audit_id": audit.id,
        "items_expected": audit.items_expected,
        "items_found": audit.items_found,
        "items_missing": audit.items_expected - audit.items_found,
        "is_completed": audit.completed_at is not None,
        "completed_at": audit.completed_at,
    }


@router.post("/audits/{audit_id}/scan", response_model=AuditScanResponse, status_code=status.HTTP_201_CREATED)
async def scan_item(
    audit_id: int,
    scan_in: AuditScanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Scan an item during an audit"""
    await require_staff(current_user)

    # Verify audit exists and is active - lock to prevent concurrent stat updates
    audit_result = await db.execute(
        select(InventoryAudit)
        .where(InventoryAudit.id == audit_id)
        .with_for_update()
    )
    audit = audit_result.scalar_one_or_none()
    if not audit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit not found")
    if audit.completed_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Audit is already completed")

    # Find item by barcode
    copy_result = await db.execute(
        select(ItemCopy)
        .where(ItemCopy.barcode == scan_in.barcode)
        .options(selectinload(ItemCopy.catalog_item))
    )
    copy = copy_result.scalar_one_or_none()
    if not copy:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found with this barcode")

    # Check if already scanned - use FOR UPDATE to prevent duplicate scans
    # from concurrent requests scanning the same item
    existing = await db.execute(
        select(AuditScan)
        .where(AuditScan.audit_id == audit_id, AuditScan.item_copy_id == copy.id)
        .with_for_update()
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Item already scanned in this audit"
        )

    # Check if misplaced
    is_misplaced = False
    if scan_in.found_at_location and copy.location:
        is_misplaced = scan_in.found_at_location.lower() != copy.location.lower()

    scan = AuditScan(
        audit_id=audit_id,
        item_copy_id=copy.id,
        found_at_location=scan_in.found_at_location,
        is_misplaced=is_misplaced,
        scanned_by_id=current_user.id,
    )
    db.add(scan)

    # Update audit stats
    audit.items_found += 1
    if is_misplaced:
        audit.items_misplaced += 1

    # Create lifecycle event
    event_description = "Scanned during inventory audit"
    if is_misplaced:
        event_description += (
            f" - found at {scan_in.found_at_location} (expected: {copy.location})"
        )

    await create_lifecycle_event(
        db=db,
        item_copy_id=copy.id,
        event_type=LifecycleEventType.INVENTORIED,
        description=event_description,
        metadata={
            "audit_id": audit_id,
            "found_at": scan_in.found_at_location,
            "expected_at": copy.location,
            "is_misplaced": is_misplaced,
        },
        performed_by_id=current_user.id,
        related_audit_id=audit_id,
    )

    await db.commit()
    await db.refresh(scan)

    response = AuditScanResponse.model_validate(scan)
    response.barcode = copy.barcode
    response.catalog_title = copy.catalog_item.title if copy.catalog_item else None
    return response


@router.get("/audits/{audit_id}/complete", response_model=dict)
async def get_completion_status(
    audit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if an audit can be completed."""
    await require_staff(current_user)

    result = await db.execute(
        select(InventoryAudit)
        .where(InventoryAudit.id == audit_id)
    )
    audit = result.scalar_one_or_none()
    if not audit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit not found")

    return {
        "audit_id": audit.id,
        "is_completed": audit.completed_at is not None,
        "completed_at": audit.completed_at,
        "items_expected": audit.items_expected,
        "items_found": audit.items_found,
        "can_complete": audit.completed_at is None,
    }


@router.post("/audits/{audit_id}/complete", response_model=AuditResponse)
async def complete_audit(
    audit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Complete an inventory audit"""
    await require_staff(current_user)

    result = await db.execute(
        select(InventoryAudit)
        .where(InventoryAudit.id == audit_id)
        .options(selectinload(InventoryAudit.created_by))
    )
    audit = result.scalar_one_or_none()
    if not audit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit not found")
    if audit.completed_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Audit already completed")

    audit.completed_at = datetime.now(timezone.utc)
    audit.items_missing = audit.items_expected - audit.items_found

    await db.commit()
    await db.refresh(audit)

    response = AuditResponse.model_validate(audit)
    response.created_by_name = audit.created_by.full_name if audit.created_by else None
    return response


