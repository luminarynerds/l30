"""Collectible card API endpoints."""
from io import BytesIO

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import or_, select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.file_validation import validate_file_size, validate_file_type
from ...services.storage_service import get_storage
from .auth import get_current_user
from ...models.collectible_card import CollectibleCard, CardEdition
from ...models.indie_author import IndieEbook, IndieAuthor
from ...models.user import User, UserRole
from ...services.collectible_card_service import (
    generate_serial_number,
    get_user_cards,
    increment_print_count,
    issue_card,
)

router = APIRouter(prefix="/indie/collectible-cards", tags=["collectible-cards"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in (
        UserRole.STAFF,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
        UserRole.DIRECTOR,
    ):
        raise HTTPException(status_code=403, detail="Staff access required")
    return current_user


# ---------------------------------------------------------------------------
# Patron endpoints
# ---------------------------------------------------------------------------

@router.get("/my-cards", response_model=dict)
async def get_my_collectible_cards(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List current user's collectible cards."""
    cards, total = await get_user_cards(db, user_id=current_user.id, page=page, page_size=page_size)
    return {
        "cards": [
            {
                "id": c.id,
                "serial_number": c.serial_number,
                "cached_title": c.cached_title,
                "cached_author_name": c.cached_author_name,
                "cached_cover_url": c.cached_cover_url,
                "edition": c.edition.value,
                "is_signed": c.is_signed,
                "qr_url": c.qr_url,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
                "print_count": c.print_count,
            }
            for c in cards
        ],
        "total": total,
        "page": page,
    }


@router.post("/{card_id}/printed", response_model=dict)
async def record_card_printed(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record that a card was printed (for tracking)."""
    try:
        card = await increment_print_count(db, card_id)
        await db.commit()
        return {"print_count": card.print_count}
    except ValueError:
        raise HTTPException(status_code=404, detail="Card not found")


# ---------------------------------------------------------------------------
# Admin endpoints
# ---------------------------------------------------------------------------

def _card_to_dict(c: CollectibleCard) -> dict:
    return {
        "id": c.id,
        "serial_number": c.serial_number,
        "ebook_id": c.ebook_id,
        "owner_id": c.owner_id,
        "cached_title": c.cached_title,
        "cached_author_name": c.cached_author_name,
        "cached_cover_url": c.cached_cover_url,
        "edition": c.edition.value,
        "is_signed": c.is_signed,
        "qr_url": c.qr_url,
        "issued_at": c.issued_at.isoformat() if c.issued_at else None,
        "print_count": c.print_count,
    }


@router.get("/admin/all", response_model=dict)
async def admin_list_all_cards(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    current_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """List all collectible cards with optional search by title, author, or serial. Staff-only."""
    base_query = select(CollectibleCard)
    count_query = select(func.count(CollectibleCard.id))

    if search:
        term = f"%{search}%"
        filter_clause = or_(
            CollectibleCard.cached_title.ilike(term),
            CollectibleCard.cached_author_name.ilike(term),
            CollectibleCard.serial_number.ilike(term),
        )
        base_query = base_query.where(filter_clause)
        count_query = count_query.where(filter_clause)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * page_size
    result = await db.execute(
        base_query.order_by(CollectibleCard.issued_at.desc()).offset(offset).limit(page_size)
    )
    cards = result.scalars().all()

    return {
        "cards": [_card_to_dict(c) for c in cards],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/admin", response_model=dict, status_code=status.HTTP_201_CREATED)
async def admin_create_card(
    body: dict,
    current_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Create a new collectible card manually. Staff-only.

    Body fields: ebook_id (int), owner_id (int), edition (STANDARD|LIMITED|SIGNED), is_signed (bool).
    """
    ebook_id = body.get("ebook_id")
    owner_id = body.get("owner_id")
    edition_raw = body.get("edition", "STANDARD")
    is_signed = bool(body.get("is_signed", False))

    if not ebook_id or not owner_id:
        raise HTTPException(status_code=422, detail="ebook_id and owner_id are required")

    try:
        edition = CardEdition(edition_raw.lower())
    except (ValueError, AttributeError):
        raise HTTPException(status_code=422, detail=f"Invalid edition '{edition_raw}'. Use STANDARD, LIMITED, or SIGNED.")

    # Load ebook with author
    ebook_result = await db.execute(
        select(IndieEbook)
        .where(IndieEbook.id == ebook_id)
        .options(selectinload(IndieEbook.author))
    )
    ebook = ebook_result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    card = CollectibleCard(
        ebook_id=ebook.id,
        owner_id=owner_id,
        serial_number=generate_serial_number(),
        edition=edition,
        is_signed=is_signed,
        cached_title=ebook.title,
        cached_author_name=ebook.author.pen_name if ebook.author else "Unknown",
        cached_cover_url=ebook.cover_url,
        qr_url=f"/indie/author/{ebook.author.id}" if ebook.author else None,
    )
    db.add(card)
    await db.commit()
    await db.refresh(card)
    return _card_to_dict(card)


@router.post("/admin/{card_id}/art", response_model=dict)
async def admin_upload_card_art(
    card_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Upload card art image for a collectible card. Staff-only."""
    result = await db.execute(select(CollectibleCard).where(CollectibleCard.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    content = await file.read()

    if not validate_file_size(len(content), "image"):
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    detected_mime = validate_file_type(content[:16], file.filename or "image.jpg")
    if not detected_mime or not detected_mime.startswith("image/"):
        raise HTTPException(status_code=422, detail="File must be a valid image (PNG, JPEG, GIF, WebP)")

    storage = get_storage()
    storage_key = storage.generate_unique_key(
        prefix="indie-card-art",
        filename=file.filename or "image.jpg",
    )
    storage_path, _file_hash, file_size = await storage.upload_file(
        file_data=BytesIO(content),
        key=storage_key,
        content_type=detected_mime,
    )

    card.cached_cover_url = storage_path
    await db.commit()

    return {"cached_cover_url": storage_path, "size": file_size}


@router.patch("/admin/{card_id}", response_model=dict)
async def admin_update_card(
    card_id: int,
    body: dict,
    current_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Update card fields. Staff-only.

    Updatable fields: cached_title, cached_author_name, edition, is_signed, owner_id.
    """
    result = await db.execute(select(CollectibleCard).where(CollectibleCard.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    if "cached_title" in body:
        card.cached_title = str(body["cached_title"])

    if "cached_author_name" in body:
        card.cached_author_name = str(body["cached_author_name"])

    if "edition" in body:
        try:
            card.edition = CardEdition(str(body["edition"]).lower())
        except ValueError:
            raise HTTPException(status_code=422, detail=f"Invalid edition '{body['edition']}'")

    if "is_signed" in body:
        card.is_signed = bool(body["is_signed"])

    if "owner_id" in body:
        card.owner_id = int(body["owner_id"]) if body["owner_id"] is not None else None

    await db.commit()
    await db.refresh(card)
    return _card_to_dict(card)


@router.delete("/admin/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_card(
    card_id: int,
    current_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Delete a collectible card. Staff-only."""
    result = await db.execute(select(CollectibleCard).where(CollectibleCard.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    await db.delete(card)
    await db.commit()


# ---------------------------------------------------------------------------
# Public endpoints
# ---------------------------------------------------------------------------

@router.get("/gallery", response_model=dict)
async def get_card_gallery(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Public gallery of collectible card designs (only cards with art)."""
    offset = (page - 1) * page_size
    filter_clause = CollectibleCard.cached_cover_url != None

    result = await db.execute(
        select(CollectibleCard)
        .where(filter_clause, CollectibleCard.cached_cover_url != "")
        .order_by(CollectibleCard.issued_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    cards = result.scalars().all()

    count_result = await db.execute(
        select(func.count(CollectibleCard.id))
        .where(filter_clause, CollectibleCard.cached_cover_url != "")
    )
    total = count_result.scalar() or 0

    return {
        "cards": [
            {
                "id": c.id,
                "serial_number": c.serial_number,
                "cached_title": c.cached_title,
                "cached_author_name": c.cached_author_name,
                "cached_cover_url": c.cached_cover_url,
                "edition": c.edition.value if hasattr(c.edition, "value") else c.edition,
                "is_signed": c.is_signed,
                "issued_at": c.issued_at.isoformat() if c.issued_at else None,
            }
            for c in cards
        ],
        "total": total,
    }
