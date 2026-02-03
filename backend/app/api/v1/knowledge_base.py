"""Knowledge Base API - Staff-curated information for patrons"""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.knowledge_base import KnowledgeEntry
from ...models.user import User
from .auth import get_current_user, get_optional_user

router = APIRouter(prefix="/knowledge", tags=["knowledge-base"])


# ============================================================================
# Schemas
# ============================================================================


class KnowledgeEntryResponse(BaseModel):
    """Public view of a knowledge entry"""

    id: int
    category: str
    title: str
    content: str
    tags: Optional[str] = None
    is_featured: bool
    view_count: int
    helpful_count: int
    added_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ReadAlikeResponse(BaseModel):
    """Read-alike recommendation"""

    id: int
    if_you_liked: str
    if_you_liked_author: Optional[str] = None
    then_try: str
    then_try_author: Optional[str] = None
    reason: str
    added_by_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class KnowledgeEntryCreate(BaseModel):
    """Create a knowledge base entry"""

    category: str = Field(..., min_length=1, max_length=50)
    title: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1)
    tags: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False

    # For read-alikes
    if_you_liked: Optional[str] = Field(default=None, max_length=200)
    if_you_liked_author: Optional[str] = Field(default=None, max_length=200)
    then_try: Optional[str] = Field(default=None, max_length=200)
    then_try_author: Optional[str] = Field(default=None, max_length=200)
    reason: Optional[str] = None


class KnowledgeEntryUpdate(BaseModel):
    """Update a knowledge base entry"""

    category: Optional[str] = Field(default=None, min_length=1, max_length=50)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    content: Optional[str] = Field(default=None, min_length=1)
    tags: Optional[str] = Field(default=None, max_length=500)
    is_featured: Optional[bool] = None

    # For read-alikes
    if_you_liked: Optional[str] = Field(default=None, max_length=200)
    if_you_liked_author: Optional[str] = Field(default=None, max_length=200)
    then_try: Optional[str] = Field(default=None, max_length=200)
    then_try_author: Optional[str] = Field(default=None, max_length=200)
    reason: Optional[str] = None


# ============================================================================
# Helper Functions
# ============================================================================


def require_staff(user: User) -> User:
    """Require staff, admin, or super admin role"""
    if user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required"
        )
    return user


def require_admin(user: User) -> User:
    """Require admin or super admin role"""
    if user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required"
        )
    return user


# ============================================================================
# Public Endpoints
# ============================================================================


@router.get("", response_model=List[KnowledgeEntryResponse])
async def search_knowledge_base(
    category: Optional[str] = Query(
        default=None,
        description="Filter by category (read_alike, faq, community, gardening)",
    ),
    search: Optional[str] = Query(
        default=None,
        min_length=1,
        max_length=100,
        description="Search in title and content",
    ),
    featured_only: bool = Query(
        default=False, description="Only return featured entries"
    ),
    limit: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[KnowledgeEntryResponse]:
    """
    Search the knowledge base.

    - **category**: Filter by category (read_alike, faq, community, gardening, local_history)
    - **search**: Search in title and content
    - **featured_only**: Only show featured entries
    - **limit**: Maximum number of results
    """
    query = select(KnowledgeEntry)

    # Filter by category
    if category:
        query = query.where(KnowledgeEntry.category == category)

    # Search in title and content
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                KnowledgeEntry.title.ilike(search_pattern),
                KnowledgeEntry.content.ilike(search_pattern),
                KnowledgeEntry.tags.ilike(search_pattern),
            )
        )

    # Featured only
    if featured_only:
        query = query.where(KnowledgeEntry.is_featured == True)

    # Order by featured first, then helpful count, then recency
    query = query.order_by(
        KnowledgeEntry.is_featured.desc(),
        KnowledgeEntry.helpful_count.desc(),
        KnowledgeEntry.created_at.desc(),
    ).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/read-alikes", response_model=List[ReadAlikeResponse])
async def get_read_alikes(
    search: Optional[str] = Query(
        default=None,
        min_length=1,
        max_length=100,
        description="Search for book title or author",
    ),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[ReadAlikeResponse]:
    """
    Get read-alike book recommendations from Patty's expertise.

    - **search**: Search for a book title or author
    - **limit**: Maximum number of recommendations
    """
    query = select(KnowledgeEntry).where(KnowledgeEntry.category == "read_alike")

    # Search in book titles and authors
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                KnowledgeEntry.if_you_liked.ilike(search_pattern),
                KnowledgeEntry.if_you_liked_author.ilike(search_pattern),
                KnowledgeEntry.then_try.ilike(search_pattern),
                KnowledgeEntry.then_try_author.ilike(search_pattern),
            )
        )

    query = query.order_by(
        KnowledgeEntry.is_featured.desc(), KnowledgeEntry.helpful_count.desc()
    ).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/faqs", response_model=List[KnowledgeEntryResponse])
