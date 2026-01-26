# Featured/Trending Books System - Implementation Report

## Executive Summary

After analyzing the current database schema and codebase, **the featured/trending book fields DO NOT currently exist** in the system. This report outlines what needs to be added to implement a comprehensive discovery system for the library.

## Current State Analysis

### Existing Infrastructure

1. **CatalogItem Model** (`/opt/lsc/backend/app/models/catalog.py`)
   - Contains 18 fields for basic cataloging
   - No featured/trending/staff pick flags
   - No popularity or rating fields
   - Has timestamps (created_at, updated_at) for "new arrivals" functionality

2. **Circulation Tracking** (`/opt/lsc/backend/app/models/circulation.py`)
   - Checkout model tracks all checkouts with item_id
   - Hold model tracks all holds with item_id
   - **This data can be used to calculate trending books dynamically**

3. **ReadingList Model** (`/opt/lsc/backend/app/models/reading_list.py`)
   - User-created personal reading lists
   - NOT suitable for staff-curated collections
   - Private to individual users

4. **Existing API Endpoints**
   - GET /catalog/special/new-arrivals - Already implemented!
   - This shows recently added items
   - Can serve as a template for new endpoints

### What's Missing

- ❌ No `is_featured` flag on catalog items
- ❌ No `is_staff_pick` flag on catalog items
- ❌ No `trending_score` or `popularity_score` fields
- ❌ No curated collections system
- ❌ No API endpoints for featured/trending queries
- ❌ No featured/trending management interface

## Recommended Implementation: Hybrid Approach

Based on the analysis, I recommend a **hybrid approach** that combines:
1. Simple boolean flags for basic features
2. Curated collections for flexible groupings
3. Dynamic trending calculation from circulation data

### Phase 1: Add Basic Fields to CatalogItem

**New fields to add:**

```python
# Simple feature flags
is_featured = Column(Boolean, default=False, index=True)
is_staff_pick = Column(Boolean, default=False, index=True)

# Featured item management
featured_until = Column(DateTime(timezone=True), nullable=True)
featured_order = Column(Integer, default=0)
featured_note = Column(String(255), nullable=True)  # Why featured

# Timestamps for tracking
featured_at = Column(DateTime(timezone=True), nullable=True)
featured_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
```

**Benefits:**
- Simple to implement
- Fast queries (indexed boolean fields)
- Staff can quickly mark items as featured/staff picks
- Time-limited featured items (auto-expire)
- Track who featured items and when

### Phase 2: Create Collections System

**New tables:**

```python
# collections table
id (Integer, PK)
name (String(200))
slug (String(100), unique)
description (Text)
collection_type (String(50))  # featured, staff_picks, booktok, awards, etc.
is_public (Boolean)
is_active (Boolean)
display_order (Integer)
icon (String(50))
color (String(20))
created_at (DateTime)
updated_at (DateTime)
created_by_id (Integer, FK to users)

# collection_items table
id (Integer, PK)
collection_id (Integer, FK to collections)
catalog_item_id (Integer, FK to catalog_items)
item_order (Integer)
curator_note (Text)  # Why this item is in collection
added_at (DateTime)
added_by_id (Integer, FK to users)
```

**Collection Types:**
- `featured` - Currently featured books
- `staff_picks` - Staff recommendations
- `booktok` - BookTok favorites
- `new_this_month` - New arrivals this month
- `award_winners` - Award-winning books
- `summer_reading` - Seasonal collections
- `book_club` - Book club selections
- `local_authors` - Local author spotlight

**Benefits:**
- Flexible: Create any number of collections
- Items can be in multiple collections
- Easy to reorder items within collections
- Can add curator notes for each item
- Collections can be time-limited or permanent
- Track who curated what

### Phase 3: Dynamic Trending Calculation

**No new fields needed!** Calculate trending dynamically from existing checkout data.

