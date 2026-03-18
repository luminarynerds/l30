"""
Indie Author Preorder & Catalog Shelf API

Enables indie ebooks to be added to the catalog as preorder items so that:
- A cover image and MARC record appear on the shelf before the book is available
- Patrons can place holds to express interest
- Hold counts help staff prioritize review and acquisition decisions
"""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionStatus
)
from ...models.catalog import CatalogItem, ItemType, ItemStatus
from ...models.circulation import Hold, HoldStatus
from ...schemas.indie_author import (
    PreorderCreateRequest, PreorderResponse,
    PreorderHoldRequest, PreorderHoldResponse,
    PreorderPublicResponse,
)
from .auth import get_current_user
from .circulation.helpers import validate_pickup_location

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-preorder"])


# ============================================================================
# Helper Functions
# ============================================================================

async def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff or admin role."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


async def get_hold_count(db: AsyncSession, catalog_item_id: int) -> int:
    """Get count of active holds on a catalog item."""
    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == catalog_item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    return result.scalar() or 0


# ============================================================================
# Staff: Create Preorder Catalog Entry
# ============================================================================

@router.post("/staff/ebooks/{ebook_id}/preorder", response_model=PreorderResponse)
async def create_preorder_entry(
    ebook_id: int,
    preorder_data: PreorderCreateRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a catalog item for an indie ebook so holds can accumulate.

    This puts the book "on the shelf" as an on-order item with a cover image.
    Patrons can place holds before the ebook is approved/available.
    The hold count signals demand and helps prioritize review.

    Optionally generates a MARC record for ILS import.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Don't create duplicate catalog entries
    if ebook.catalog_item_id:
        raise HTTPException(
            status_code=400,
            detail="This ebook already has a catalog entry"
        )

    # Update cover if provided
    if preorder_data.cover_url:
        ebook.cover_url = preorder_data.cover_url

    # Create catalog item placeholder
    catalog_item = CatalogItem(
        title=ebook.title,
        author=ebook.author.pen_name,
        item_type=ItemType.ebook,
        status=ItemStatus.on_order,
        isbn=ebook.isbn,
        publisher=f"Indie Author: {ebook.author.pen_name}",
        publication_year=ebook.publication_year,
        description=ebook.description,
        subjects=", ".join(ebook.subjects) if ebook.subjects else None,
        cover_url=ebook.cover_url,
        page_count=ebook.page_count_estimate,
    )
    db.add(catalog_item)
    await db.flush()  # Get the ID

    # Link ebook to catalog item
    ebook.is_preorder = True
    ebook.catalog_item_id = catalog_item.id
    if preorder_data.release_date:
        ebook.preorder_release_date = preorder_data.release_date

    # Generate MARC data if requested
    marc_available = False
    if preorder_data.generate_marc:
        from ...services.marc_service import marc_service
        ebook.marc_leader = marc_service.generate_leader(ebook)
        ebook.marc_008 = marc_service.generate_008(ebook)
        marc_available = True

    # Capture IDs before commit — async SQLAlchemy expires objects after commit
    catalog_item_id = catalog_item.id
    staff_id = staff.id

    await db.commit()
    await db.refresh(ebook)

    logger.info(
        "Preorder catalog entry created: ebook_id=%s, catalog_item_id=%s, by staff=%s",
        ebook_id, catalog_item_id, staff_id
    )

    return PreorderResponse(
        ebook_id=ebook.id,
        catalog_item_id=catalog_item_id,
        title=ebook.title,
        cover_url=ebook.cover_url,
        release_date=ebook.preorder_release_date,
        hold_count=0,
        marc_available=marc_available,
        message="Preorder catalog entry created. Patrons can now place holds."
    )


# ============================================================================
# Staff: Update Preorder Entry
# ============================================================================

@router.patch("/staff/ebooks/{ebook_id}/preorder", response_model=PreorderResponse)
async def update_preorder_entry(
    ebook_id: int,
    preorder_data: PreorderCreateRequest,
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update an existing preorder entry (cover image, release date, MARC)."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if not ebook.catalog_item_id:
        raise HTTPException(
            status_code=400,
            detail="No preorder entry exists for this ebook. Create one first."
        )

    # Load catalog item
    cat_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == ebook.catalog_item_id)
    )
    catalog_item = cat_result.scalar_one_or_none()
    if not catalog_item:
        raise HTTPException(status_code=404, detail="Catalog item not found")

    # Update cover
    if preorder_data.cover_url:
        ebook.cover_url = preorder_data.cover_url
        catalog_item.cover_url = preorder_data.cover_url

    # Update release date
    if preorder_data.release_date:
        ebook.preorder_release_date = preorder_data.release_date

    # Regenerate MARC if requested
    marc_available = bool(ebook.marc_leader)
    if preorder_data.generate_marc:
        from ...services.marc_service import marc_service
        ebook.marc_leader = marc_service.generate_leader(ebook)
        ebook.marc_008 = marc_service.generate_008(ebook)
        marc_available = True

    # Capture values before commit — async SQLAlchemy expires objects after commit
    catalog_item_id = catalog_item.id
    ebook_id_local = ebook.id
    ebook_title = ebook.title
    ebook_cover = ebook.cover_url
    ebook_release = ebook.preorder_release_date
    staff_id = staff.id

    await db.commit()

    hold_count = await get_hold_count(db, catalog_item_id)

    logger.info(
        "Preorder entry updated: ebook_id=%s, by staff=%s",
        ebook_id, staff_id
    )

    return PreorderResponse(
        ebook_id=ebook_id_local,
        catalog_item_id=catalog_item_id,
        title=ebook_title,
        cover_url=ebook_cover,
        release_date=ebook_release,
        hold_count=hold_count,
        marc_available=marc_available,
        message="Preorder entry updated."
    )