async def get_faqs(
    search: Optional[str] = Query(default=None, min_length=1, max_length=100),
    db: AsyncSession = Depends(get_db),
) -> List[KnowledgeEntryResponse]:
    """
    Get frequently asked questions.

    - **search**: Search FAQ titles and content
    """
    query = select(KnowledgeEntry).where(KnowledgeEntry.category == "faq")

    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                KnowledgeEntry.title.ilike(search_pattern),
                KnowledgeEntry.content.ilike(search_pattern),
            )
        )

    query = query.order_by(
        KnowledgeEntry.is_featured.desc(), KnowledgeEntry.view_count.desc()
    )

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{entry_id}", response_model=KnowledgeEntryResponse)
async def get_knowledge_entry(
    entry_id: int, db: AsyncSession = Depends(get_db)
) -> KnowledgeEntryResponse:
    """Get a single knowledge base entry by ID"""
    result = await db.execute(
        select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found"
        )

    # Increment view count
    entry.view_count += 1
    await db.commit()

    return entry


@router.get("/{entry_id}/helpful", status_code=status.HTTP_204_NO_CONTENT)
@router.post("/{entry_id}/helpful", status_code=status.HTTP_204_NO_CONTENT)
async def mark_entry_helpful(entry_id: int, db: AsyncSession = Depends(get_db)) -> None:
    """Mark a knowledge entry as helpful"""
    result = await db.execute(
        select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found"
        )

    entry.helpful_count += 1
    await db.commit()


# ============================================================================
# Admin/Staff Endpoints
# ============================================================================


@router.post(
    "/admin/entries",
    response_model=KnowledgeEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_knowledge_entry(
    entry_data: KnowledgeEntryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> KnowledgeEntryResponse:
    """
    Create a new knowledge base entry (staff/admin only).

    Staff can share their expertise with patrons through the knowledge base.
    """
    require_staff(current_user)

    # Create entry
    entry = KnowledgeEntry(
        **entry_data.model_dump(),
        added_by_id=current_user.id,
        added_by_name=f"{current_user.first_name} {current_user.last_name}",
    )

    db.add(entry)
    await db.commit()
    await db.refresh(entry)

    return entry


@router.get("/admin/entries/{entry_id}", response_model=KnowledgeEntryResponse)
async def get_admin_knowledge_entry(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> KnowledgeEntryResponse:
    """Get a knowledge base entry (staff/admin only)"""
    require_staff(current_user)

    result = await db.execute(
        select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found"
        )

    return entry


@router.put("/admin/entries/{entry_id}", response_model=KnowledgeEntryResponse)
async def update_knowledge_entry(
    entry_id: int,
    update_data: KnowledgeEntryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> KnowledgeEntryResponse:
    """Update a knowledge base entry (staff/admin only)"""
    require_staff(current_user)

    result = await db.execute(
        select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found"
        )

    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(entry, field, value)

    await db.commit()
    await db.refresh(entry)

    return entry


@router.delete("/admin/entries/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_knowledge_entry(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """Delete a knowledge base entry (admin only)"""
    require_admin(current_user)

    result = await db.execute(
        select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found"
        )

    await db.delete(entry)
    await db.commit()


@router.get("/admin/entries/stats/summary")
async def get_knowledge_stats(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    """Get knowledge base statistics (staff/admin only)"""
    require_staff(current_user)

    # Count by category
    result = await db.execute(
        select(KnowledgeEntry.category, func.count(KnowledgeEntry.id)).group_by(
            KnowledgeEntry.category
        )
    )
    category_counts = dict(result.all())

    # Total stats
    result = await db.execute(select(KnowledgeEntry))
    entries = result.scalars().all()

    total_views = sum(e.view_count for e in entries)
    total_helpful = sum(e.helpful_count for e in entries)
    featured_count = sum(1 for e in entries if e.is_featured)

    # Most viewed entries
    most_viewed = sorted(entries, key=lambda x: x.view_count, reverse=True)[:5]
    most_viewed_list = [
        {
            "id": e.id,
            "title": e.title,
            "category": e.category,
            "view_count": e.view_count,
        }
        for e in most_viewed
    ]

    return {
        "total_entries": len(entries),
        "by_category": category_counts,
        "featured_entries": featured_count,
        "total_views": total_views,
        "total_helpful_marks": total_helpful,
        "most_viewed": most_viewed_list,
    }
