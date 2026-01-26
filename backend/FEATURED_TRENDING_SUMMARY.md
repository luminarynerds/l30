# Featured/Trending Books System - Quick Summary

## Status: NOT IMPLEMENTED

The featured/trending books system **does not currently exist** in the database. This document summarizes what's needed.

## What's Missing

### Database Fields (catalog_items table)
- ❌ `is_featured` - Boolean flag for featured items
- ❌ `is_staff_pick` - Boolean flag for staff recommendations
- ❌ `featured_until` - Optional expiration date
- ❌ `featured_order` - Display order for featured items
- ❌ `featured_note` - Why this item is featured
- ❌ `featured_at` - When it was featured
- ❌ `featured_by_id` - Who featured it

### Database Tables
- ❌ `collections` - Curated book collections
- ❌ `collection_items` - Items in collections

### API Endpoints
- ❌ GET `/discovery/featured` - Get featured books
- ❌ GET `/discovery/staff-picks` - Get staff picks
- ❌ GET `/discovery/trending` - Get trending books
- ❌ GET `/discovery/collections` - List collections
- ❌ GET `/discovery/collections/{id}/items` - Items in collection
- ❌ PATCH `/catalog/{id}/feature` - Mark as featured (admin)
- ❌ PATCH `/catalog/{id}/staff-pick` - Mark as staff pick (admin)

## What Already Exists (Can Build On)

### ✓ Circulation Tracking
- `checkouts` table with checkout history
- `holds` table with hold requests
- **Can calculate trending from this data!**

### ✓ New Arrivals
- `/catalog/special/new-arrivals` endpoint exists
- Uses `created_at` field to find recent items
- **Can use as template for featured/trending endpoints**

### ✓ User Reading Lists
- `reading_lists` and `list_items` tables exist
- But these are PERSONAL lists, not curated collections

## Recommended Solution: Hybrid Approach

### 1. Simple Flags (Quick Wins)
Add boolean flags to `catalog_items`:
- `is_featured` - Staff can quickly mark items
- `is_staff_pick` - Staff recommendations

**Use Case:** "Make this book featured on homepage"

### 2. Flexible Collections (Curated Lists)
Create new `collections` and `collection_items` tables:

**Example Collections:**
- "BookTok Favorites" 📱
- "Staff Picks" ⭐
- "Summer Reading 2026" ☀️
- "Award Winners" 🏆
- "Local Authors" 📚

**Use Case:** "Create a themed collection for Black History Month"

### 3. Dynamic Trending (No Storage Needed)
Calculate from checkout/hold data in real-time:

**Algorithm:**
```
trending_score = (recent_checkouts × 2) + (active_holds × 1)
```

**Use Case:** "Show me what's popular right now"

## Implementation Files Created

All files are in `/opt/lsc/backend/`:

1. **FEATURED_TRENDING_IMPLEMENTATION_REPORT.md** (THIS FILE)
   - Complete implementation guide
   - Database schema design
   - API endpoint specifications
   - Model definitions
   - Full code examples

2. **EXAMPLE_add_featured_trending_migration.py**
   - Alembic migration template
   - Ready to use (just update revision IDs)
   - Includes upgrade and downgrade

3. **EXAMPLE_schema_changes.sql**
   - SQL representation of changes
   - Example queries
   - Sample data
   - Performance notes

4. **analyze_featured_system.py**
   - Analysis script (ran to generate this report)

5. **analyze_schema_static.py**
   - Static code analysis script

## Quick Start Guide

### If You Want To Implement This:

1. **Review the detailed report:**
   ```bash
   cat /opt/lsc/backend/FEATURED_TRENDING_IMPLEMENTATION_REPORT.md
   ```

2. **Create the migration:**
   ```bash
   cd /opt/lsc/backend
   # Copy the example migration
   cp EXAMPLE_add_featured_trending_migration.py alembic/versions/$(date +%s)_add_featured_trending.py
   # Edit revision IDs, then run:
   alembic upgrade head
   ```

3. **Update models** (copy code from report):
   - `/opt/lsc/backend/app/models/catalog.py` - Add featured fields
   - `/opt/lsc/backend/app/models/collection.py` - Create new file

4. **Create API endpoints** (copy code from report):
   - `/opt/lsc/backend/app/api/v1/discovery.py` - Create new file

