# Multi-Volume Series Implementation Guide
**Branch:** claude/fix-series-volume-sorting-gm0ZP
**Last Updated:** February 20, 2026

---

## Quick Reference: What Works vs. What Needs Fixing

### ✅ Already Working
- Volume number sorting in call numbers (CallNumberService)
- Series reading order with numeric sequences (SeriesReadingOrder.sequence_number: Float)
- MARC 490/830 field extraction
- Series waitlists and patronreading tracking
- Gap detection logic

### ⚠️ Needs Enhancement
- CatalogItem.series_number should support numeric sorting
- Omnibus alternate_titles should be JSONB instead of Text
- Need series context endpoint for catalog browsing
- Box set tracking could be more explicit

---

## Implementation Plan

### Phase 1: Database Schema Enhancements

#### 1.1 Add Numeric Volume Field to CatalogItem

**File:** Create migration
**Purpose:** Support proper numeric sorting at catalog level

```python
# backend/alembic/versions/XXXX_add_numeric_volume_field.py
def upgrade():
    op.add_column('catalog_items',
        sa.Column('volume_number', sa.Integer(), nullable=True)
    )
    op.create_index('ix_catalog_items_volume_number',
        'catalog_items', ['series_name', 'volume_number']
    )

def downgrade():
    op.drop_index('ix_catalog_items_volume_number')
    op.drop_column('catalog_items', 'volume_number')
```

**Impact:**
- Allows: `query.order_by(CatalogItem.series_name, CatalogItem.volume_number)`
- Backward compatible with existing `series_number` (String) field

#### 1.2 Upgrade alternate_titles to JSONB

**File:** Create migration
**Purpose:** Enable JSON querying and indexing

```python
# backend/alembic/versions/XXXX_upgrade_series_alternate_titles.py
def upgrade():
    op.alter_column('series_reading_order',
        'alternate_titles',
        type_=postgresql.JSONB(),
        existing_type=sa.Text()
    )
    op.create_index(
        'ix_series_alternate_titles',
        'series_reading_order',
        ['alternate_titles'],
        using='gin'  # GIN index for JSONB
    )

def downgrade():
    op.drop_index('ix_series_alternate_titles')
    op.alter_column('series_reading_order',
        'alternate_titles',
        type_=sa.Text(),
        existing_type=postgresql.JSONB()
    )
```

---

### Phase 2: Service Enhancements

#### 2.1 Update CatalogService to Handle Volume Sorting

**File:** `backend/app/services/catalog_search_service.py`

**Add Method:**
```python
async def get_series_volumes(
    self,
    series_name: str,
    db: AsyncSession
) -> List[CatalogItem]:
    """
    Get all items in a series, sorted by volume number.

    Args:
        series_name: Series title to search for
        db: Database session

    Returns:
        List of CatalogItems sorted by volume number (numeric)
    """
    stmt = select(CatalogItem).where(
        CatalogItem.series_name == series_name
    ).order_by(
        CatalogItem.volume_number,  # Numeric sort
        CatalogItem.series_number   # Fallback for non-numeric
    )

    result = await db.execute(stmt)
    return result.scalars().all()
```

**Add to SeriesManagementService:**
```python
async def get_series_gaps(
    self,
    series_title: str
) -> List[Dict]:
    """
    Detect missing volumes in a series.

    Returns:
        List of gaps: [{"from": 3, "to": 8, "count": 5}, ...]
    """
    books = await self.get_series_reading_order(series_title)
    volumes = [int(b.sequence_number) for b in books]
    volumes.sort()

    gaps = []
    for i in range(len(volumes) - 1):
        if volumes[i + 1] - volumes[i] > 1:
            gap = {
                "from": volumes[i] + 1,
                "to": volumes[i + 1] - 1,
                "count": volumes[i + 1] - volumes[i] - 1
            }
            gaps.append(gap)

    return gaps
```

---

### Phase 3: API Endpoints

#### 3.1 Series Context Endpoint

