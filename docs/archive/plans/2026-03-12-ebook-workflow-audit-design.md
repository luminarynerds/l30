# Ebook Workflow Audit & Fixes — Design Plan

**Date:** 2026-03-12
**Scope:** End-to-end audit of all 5 ebook workflows in L30, with fixes for 15 identified issues
**Goal:** Every ebook workflow fully connected, circ-logged, and modular enough for other libraries to fork

---

## Architecture Principle

Every fix is a **separate, independent change**. No fix depends on another fix being applied first, except where explicitly noted. Libraries forking L30 can cherry-pick only the fixes they need.

The one shared foundation is the `EbookCheckoutLog` table — but even that is optional. Each fix works without it; the log just adds unified circ stats on top.

---

## Foundation: EbookCheckoutLog Table

**File:** `backend/app/models/ebook_checkout_log.py`
**Utility:** `backend/app/utils/ebook_checkout_log.py`

### Model

```
EbookCheckoutLog
  id              - BigInteger, primary key, autoincrement
  user_id         - Integer, FK to users.id, indexed
  source          - VARCHAR(20): 'metislib', 'indie', 'vault' (validated in Python, not DB enum)
  source_ref_id   - Integer, nullable (MetisLib access_id, IndieEbookBorrow.id, DigitalAccessCard.id)
  ebook_title     - VARCHAR(500), denormalized for reporting
  ebook_author    - VARCHAR(300), denormalized for reporting
  action          - VARCHAR(20): 'borrow', 'return', 'hold', 'download', 'purchase'
  recorded_at     - DateTime with timezone, default=utc_now, indexed
  metadata        - JSONB, nullable (download_url, access_token, tier, price, etc.)
```

### Indexes
- `ix_ebook_log_user_recorded` on (user_id, recorded_at DESC)
- `ix_ebook_log_source_action_recorded` on (source, action, recorded_at DESC)

### Design Decisions
- VARCHAR over Postgres ENUM for source/action — no migration needed to add new providers
- Denormalized title/author — avoids cross-system joins for reports
- JSONB metadata — flexible for different ebook providers
- Append-only log pattern — fast writes, no row contention
- No FKs to external systems — MetisLib IDs, indie IDs, and vault IDs coexist safely
- Partitionable by recorded_at if table grows large

### Utility Helper

```python
# utils/ebook_checkout_log.py
async def log_ebook_event(
    db: AsyncSession,
    user_id: int,
    source: str,       # 'metislib' | 'indie' | 'vault'
    action: str,       # 'borrow' | 'return' | 'hold' | 'download' | 'purchase'
    ebook_title: str,
    ebook_author: str = "",
    source_ref_id: int | None = None,
    metadata: dict | None = None,
) -> None:
```

---

## Critical Fixes

### Fix 1: Download URL Mismatch (IndieMyBorrowsPage)

**Problem:** Frontend builds download href using borrow `id` (integer), backend expects `access_token` (32-char string).

**Files:**
- `backend/app/schemas/indie_author.py` — Add `access_token: str` to `ActiveBorrowResponse`
- `backend/app/api/v1/indie/lending.py` — Include `access_token=b.access_token` in `get_active_borrows()` response
- `frontend/src/pages/IndieMyBorrowsPage.tsx` — Add `access_token` to interface, change download href to use it

### Fix 2: Remove MetisLib Branches from Vault

**Problem:** `vault.py` calls `client.create_vault_order()` which doesn't exist on MetisLib client. Crashes with AttributeError.

**Rationale:** Indie Vault is a local revenue feature. Other libraries will have their own vault. It should never proxy to MetisLib.

**Files:**
- `backend/app/api/v1/indie/vault.py` — Remove `if settings.metislib_enabled` branches from `create_order()` and `list_orders()`. Always use local `DigitalAccessService`.

### Fix 3: Subscription Enforcement During Indie Borrow

**Problem:** Borrow endpoint never checks `EbookAccessCard` limits. Out-of-county patrons can borrow without a subscription. Monthly counters never increment.

**Approach:** Query `EbookAccessCard` directly in the borrow flow. Use lazy reset pattern for monthly counter (no cron job).

**Logic:**
1. Query active `EbookAccessCard` for user
2. If card exists: check `can_borrow`, check monthly limits, increment counters on success
3. If no card: check `user.is_resident` — if True, borrow freely (library privilege); if False, reject with "subscription required"
4. Lazy reset: if `month_reset_at` is in a previous calendar month, reset `borrows_this_month = 0` before checking

**Files:**
- `backend/app/services/indie_ebook_service.py` — Add access card check + counter increment to `IndieLendingService.borrow_ebook()`

**Also fixes:** Issue #15 (monthly reset) — lazy reset pattern eliminates the need for a background job.

### Fix 4: Remove MetisLib Branches from Indie Lending

**Problem:** `indie/lending.py:borrow_ebook()` routes borrows through MetisLib when enabled, but creates no local record. "My Indie Books" shows empty.

