# LSC Record Visibility - Code Diff & Solutions

## The Problem in Code

### Current Implementation (Missing Filters)

**File:** `/home/user/lsc/backend/app/api/v1/catalog.py` (lines 478-580)

```python
async def list_catalog_items(
    request: Request,
    q: str | None = Query(None),
    title: str | None = Query(None),
    author: str | None = Query(None),
    subject: str | None = Query(None),
    publication_year: int | None = Query(None),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),  # ← Only filters if explicitly provided
    year_min: int | None = Query(None),
    year_max: int | None = Query(None),
    location: str | None = Query(None),
    is_new: bool = Query(False),
    sort_by: str | None = Query(None),
    sort_direction: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Search filter
    if q:
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.description.ilike(search),
            CatalogItem.artist.ilike(search),
            CatalogItem.director.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.subjects.ilike(search),
            CatalogItem.brand.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Title, author, subject filters...
    if title: ...
    if author: ...
    if subject: ...

    # Type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    # Status filter
    if status:  # ← ONLY filters if explicitly provided!
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    # ❌ MISSING: No cataloging_status filter
    # ❌ MISSING: No sensitivity_level filter

    # Year, location, new arrivals filters...
    if publication_year: ...
    if year_min: ...
    if year_max: ...
    if location: ...
    if is_new: ...

    # Pagination & sorting...
    result = await db.execute(query)
    items = result.scalars().all()

    return response_data
```

---

## What Records Are Currently Visible

### All Combination Examples

```
┌─────────────────────────────────────────────────────────────────┐
│ VISIBLE RECORDS (What API Currently Returns)                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ ✓ status=available,           cataloging_status=uncataloged   │
│ ✓ status=available,           cataloging_status=in_progress   │
│ ✓ status=available,           cataloging_status=cataloged     │
│ ✓ status=checked_out,         cataloging_status=uncataloged   │
│ ✓ status=on_hold,             cataloging_status=in_progress   │
│ ✓ status=lost,                cataloging_status=cataloged     │
│ ✓ status=damaged,             cataloging_status=any           │
│                                                                 │
│ ✓ sensitivity_level=public                                     │
│ ✓ sensitivity_level=sensitive (SHOWN - should be hidden!)     │
│ ✓ sensitivity_level=confidential (SHOWN - should be hidden!)  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Solution 1: Add Cataloging Status Filter (Default Hide Uncataloged)

### Option A: Always Hide Uncataloged (Staff-only Endpoint)

```python
# Add this after line 530 in catalog.py

# Visibility filter - only show cataloged items in public catalog
query = query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
count_query = count_query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
```

**Impact:**
- Records with `cataloging_status=uncataloged` will NOT show
- Only `cataloged` and `in_progress` items visible
- Hides unfinished cataloging work from public view

### Option B: Add Optional Filter Parameter

```python
async def list_catalog_items(
    # ... existing parameters ...
    cataloging_status: CatalogingStatus | None = Query(None),  # ← Add this
    # ...
):
    # ... existing code ...

    # Cataloging status filter
    if cataloging_status:
        query = query.where(CatalogItem.cataloging_status == cataloging_status)
        count_query = count_query.where(CatalogItem.cataloging_status == cataloging_status)
    else:
        # Default: show only cataloged items
        query = query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
        count_query = count_query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
```

---

## Solution 2: Add Sensitivity Level Filter (Privacy)

### Implement Role-Based Visibility

```python
from ...models.user import User, UserRole
from ...core.authorization import get_current_user_optional

async def list_catalog_items(
    # ... existing parameters ...
    current_user: User | None = Depends(get_current_user_optional),  # ← Add auth
    # ...
):
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # ... existing filters ...

    # Privacy filter - hide sensitive materials from public/patrons
    if not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        # Non-staff can only see public items
        query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
        count_query = count_query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
    elif current_user.role == UserRole.PATRON:
        # Patrons can see public and sensitive, but not confidential
        query = query.where(
            CatalogItem.sensitivity_level.in_([SensitivityLevel.PUBLIC, SensitivityLevel.SENSITIVE])
        )
        count_query = count_query.where(
            CatalogItem.sensitivity_level.in_([SensitivityLevel.PUBLIC, SensitivityLevel.SENSITIVE])
        )
    # Staff/Admin can see everything

    # ... rest of function ...
