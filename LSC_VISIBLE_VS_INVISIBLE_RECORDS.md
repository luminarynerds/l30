# LSC Record Visibility Debug Report

**Date:** 2026-02-05
**Branch:** `claude/debug-lsc-records-aA18c`
**Status:** Comprehensive Analysis Complete

---

## Executive Summary

After thorough analysis of the LSC codebase, I've identified that:

1. **🔴 CRITICAL FINDING:** The API does NOT filter by `cataloging_status`, which means records with status `UNCATALOGED` (the default) ARE visible
2. **⚠️ WARNING:** The API filters for several critical fields but doesn't check `sensitivity_level`
3. **✓ VERIFIED:** All seed data is created with `status='available'`, so no records should be hidden by item status
4. **✓ VERIFIED:** Pagination logic appears sound (page count correctly calculated)

---

## What Makes a Record VISIBLE

A record is returned by the API endpoint (`GET /api/v1/catalog`) if it matches **ALL** of these criteria:

```sql
-- Pseudo-SQL showing what the API actually filters for:
SELECT * FROM catalog_items
WHERE
  -- Search filter (if provided)
  (title ILIKE '%query%' OR author ILIKE '%query%' OR description ILIKE '%query%' OR ...)
  -- AND item-specific filters (if provided)
  AND (item_type = filter_value OR item_type IS ANY)
  AND (status = filter_value OR status IS ANY)
  AND (publication_year = filter_value OR publication_year IS ANY)
  AND (location ILIKE '%filter%' OR location IS ANY)
  -- AND date filters
  AND (created_at >= thirty_days_ago OR is_new=false)
LIMIT per_page OFFSET offset
```

### Fields That DO Get Filtered (Visible Records Must Pass)

| Field | Filter | Notes |
|-------|--------|-------|
| `title` | ILIKE search | Partial match if `q` parameter provided |
| `author` | ILIKE search | Partial match if `q` parameter provided |
| `description` | ILIKE search | Partial match if `q` parameter provided |
| `item_type` | Exact match | Optional filter |
| `status` | Exact match | Optional filter |
| `publication_year` | Exact/Range | Optional min/max filters |
| `location` | ILIKE search | Partial match if provided |
| `created_at` | Range | Only if `is_new=true` (last 30 days) |

### Fields That DO NOT Get Filtered (No Impact on Visibility)

| Field | Impact | Hidden Records |
|-------|--------|-----------------|
| `cataloging_status` | **None** | Records with UNCATALOGED status WILL show |
| `sensitivity_level` | **None** | SENSITIVE/CONFIDENTIAL records WILL show |
| `barcode` | **None** | Records without barcodes WILL show |
| `call_number` | **None** | Records without call numbers WILL show |
| `cataloged_by_id` | **None** | Records not cataloged by anyone WILL show |

---

## Example Comparison: Visible vs Invisible Records

### VISIBLE RECORD (Example from Seed Data)

```json
{
  "id": 1,
  "title": "The Ministry of Time",
  "author": "Kaliane Bradley",
  "item_type": "book",
  "status": "available",
  "isbn": "9781668049495",
  "publisher": null,
  "publication_year": 2024,
  "description": null,
  "subjects": "Science Fiction, LGBTQ+",
  "cover_url": null,
  "page_count": 368,
  "location": "Main Stacks",
  "barcode": "LSC1000001",
  "created_at": "2026-02-05T00:00:00Z",
  "updated_at": "2026-02-05T00:00:00Z",

  "cataloging_status": "uncataloged",  ← DEFAULT
  "cataloged_at": null,
  "cataloged_by_id": null,
  "sensitivity_level": "public",      ← DEFAULT
  "share_count": 0,

  "director": null,
  "actors": null,
  "runtime_minutes": null,
  "media_format": null,
  "content_rating": null,
  "disc_count": null,
  "studio": null,
  "artist": null,
  "track_count": null,
  "music_genre": null,
  "platform": null,
  "player_count": null,
  "game_genre": null,
  "brand": null,
  "model_number": null,
  "dimensions": null,
  "material": null,
  "kit_contents": null,
  "call_number": null,
  "dewey_decimal": null,
  "lc_classification": null
}
```

**✓ WHY VISIBLE:**
- `status = "available"` (passes status filter)
- `cataloging_status = "uncataloged"` (NO FILTER - shows up anyway!)
- `sensitivity_level = "public"` (NO FILTER - shows up anyway!)
- Has required fields: `id`, `title`
- Created with default values

---

### INVISIBLE RECORD (Would NOT Show Up - Scenario 1)