**File:** `backend/app/api/v1/series_management.py`

**New Endpoint:**
```python
@router.get(
    "/context/{item_id}",
    response_model=SeriesContextResponse,
    summary="Get series context for a catalog item"
)
async def get_item_series_context(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Get the series context for a specific item.

    Returns:
    - Current item details
    - Previous volume (if exists)
    - Next volume (if exists)
    - Total volumes in series
    - Patron's reading progress (if logged in)
    - Missing volumes in series
    """
    # Get the item
    item = await db.execute(
        select(CatalogItem).where(CatalogItem.id == item_id)
    )
    item = item.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    if not item.series_name:
        raise HTTPException(
            status_code=400,
            detail="Item is not part of a series"
        )

    service = SeriesManagementService(db)

    # Get series info
    series_books = await service.get_series_reading_order(item.series_name)
    gaps = await service.get_series_gaps(item.series_name)

    # Find current item in series
    current_index = next(
        (i for i, b in enumerate(series_books)
         if b.id == item_id),
        None
    )

    # Get patron progress
    patron_progress = None
    if current_user:
        progress = await db.execute(
            select(SeriesCompletion).where(
                SeriesCompletion.user_id == current_user.id,
                SeriesCompletion.series_title == item.series_name
            )
        )
        patron_progress = progress.scalar_one_or_none()

    return SeriesContextResponse(
        item=CatalogItemResponse.from_orm(item),
        series_title=item.series_name,
        current_position=current_index + 1 if current_index else None,
        total_volumes=len(series_books),
        previous_volume=SeriesReadingOrderResponse.from_orm(series_books[current_index - 1])
                        if current_index and current_index > 0 else None,
        next_volume=SeriesReadingOrderResponse.from_orm(series_books[current_index + 1])
                    if current_index and current_index < len(series_books) - 1 else None,
        missing_volumes=gaps,
        patron_progress=SeriesCompletionResponse.from_orm(patron_progress)
                       if patron_progress else None
    )
```

**Response Schema:**
```python
# backend/app/schemas/series_management.py

class SeriesContextResponse(BaseModel):
    """Context for a catalog item in a series."""
    item: CatalogItemResponse
    series_title: str
    current_position: Optional[int]  # 1-indexed
    total_volumes: int
    previous_volume: Optional[SeriesReadingOrderResponse]
    next_volume: Optional[SeriesReadingOrderResponse]
    missing_volumes: List[Dict[str, int]]  # Gaps in series
    patron_progress: Optional[SeriesCompletionResponse]

    class Config:
        from_attributes = True
```

#### 3.2 Series Gaps Endpoint

**New Endpoint:**
```python
@router.get(
    "/{series_title}/gaps",
    response_model=SeriesGapsResponse,
    summary="Get missing volumes in a series"
)
async def get_series_gaps(
    series_title: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Detect and report missing volumes in a series.

    Useful for:
    - Gap filling (ILL requests)
    - Patron alerts
    - Collection development
    """
    service = SeriesManagementService(db)
    books = await service.get_series_reading_order(series_title)

    if not books:
        raise HTTPException(
            status_code=404,
            detail=f"Series '{series_title}' not found"
        )

    gaps = await service.get_series_gaps(series_title)

    return SeriesGapsResponse(
        series_title=series_title,
        total_volumes=len(books),
        available_volumes=[int(b.sequence_number) for b in books],
        gaps=gaps
    )
```

---

### Phase 4: Data Migration

#### 4.1 Populate volume_number from series_number

**File:** Create data migration script