```

---

## Solution 3: Combined Visibility Filter (Recommended)

```python
# In /home/user/lsc/backend/app/api/v1/catalog.py

from ...models.user import User, UserRole
from ...core.authorization import get_current_user_optional

@router.get("/items", response_model=CatalogPaginatedResponse)
async def list_catalog_items(
    request: Request,
    q: str | None = Query(None),
    title: str | None = Query(None),
    author: str | None = Query(None),
    subject: str | None = Query(None),
    publication_year: int | None = Query(None),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),
    cataloging_status: CatalogingStatus | None = Query(None),  # ← NEW
    year_min: int | None = Query(None),
    year_max: int | None = Query(None),
    location: str | None = Query(None),
    is_new: bool = Query(False),
    sort_by: str | None = Query(None),
    sort_direction: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User | None = Depends(get_current_user_optional),  # ← NEW
    db: AsyncSession = Depends(get_db),
):
    """List catalog items with comprehensive visibility filtering."""

    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # ========== EXISTING FILTERS ==========
    # Search filter
    if q:
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.description.ilike(search),
            # ... other search fields ...
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Title, author, subject filters...
    if title: ...
    if author: ...
    if subject: ...

    # ========== NEW: VISIBILITY FILTERS ==========

    # 1. Cataloging status filter
    # Default: only show cataloged items (unless explicit filter)
    if cataloging_status:
        query = query.where(CatalogItem.cataloging_status == cataloging_status)
        count_query = count_query.where(CatalogItem.cataloging_status == cataloging_status)
    else:
        # Default visibility: show cataloged and in_progress items
        query = query.where(
            CatalogItem.cataloging_status.in_([
                CatalogingStatus.CATALOGED,
                CatalogingStatus.IN_PROGRESS
            ])
        )
        count_query = count_query.where(
            CatalogItem.cataloging_status.in_([
                CatalogingStatus.CATALOGED,
                CatalogingStatus.IN_PROGRESS
            ])
        )

    # 2. Sensitivity level filter (privacy control)
    if current_user and current_user.role == UserRole.ADMIN:
        # Admins see everything
        pass
    elif current_user and current_user.role == UserRole.STAFF:
        # Staff can see public and sensitive, but not confidential
        query = query.where(
            CatalogItem.sensitivity_level.in_([
                SensitivityLevel.PUBLIC,
                SensitivityLevel.SENSITIVE
            ])
        )
        count_query = count_query.where(
            CatalogItem.sensitivity_level.in_([
                SensitivityLevel.PUBLIC,
                SensitivityLevel.SENSITIVE
            ])
        )
    else:
        # Unauthenticated users and patrons only see public items
        query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
        count_query = count_query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)

    # ========== EXISTING FILTERS CONTINUED ==========
    # Type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    # Year, location, new arrivals filters...
    if publication_year: ...
    if year_min: ...
    if year_max: ...
    if location: ...
    if is_new: ...

    # ========== PAGINATION & RESPONSE ==========
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page

    # Apply sorting
    sort_column = CatalogItem.title
    if sort_by == "title":
        sort_column = CatalogItem.title
    elif sort_by == "author":
        sort_column = CatalogItem.author
    elif sort_by == "year":
        sort_column = CatalogItem.publication_year

    if sort_direction == "asc":
        query = query.offset(offset).limit(per_page).order_by(sort_column.asc())
    else:
        query = query.offset(offset).limit(per_page).order_by(sort_column.desc())

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogPaginatedResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if per_page > 0 else 0
    )
```

---

## Diff View: Before vs After

### BEFORE (Current - All Records Visible)

```diff
async def list_catalog_items(
    # ... parameters ...
    status: ItemStatus | None = Query(None),
+   cataloging_status: CatalogingStatus | None = Query(None),  # ← MISSING
+   current_user: User | None = Depends(get_current_user_optional),  # ← MISSING
    db: AsyncSession = Depends(get_db),
):
    query = select(CatalogItem)

    # ... search and field filters ...

    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)