**Trending algorithm:**
```sql
SELECT
    ci.id,
    ci.title,
    ci.author,
    COUNT(DISTINCT c.id) as recent_checkouts,
    COUNT(DISTINCT h.id) as active_holds,
    (COUNT(DISTINCT c.id) * 2 + COUNT(DISTINCT h.id)) as trending_score
FROM catalog_items ci
LEFT JOIN checkouts c ON c.item_id = ci.id
    AND c.checked_out_at >= NOW() - INTERVAL '30 days'
LEFT JOIN holds h ON h.item_id = ci.id
    AND h.status = 'pending'
WHERE ci.item_type = 'ebook'
GROUP BY ci.id, ci.title, ci.author
ORDER BY trending_score DESC
LIMIT 20;
```

**Benefits:**
- Always current (based on real circulation data)
- No manual curation needed
- Reflects actual user interest
- Weighted scoring (checkouts worth more than holds)

## Database Migration Required

### File: `/opt/lsc/backend/alembic/versions/XXXXXX_add_featured_trending_fields.py`

```python
"""add featured and trending fields

Revision ID: XXXXXX
Revises: 75a89c68a0dd
Create Date: 2026-01-26
"""
from alembic import op
import sqlalchemy as sa

def upgrade() -> None:
    # Add featured/staff pick fields to catalog_items
    op.add_column('catalog_items',
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column('catalog_items',
        sa.Column('is_staff_pick', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column('catalog_items',
        sa.Column('featured_until', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_order', sa.Integer(), nullable=False, server_default='0')
    )
    op.add_column('catalog_items',
        sa.Column('featured_note', sa.String(255), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_by_id', sa.Integer(), nullable=True)
    )

    # Add indexes for performance
    op.create_index('ix_catalog_items_is_featured', 'catalog_items', ['is_featured'])
    op.create_index('ix_catalog_items_is_staff_pick', 'catalog_items', ['is_staff_pick'])
    op.create_index('ix_catalog_items_featured_order', 'catalog_items', ['featured_order'])

    # Add foreign key
    op.create_foreign_key(
        'fk_catalog_items_featured_by_id',
        'catalog_items', 'users',
        ['featured_by_id'], ['id']
    )

    # Create collections table
    op.create_table('collections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('collection_type', sa.String(50), nullable=False),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('icon', sa.String(50), nullable=True),
        sa.Column('color', sa.String(20), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_collections_id', 'collections', ['id'])
    op.create_index('ix_collections_slug', 'collections', ['slug'], unique=True)
    op.create_index('ix_collections_collection_type', 'collections', ['collection_type'])
    op.create_index('ix_collections_is_active', 'collections', ['is_active'])

    # Create collection_items table
    op.create_table('collection_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('collection_id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), nullable=False),
        sa.Column('item_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('curator_note', sa.Text(), nullable=True),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('added_by_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['collection_id'], ['collections.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('collection_id', 'catalog_item_id', name='uq_collection_catalog_item')
    )
    op.create_index('ix_collection_items_id', 'collection_items', ['id'])
    op.create_index('ix_collection_items_collection_id', 'collection_items', ['collection_id'])
    op.create_index('ix_collection_items_catalog_item_id', 'collection_items', ['catalog_item_id'])

def downgrade() -> None:
    # Drop collection tables
    op.drop_index('ix_collection_items_catalog_item_id', 'collection_items')
    op.drop_index('ix_collection_items_collection_id', 'collection_items')
    op.drop_index('ix_collection_items_id', 'collection_items')
    op.drop_table('collection_items')

    op.drop_index('ix_collections_is_active', 'collections')
    op.drop_index('ix_collections_collection_type', 'collections')
    op.drop_index('ix_collections_slug', 'collections')
    op.drop_index('ix_collections_id', 'collections')
    op.drop_table('collections')

    # Drop featured fields from catalog_items
    op.drop_constraint('fk_catalog_items_featured_by_id', 'catalog_items', type_='foreignkey')
    op.drop_index('ix_catalog_items_featured_order', 'catalog_items')
    op.drop_index('ix_catalog_items_is_staff_pick', 'catalog_items')
    op.drop_index('ix_catalog_items_is_featured', 'catalog_items')
    op.drop_column('catalog_items', 'featured_by_id')
    op.drop_column('catalog_items', 'featured_at')
    op.drop_column('catalog_items', 'featured_note')
    op.drop_column('catalog_items', 'featured_order')
    op.drop_column('catalog_items', 'featured_until')
    op.drop_column('catalog_items', 'is_staff_pick')
    op.drop_column('catalog_items', 'is_featured')
```

