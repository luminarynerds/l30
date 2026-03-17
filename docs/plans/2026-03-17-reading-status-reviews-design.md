# Reading Status & Reviews Design

**Date:** 2026-03-17
**Status:** Approved

## Overview

Add StoryGraph-like book tracking and review capabilities to L30. Staff write public reviews with ratings; patrons rate books (stars only) and keep private reading notes. Patrons track books across 5 reading statuses.

## Design Decisions

- **Staff-driven reviews**: Only staff can write public review titles/bodies. Patrons contribute star ratings (aggregated) and private notes (visible only to themselves).
- **5-star rating scale**: Universal, simple, no granularity overkill.
- **5 default shelves**: Want to Read, Currently Reading, On Hold, Finished, Did Not Finish. No custom shelves — existing reading lists serve that purpose.
- **Shelves vs Lists**: A book has one *status* (shelf), but can appear in many *reading lists*. Clean separation.
- **Service layer pattern**: Business logic in service classes, routers stay thin. Portable to Atlas/MetisLib later.
- **Gamification**: Stats hooks in place (books finished, etc.) but no XP/badges yet — future integration.

## Data Model

### `reading_statuses` table

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| user_id | Integer FK(users) | CASCADE, indexed |
| catalog_item_id | Integer FK(catalog_items) | CASCADE, indexed |
| status | Enum | want_to_read, currently_reading, on_hold, finished, did_not_finish |
| started_at | DateTime(tz) | nullable, auto-set on currently_reading |
| finished_at | DateTime(tz) | nullable, auto-set on finished/did_not_finish |
| private_notes | Text | nullable, patron's personal journal |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

- Unique constraint: `(user_id, catalog_item_id)`

### `reviews` table

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| user_id | Integer FK(users) | CASCADE, indexed |
| catalog_item_id | Integer FK(catalog_items) | CASCADE, indexed |
| rating | Integer(1-5) | nullable |
| title | String(255) | nullable, staff only |
| body | Text | nullable, staff only |
| is_staff_review | Boolean | default false |
| is_published | Boolean | default false, staff reviews need explicit publish |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

- Unique constraint: `(user_id, catalog_item_id)`

## Backend

### Service Layer

**`backend/app/services/reading_status_service.py`**
- `get_user_statuses(db, user_id, status_filter?)` — query with optional filter
- `set_status(db, user_id, catalog_item_id, status)` — upsert, auto-timestamps on transitions
- `remove_status(db, user_id, catalog_item_id)` — delete
- `get_stats(db, user_id)` — counts per shelf, books finished this year

**`backend/app/services/review_service.py`**
- `upsert_review(db, user_id, catalog_item_id, rating, title?, body?, is_staff?)` — create/update, enforces staff-only fields
- `delete_review(db, user_id, catalog_item_id)` — remove
- `get_item_reviews(db, catalog_item_id)` — published staff reviews + aggregate rating
- `get_user_reviews(db, user_id)` — user's own ratings
- `get_staff_reviews(db, limit, offset)` — browse all published staff reviews
- `get_aggregate_rating(db, catalog_item_id)` — average + count

### API Endpoints

**Reading Status:**
- `GET /api/v1/reading-status` — list user's books, filterable by `?status=`
- `PUT /api/v1/reading-status/{catalog_item_id}` — set/update status
- `DELETE /api/v1/reading-status/{catalog_item_id}` — remove from shelves
- `GET /api/v1/reading-status/stats` — shelf counts, yearly stats

**Reviews & Ratings:**
- `PUT /api/v1/reviews/{catalog_item_id}` — upsert rating/review
- `DELETE /api/v1/reviews/{catalog_item_id}` — remove own rating/review
- `GET /api/v1/reviews/catalog-item/{catalog_item_id}` — staff reviews + aggregate for a book
- `GET /api/v1/reviews/me` — current user's ratings
- `GET /api/v1/reviews/staff` — all published staff reviews (browse)

## Frontend

### New Pages
- **`MyBooksPage.tsx`** — tabbed dashboard (Currently Reading, Want to Read, On Hold, Finished, DNF) with book cards, ratings, private notes
- **`StaffReviewsPage.tsx`** — browse all published staff reviews

### Modified Pages
- **`CatalogItemDetailPage.tsx`** — add reading status dropdown ("Add to shelf"), private notes textarea, star rating input, staff reviews section with aggregate rating
- **Search/browse components** — status indicator (colored dot/icon) and star rating on book cards

### New Hooks
- `useReadingStatus(catalogItemId?)` — fetch/set/remove reading status
- `useReviews(catalogItemId?)` — fetch aggregate + staff reviews, submit own rating

### New API Clients
- `services/readingStatus.ts` — fetch wrappers for reading status endpoints
- `services/reviews.ts` — fetch wrappers for review endpoints

### Patterns
- TanStack Query for data fetching
- Toast notifications for feedback
- `announceToScreenReader` for accessibility
- Same component patterns as existing favorites/reading lists

## Future Hooks
- Gamification integration (XP for finishing books, badges for milestones)
- MetisLib aggregate ratings in OPDS feed
- Atlas reuse via shared service layer
- Author AMA feature (separate design)