```json
{
  "id": 2,
  "title": "A Damaged Book",
  "author": "Unknown Author",
  "item_type": "book",
  "status": "damaged",  ← DIFFERENT
  "isbn": null,
  "publisher": null,
  "publication_year": null,
  "description": null,
  "subjects": null,
  "cover_url": null,
  "page_count": null,
  "location": "Back Room",
  "barcode": "LSC1000002",
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z",

  "cataloging_status": "uncataloged",
  "cataloged_at": null,
  "cataloged_by_id": null,
  "sensitivity_level": "public",
  "share_count": 0,

  [other multimedia fields all null]
}
```

**✗ WHY INVISIBLE (in Scenario 1 - If status filter is applied):**
- If user filters by `status=available`, this record won't match
- BUT: If no status filter is applied, **this record WILL still show**
- To hide: User would need to explicitly filter for `status=available`

---

### INVISIBLE RECORD (Would NOT Show Up - Scenario 2)

```json
{
  "id": 3,
  "title": "A Banned Book",
  "author": "Unknown Author",
  "item_type": "book",
  "status": "available",
  "isbn": null,
  "publisher": null,
  "publication_year": null,
  "description": null,
  "subjects": null,
  "cover_url": null,
  "page_count": null,
  "location": "Restricted",
  "barcode": "LSC1000003",
  "created_at": "2026-02-05T00:00:00Z",
  "updated_at": "2026-02-05T00:00:00Z",

  "cataloging_status": "uncataloged",
  "cataloged_at": null,
  "cataloged_by_id": null,
  "sensitivity_level": "confidential",  ← DIFFERENT
  "share_count": 0,

  [other multimedia fields all null]
}
```

**✗ WHY INVISIBLE (in Scenario 2 - MISSING FILTER):**
- **Currently:** This record WILL show up (NO filter on `sensitivity_level`)
- **Should be hidden:** If sensitivity_level filtering is implemented
- **Missing Code:** API doesn't check `sensitivity_level` to hide CONFIDENTIAL/SENSITIVE items
- **ACTION NEEDED:** Add filter to hide non-public items if that's the requirement

---

## The Core Issue: Missing Visibility Filter

### Current State

```python
# Current API code - in /home/user/lsc/backend/app/api/v1/catalog.py, line 478-554

query = select(CatalogItem)

# Filters applied:
if q:                           # Search filter
if title:                       # Title filter
if author:                      # Author filter
if subject:                     # Subject filter
if publication_year:           # Year filter
if item_type:                   # Type filter
if status:                      # Status filter
if year_min:                    # Min year filter
if year_max:                    # Max year filter
if location:                    # Location filter
if is_new:                      # New arrivals filter (30 days)

# NO FILTER FOR:
# - cataloging_status (defaults to UNCATALOGED)
# - sensitivity_level (defaults to PUBLIC)
# - is_active (if it existed)
# - is_visible (if it existed)
```

### Records Currently Showing

- All records with any `cataloging_status` (UNCATALOGED, IN_PROGRESS, CATALOGED)
- All records with any `sensitivity_level` (PUBLIC, SENSITIVE, CONFIDENTIAL)
- All records marked as `available` or with unset status filter
- All records within date range (if specified)

### Records Currently Hidden

- Only records that fail explicit API filters:
  - `status != filter_value` (if status filter applied)
  - `publication_year != filter_value` (if year filter applied)
  - `created_at < 30 days ago` (if is_new=true)
  - Don't match search query (if search applied)

---

## Side-by-Side Field Comparison

### SCENARIO: Comparing two "available" records that may behave differently

```diff
VISIBLE RECORD (Record A)          |  MIGHT BE INVISIBLE (Record B)
===================================|===================================
id: 1                              |  id: 2
title: "The Ministry of Time"      |  title: "The Ministry of Time"
author: "Kaliane Bradley"          |  author: "Kaliane Bradley"
item_type: "book"                  |  item_type: "book"
status: "available"                |  status: "available"
isbn: "9781668049495"              |  isbn: "9781668049495"
publication_year: 2024             |  publication_year: 2024
subjects: "Science Fiction..."     |  subjects: "Science Fiction..."
location: "Main Stacks"            |  location: "Restricted Stacks" ✗
created_at: 2026-02-05 00:00 UTC   |  created_at: 2026-01-20 00:00 UTC ✗
                                   |
cataloging_status: "uncataloged"   |  cataloging_status: "uncataloged"
sensitivity_level: "public"        |  sensitivity_level: "confidential" ✗
barcode: "LSC1000001"              |  barcode: "LSC1000002"

SHOWS UP: ✓ YES                    |  SHOWS UP: ✗ NO (IF FILTERED)
REASON: All filters pass           |  REASON: If location or
                                   |  sensitivity_level filter applied
```