## Model Updates Required

### Update `/opt/lsc/backend/app/models/catalog.py`

Add these fields to the `CatalogItem` class:

```python
# Featured/discovery fields
is_featured = Column(Boolean, default=False, index=True)
is_staff_pick = Column(Boolean, default=False, index=True)
featured_until = Column(DateTime(timezone=True), nullable=True)
featured_order = Column(Integer, default=0, index=True)
featured_note = Column(String(255), nullable=True)

# Featured tracking
featured_at = Column(DateTime(timezone=True), nullable=True)
featured_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
```

### Create `/opt/lsc/backend/app/models/collection.py`

```python
"""Collection models for curated book collections."""

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, Boolean, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class Collection(Base):
    """Curated collection of books (Staff Picks, BookTok, etc.)"""

    __tablename__ = "collections"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    slug = Column(String(100), nullable=False, unique=True, index=True)
    description = Column(Text, nullable=True)
    collection_type = Column(String(50), nullable=False, index=True)
    is_public = Column(Boolean, default=True, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    display_order = Column(Integer, default=0)
    icon = Column(String(50), nullable=True)
    color = Column(String(20), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationships
    items = relationship("CollectionItem", back_populates="collection", cascade="all, delete-orphan")
    creator = relationship("User")


class CollectionItem(Base):
    """Item in a curated collection."""

    __tablename__ = "collection_items"

    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(Integer, ForeignKey("collections.id", ondelete="CASCADE"), nullable=False, index=True)
    catalog_item_id = Column(Integer, ForeignKey("catalog_items.id", ondelete="CASCADE"), nullable=False, index=True)
    item_order = Column(Integer, default=0)
    curator_note = Column(Text, nullable=True)

    added_at = Column(DateTime(timezone=True), server_default=func.now())
    added_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    __table_args__ = (
        UniqueConstraint("collection_id", "catalog_item_id", name="uq_collection_catalog_item"),
    )

    # Relationships
    collection = relationship("Collection", back_populates="items")
    catalog_item = relationship("CatalogItem")
    added_by = relationship("User")
```

## New API Endpoints Required

### Create `/opt/lsc/backend/app/api/v1/discovery.py`

