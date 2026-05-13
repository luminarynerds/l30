<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# DB Brittleness Reduction — Adapter Readiness Spec

**Status:** draft
**Date:** 2026-05-13
**Owner:** sam
**Related:** [2026-05-13 librarian-agent adapter spec](../superpowers/specs/2026-05-13-l30-librarian-agent-spec.md)

## Why

The L30 schema has accumulated a class of brittleness that costs us every time
we wire up a new adapter (librarian-agent, exports, board-packet generator):

- **Branch as VARCHAR**: 30+ tables store the branch as a free-text string
  rather than `branch_id INTEGER REFERENCES branches(id)`. Strings have already
  drifted: the same physical branch is "Main Branch", "Main Library", "Main
  Circulation Desk", and plain "Main" across tables. Any cross-table join is
  unsafe.
- **Two item models**: legacy `catalog_items` and `bibframe_items` both exist;
  sync between them has a known column-mismatch bug. Adapters must choose one
  or hedge both.
- **Missing channel/state**: `messagechannel` enum is `email|sms`; librarian-
  agent already has `print_only` and `email_or_print` delivery modes with no
  way to land them. `patron_messages` has a `delivered` boolean but no
  `queued|sent|printed|failed` lifecycle.
- **No materialized last-activity on users**: every "lapsed patron" query
  recomputes MAX over checkouts + holds. Works for the dashboard, breaks for
  outreach criteria that need a single WHERE clause.
- **Program attendance scattered**: `programs` has `actual_attendance` but
  only 2 of 11 rows populated it; `program_sessions` exists but is rarely
  joined. Board packets fall back to "return 0 with a warning."
- **No range parameters on `/staff/patrons/statistics`**: schema can answer
  "new patrons in March 2026" but the endpoint is hard-coded to "this week"
  / "this month".
- **No flat hold-title view**: outreach templates that want "your hold for
  *Title* is ready" must do N+1 (patron → holds → bib).