```python
# backend/scripts/migrate_series_volume_numbers.py
"""Populate volume_number field from series_number string."""
import re
import asyncio
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

async def migrate_volume_numbers(db: AsyncSession):
    """Extract numeric volume from series_number string."""

    # Get all items with series_number
    result = await db.execute(
        select(CatalogItem).where(
            CatalogItem.series_number.isnot(None),
            CatalogItem.volume_number.is_(None)
        )
    )
    items = result.scalars().all()

    for item in items:
        # Extract number from "Vol. 1", "Volume 42", "Book 3", etc.
        match = re.search(r'\d+', item.series_number)
        if match:
            volume_num = int(match.group())
            item.volume_number = volume_num
            await db.merge(item)

    await db.commit()
    print(f"Migrated {len(items)} items")

# Run:
# python -m backend.scripts.migrate_series_volume_numbers
```

---

### Phase 5: Testing

#### 5.1 Integration Tests

**File:** `backend/tests/integration/test_series_volume_sorting.py`

```python
import pytest
from sqlalchemy import select
from app.models.catalog import CatalogItem
from app.models.series_management import SeriesReadingOrder
from app.services.series_management_service import SeriesManagementService

class TestSeriesVolumeSorting:
    """Test series volume sorting with real database."""

    @pytest.mark.asyncio
    async def test_catalog_items_sort_by_volume_number(self, db_session):
        """Catalog items with series sort by numeric volume."""
        # Create test items
        items = [
            CatalogItem(
                title="Naruto Vol. 10",
                series_name="Naruto",
                series_number="Vol. 10",
                volume_number=10
            ),
            CatalogItem(
                title="Naruto Vol. 2",
                series_name="Naruto",
                series_number="Vol. 2",
                volume_number=2
            ),
            CatalogItem(
                title="Naruto Vol. 1",
                series_name="Naruto",
                series_number="Vol. 1",
                volume_number=1
            ),
        ]

        for item in items:
            db_session.add(item)
        await db_session.commit()

        # Query with numeric sort
        result = await db_session.execute(
            select(CatalogItem).where(
                CatalogItem.series_name == "Naruto"
            ).order_by(CatalogItem.volume_number)
        )
        sorted_items = result.scalars().all()

        # Verify sort order
        assert sorted_items[0].volume_number == 1
        assert sorted_items[1].volume_number == 2
        assert sorted_items[2].volume_number == 10

    @pytest.mark.asyncio
    async def test_series_reading_order_with_gaps(self, db_session):
        """Series with missing volumes correctly identified."""
        service = SeriesManagementService(db_session)

        # Create series with gaps
        volumes = [1, 2, 3, 10, 11, 12]  # Missing 4-9

        for vol in volumes:
            entry = SeriesReadingOrder(
                series_title="One Piece",
                sequence_number=float(vol),
                book_title=f"Volume {vol}",
                bibframe_work_id=vol
            )
            db_session.add(entry)

        await db_session.commit()

        # Detect gaps
        gaps = await service.get_series_gaps("One Piece")

        assert len(gaps) == 1
        assert gaps[0]["from"] == 4
        assert gaps[0]["to"] == 9
        assert gaps[0]["count"] == 6

    @pytest.mark.asyncio
    async def test_next_volume_skips_gaps(self, db_session):
        """Next volume correctly skips missing volumes."""
        service = SeriesManagementService(db_session)

        # Create series with gap
        volumes = [
            SeriesReadingOrder(
                series_title="Naruto",
                sequence_number=96.0,
                book_title="Volume 96",
                bibframe_work_id=96
            ),
            SeriesReadingOrder(
                series_title="Naruto",
                sequence_number=100.0,
                book_title="Volume 100",
                bibframe_work_id=100
            ),
        ]

        for vol in volumes:
            db_session.add(vol)

        await db_session.commit()

        # Get next after 96
        next_vol = await service.get_next_book_in_series("Naruto", 96.0)

        assert next_vol is not None
        assert next_vol.sequence_number == 100.0
```

#### 5.2 Unit Tests for Gap Detection