```python
"""Discovery endpoints for featured, trending, and curated books."""

from typing import List
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemType
from ...models.circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from ...models.collection import Collection, CollectionItem
from ...schemas.catalog import CatalogItemResponse

router = APIRouter(prefix="/discovery", tags=["discovery"])


@router.get("/featured", response_model=dict)
async def get_featured_items(
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get featured items (active and not expired)."""
    now = datetime.utcnow()

    query = select(CatalogItem).where(
        and_(
            CatalogItem.is_featured == True,
            or_(
                CatalogItem.featured_until == None,
                CatalogItem.featured_until > now
            )
        )
    ).order_by(CatalogItem.featured_order, CatalogItem.featured_at.desc())

    count_query = select(func.count(CatalogItem.id)).where(
        and_(
            CatalogItem.is_featured == True,
            or_(
                CatalogItem.featured_until == None,
                CatalogItem.featured_until > now
            )
        )
    )

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return {
        "items": [CatalogItemResponse.model_validate(item) for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }


@router.get("/staff-picks", response_model=dict)
async def get_staff_picks(
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get staff pick items."""
    query = select(CatalogItem).where(
        CatalogItem.is_staff_pick == True
    ).order_by(CatalogItem.featured_at.desc())

    count_query = select(func.count(CatalogItem.id)).where(
        CatalogItem.is_staff_pick == True
    )

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return {
        "items": [CatalogItemResponse.model_validate(item) for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }


@router.get("/trending", response_model=dict)
async def get_trending_items(
    days: int = Query(30, ge=7, le=90, description="Days to look back"),
    item_type: ItemType | None = Query(None),
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """
    Get trending items based on recent checkout and hold activity.
    Scoring: checkouts = 2 points, active holds = 1 point
    """
    cutoff_date = datetime.utcnow() - timedelta(days=days)

    # Build subquery for checkout counts
    checkout_subq = (
        select(
            Checkout.item_id,
            func.count(Checkout.id).label('checkout_count')
        )
        .where(Checkout.checked_out_at >= cutoff_date)
        .where(Checkout.item_id.isnot(None))
        .group_by(Checkout.item_id)
        .subquery()
    )

    # Build subquery for hold counts
    hold_subq = (
        select(
            Hold.item_id,
            func.count(Hold.id).label('hold_count')
        )
        .where(Hold.status == HoldStatus.pending)
        .group_by(Hold.item_id)
        .subquery()
    )

    # Main query with trending score
    query = (
        select(
            CatalogItem,
            (
                func.coalesce(checkout_subq.c.checkout_count, 0) * 2 +
                func.coalesce(hold_subq.c.hold_count, 0)
            ).label('trending_score')
        )
        .outerjoin(checkout_subq, CatalogItem.id == checkout_subq.c.item_id)
        .outerjoin(hold_subq, CatalogItem.id == hold_subq.c.item_id)
        .where(
            or_(
                checkout_subq.c.checkout_count > 0,
                hold_subq.c.hold_count > 0
            )
        )
    )

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)

    query = query.order_by(text('trending_score DESC'))

    # For pagination, we need total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    rows = result.all()

    items_with_scores = [
        {
            **CatalogItemResponse.model_validate(row[0]).model_dump(),
            "trending_score": row[1]
        }
        for row in rows
    ]

    return {
        "items": items_with_scores,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
        "days": days,
    }


@router.get("/collections", response_model=dict)
async def get_collections(
    collection_type: str | None = Query(None),
    is_active: bool = Query(True),
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get curated collections."""
    query = select(Collection).where(
        and_(
            Collection.is_public == True,
            Collection.is_active == is_active
        )
    )

    if collection_type:
        query = query.where(Collection.collection_type == collection_type)

    query = query.order_by(Collection.display_order, Collection.created_at.desc())

    count_query = select(func.count(Collection.id)).where(
        and_(
            Collection.is_public == True,
            Collection.is_active == is_active
        )
    )

    if collection_type:
        count_query = count_query.where(Collection.collection_type == collection_type)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    collections = result.scalars().all()

    return {
        "collections": collections,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }


@router.get("/collections/{collection_id}/items", response_model=dict)
async def get_collection_items(
    collection_id: int,
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get items in a collection."""
    # Check collection exists and is public
    coll_result = await db.execute(
        select(Collection).where(
            and_(
                Collection.id == collection_id,
                Collection.is_public == True,
                Collection.is_active == True
            )
        )
    )
    collection = coll_result.scalar_one_or_none()
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")

    # Get items
    query = (
        select(CollectionItem, CatalogItem)
        .join(CatalogItem, CollectionItem.catalog_item_id == CatalogItem.id)
        .where(CollectionItem.collection_id == collection_id)
        .order_by(CollectionItem.item_order, CollectionItem.added_at.desc())
    )

    count_query = select(func.count(CollectionItem.id)).where(
        CollectionItem.collection_id == collection_id
    )

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    rows = result.all()

    items = [
        {
            **CatalogItemResponse.model_validate(row[1]).model_dump(),
            "curator_note": row[0].curator_note,
            "added_at": row[0].added_at.isoformat() if row[0].added_at else None,
        }
        for row in rows
    ]

    return {
        "collection": collection,
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }
```

## Admin API Endpoints Required

### Extend `/opt/lsc/backend/app/api/v1/catalog.py` (or create admin endpoints)