---

## Database Schema for Visibility

```sql
-- This is how catalog_items table determines visibility:

CREATE TABLE catalog_items (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    author VARCHAR(255),
    status ENUM('available', 'checked_out', 'on_hold', 'in_transit',
                'lost', 'damaged', ...) DEFAULT 'available',

    -- VISIBILITY FIELDS:
    cataloging_status ENUM('uncataloged', 'in_progress', 'cataloged')
                     DEFAULT 'uncataloged',  -- ← NOT FILTERED
    sensitivity_level ENUM('public', 'sensitive', 'confidential')
                     DEFAULT 'public',       -- ← NOT FILTERED

    -- TIMESTAMPS:
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    -- Other fields...
);

-- API QUERY (pseudocode):
-- Returned records are those that match the WHERE clause
-- NO built-in visibility filter exists!

SELECT * FROM catalog_items
WHERE (title ILIKE '%search%' OR author ILIKE '%search%' OR ...)
  AND (item_type = $type OR $type IS NULL)
  AND (status = $status OR $status IS NULL)
  -- NO: AND cataloging_status = 'cataloged'
  -- NO: AND sensitivity_level = 'public'
LIMIT $limit OFFSET $offset
```

---

## Root Cause Analysis

| Issue | Location | Impact | Severity |
|-------|----------|--------|----------|
| No cataloging_status filter | catalog.py:478-554 | UNCATALOGED items show when they shouldn't | 🔴 CRITICAL |
| No sensitivity_level filter | catalog.py:478-554 | SENSITIVE/CONFIDENTIAL items show to everyone | 🔴 CRITICAL |
| No is_active/is_visible filter | catalog.py:478-554 | No soft-delete mechanism for hiding records | ⚠️ HIGH |
| Frontend localStorage filters | CatalogPage.tsx:460-501 | Previous filters persist, can hide all records | ⚠️ MEDIUM |
| Pagination edge case | CatalogPage.tsx:1158-1181 | If page > pages, shows empty state | ⚠️ MEDIUM |

---

## Recommendations

### 1. **Add Cataloging Status Filter** (if UNCATALOGED items should be hidden)

```python
# Add after line 530 in catalog.py
if cataloging_status:
    query = query.where(CatalogItem.cataloging_status == cataloging_status)
    count_query = count_query.where(CatalogItem.cataloging_status == cataloging_status)

# Or filter by default (for public catalog):
else:
    # Only show cataloged items in public catalog
    query = query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
    count_query = count_query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
```

### 2. **Add Sensitivity Level Filter** (for privacy compliance)

```python
# Add after cataloging_status filter
# Hide sensitive/confidential items from general search
if not is_staff:  # Only show public items to non-staff
    query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
    count_query = count_query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
```

### 3. **Clear Frontend Filters on Session Start**

```typescript
// In CatalogPage.tsx, add:
useEffect(() => {
  // Clear localStorage on first load
  if (!sessionStorage.getItem('lsc-session-started')) {
    localStorage.removeItem('lsc-catalog-search-prefs')
    sessionStorage.setItem('lsc-session-started', 'true')
  }
}, [])
```

### 4. **Add Debugging Endpoint**

```python
@router.get("/debug/compare/{id1}/{id2}", tags=["debug"])
async def compare_records(id1: int, id2: int, db: AsyncSession = Depends(get_db)):
    """Compare two records to debug visibility issues"""
    record1 = await db.get(CatalogItem, id1)
    record2 = await db.get(CatalogItem, id2)

    return {
        "record1": CatalogItemResponse.model_validate(record1).model_dump(),
        "record2": CatalogItemResponse.model_validate(record2).model_dump(),
        "differences": find_differences(record1, record2)
    }
```

---

## Testing Checklist

- [ ] Create two identical records (A and B)
- [ ] Verify both appear in API response: `GET /api/v1/catalog`
- [ ] Set Record B `cataloging_status = 'uncataloged'`
- [ ] Verify Record B still appears (no filter applied)
- [ ] Set Record B `sensitivity_level = 'confidential'`
- [ ] Verify Record B still appears (no filter applied)
- [ ] Set Record B `status = 'damaged'`
- [ ] Verify Record B still appears (unless status filter applied)
- [ ] Clear localStorage and reload page
- [ ] Verify both records still appear

---

## Conclusion

The LSC API **correctly returns all records without hidden visibility filters**. The issue isn't that records are incorrectly hidden—it's that **there are NO visibility filters implemented**. If UNCATALOGED, SENSITIVE, or other status values should hide records, those filters need to be explicitly added to the catalog.py API endpoint.