**Rationale:** MetisLib borrows should only go through `metislib_ebooks.py`. Indie lending should only handle local indie ebooks. Mixing them creates FK conflicts (`IndieEbookBorrow.ebook_id` can't hold a MetisLib catalog ID).

**Files:**
- `backend/app/api/v1/indie/lending.py` — Remove `if settings.metislib_enabled` branches from `borrow_ebook()`, `get_active_borrows()`, `return_ebook()`, `join_waitlist()`, and `download_ebook()`. Always use local indie lending logic.

**Also fixes:** Issue #13 (duplicate code in `get_active_borrows()`) — both branches were identical, now there's only one path.

### Fix 5: Navigate to Non-Existent Route After Subscription Purchase

**Problem:** `IndieVaultSubscriptionPage.tsx` navigates to `/indie/vault/cards` which doesn't exist.

**Phase 1 (immediate):**
- `frontend/src/pages/IndieVaultSubscriptionPage.tsx` — Change navigate target to `/indie/my-borrows`

**Phase 2 (with Fix 10):**
- Change navigate target to `/indie/vault/my-subscription` once that page exists

---

## Moderate Fixes

### Fix 6: Circ Logging Writes

**Depends on:** Foundation (`EbookCheckoutLog` table + utility)

**Files:**
- `backend/app/api/v1/metislib_ebooks.py` — Add log writes to `borrow_ebook()`, `return_ebook()`, `get_download_url()`
- `backend/app/api/v1/indie/lending.py` — Add log writes to `borrow_ebook()`, `return_ebook()`, `download_ebook()`
- `backend/app/api/v1/indie/vault.py` — Add log write on approved order

### Fix 7: Return Button on MyEbooksPage

**Problem:** MetisLib ebook return exists in backend + API client but no UI on the patron's checkout list.

**Files:**
- `frontend/src/pages/MyEbooksPage.tsx` — Add Return button to `CheckoutCard`, wire to `returnMetisLibEbook()` mutation

### Fix 8: ContentRating Type Mismatch

**Problem:** Frontend uses `general/teen/mature` as keys, backend sends `g/pg/t/m/r` etc.

**Files:**
- `frontend/src/utils/content-ratings.ts` — New shared constant mapping backend values to labels + colors
- `frontend/src/pages/IndieCatalogPage.tsx` — Import from shared constant, remove local definition
- `frontend/src/pages/IndieBookDetailPage.tsx` — Same

### Fix 9: Fetch Tiers from Backend

**Problem:** Subscription page hardcodes tier pricing instead of fetching from `GET /ebook-access-cards/tiers`.

**Files:**
- `frontend/src/pages/IndieVaultSubscriptionPage.tsx` — Add `useQuery` for tiers endpoint, keep hardcoded as fallback

### Fix 10: My Subscription Page

**Problem:** No page to view/cancel/renew subscription after purchase.

**Files:**
- `frontend/src/pages/IndieMySubscriptionPage.tsx` — New page showing card details, usage bar, cancel/renew buttons
- `frontend/src/routes/IndieRoutes.tsx` — Add route `vault/my-subscription`
- `frontend/src/pages/IndieVaultSubscriptionPage.tsx` — Update navigate target (Phase 2 of Fix 5)

### Fix 11: Vault Access Cards on MyCardsPage

**Problem:** No page to view purchased $20 digital access cards.

**Files:**
- `frontend/src/pages/IndieMyCardsPage.tsx` — Add "Your Ebook Access" section calling `GET /indie/vault/cards`

### Fix 12: Vault Download Endpoint

**Problem:** $20 digital access card doesn't grant file access.

**Approach:** New dedicated endpoint, separate from lending download. No download limits, no expiration.

**Files:**
- `backend/app/api/v1/indie/vault.py` — Add `GET /indie/vault/cards/{card_id}/download`
- `frontend/src/pages/IndieMyCardsPage.tsx` — Wire "Read" button to vault download endpoint

---

## Low Priority Fixes

### Fix 14: Mock Client Improvements

**Files:**
- `backend/app/services/metislib_mock.py` — Add missing fields to `get_patron_checkouts()`, track borrows in-memory during session

---

## Implementation Order

Recommended sequence (each step is independently deployable):

1. Foundation: `EbookCheckoutLog` model + utility
2. Fix 4: Remove MetisLib from indie lending (cleanup, unblocks other fixes)
3. Fix 2: Remove MetisLib from vault (cleanup)
4. Fix 1: Download URL mismatch (user-facing bug)
5. Fix 5: Fix navigate target (user-facing bug)
6. Fix 8: ContentRating alignment (user-facing bug)
7. Fix 3: Subscription enforcement (business logic)
8. Fix 6: Circ logging writes (uses foundation)
9. Fix 7: Return button on MyEbooksPage (UX)
10. Fix 9: Fetch tiers from backend (data accuracy)
11. Fix 10: My Subscription page (new feature)
12. Fix 12: Vault download endpoint (new feature)
13. Fix 11: Vault cards section (new feature)
14. Fix 14: Mock client improvements (DX)

**Total: ~12 files modified, ~4 new files created**
