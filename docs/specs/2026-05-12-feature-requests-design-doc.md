<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Feature Requests Design Doc — Five Proposals

Five candidate features for L/30, each scoped to fit the existing stack
(FastAPI + pgvector + Redis + React) with minimal new infrastructure.
Each section is intentionally short — enough to estimate, not enough
to skip a review.

**Date:** 2026-05-12
**Status:** Draft / Request for Comment
**Owner:** TBD per feature
**Branch:** `claude/feature-requests-blHl4`

---

## 1. Semantic Catalog Search

**Goal:** Add concept- and typo-tolerant search to the public catalog,
so "books about grief" returns bereavement nonfiction even if the word
"grief" never appears in a record.

### What changes

| Area | Change |
|------|--------|
| DB | New column `catalog_items.embedding VECTOR(384)` (pgvector, indexed `ivfflat`). Migration is schema-only; backfill runs as a separate data migration. |
| Backend | New `backend/app/services/embedding_service.py` wrapping a small sentence-transformer (e.g. `all-MiniLM-L6-v2`) called at item create/update. New endpoint `GET /api/v1/catalog/semantic-search?q=...` returning ranked hits. |
| Cache | Query-embedding cache in Redis, key `embed:q:<sha256(q)>`, TTL 1h. Item embeddings are persisted in Postgres, not Redis. |
| Frontend | "Did you mean?" suggestion strip above existing keyword results; full semantic mode behind a toggle for v1. |

### Open questions
- Run the encoder inside the backend image, or split to a sidecar? Sidecar is cleaner but adds a container to `docker-compose.prod.yml` (see container rules in CLAUDE.md).
- Re-rank semantic hits with BM25, or keep them in a separate column on the results page?

### Out of scope (v1)
- Multilingual embeddings (i18n is a fast follow).
- Image/cover-art search.

---

## 2. Patron Reading Dashboard ("Your Year in Books")

**Goal:** Give patrons a personal stats page summarizing their checkouts —
streaks, genre breakdowns, pages read, top authors — plus a shareable
year-end card.

### What changes

| Area | Change |
|------|--------|
| Backend | New `backend/app/services/reading_stats_service.py` aggregating `checkouts`, `holds`, `catalog_items`. Endpoint `GET /api/v1/me/reading-stats?range=year|all`. |
| DB | No new tables. Materialized view `mv_patron_reading_year` refreshed nightly via existing job runner. |
| Frontend | New `frontend/src/pages/MyReadingPage.tsx` with asymmetric editorial layout per design mandates (DM Serif headlines, sage/earth palette, exponential ease-out on cards). |
| Sharing | Server-rendered PNG via Pillow at `/api/v1/me/reading-stats/card.png`, gated by an opt-in toggle in patron settings. |

### Privacy
- Aggregations only — no exposure of individual checkout records in the share card.
- Honor existing patron "private history" preference; if set, the dashboard shows only totals, no titles or covers.
- Writes one `ops_audit` row when the share card is generated.

### Out of scope (v1)
- Cross-patron comparisons or leaderboards.
- Recommendations (covered indirectly by feature 1).

---

## 3. Hold-Queue ETA Predictions

**Goal:** Replace "position 7 in queue" with "estimated pickup: May 28 –
Jun 4." Surfaces in patron holds list and notifications.

### What changes

| Area | Change |
|------|--------|
| Backend | New `backend/app/services/hold_eta_service.py`. ETA = function of (queue position, copies available, median loan duration for this item class over trailing 90 days, current overdue rate). Returns a date range, not a point estimate. |
| API | Extend `GET /api/v1/holds/me` to include `eta_window: {earliest, latest, confidence}`. |
| Caching | Per-item median loan duration cached in Redis with 24h TTL, key `eta:loan_med:<item_id>`. Recomputed nightly. |
| Frontend | Holds list shows the window as a chip; tooltip explains "based on recent return patterns." |
| Notifications | Existing hold-ready email gains a "we expect this around <range>" line when ETA confidence >= medium. |

### Confidence tiers
- **High**: >= 10 historical loans in trailing 90d and queue depth <= copies × 3.
- **Medium**: 3–9 historical loans, or queue depth in the next tier.
- **Low / hidden**: fewer than 3 historical loans — fall back to current "position N" UI.

### Out of scope (v1)
- ML model. Heuristic only for v1; revisit if confidence distribution is poor.