# ============================================================================
# Patron: Place Hold on Preorder
# ============================================================================

@router.post("/ebooks/{ebook_id}/preorder/hold", response_model=PreorderHoldResponse)
async def place_preorder_hold(
    ebook_id: int,
    hold_data: PreorderHoldRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Place a hold on a preorder indie ebook.

    The hold is placed on the linked catalog item so it integrates with
    the standard hold queue. When the ebook is approved and available,
    holds are fulfilled in queue order.
    """
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    if not ebook.catalog_item_id:
        raise HTTPException(
            status_code=400,
            detail="This ebook is not available for preorder holds"
        )

    # Default pickup location to user's home branch if not specified
    pickup_location_id = hold_data.pickup_location_id or current_user.home_branch_id
    await validate_pickup_location(db, pickup_location_id)

    # Lock existing holds to prevent race condition on both duplicate check and position
    existing_holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == ebook.catalog_item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    existing_holds = existing_holds_result.scalars().all()

    # Check for existing active hold (inside lock to prevent race condition)
    if any(h.user_id == current_user.id for h in existing_holds):
        raise HTTPException(
            status_code=400,
            detail="You already have a hold on this item"
        )

    next_position = max((h.position for h in existing_holds), default=0) + 1

    hold = Hold(
        user_id=current_user.id,
        item_id=ebook.catalog_item_id,
        pickup_location_id=pickup_location_id,
        status=HoldStatus.pending,
        position=next_position,
    )
    db.add(hold)
    await db.commit()
    await db.refresh(hold)

    logger.info(
        "Preorder hold placed: ebook_id=%s, user_id=%s, position=%s",
        ebook_id, current_user.id, next_position
    )

    return PreorderHoldResponse(
        hold_id=hold.id,
        ebook_id=ebook.id,
        title=ebook.title,
        position=next_position,
        release_date=ebook.preorder_release_date,
        message=f"Hold placed! You are #{next_position} in line."
    )


# ============================================================================
# Public: Browse Preorders
# ============================================================================

@router.get("/preorders", response_model=list[PreorderPublicResponse])
async def list_preorder_ebooks(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """
    List indie ebooks available for preorder holds.
    Shows upcoming titles with cover images and current hold counts.
    """
    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.is_preorder == True,
            IndieEbook.catalog_item_id.isnot(None),
        )
        .order_by(IndieEbook.preorder_release_date.asc().nullslast(), IndieEbook.created_at.desc())
    )

    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    ebooks = result.scalars().all()

    # Batch hold counts in a single query instead of N+1
    catalog_ids = [e.catalog_item_id for e in ebooks if e.catalog_item_id]
    hold_counts = {}
    if catalog_ids:
        count_result = await db.execute(
            select(Hold.item_id, func.count(Hold.id))
            .where(
                Hold.item_id.in_(catalog_ids),
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            )
            .group_by(Hold.item_id)
        )
        hold_counts = {row[0]: row[1] for row in count_result}

    items = [
        PreorderPublicResponse(
            ebook_id=ebook.id,
            title=ebook.title,
            author_pen_name=ebook.author.pen_name,
            cover_url=ebook.cover_url,
            description=ebook.description,
            genre=ebook.genre,
            release_date=ebook.preorder_release_date,
            hold_count=hold_counts.get(ebook.catalog_item_id, 0),
            content_rating=ebook.content_rating.value if ebook.content_rating else "g",
        )
        for ebook in ebooks
    ]

    return items


# ============================================================================
# Staff: View Preorder Interest (holds) for Review Prioritization
# ============================================================================

@router.get("/staff/preorders/interest")
async def get_preorder_interest(
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get preorder ebooks ranked by hold count (demand).
    Helps staff prioritize which submissions to review first.
    """
    query = (
        select(
            IndieEbook.id,
            IndieEbook.title,
            IndieEbook.submission_status,
            IndieEbook.catalog_item_id,
            IndieEbook.cover_url,
            IndieEbook.preorder_release_date,
            IndieAuthor.pen_name,
            func.count(Hold.id).label("hold_count")
        )
        .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
        .outerjoin(
            Hold,
            (Hold.item_id == IndieEbook.catalog_item_id) &
            (Hold.status.in_([HoldStatus.pending, HoldStatus.ready]))
        )
        .where(
            IndieEbook.is_preorder == True,
            IndieEbook.catalog_item_id.isnot(None),
        )
        .group_by(
            IndieEbook.id,
            IndieEbook.title,
            IndieEbook.submission_status,
            IndieEbook.catalog_item_id,
            IndieEbook.cover_url,
            IndieEbook.preorder_release_date,
            IndieAuthor.pen_name,
        )
        .order_by(func.count(Hold.id).desc())
    )

    result = await db.execute(query)
    rows = result.all()

    return {
        "items": [
            {
                "ebook_id": row.id,
                "title": row.title,
                "author_pen_name": row.pen_name,
                "submission_status": row.submission_status.value if row.submission_status else None,
                "cover_url": row.cover_url,
                "release_date": row.preorder_release_date.isoformat() if row.preorder_release_date else None,
                "hold_count": row.hold_count,
            }
            for row in rows
        ],
        "total": len(rows),
    }
