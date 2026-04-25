# Indie Ebook Catalog Linkage & Demand Momentum — Design Spec

**Date:** 2026-03-29
**Status:** Approved
**Scope:** Link indie ebooks to catalog items so holds and demand momentum work naturally

## Overview

Indie ebooks live in `indie_ebooks` but holds operate on `catalog_items`. The `catalog_item_id` FK already exists on `IndieEbook` but is never populated. This spec bridges the gap: auto-create catalog items on approval, sync status on borrow/return, fix demand momentum to query real holds, and enable patrons to place holds on indie ebooks.

## Section 1: Catalog Item Auto-Creation

When an indie ebook's `submission_status` transitions to `approved`, create a `CatalogItem` and set `indie_ebook.catalog_item_id`.

**Field mapping:**

| CatalogItem field | Source |
|---|---|
| `title` | `indie_ebook.title` |
| `author` | `indie_author.pen_name` |
| `item_type` | `"ebook"` |
| `status` | `"available"` |
| `isbn` | `indie_ebook.isbn` |
| `cover_url` | `indie_ebook.cover_url` |
| `description` | `indie_ebook.description` |
| `subjects` | `indie_ebook.subjects` |
| `publication_year` | `indie_ebook.publication_year` |
| `page_count` | `indie_ebook.page_count_estimate` |
| `barcode` | null |
| `location` | null |
| `call_number` | null |

**Hook point:** After staff sets `submission_status = approved` in the review endpoints, call `create_catalog_item_for_ebook(db, ebook)`.

**Unpublish:** If an ebook is later unpublished, set the linked catalog item's status to `withdrawn`. Don't delete — preserves hold history.

## Section 2: Status Sync on Borrow/Return

Two touch points in `IndieLendingService`:

**On borrow** (after incrementing `current_borrows`):
- If `ebook.available_copies == 0` → set `catalog_item.status = "checked_out"`
- Otherwise → leave as `"available"`

**On return** (after decrementing `current_borrows`):
- If `ebook.available_copies > 0` and catalog item status was `"checked_out"` → set back to `"available"`

No new service — just a few lines added to `borrow_ebook()` and `return_ebook()` in `IndieLendingService`.

## Section 3: Holds Integration

**Backend:** No changes to the holds endpoints. Holds already work on `catalog_item_id`. Indie ebooks now have one.

**Demand momentum fix:** `get_active_holds_count(db, ebook_id)` in `buy_now_service.py` currently queries `Hold.item_id == ebook_id` (wrong — ebook IDs don't match catalog item IDs). Fix to: look up the ebook's `catalog_item_id`, then query `Hold.item_id == catalog_item_id`.

**Frontend:** On the indie book detail page, when `available_copies == 0`:
- Show "Place Hold" button (calls standard holds API with `item_id = ebook.catalog_item_id`)
- Keep "Join Waitlist" as fallback if `catalog_item_id` is null (shouldn't happen for approved ebooks, but defensive)

**Catalog endpoints:** `/indie/catalog` already returns `demand_level` and `demand_progress`. Once the holds query is fixed, these reflect real hold-driven demand.

## Section 4: Backfill & Rollout

**Backfill script:** Runs inside the backend container.
- Query: `indie_ebooks WHERE submission_status = 'approved' AND catalog_item_id IS NULL`
- For each: create `CatalogItem` with the field mapping above, set `catalog_item_id`
- After: run `setval('catalog_items_id_seq', (SELECT max(id) FROM catalog_items))` to fix sequence
- Log count

**Rollout order:**
1. Deploy backend (approval hook + sync + holds fix)
2. Run backfill script
3. Rebuild frontend (hold button)
4. Verify: place a hold on an indie ebook, confirm demand badge updates

**No migration needed** — `catalog_item_id` column and `catalog_items` table already exist.

## Out of Scope

- Changing the access/subscription model (residents borrow free, non-residents need Indie Card — unchanged)
- Account page unification (OverDrive + indie + physical)
- Hold notifications specific to indie ebooks
- Waitlist → hold migration (both systems coexist)