---

## 4. Staff "Quiet Hours" Mode

**Goal:** A per-librarian toggle that batches non-urgent notifications,
defers low-priority audit writes, and suppresses webhook fires until
end-of-shift. Reduces noise during cataloging or shelf-reading.

### What changes

| Area | Change |
|------|--------|
| DB | New table `staff_quiet_hours` (user_id, started_at, ends_at, scope JSON). Idempotent seed not required. |
| Backend | New `backend/app/services/quiet_hours_service.py` exposing `is_quiet(user_id)` and `enqueue_deferred(event)`. Notification dispatcher consults it before sending. |
| Queue | Deferred events written to a Redis sorted set keyed by `quiet:queue:<user_id>` with score = scheduled send time. A small worker flushes at `ends_at`. |
| Audit | Every quiet-hours session writes start/end events to `ops_audit`. Financial/auth events bypass quiet hours entirely. |
| Frontend | Staff portal header gets a moon icon + duration picker (30m / 2h / until end of shift / custom). |

### What never gets deferred
- Hold-shelf expirations, overdue escalations, security alerts, payment failures, anything originating from `audit_log_event()` (financial + auth).
- Patron-facing notifications are unaffected — this only suppresses staff-side noise.

### Out of scope (v1)
- Team-wide quiet hours (per-branch).
- Calendar integration.

---

## 5. Interlibrary Loan (ILL) Workflow

**Goal:** Let patrons request items L/30 doesn't own; give staff a
kanban-style queue to source, receive, and notify.

### What changes

| Area | Change |
|------|--------|
| DB | New tables `ill_requests`, `ill_request_events`. Status enum (`REQUESTED`, `APPROVED`, `SOURCED`, `RECEIVED`, `READY_FOR_PICKUP`, `RETURNED`, `CANCELLED`, `REJECTED`) follows enum rules in CLAUDE.md: lowercase values, `EnumColumn()`, unique name `IllRequestStatus`. |
| Backend | New router `backend/app/api/v1/ill.py` for patron submit + staff transitions. Optional OCLC/WorldCat lookup behind a feature flag — config-driven, off by default. |
| Audit | Status transitions write to `ops_audit`. If a fee is collected, also write through `audit_log_event()` (financial path). |
| Frontend | Patron: "Request from another library" form on catalog 404 / no-results page. Staff: new `IllQueuePage.tsx` with kanban columns matching the status enum. |
| Notifications | Reuses existing notification service; patron gets emails at `APPROVED`, `READY_FOR_PICKUP`, and `RETURNED`. |

### Cascades and lifecycle
- `ill_requests` → `ill_request_events`: `cascade="all, delete-orphan"` (true composite).
- `ill_requests.patron_id`: `ondelete="SET NULL"` (request log survives patron deletion for accounting).
- `ill_requests.fulfilled_by_user_id`: `ondelete="SET NULL"`.

### Out of scope (v1)
- Reciprocal lending (us shipping out to other libraries). Inbound only.
- Automated OCLC requesting — staff still places the actual request out-of-band.

---

## Rollout order (suggested)

| Order | Feature | Rationale |
|-------|---------|-----------|
| 1 | Hold ETAs (#3) | Pure backend + small UI; highest patron-visible value per LOC. |
| 2 | Reading Dashboard (#2) | No new infra, exercises design system. |
| 3 | Quiet Hours (#4) | Internal-only, low blast radius, useful staff QoL. |
| 4 | Semantic Search (#1) | Needs encoder infra decision before commit. |
| 5 | ILL (#5) | Largest scope; benefits from semantic search landing first (it powers the "we don't have it — request it?" hand-off). |

---

## Cross-cutting requirements

- **Enums**: every new enum uses lowercase values and `EnumColumn()`; run `python scripts/check_drift.py --check enum_sync` after.
- **Schemas**: after Pydantic changes, run `cd frontend && npm run api:generate`.
- **Transactions**: services flush; only background workers (quiet-hours flusher, embedding backfill, MV refresh) commit explicitly via `get_async_session()`.
- **Design tokens**: no raw Tailwind grays; use `lsc-*`, `earth-*`, `sage-*`, `status-*`, `category-*`. Exponential ease-out for transitions.
- **Rate limiting**: stays disabled — do not re-enable in any of these features.
