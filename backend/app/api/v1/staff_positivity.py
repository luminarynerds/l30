"""
Staff Positivity Hub API Endpoints

Provides endpoints for:
- Creating positivity entries
- Listing entries
- Getting positivity digest
"""
from typing import Optional
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.positivity import PositivityEntry, PositivityEntryType
from ...models.user import User
from ...schemas.positivity import (
    PositivityEntryCreate,
    PositivityEntryResponse,
    PositivityEntriesListResponse,
    PositivityDigestResponse,
)
from .dependencies import require_staff

router = APIRouter(prefix="/staff/positivity", tags=["staff-positivity"])


@router.post("", response_model=PositivityEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_positivity_entry(
    entry_in: PositivityEntryCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new positivity entry (staff only)."""
    # Validate entry type
    try:
        PositivityEntryType(entry_in.entry_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid entry type. Must be one of: {', '.join([t.value for t in PositivityEntryType])}",
        )

    entry = PositivityEntry(
        organization_id=staff_user.organization_id or 1,
        user_id=staff_user.id,
        entry_type=entry_in.entry_type,
        text=entry_in.text,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)

    return PositivityEntryResponse(
        id=entry.id,
        entry_type=entry.entry_type,
        text=entry.text,
        created_at=entry.created_at,
        updated_at=entry.updated_at,
        created_by_name=staff_user.name,
    )


@router.get("", response_model=PositivityEntriesListResponse)
async def list_positivity_entries(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    entry_type: Optional[str] = Query(None, description="Filter by entry type"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List positivity entries for the current organization."""
    org_id = staff_user.organization_id or 1
    query = select(PositivityEntry).where(PositivityEntry.organization_id == org_id)
    count_query = select(func.count(PositivityEntry.id)).where(PositivityEntry.organization_id == org_id)

    if entry_type:
        query = query.where(PositivityEntry.entry_type == entry_type)
        count_query = count_query.where(PositivityEntry.entry_type == entry_type)

    # Count total
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Fetch paginated results, ordered by most recent first
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(PositivityEntry.created_at.desc())

    result = await db.execute(query)
    entries = result.scalars().all()

    return PositivityEntriesListResponse(
        entries=[
            PositivityEntryResponse(
                id=e.id,
                entry_type=e.entry_type,
                text=e.text,
                created_at=e.created_at,
                updated_at=e.updated_at,
                created_by_name=e.user.name if e.user else None,
            )
            for e in entries
        ],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.get("/digest", response_model=PositivityDigestResponse)
async def get_positivity_digest(
    days: int = Query(30, ge=1, le=365, description="Number of days to include in digest"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get positivity digest for the current organization."""
    org_id = staff_user.organization_id or 1
    cutoff_date = datetime.utcnow() - timedelta(days=days)

    query = select(PositivityEntry).where(
        (PositivityEntry.organization_id == org_id) & (PositivityEntry.created_at >= cutoff_date)
    )

    result = await db.execute(query)
    entries = result.scalars().all()

    # Count by type
    digest = {
        "feedback": 0,
        "win": 0,
        "program": 0,
        "thank_you": 0,
        "compliment": 0,
        "story": 0,
        "appreciation": 0,
    }

    for entry in entries:
        key = entry.entry_type.replace("-", "_")
        if key in digest:
            digest[key] += 1

    digest["total"] = len(entries)

    return PositivityDigestResponse(**digest)


@router.get("/{entry_id}", response_model=PositivityEntryResponse)
async def get_positivity_entry(
    entry_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a positivity entry by ID (staff only)."""
    entry = await get_or_404(db, PositivityEntry, entry_id, "Entry not found")

    # Check organization access
    if entry.organization_id != (staff_user.organization_id or 1):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return PositivityEntryResponse(
        id=entry.id,
        entry_type=entry.entry_type,
        text=entry.text,
        created_at=entry.created_at,
        updated_at=entry.updated_at,
        created_by_name=entry.user.name if entry.user else None,
    )


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_positivity_entry(
    entry_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a positivity entry (staff only - own entries only)."""
    entry = await get_or_404(db, PositivityEntry, entry_id, "Entry not found")

    # Check organization access
    if entry.organization_id != (staff_user.organization_id or 1):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Only allow deleting own entries or admin can delete any
    if entry.user_id != staff_user.id and not staff_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own entries",
        )

    await db.delete(entry)
    await db.commit()