```python
@router.patch("/{item_id}/feature")
async def feature_item(
    item_id: int,
    is_featured: bool,
    featured_until: datetime | None = None,
    featured_order: int = 0,
    featured_note: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff_permission)
):
    """Mark an item as featured (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.is_featured = is_featured
    item.featured_until = featured_until
    item.featured_order = featured_order
    item.featured_note = featured_note

    if is_featured:
        item.featured_at = datetime.utcnow()
        item.featured_by_id = current_user.id

    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/{item_id}/staff-pick")
async def mark_staff_pick(
    item_id: int,
    is_staff_pick: bool,
    featured_note: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff_permission)
):
    """Mark an item as staff pick (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.is_staff_pick = is_staff_pick
    item.featured_note = featured_note

    if is_staff_pick:
        item.featured_at = datetime.utcnow()
        item.featured_by_id = current_user.id

    await db.commit()
    await db.refresh(item)
    return item
```

## Implementation Steps

### Step 1: Create Database Migration
```bash
cd /opt/lsc/backend
alembic revision --autogenerate -m "add featured trending and collections"
# Edit the generated migration file
alembic upgrade head
```

### Step 2: Update Models
1. Update `/opt/lsc/backend/app/models/catalog.py`
2. Create `/opt/lsc/backend/app/models/collection.py`
3. Update `/opt/lsc/backend/app/models/__init__.py` to import new models

### Step 3: Create Schemas
1. Create `/opt/lsc/backend/app/schemas/collection.py`
2. Update `/opt/lsc/backend/app/schemas/catalog.py` to include new fields

### Step 4: Create API Endpoints
1. Create `/opt/lsc/backend/app/api/v1/discovery.py`
2. Update `/opt/lsc/backend/app/api/v1/catalog.py` with admin endpoints
3. Update `/opt/lsc/backend/app/api/v1/__init__.py` to include discovery router

### Step 5: Seed Initial Data (Optional)
Create some initial collections and mark a few items as featured for testing.

### Step 6: Update Frontend
Create UI components to display:
- Featured books carousel
- Staff picks section
- Trending books list
- Collection browser
- Admin interface for managing featured items and collections

## Example Usage

### For Users:
```
GET /api/v1/discovery/featured
GET /api/v1/discovery/staff-picks
GET /api/v1/discovery/trending?days=30
GET /api/v1/discovery/collections
GET /api/v1/discovery/collections/{id}/items
```

### For Staff:
```
PATCH /api/v1/catalog/{id}/feature
PATCH /api/v1/catalog/{id}/staff-pick
POST /api/v1/admin/collections
POST /api/v1/admin/collections/{id}/items
```

## Testing Plan

1. **Unit Tests**: Test trending calculation logic
2. **Integration Tests**: Test API endpoints
3. **Performance Tests**: Ensure trending queries are fast
4. **User Testing**: Verify discovery features improve book findability

## Timeline Estimate

- Database migration: 1 hour
- Model updates: 2 hours
- API endpoints: 4-6 hours
- Schema creation: 2 hours
- Testing: 4 hours
- Documentation: 2 hours

**Total: 15-17 hours of development work**

## Maintenance Considerations

1. **Expired Featured Items**: Run a scheduled job to automatically un-feature items past their `featured_until` date
2. **Trending Cache**: Consider caching trending results (refresh every 6-12 hours)
3. **Collection Management**: Create admin UI for easy collection management
4. **Analytics**: Track which featured/trending items get the most clicks

## Conclusion

The featured/trending system does NOT currently exist in the database. This report provides a complete implementation plan that:

1. ✅ Adds simple boolean flags for featured/staff picks
2. ✅ Creates flexible collections system for curated lists
3. ✅ Calculates trending dynamically from circulation data
4. ✅ Provides admin endpoints for management
5. ✅ Provides user endpoints for discovery

The hybrid approach balances simplicity, flexibility, and performance while building on the existing infrastructure (circulation tracking, new-arrivals endpoint).
