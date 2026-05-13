<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Branch FK Phase 3 — Switch Reads to `branch_id`

**Status:** spec only; pilot attempted but lost to a working-tree conflict; rerun cleanly in a follow-up
**Date:** 2026-05-13
**Owner:** sam
**Related:** [DB brittleness reduction spec](2026-05-13-db-brittleness-reduction-spec.md)

## Context

Phase 1 (PR #416) added nullable `branch_id` FKs on 28 tables alongside the
legacy `branch_location` / `library_branch` / `branch` VARCHAR columns.
Phase 2 (same PR) backfilled `branch_id` from the canonical name map.
Phase 4 (later) will drop the VARCHAR columns.

Phase 3 — this spec — switches **service-layer reads** from `branch_location`
to `branch_id` while keeping the VARCHAR accepted at the API boundary for
back-compat. Adapters that pass `branch_id` directly avoid string drift;
adapters that still pass `branch_location` get the same answer via a
boundary lookup.

## Pattern (pilot target: `patron_statistics`)

### 1. Model — add `branch_id` Column alongside `branch_location`
```python
class PatronStatistics(Base):
    ...
    branch_id = Column(
        Integer, ForeignKey("branches.id", ondelete="RESTRICT"),
        nullable=True, index=True,
    )
    branch_location = Column(String(100), nullable=True)
```
The DB column already exists (from #416); this teaches SQLAlchemy about it.

### 2. Schema — add `branch_id` field to base Pydantic model
```python
class PatronStatisticsBase(BaseModel):
    ...
    branch_id: Optional[int] = None
    branch_location: Optional[str] = None
```
Both fields propagate to Create / Response via inheritance.

### 3. Service — accept both, prefer `branch_id`, persist both
```python
async def generate_patron_statistics(
    self, ..., branch_location: Optional[str] = None,
    branch_id: Optional[int] = None,
) -> PatronStatistics:
    if branch_id is None and branch_location is not None:
        branch_id = await self._resolve_branch_id_from_label(branch_location)
    elif branch_id is not None and branch_location is None:
        branch_location = await self._resolve_branch_label_from_id(branch_id)
    stats = PatronStatistics(
        ...,
        branch_id=branch_id,
        branch_location=branch_location,
    )
```

### 4. Service reads — filter on `branch_id`
```python
async def get_patron_summary(
    self, ..., branch_location=None, branch_id=None,
):
    if branch_id is None and branch_location is not None:
        branch_id = await self._resolve_branch_id_from_label(branch_location)
    q = select(PatronStatistics).where(
        PatronStatistics.period_start == period_start,
        PatronStatistics.period_end == period_end,
        PatronStatistics.period_type == period_type,
    )
    if branch_id is not None:
        q = q.where(PatronStatistics.branch_id == branch_id)
    else:
        q = q.where(PatronStatistics.branch_id.is_(None))
```

### 5. Service helpers — lazy branch map
```python
def __init__(self, db):
    self.db = db
    self._branch_label_to_id = None
    self._branch_id_to_label = None

async def _load_branch_maps(self):
    rows = (await self.db.execute(select(Branch.id, Branch.name))).all()
    self._branch_id_to_label = {bid: name for bid, name in rows}
    m: Dict[str, int] = {}
    for bid, name in rows:
        m[name] = bid
        short = name.split(" Branch")[0]
        if short not in m:
            m[short] = bid
    # Historical aliases observed in prod (PR #416 backfill map):
    for alias, target in [("Main Library", "Main"),
                          ("Main Circulation Desk", "Main")]:
        if target in m:
            m[alias] = m[target]
    self._branch_label_to_id = m
```
Cached per service instance — one query per request.

### 6. API — accept either, both optional
```python
@router.get("/patron/summary", response_model=PatronStatisticsSummary)
async def get_patron_summary(
    ...,
    branch_location: Optional[str] = Query(None, description="Legacy; prefer branch_id"),
    branch_id: Optional[int] = Query(None, description="Branch FK"),
    ...
):
    return await service.get_patron_summary(
        ..., branch_location, branch_id=branch_id,
    )
```

## Tranches

Ordered by impact + isolation. Each tranche is one PR; rebuild+smoke between.

| # | Surface | Files | Notes |
|---|---------|-------|-------|
| 1 | `patron_statistics` | model + schema + service + api | Pilot; lowest blast radius. Code attempted in this session was lost to a branch switch — redo cleanly. |
| 2 | `circulation_statistics` | same shape; 4 files | Biggest model; high read traffic. |
| 3 | `collection_statistics` | same shape; 4 files | Snapshot-date based; smaller blast radius. |
| 4 | `program_statistics` | same shape; 4 files | Note: `programs.actual_attendance` rewrite already landed (#415). |
| 5 | `reference_statistics` + `reference_questions` | model + service + api | Twin tables; together. |
| 6 | `computer_usage_statistics` + `computer_sessions` | model + service + api | Sub-room labels handled in #416 follow-up. |
| 7 | `visit_counts` + `visit_statistics` | model + service + api | Twin tables. |
| 8 | `eod_sessions` + `eod_statistics` + `eod_templates` | EOD trio | Already RESTRICT FK (#416 follow-up). |
| 9 | `check_in_sessions` + `check_in_statistics` + `check_in_results` | Check-in trio | `destination_branch_id` on check_in_results. |
| 10 | `book_drops` | service + api | Self-contained. |
| 11 | `cipa_compliance_reports` | api + model | Single endpoint. |
| 12 | Remaining smaller surfaces | bulk PR | `database_access_logs`, `filter_bypass_requests`, `internet_policy_acceptances`, `lost_damaged_settings`, `statistical_reports`, `usage_statistics_settings`, `found_item_storage_locations`, `bibframe_items.library_branch`, `item_copies.location`. |

After all tranches: audit for any straggler `Model.branch_location ==` filters.

## Phase 4 (separate, after Phase 3 fully landed)

Once every reader uses `branch_id` and we've had ~2 weeks of clean prod data:
1. Make `branch_id` NOT NULL where the VARCHAR column was NOT NULL.
2. `ALTER TABLE ... DROP COLUMN branch_location` (and the other VARCHAR columns).
3. Remove the back-compat string params from API endpoints.
4. Remove `_resolve_branch_id_from_label` helpers.

## Out of scope (still)

- `catalog_items.location` — shelving label, not a branch.
- `item_copies.location` — split between branch (FK already on the row from #416) and shelving label (`location` stays).
- CSV `visible_to_branch_ids` / `target_branches` → junction tables.

## Risks

- **Lookup misses**: unmapped labels return `None` and the query filters as `branch_id IS NULL` (system-wide). Safer than crashing but changes behavior for callers passing typos. Acceptable for non-critical reports; revisit if a caller relies on stricter behavior.
- **Cache scope**: `_branch_label_to_id` is per-service-instance, i.e. per-request via FastAPI's `get_db` lifecycle. Doesn't outlive the request.
- **Working-tree conflicts**: the in-session pilot attempted this without a dedicated branch and lost the work to a `git checkout` from a parallel agent. Always do Phase 3 work on its own branch and commit early.

## Coordination

Phase 3 work should be done on a dedicated branch from `main`. If a parallel agent is also editing `/opt/l30`, use `git worktree add /opt/l30-phase3 main` so the working trees don't share state. Commit before testing — `docker compose up -d --build backend` picks up the working tree, not the committed source, and a lost working-tree means losing the deploy too.

## Test plan (per tranche)

- Backend drift checks PASS (`enum_sync`, `import_health`)
- `curl ... branch_id=7` returns the same shape as `curl ... branch_location=Main`
- Smoke: persist a stats row via POST, retrieve via summary GET, check `branch_id` populated on the new row
- Rebuild backend cleanly