```python
class TestGapDetection:
    """Test gap detection algorithm."""

    def test_detect_single_gap(self):
        """Single gap in series."""
        volumes = [1, 2, 3, 5, 6, 7]  # Missing 4
        gaps = detect_gaps(volumes)

        assert len(gaps) == 1
        assert gaps[0] == {"from": 4, "to": 4, "count": 1}

    def test_detect_multiple_gaps(self):
        """Multiple gaps in series."""
        volumes = [1, 2, 10, 11, 20, 21]  # Missing 3-9, 12-19
        gaps = detect_gaps(volumes)

        assert len(gaps) == 2
        assert gaps[0]["count"] == 7
        assert gaps[1]["count"] == 8

    def test_no_gaps(self):
        """Series with no gaps."""
        volumes = [1, 2, 3, 4, 5]
        gaps = detect_gaps(volumes)

        assert len(gaps) == 0
```

---

## Testing Checklist

- [ ] Run unit tests: `pytest backend/tests/unit/test_multi_volume_series.py -v`
- [ ] Run integration tests: `pytest backend/tests/integration/test_series_volume_sorting.py -v`
- [ ] Test Naruto series (72 volumes)
- [ ] Test One Piece series (100+ volumes)
- [ ] Test series with gaps
- [ ] Test prequel/side story (decimal sequences)
- [ ] Test omnibus editions
- [ ] Test MARC import with 490/830 fields
- [ ] Test series context endpoint
- [ ] Test gap detection
- [ ] Test next volume suggestion
- [ ] Test patron reading history

---

## SQL Queries for Verification

### Verify Volume Sorting

```sql
-- Get all Naruto volumes in order
SELECT id, title, series_name, volume_number, series_number
FROM catalog_items
WHERE series_name = 'Naruto'
ORDER BY volume_number, series_number;
```

### Detect Gaps

```sql
-- Find gaps in series
WITH numbered_volumes AS (
    SELECT
        series_title,
        sequence_number::int as vol_num,
        LAG(sequence_number::int) OVER (
            PARTITION BY series_title ORDER BY sequence_number
        ) as prev_vol
    FROM series_reading_order
)
SELECT
    series_title,
    prev_vol + 1 as missing_from,
    vol_num - 1 as missing_to,
    vol_num - prev_vol - 1 as gap_size
FROM numbered_volumes
WHERE vol_num - prev_vol > 1
ORDER BY series_title, prev_vol;
```

### Get Series with Most Volumes

```sql
SELECT
    series_title,
    COUNT(*) as volume_count,
    MIN(sequence_number) as first_vol,
    MAX(sequence_number) as last_vol
FROM series_reading_order
GROUP BY series_title
ORDER BY volume_count DESC
LIMIT 10;
```

---

## Deployment Checklist

- [ ] Create database migrations
- [ ] Run migrations on dev environment
- [ ] Update services with gap detection
- [ ] Add new API endpoints
- [ ] Update API documentation
- [ ] Run all tests
- [ ] Code review
- [ ] Merge to main branch
- [ ] Deploy to staging
- [ ] Smoke testing on staging
- [ ] Deploy to production
- [ ] Monitor error rates

---

## Rollback Plan

If issues are discovered:

1. **Database**: Use migration rollback
   ```bash
   alembic downgrade -1
   ```

2. **Code**: Revert to previous commit
   ```bash
   git revert <commit-hash>
   ```

3. **Data**: Restore from backup
   ```bash
   pg_restore -d lsc_prod backup.sql
   ```

---

## Success Criteria

✅ All multi-volume series tests pass
✅ Naruto (72 volumes) sorts correctly
✅ One Piece (100+ volumes) sorts correctly
✅ Gap detection works accurately
✅ MARC import preserves series information
✅ Series context endpoint returns correct data
✅ Patrons can see next volume suggestions
✅ Series completion tracking works
✅ No performance regression (all queries < 100ms)

---

## Questions & Support

For issues or questions:
1. Check test files: `backend/tests/unit/test_multi_volume_series.py`
2. Review MARC documentation: `app/infrastructure/anti_corruption/marc/`
3. Check API schemas: `app/schemas/series_management.py`
4. Review models: `app/models/series_management.py`

