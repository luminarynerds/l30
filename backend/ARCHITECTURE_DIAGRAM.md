# Featured/Trending Books System - Architecture Diagram

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            FRONTEND / USER INTERFACE                     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  📱 Homepage                    👤 Patron View         🔧 Staff Admin   │
│  ├─ Featured Carousel           ├─ Browse Collections  ├─ Feature Books │
│  ├─ Trending Section            ├─ Staff Picks         ├─ Manage Picks  │
│  ├─ Staff Picks                 └─ Trending Now        └─ Create Lists  │
│  └─ Collections Grid                                                     │
│                                                                          │
└────────────────┬────────────────────────────────┬────────────────────────┘
                 │                                │
                 │ HTTP/REST API                  │
                 ▼                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          API LAYER (FastAPI)                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  📡 /api/v1/discovery/              🔐 /api/v1/catalog/ (admin)        │
│  ├─ GET /featured                   ├─ PATCH /{id}/feature              │
│  ├─ GET /staff-picks                ├─ PATCH /{id}/staff-pick           │
│  ├─ GET /trending?days=30           └─ ...                              │
│  ├─ GET /collections                                                     │
│  └─ GET /collections/{id}/items     🔐 /api/v1/admin/collections/      │
│                                     ├─ POST / (create)                   │
│                                     ├─ POST /{id}/items (add books)     │
│                                     └─ ...                               │
│                                                                          │
└────────────────┬────────────────────────────────────────────────────────┘
                 │
                 │ SQLAlchemy ORM
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       DATABASE LAYER (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  📚 catalog_items (UPDATED)         📦 collections (NEW)                │
│  ├─ id, title, author               ├─ id, name, slug                   │
│  ├─ isbn, publisher                 ├─ collection_type                  │
│  ├─ is_featured ← NEW               ├─ is_public, is_active             │
│  ├─ is_staff_pick ← NEW             ├─ display_order                    │
│  ├─ featured_until ← NEW            └─ created_by_id (FK)               │
│  ├─ featured_order ← NEW                                                 │
│  ├─ featured_note ← NEW             🔗 collection_items (NEW)           │
│  ├─ featured_at ← NEW               ├─ id                               │
│  └─ featured_by_id ← NEW (FK)       ├─ collection_id (FK)               │
│                                     ├─ catalog_item_id (FK)              │
│  🔄 checkouts (EXISTING)            ├─ item_order                        │
│  ├─ id, item_id                     ├─ curator_note                     │
│  ├─ checked_out_at                  └─ added_by_id (FK)                 │
│  └─ status                                                               │
│                                     👥 users (EXISTING)                  │
│  📝 holds (EXISTING)                ├─ id, email                         │
│  ├─ id, item_id                     ├─ first_name, last_name            │
│  ├─ created_at                      └─ role                             │
│  └─ status                                                               │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### Flow 1: Staff Features a Book

```
┌──────────┐
│  Staff   │
│  User    │
└─────┬────┘
      │
      │ 1. Clicks "Feature This Book"
      ▼
┌─────────────────┐
│  Admin UI       │
│  Feature Form   │
└────────┬────────┘
         │
         │ 2. PATCH /catalog/123/feature
         │    {is_featured: true, order: 1}
         ▼
┌────────────────────┐
│  API Endpoint      │
│  catalog.py        │
│  - Verify staff    │
│  - Update item     │
└────────┬───────────┘
         │
         │ 3. UPDATE catalog_items
         │    SET is_featured=true,
         │        featured_by_id=1,
         │        featured_at=NOW()
         ▼
┌────────────────────┐
│  Database          │
│  catalog_items     │
│  [Record Updated]  │
└────────┬───────────┘
         │
         │ 4. Return updated item
         ▼
┌────────────────────┐
│  Frontend          │
│  Updates UI        │
│  Shows checkmark ✓ │
└────────────────────┘
```

### Flow 2: User Views Featured Books

```
┌──────────┐
│  Patron  │
│  User    │
└─────┬────┘
      │
      │ 1. Visits homepage
      ▼
┌─────────────────┐
│  Frontend       │
│  Homepage.tsx   │
└────────┬────────┘
         │
         │ 2. GET /discovery/featured
         ▼
┌────────────────────┐
│  API Endpoint      │
│  discovery.py      │
│  - Query featured  │
│  - Order by order  │
└────────┬───────────┘
         │
         │ 3. SELECT * FROM catalog_items
         │    WHERE is_featured=true
         │    AND (featured_until IS NULL
         │         OR featured_until > NOW())
         │    ORDER BY featured_order
         ▼
┌────────────────────┐
│  Database          │
│  Returns 3 books   │
└────────┬───────────┘
         │
         │ 4. Return JSON response
         ▼
┌────────────────────┐
│  Frontend          │
│  Renders carousel  │
│  [Book] [Book] [Book]
└────────────────────┘
```

### Flow 3: Trending Calculation (Dynamic)

```
┌──────────┐
│  User    │
└─────┬────┘
      │
      │ 1. Clicks "Trending Now"
      ▼
┌─────────────────┐
│  Frontend       │
└────────┬────────┘
         │
         │ 2. GET /discovery/trending?days=30
         ▼
┌────────────────────┐
│  API Endpoint      │
│  discovery.py      │
│  - Calculate score │
└────────┬───────────┘
         │
         │ 3. Complex JOIN query:
         │    SELECT ci.*,
         │      (COUNT(checkouts) * 2 +
         │       COUNT(holds)) as score
         │    FROM catalog_items ci
         │    LEFT JOIN checkouts c
         │      ON c.item_id = ci.id
         │      AND c.checked_out_at >= NOW() - 30 days
         │    LEFT JOIN holds h
         │      ON h.item_id = ci.id
         │      AND h.status = 'pending'
         │    GROUP BY ci.id
         │    ORDER BY score DESC
         │    LIMIT 20
         ▼
┌────────────────────────────────┐
│  Database                      │
│  - Scans recent checkouts      │
│  - Counts active holds         │
│  - Calculates trending_score   │
│  - Returns sorted results      │
└────────┬───────────────────────┘
         │
         │ 4. Return with scores:
         │    [
         │      {title: "Book A", score: 56},
         │      {title: "Book B", score: 42},
         │      ...
         │    ]
         ▼
┌────────────────────┐
│  Frontend          │
│  Shows trending    │
│  with 🔥 icons     │
│  by popularity     │
└────────────────────┘

OPTIMIZATION: Cache results for 6-12 hours
             ↓
           Redis/Memory Cache
             ↓
           Serve cached data
           until next refresh
```

### Flow 4: Creating a Collection

```
┌──────────┐
│  Staff   │
└─────┬────┘
      │
      │ 1. Clicks "Create Collection"
      ▼
┌─────────────────┐
│  Admin UI       │
│  Collection Form│
└────────┬────────┘
         │
         │ 2. POST /admin/collections
         │    {
         │      name: "BookTok Favorites",
         │      type: "booktok",
         │      description: "..."
         │    }
         ▼
┌────────────────────┐
│  API Endpoint      │
│  collections.py    │
│  - Create record   │
└────────┬───────────┘
         │
         │ 3. INSERT INTO collections
         ▼
┌────────────────────┐
│  Database          │
│  collections table │
│  [New record: id=5]│
└────────┬───────────┘
         │
         │ 4. Staff adds books
         │    POST /admin/collections/5/items
         │    {catalog_item_id: 123}
         ▼
┌────────────────────┐
│  Database          │
│  collection_items  │
│  [Links created]   │
└────────┬───────────┘
         │
         │ 5. Collection is public
         │    Users can now browse it
         ▼
┌────────────────────┐
│  Patron sees:      │
│  📚 BookTok        │
│     Favorites      │
│  └─ 15 books       │
└────────────────────┘
```

## Database Relationships

```
┌──────────────┐          ┌──────────────────┐
│    users     │          │  catalog_items   │
│  (existing)  │          │    (updated)     │
├──────────────┤          ├──────────────────┤
│ id (PK)      │◄────┐    │ id (PK)          │
│ email        │     │    │ title            │
│ first_name   │     │    │ author           │
│ last_name    │     │    │ isbn             │
│ role         │     │    │ ...              │
└──────────────┘     │    │ is_featured      │◄────┐
                     │    │ is_staff_pick    │     │
                     │    │ featured_by_id ──┘     │
                     │    │ featured_until   │     │
                     │    └──────────────────┘     │
                     │                             │
                     │    ┌──────────────────┐     │
                     │    │   collections    │     │
                     │    │      (new)       │     │
                     │    ├──────────────────┤     │
                     │    │ id (PK)          │     │
                     │    │ name             │     │
                     │    │ slug (UNIQUE)    │     │
                     │    │ collection_type  │     │
                     └────┼─ created_by_id   │     │
                          └────────┬─────────┘     │
                                   │               │
                                   │ 1:N           │
                                   │               │
                          ┌────────▼─────────┐     │
                          │ collection_items │     │
                          │      (new)       │     │
                          ├──────────────────┤     │
                          │ id (PK)          │     │
                          │ collection_id ───┘     │
                          │ catalog_item_id ───────┘
                          │ item_order       │
                          │ curator_note     │
                          └──────────────────┘

       Used for trending calculation:

┌──────────────┐          ┌──────────────────┐
│   checkouts  │          │      holds       │
│  (existing)  │          │   (existing)     │
├──────────────┤          ├──────────────────┤
│ id (PK)      │          │ id (PK)          │
│ item_id ─────┼──┐       │ item_id ─────────┼──┐
│ checked_out_at│  │       │ status           │  │
│ status       │  │       │ created_at       │  │
└──────────────┘  │       └──────────────────┘  │
                  │                             │
                  └─────────┬───────────────────┘
                            │
                            │ Both FK to
                            ▼
                   ┌──────────────────┐
                   │  catalog_items   │
                   └──────────────────┘
```

## Component Interaction Matrix

```
┌────────────────────┬──────────┬──────────┬───────────┬─────────────┐
│ Component          │ Featured │ Trending │ Staff Pick│ Collections │
├────────────────────┼──────────┼──────────┼───────────┼─────────────┤
│ catalog_items      │    ✓     │    -     │     ✓     │      ✓      │
│ collections        │    -     │    -     │     -     │      ✓      │
│ collection_items   │    -     │    -     │     -     │      ✓      │
│ checkouts          │    -     │    ✓     │     -     │      -      │
│ holds              │    -     │    ✓     │     -     │      -      │
│ users              │    ✓     │    -     │     ✓     │      ✓      │
└────────────────────┴──────────┴──────────┴───────────┴─────────────┘

Legend:
✓ = Used by this feature
- = Not used by this feature
```

## API Endpoint Map

```
Public Endpoints (No Auth):
├─ GET  /api/v1/discovery/featured
├─ GET  /api/v1/discovery/staff-picks
├─ GET  /api/v1/discovery/trending
├─ GET  /api/v1/discovery/collections
└─ GET  /api/v1/discovery/collections/{id}/items

Staff Endpoints (STAFF+ role required):
├─ PATCH /api/v1/catalog/{id}/feature
├─ PATCH /api/v1/catalog/{id}/staff-pick
├─ POST  /api/v1/admin/collections
├─ PATCH /api/v1/admin/collections/{id}
├─ DELETE /api/v1/admin/collections/{id}
├─ POST  /api/v1/admin/collections/{id}/items
└─ DELETE /api/v1/admin/collections/{id}/items/{item_id}
```

## State Machine: Featured Item Lifecycle

```
     ┌──────────────┐
     │   Created    │
     │  is_featured │
     │    = false   │
     └──────┬───────┘
            │
            │ Staff clicks "Feature"
            │ PATCH /catalog/{id}/feature
            ▼
     ┌──────────────┐
     │   Featured   │
     │  is_featured │──┐
     │    = true    │  │ featured_until set
     └──────┬───────┘  │
            │          │
            │          │ Cron job checks
            │◄─────────┘ if expired
            │
            │ featured_until < NOW()
            │ OR staff un-features
            ▼
     ┌──────────────┐
     │ Not Featured │
     │  is_featured │
     │    = false   │
     └──────────────┘
```

## Caching Strategy

```
┌────────────────────────────────────────────────────┐
│                    Cache Layers                    │
├────────────────────────────────────────────────────┤
│                                                    │
│  Featured Books                                    │
│  ├─ TTL: 1 hour                                    │
│  ├─ Invalidate: When staff features/un-features   │
│  └─ Key: "discovery:featured"                     │
│                                                    │
│  Staff Picks                                       │
│  ├─ TTL: 6 hours                                   │
│  ├─ Invalidate: When staff picks change           │
│  └─ Key: "discovery:staff-picks"                  │
│                                                    │
│  Trending Books                                    │
│  ├─ TTL: 12 hours                                  │
│  ├─ Invalidate: Time-based                        │
│  └─ Key: "discovery:trending:30d"                 │
│                                                    │
│  Collections List                                  │
│  ├─ TTL: 1 hour                                    │
│  ├─ Invalidate: When collection created/deleted   │
│  └─ Key: "discovery:collections"                  │
│                                                    │
│  Collection Items                                  │
│  ├─ TTL: 30 minutes                                │
│  ├─ Invalidate: When items added/removed          │
│  └─ Key: "discovery:collection:{id}:items"        │
│                                                    │
└────────────────────────────────────────────────────┘
```

## File Structure

```
/opt/lsc/backend/
├─ app/
│  ├─ models/
│  │  ├─ catalog.py (UPDATE: add featured fields)
│  │  └─ collection.py (NEW: Collection, CollectionItem)
│  │
│  ├─ schemas/
│  │  ├─ catalog.py (UPDATE: add featured fields)
│  │  └─ collection.py (NEW: collection schemas)
│  │
│  └─ api/v1/
│     ├─ catalog.py (UPDATE: add admin endpoints)
│     └─ discovery.py (NEW: public discovery endpoints)
│
├─ alembic/versions/
│  └─ XXXXXX_add_featured_trending.py (NEW: migration)
│
└─ Documentation (Generated):
   ├─ README_FEATURED_TRENDING.md (Start here!)
   ├─ FEATURED_TRENDING_SUMMARY.md (Quick reference)
   ├─ FEATURED_TRENDING_IMPLEMENTATION_REPORT.md (Complete guide)
   ├─ EXAMPLE_add_featured_trending_migration.py (Migration template)
   ├─ EXAMPLE_schema_changes.sql (SQL reference)
   └─ ARCHITECTURE_DIAGRAM.md (This file)
```

## Summary

This architecture provides:

✅ **Simple featured flags** - Quick wins for highlighting books
✅ **Flexible collections** - Unlimited themed lists
✅ **Dynamic trending** - Real-time popularity based on circulation
✅ **Scalable design** - Indexed fields, cacheable queries
✅ **Staff control** - Easy admin interface
✅ **User discovery** - Multiple ways to find books

The system integrates seamlessly with existing infrastructure while adding powerful discovery features!