This spec inventories the work, prioritizes, and breaks it into PR-sized
slices. Two of the seven items (#2, #5) are deliverable as additive
migrations in a single sitting; the rest need staged execution.

## Scope summary

| # | Title | Cost | Leverage | Order |
|---|-------|------|----------|-------|
| 1 | Branch FK normalization | High | High | Staged (4 phases) |
| 2 | Add Item model deprecation | High | High | Decision first, then staged |
| 3 | `print` channel + message status | Low | High | Ship now |
| 4 | `users.last_activity_at` | Med | Med | After #2 |
| 5 | `program_sessions` query path + attendance backfill | Med | Med | Code-only |
| 6 | Date-range params on `/staff/patrons/statistics` | Low | Med | Ship now |
| 7 | Patron-with-active-hold-title view | Low | Med | Ship after #2 |

## Item 1 — Branch FK normalization

### Current state (audit)

158 columns in `information_schema` match `%branch%` or `location`. Three
shapes appear:

**Shape A — already FK to `branches(id)`** (~60 columns, no work):
`branches`, `branch_closures`, `branch_hours`, `branch_settings`,
`branch_statistics`, `branch_item_copies`, `callout_coverage_requests`,
`childcare_sessions`, `community_metrics_snapshots`, `community_resource_hubs`,
`computers`, `evacuation_routes`, `events`, `fairness_policies`,
`first_aid_kit_locations`, `focus_time_settings`, `holds (pickup_location_id)`,
`ill_requests`, `leaderboards`, `media_response_protocols`,
`medical_emergency_alerts`, `offline_sync_sessions`, `outreach_statistics`,
`panic_alerts`, `parent_connection_groups`, `parent_onboarding_sessions`,
`parent_resource_guide_sections`, `payroll_export_batches`, `programs`,
`rally_points`, `rooms`, `schedule_balance_metrics`, `schedule_generations`,
`serial_issues`, `serial_subscriptions`, `setting_overrides`,
`shelf_reading_schedules`, `shelf_reading_sessions`,
`shift_constraint_violations`, `shift_preferences`, `shift_swap_listings`,
`signage_branch_content`, `signage_content`, `signage_display`,
`signage_display_branch`, `staff_scheduling_profiles`, `staff_shifts`,
`teen_volunteer_hour_logs`, `threat_alerts`, `threat_response_plans`,
`transit_requests`, `transit_shipments`, `unified_report_schedules`,
`users (home_branch_id, work_branch_id)`, `attendance_trends`,
`aed_locations`.

**Shape B — VARCHAR branch label, must become `branch_id` FK** (~40 columns,
real work):

| Table | Column | Backfill |
|-------|--------|----------|
| `bibframe_items` | `library_branch` | values: `Main` -> 7 |
| `eod_sessions` | `branch_location` NOT NULL | `Main Library` -> 7 |
| `eod_statistics` | `branch_location` NOT NULL | as above |
| `eod_templates` | `branch_location` NOT NULL | as above |
| `check_in_sessions` | `branch_location` NOT NULL | `Main Circulation Desk` -> 7; `Bookmobile` -> 10 |
| `check_in_statistics` | `branch_location` NOT NULL | as above |
| `check_in_results` | `destination_branch` | as above |
| `book_drops` | `branch_location` NOT NULL | per-row map needed |
| `circulation_statistics` | `branch_location` | `Main` -> 7 |
| `collection_statistics` | `branch_location` | as above |
| `computer_sessions` | `branch_location` | as above |
| `computer_usage_statistics` | `branch_location` | as above |
| `cipa_compliance_reports` | `branch_location` | as above |
| `database_access_logs` | `branch_location` | as above |
| `filter_bypass_requests` | `branch_location` | as above |
| `internet_policy_acceptances` | `branch_location` | as above |
| `lost_damaged_settings` | `branch_location` | as above |
| `patron_statistics` | `branch_location` | as above |
| `program_statistics` | `branch_location` | as above |
| `reference_statistics` | `branch_location` | as above |
| `statistical_reports` | `branch_location` | as above |
| `usage_statistics_settings` | `branch_location` | as above |
| `visit_counts` | `branch_location` | as above |
| `visit_statistics` | `branch_location` | as above |
| `computers` | `branch_name` (redundant; has branch_id) | drop column |
| `rooms` | `branch_name` (redundant; has branch_id) | drop column |
| `shelf_reading_schedules` | `location` NOT NULL (redundant; has branch_id) | drop column |
| `shelf_reading_sessions` | `location` NOT NULL (redundant; has branch_id) | drop column |
| `events` | `location` (free-form, may stay) | keep, label-only |
| `signage_event_promotion` | `target_branches` (CSV) | parse, normalize to junction table |
| `patron_notes` | `visible_to_branch_ids` (CSV string) | normalize to junction table |

**Shape C — `location` is a shelving/collection label, NOT a branch** (keep
as-is or, separately, FK to a future `shelving_locations` table):

`catalog_items.location` (`Library of Things`), `item_copies.location`
(`Main - Tech`, `Main - Nonfiction`, `Bookmobile`, etc. — branch+collection
pair; future `shelf_location_id` could split this), `events.location` (room
description), `program_sessions.location`, room/spatial labels on
`camera_systems`, `door_locks`, `safety_inspections`, etc.

`item_copies.location` is the borderline case: today every row encodes both
branch and collection in one string. If we move catalog adapters to use
`branch_id` directly, item_copies needs a `branch_id` FK as well, and the
shelving label stays as `shelf_location_label`. **Recommended**: add
`branch_id` FK; keep `location` as the shelving label; deprecate the embedded
branch prefix at the application layer.

### Canonical branch name map (for backfill)

| String found in DB | -> | branches.id | branches.name |
|--------------------|----|-------------|---------------|
| `Main`, `Main Branch`, `Main Library`, `Main Circulation Desk` | -> | 7 | Main Branch |
| `Elmdale`, `Elmdale Branch`, `NORTH1` | -> | 8 | Elmdale Branch |
| `Community Annex`, `SOUTH1`, `Annex` | -> | 9 | Community Annex |
| `Bookmobile`, `NORTH2` | -> | 10 | Bookmobile |

Backfill should be implemented as a temporary `branch_name_map(label TEXT
PRIMARY KEY, branch_id INT)` table seeded from the audit, then dropped after
migration completes.

### Phase plan

- **Phase 1 (additive, no risk):** Add `branch_id INTEGER REFERENCES
  branches(id)` alongside every VARCHAR branch column in Shape B. Leave the
  VARCHAR for now.
- **Phase 2 (data, idempotent):** Seed `branch_name_map`. Backfill every new
  `branch_id` column via the map. UPDATE statements; no schema change.
- **Phase 3 (reads):** Switch backend reads/queries to `branch_id`. Frontend
  display can still pull `branches.name` via join.
- **Phase 4 (cleanup):** ALTER COLUMN NOT NULL on `branch_id` (where the
  VARCHAR was NOT NULL); DROP the VARCHAR columns; drop `branch_name_map`.

Phase 1 alone unblocks adapters: they can write `branch_id` and read both.

### Out of scope here

- `shelving_locations` table to FK-ify `item_copies.location`. Worth doing,
  but separately.
- CSV-encoded `visible_to_branch_ids` / `target_branches` -> junction tables.
  Touches authorization paths; cut separately.

## Item 2 — Item model deprecation decision

### State

- `catalog_items` (legacy): ~95 columns. Used by the main catalog UI and most
  staff workflows.
- `bibframe_items` (BIBFRAME-aligned): only 1 row currently in prod
  (`library_branch = Main`). Sync service `sync_bibframe_to_catalog` has a
  known column-mismatch bug ([memory: project_l30_bibframe_activation]).

### Recommendation

**Keep `catalog_items` as the operational model. Reframe `bibframe_items` as
a read-only export view.**

Rationale:
- catalog_items is what every existing staff and patron flow reads.
- BIBFRAME alignment is valuable for export/interop, not for everyday
  circulation. Treating BIBFRAME as a derivable view eliminates the sync.
- One row in bibframe_items is not a real deployment; tearing out the sync
  service costs nothing in user-visible terms.

### Plan

1. Audit every backend reader of `bibframe_items` (`grep -rn bibframe_items
   /opt/l30/backend/app`). Most should be the sync service; some may be
   /api/v1/bibframe/* endpoints.
2. Replace the table with a SQL view: `CREATE VIEW bibframe_items AS SELECT
   ... FROM catalog_items JOIN ...`. Keeps any external consumer of the
   shape unchanged.
3. Delete the sync service.
4. Mark `/api/v1/bibframe/*` endpoints stable.
5. Drop `bibframe_items` table once view is verified.

Estimate: 1 spec + 1 PR view migration + 1 PR sync removal + 1 PR drop.

## Item 3 — `print` channel + patron_messages status

**Ship now.** Migration only; no code changes required for the migration
itself. Endpoint and frontend changes are follow-up PRs.

See: `backend/migrations/add_messagechannel_print_and_status.sql`.

Migration adds:
- `print` value to `messagechannel` enum.
- `messagestatus` enum: `queued`, `sent`, `delivered`, `failed`, `printed`.
- `patron_messages.status messagestatus NOT NULL DEFAULT 'sent'`
  (backfill existing rows: `sent` if `delivered=true`, else `failed`).
- Index on `(status, channel)` for the print queue view.

Follow-up code:
- Service: when channel=`print`, set status=`queued` and skip send.
- Endpoint: `GET /api/v1/staff/messages/print-queue` -> messages where
  `status='queued'` AND `channel='print'`.
- Endpoint: `POST /api/v1/staff/messages/{id}/mark-printed` -> sets
  status=`printed`.

## Item 4 — `users.last_activity_at`

Add `users.last_activity_at TIMESTAMPTZ NULL` with an index. Backfill from
`MAX(checkouts.checked_out_at, holds.created_at, patron_messages.sent_at,
users.last_login)` per user.

Two updates going forward:
1. Trigger or app-side update on checkout / hold / login.
2. Outreach criteria can do `WHERE last_activity_at < NOW() - INTERVAL '90
   days'` instead of subqueries.

Why not a generated/materialized column? Update sources span four tables;
trigger fan-out is the simplest reliable approach.

## Item 5 — `program_sessions` query path + attendance backfill

Schema is fine. `program_sessions(program_id, session_date,
actual_attendance, ...)` already exists. Three concrete fixes:

1. Add `branch_id` to `program_sessions` (FK to branches).
2. Backfill `actual_attendance` from any source that has it (sign-in sheets
   are out of DB; this may stay manual).
3. Replace board-packet `programs_held` / `program_attendance` queries with:
   ```sql
   SELECT COUNT(*) AS programs_held,
          COALESCE(SUM(actual_attendance), 0) AS program_attendance
   FROM program_sessions
   WHERE session_date BETWEEN $1 AND $2
     AND actual_attendance IS NOT NULL;
   ```
4. Add a `program_status` enum with `planned|held|cancelled|rescheduled` and
   apply to `program_sessions`. Removes the "return 0 with a warning"
   fallback.

No new table needed.

## Item 6 — Date-range params on `/staff/patrons/statistics`

**Ship now.** Endpoint-only change. See
`/opt/l30/backend/app/api/v1/staff/main.py:100` (`get_patron_statistics`).

Add `range_start: date | None = Query(None)`, `range_end: date | None =
Query(None)`. When provided, use them as the anchor for `new_this_week` and
`new_this_month` (or rename to `new_in_range` and let frontend pick a window).

Behavior:
- If `range_start` and `range_end` are both null: existing behavior (this
  week / this month relative to now).
- If both provided: `new_this_month` becomes `new_in_range` over
  `[range_start, range_end]`; `new_this_week` becomes the most recent
  7-day slice of that range.

Schema change: add `range_start`/`range_end` to `PatronStatisticsResponse`
as echoed fields so the frontend can label the report correctly. Run `cd
frontend && npm run api:generate` after.

## Item 7 — Patron-with-active-hold-title view

Two options:

**Option A — SQL view (preferred for v1):**
```sql
CREATE OR REPLACE VIEW patron_active_holds AS
SELECT
  h.user_id,
  h.id AS hold_id,
  h.created_at AS hold_created_at,
  h.status AS hold_status,
  ci.id AS catalog_item_id,
  ci.title AS hold_title,
  ci.author AS hold_author
FROM holds h
JOIN catalog_items ci ON ci.id = h.catalog_item_id
WHERE h.status IN ('active', 'ready_for_pickup');
```

**Option B — denormalized `current_hold_titles JSONB` on users**, refreshed
on hold state change. Faster reads, more write overhead.

Start with Option A; promote to B if read latency on outreach templates
becomes a problem.

## Sequencing

Sessions and PRs:

1. **PR A — this session:**
   - Spec doc (this file).
   - `add_messagechannel_print_and_status.sql` migration.
   - `add_patron_stats_date_range.diff` (`get_patron_statistics` endpoint).
   - `npm run api:generate` for the schema change.

2. **PR B — next session:**
   - Item 4: `add_users_last_activity_at.sql` + backfill data migration +
     triggers.
   - Item 7: `add_patron_active_holds_view.sql`.

3. **PR C — Item 1 Phase 1:** add `branch_id` columns alongside VARCHAR
   on all Shape B tables. Pure schema add; safe.

4. **PR D — Item 1 Phase 2:** seed `branch_name_map`, run backfill.

5. **PR E — Item 2 decision +`bibframe_items` -> view:** the architectural
   bet. One PR for the view replacement, one for sync removal, one for
   drop.

6. **PR F — Item 1 Phase 3:** switch reads.

7. **PR G — Item 1 Phase 4:** drop VARCHAR columns; drop helper table.

## Risks

- **Branch backfill mismatch**: any free-text branch label we don't cover
  in `branch_name_map` will produce NULL `branch_id`. Mitigation: query
  every distinct value in every Shape B column before running backfill;
  fail-loud if any are unmapped.
- **Sync service removal**: external consumers of `/api/v1/bibframe/*` may
  rely on bibframe_items shape. Mitigation: keep the table as a view so
  the API surface is unchanged.
- **`patron_messages.status` ambiguity**: existing rows have `delivered`
  boolean only. Backfill must encode the loss (`sent` if delivered, else
  `failed` — see migration comment).
- **Frontend regeneration window**: after `PatronStatisticsResponse`
  changes, the staff frontend will throw type errors until `npm run
  api:generate` lands. Coordinate the two PRs.

## Out of scope

- Auth payload renames (the 401 -> re-login pattern absorbs that — keep).
- Inventory / summary response shapes (verify once, then lock; not now).
- Reading-programs envelope (same).
- `shelving_locations` table (related to Shape C; cut separately).
- CSV -> junction-table normalization for `visible_to_branch_ids` and
  `target_branches` (touches authz; cut separately).