5. **Test:**
   ```bash
   # Mark a book as featured
   curl -X PATCH http://localhost:8000/api/v1/catalog/1/feature \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"is_featured": true, "featured_order": 1}'

   # Get featured books
   curl http://localhost:8000/api/v1/discovery/featured

   # Get trending books
   curl http://localhost:8000/api/v1/discovery/trending?days=30
   ```

## Benefits of This Approach

### For Users
- ✅ Discover books they might have missed
- ✅ See what's popular/trending
- ✅ Browse curated collections by theme
- ✅ Trust staff recommendations

### For Staff
- ✅ Easy to feature books (just toggle a flag)
- ✅ Create themed collections for events
- ✅ Track which staff member featured what
- ✅ Time-limited featured items (auto-expire)

### For System
- ✅ Fast queries (indexed boolean fields)
- ✅ Flexible collections (any theme, any time)
- ✅ Dynamic trending (always current)
- ✅ No manual trending management needed

## Data Flow Examples

### Featuring a Book
```
Staff clicks "Feature This Book"
  → PATCH /catalog/123/feature
  → Update catalog_items SET is_featured=true, featured_by_id=1
  → Frontend refreshes featured section
```

### Creating a Collection
```
Staff creates "Summer Reading 2026" collection
  → POST /admin/collections {name: "Summer Reading 2026", type: "seasonal"}
  → INSERT INTO collections
  → Staff adds books to collection
  → POST /admin/collections/5/items {catalog_item_id: 123}
  → INSERT INTO collection_items
  → Users see new collection on homepage
```

### Calculating Trending
```
User visits /discovery/trending
  → Query checkouts (last 30 days) + active holds
  → Calculate trending_score per book
  → Sort by score DESC
  → Return top 20 books
  → Cache result for 6 hours
```

## Database Schema Visualization

```
catalog_items (UPDATED)
├── id
├── title, author, isbn (existing fields)
├── is_featured ← NEW
├── is_staff_pick ← NEW
├── featured_until ← NEW
├── featured_order ← NEW
├── featured_note ← NEW
├── featured_at ← NEW
└── featured_by_id ← NEW (FK to users)

collections (NEW TABLE)
├── id
├── name ("BookTok Favorites")
├── slug ("booktok-favorites")
├── collection_type ("booktok")
├── is_public, is_active
├── display_order
└── created_by_id (FK to users)

collection_items (NEW TABLE)
├── id
├── collection_id (FK to collections)
├── catalog_item_id (FK to catalog_items)
├── item_order
├── curator_note
└── added_by_id (FK to users)

checkouts (EXISTING - USE FOR TRENDING)
├── id
├── item_id (FK to catalog_items)
├── checked_out_at
└── status

holds (EXISTING - USE FOR TRENDING)
├── id
├── item_id (FK to catalog_items)
└── status
```

## Next Steps

Choose one:

### Option A: Full Implementation (Recommended)
Follow the complete guide in `FEATURED_TRENDING_IMPLEMENTATION_REPORT.md`

**Time Estimate:** 15-17 hours
**Delivers:** Featured flags + Collections + Trending + Admin UI

### Option B: Minimal Implementation (Quick Start)
Just add `is_featured` and `is_staff_pick` flags

**Time Estimate:** 2-3 hours
**Delivers:** Basic featured/staff picks only

### Option C: Collections Only
Skip flags, just implement collections system

**Time Estimate:** 8-10 hours
**Delivers:** Flexible curated collections

### Option D: Trending Only
Just implement dynamic trending from checkout data

**Time Estimate:** 3-4 hours
**Delivers:** Real-time trending books list

## Questions?

Refer to:
- **Implementation details:** `FEATURED_TRENDING_IMPLEMENTATION_REPORT.md`
- **SQL examples:** `EXAMPLE_schema_changes.sql`
- **Migration template:** `EXAMPLE_add_featured_trending_migration.py`

## Conclusion

**The featured/trending system DOES NOT exist.** This report provides everything needed to implement it:

- ✓ Schema design
- ✓ Migration files
- ✓ Model code
- ✓ API endpoint code
- ✓ SQL examples
- ✓ Usage examples
- ✓ Implementation timeline

All code is ready to use - just need to apply the changes!