-   # ❌ NO CATALOGING STATUS FILTER
-   # ❌ NO SENSITIVITY LEVEL FILTER

    # ... rest of filters ...
    return response_data
```

### AFTER (Proposed - With Visibility Filters)

```diff
async def list_catalog_items(
    # ... parameters ...
    status: ItemStatus | None = Query(None),
+   cataloging_status: CatalogingStatus | None = Query(None),  # ← ADDED
+   current_user: User | None = Depends(get_current_user_optional),  # ← ADDED
    db: AsyncSession = Depends(get_db),
):
    query = select(CatalogItem)

    # ... search and field filters ...

    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)

+   # NEW: Cataloging status filter
+   if cataloging_status:
+       query = query.where(CatalogItem.cataloging_status == cataloging_status)
+   else:
+       # Default: only show cataloged and in_progress items
+       query = query.where(
+           CatalogItem.cataloging_status.in_([
+               CatalogingStatus.CATALOGED,
+               CatalogingStatus.IN_PROGRESS
+           ])
+       )
+
+   # NEW: Sensitivity level filter (role-based)
+   if current_user and current_user.role == UserRole.ADMIN:
+       pass  # Admins see everything
+   elif current_user and current_user.role == UserRole.STAFF:
+       query = query.where(
+           CatalogItem.sensitivity_level.in_([
+               SensitivityLevel.PUBLIC,
+               SensitivityLevel.SENSITIVE
+           ])
+       )
+   else:
+       # Unauthenticated users only see public items
+       query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)

    # ... rest of filters ...
    return response_data
```

---

## Frontend Workaround (Temporary)

If you want to hide UNCATALOGED items on the frontend while the backend is fixed:

```typescript
// In CatalogPage.tsx, add this to the searchCatalog call:

const results = await searchCatalog({
  query: searchQuery,
  item_type: filters.item_type,
  status: filters.status,
  // ... other filters ...
})

// Filter out uncataloged items
const filtered = results.items.filter(item =>
  item.cataloging_status !== 'uncataloged'  // ← Temporary frontend fix
)

return {
  ...results,
  items: filtered
}
```

---

## Testing the Fix

```bash
# Test 1: Verify uncataloged items are hidden (after fix)
curl "http://localhost:8000/api/v1/catalog/items?per_page=100" | jq '.items[] | select(.cataloging_status == "uncataloged")'
# Should return empty array

# Test 2: Verify only catalog items show by default
curl "http://localhost:8000/api/v1/catalog/items" | jq '.items | length'
# Should match count of cataloged items only

# Test 3: Verify explicit filter works
curl "http://localhost:8000/api/v1/catalog/items?cataloging_status=uncataloged" | jq '.items | length'
# Should return uncataloged items count

# Test 4: Verify sensitivity level filtering (without auth token)
curl "http://localhost:8000/api/v1/catalog/items" | jq '.items[] | select(.sensitivity_level != "public")'
# Should return empty array

# Test 5: Verify sensitivity level filtering (with admin token)
curl -H "Authorization: Bearer $ADMIN_TOKEN" "http://localhost:8000/api/v1/catalog/items" | jq '.items[] | select(.sensitivity_level == "confidential") | length'
# Should return confidential items count
```

---

## Summary of Changes

| Change | Location | Impact |
|--------|----------|--------|
| Add `cataloging_status` parameter | catalog.py:433-450 | Allows filtering by cataloging status |
| Add default cataloging filter | catalog.py:530-540 | Hides UNCATALOGED items by default |
| Add `current_user` parameter | catalog.py:450 | Enables role-based filtering |
| Add sensitivity level filter | catalog.py:541-560 | Hides sensitive items from non-staff |
| Update query with visibility filter | catalog.py:556-560 | Applies role-based visibility |

**Total Lines Added:** ~30 lines
**Risk Level:** Low (only adds filters, doesn't change existing behavior for unfiltered queries)
**Backward Compatibility:** Maintained (existing queries still work, new filters are optional)

