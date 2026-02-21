# Edge Case & Boundary Condition Analysis: SQLAlchemy Mapper Initialization Failure

**Issue:** `InvalidRequestError: One or more mappers failed to initialize — Mapper[ItemLifecycleEvent(item_lifecycle_events)] expression 'WeedingCandidate' failed to locate a name`

**Root location:** `backend/app/models/lifecycle.py:107-120`

---

## Issue Summary

The `ItemLifecycleEvent` model defines a ForeignKey to `weeding_candidates.id` (line 107) and `inventory_audits.id` (line 106), but the corresponding `relationship()` definitions are commented out (lines 119-120). This mismatch between schema-level FK constraints and ORM-level relationship resolution creates a fragile mapper configuration. The failure cascades into all 40+ scheduled background jobs (APScheduler), particularly the high-frequency room processing (every 5 min) and hold expiration (hourly) jobs.

---

## Edge Case 1: Mapper Configuration Race During Application Startup

### Scenario
The application starts, and `models/__init__.py` imports all models. If `lifecycle.py` is imported before `weeding.py` has been fully registered with SQLAlchemy's `DeclarativeBase`, string-based relationship references like `relationship("WeedingCandidate")` cannot resolve.

### Execution Flow
```
main.py:startup_event()
  → routers registered (line ~222)
  → cache warming attempted (line ~237)
  → legacy hold fix (line 256-270) — triggers first DB session
    → AsyncSessionLocal() → imports models/__init__.py
      → Line 26: from .inventory import ItemCopy, ConditionChange, InventoryAudit
      → Line 38: from .weeding import WeedingCandidate
      → Line 39: from .lifecycle import ItemLifecycleEvent
        → SQLAlchemy registers ItemLifecycleEvent mapper
        → Mapper scans ForeignKey("weeding_candidates.id") on line 107
        → If relationship("WeedingCandidate") were uncommented:
           mapper tries to resolve "WeedingCandidate" string → FAILS if class not yet registered
```

### Where It Breaks
- `backend/app/models/__init__.py:38-39` — Import ordering is correct (weeding before lifecycle), but this is fragile. Any refactor that reorders these imports (e.g., alphabetical sorting, auto-import tools) breaks the mapper.
- If any module imports `lifecycle.py` directly (bypassing `__init__.py`), `WeedingCandidate` may not be in SQLAlchemy's class registry yet.

### Current State
The relationship is **commented out** as a workaround. The ForeignKey still exists at the database level, creating a schema/ORM mismatch.

---

## Edge Case 2: Uncommented Relationship with Circular Import

### Scenario
A developer uncomments `lifecycle.py:120` (`related_weeding = relationship("WeedingCandidate")`) to restore full ORM functionality, but a circular import prevents resolution.

### Execution Flow
```
lifecycle.py imports Base from app.core.database
weeding.py imports Base from app.core.database

If lifecycle.py is loaded first:
  → ItemLifecycleEvent registered
  → relationship("WeedingCandidate") queued for lazy resolution
  → When mapper.configure() runs, WeedingCandidate must exist in registry

If weeding.py loads, but lifecycle.py has a direct import:
  from app.models.weeding import WeedingCandidate  # at module level
  → weeding.py starts loading
    → weeding.py imports Base
    → weeding.py defines WeedingCandidate
  → lifecycle.py continues
  → relationship("WeedingCandidate") resolves ✓

BUT if weeding.py also imported something from lifecycle.py:
  → CIRCULAR: weeding.py → lifecycle.py → weeding.py
  → ImportError or partial module load
  → WeedingCandidate not in registry → mapper fails
```

### Where It Breaks
- Any future bidirectional relationship between `WeedingCandidate` and `ItemLifecycleEvent` (e.g., adding `back_populates`) creates a circular dependency risk.
- `weeding.py` currently has NO relationship back to `ItemLifecycleEvent`, so this edge case is dormant but easily triggered.

---

## Edge Case 3: Dangling ForeignKey Without Relationship — Cascade Deletion Failure

### Scenario
An `ItemCopy` is deleted. The database has a FK from `item_lifecycle_events.related_weeding_id → weeding_candidates.id` (line 107) with **no `ondelete` clause** (defaults to `RESTRICT` in PostgreSQL).

### Execution Flow
```
DELETE FROM item_copies WHERE id = 42;

PostgreSQL checks FK constraints:
  1. item_lifecycle_events.item_copy_id → item_copies.id
     → NO ondelete defined → RESTRICT
     → If any lifecycle events reference this item_copy → ERROR

  2. weeding_candidates.item_copy_id → item_copies.id
     → NO ondelete defined → RESTRICT
     → If any weeding candidates reference this item_copy → ERROR

Attempted workaround: Delete lifecycle events first
  DELETE FROM item_lifecycle_events WHERE item_copy_id = 42;

  But wait — what about related_weeding_id?
  If lifecycle event #99 has related_weeding_id = 7,
  and weeding_candidate #7 still exists:
    → DELETE succeeds (FK points FROM lifecycle TO weeding, not the reverse)
    → But the weeding_candidate now has NO lifecycle event referencing it
    → Data consistency loss: weeding workflow history orphaned
```

### Where It Breaks
- `backend/app/models/lifecycle.py:107` — `related_weeding_id` FK has no `ondelete` clause.
- `backend/app/models/lifecycle.py:77-78` — `item_copy_id` FK has no `ondelete` clause.
- No ORM cascade configured (relationship is commented out, so SQLAlchemy cannot cascade).
- Manual SQL deletes bypass all Python-level protections.

---

## Edge Case 4: Scheduled Job Fails on First Execution After Cold Start

### Scenario
The application starts, the scheduler registers 40+ jobs immediately (`main.py:279`), but the mapper hasn't been fully configured yet because no query has forced mapper finalization.

### Execution Flow
```
main.py:startup_event()
  → _init_scheduler() called at line 279
  → APScheduler registers jobs:
    → process_room_no_shows — runs every 5 minutes
    → expire_old_holds — runs every hour
    → (40+ other jobs)
  → Scheduler starts (scheduler.start())

~5 minutes later:
  process_room_no_shows() fires
  → Opens AsyncSessionLocal()
  → Queries Room, RoomReservation with joinedload
  → SQLAlchemy finalizes mapper for ALL models
  → Mapper encounters ItemLifecycleEvent
  → Tries to resolve all ForeignKey targets
  → ForeignKey("weeding_candidates.id") requires table "weeding_candidates" to exist
  → If WeedingCandidate class wasn't imported → mapper fails
  → ALL subsequent queries in this session fail
  → Job logs error, next invocation retries

Same failure pattern every 1-15 minutes depending on which job fires first.
```

### Where It Breaks
- `backend/app/services/schedulers/main.py` — Jobs registered before mapper is guaranteed configured.
- `backend/app/main.py:279` — No explicit `configure_mappers()` call before scheduler init.
- The first job to run after startup triggers mapper configuration. If it fails, all jobs in that cycle fail.

---

## Edge Case 5: Partial Model Import in Test or Script Context

### Scenario
A developer writes a script, test, or migration that imports `ItemLifecycleEvent` directly without importing the full `models/__init__.py`.

### Execution Flow
```python
# test_lifecycle.py or some script
from app.models.lifecycle import ItemLifecycleEvent

# This loads lifecycle.py
# lifecycle.py imports Base from app.core.database
# ItemLifecycleEvent is registered with its ForeignKeys
# But WeedingCandidate was never imported

# First query triggers mapper configuration:
session.query(ItemLifecycleEvent).all()
# → Mapper tries to resolve ForeignKey("weeding_candidates.id")
# → Table "weeding_candidates" not in metadata
# → If relationship were uncommented: "WeedingCandidate" not in registry
# → InvalidRequestError
```

### Where It Breaks
- Any file that does `from app.models.lifecycle import ItemLifecycleEvent` without first importing `app.models` (the `__init__.py`).
- Test fixtures, management scripts, Alembic migrations that selectively import models.

---

## Edge Case 6: InventoryAudit Relationship Also Disabled — Double Failure Surface

### Scenario
Both `related_audit` (line 119) and `related_weeding` (line 120) relationships are commented out. Both ForeignKeys (lines 106-107) remain. This doubles the attack surface — uncommenting either one without ensuring the target model is loaded triggers the mapper failure.

### Execution Flow
```
lifecycle.py:106  related_audit_id = Column(Integer, ForeignKey("inventory_audits.id"))
lifecycle.py:107  related_weeding_id = Column(Integer, ForeignKey("weeding_candidates.id"))
lifecycle.py:119  # related_audit = relationship("InventoryAudit")   ← DISABLED
lifecycle.py:120  # related_weeding = relationship("WeedingCandidate") ← DISABLED

If developer uncomments line 119:
  → InventoryAudit IS imported at __init__.py:26 (via inventory module)
  → Import order: inventory (line 26) before lifecycle (line 39)
  → Should work... BUT:
    → InventoryAudit has relationship to AuditScan (back_populates)
    → AuditScan references InventoryAudit
    → Adding ItemLifecycleEvent → InventoryAudit creates a third consumer
    → No back_populates configured → potential SQLAlchemy ambiguous FK warning
```

### Where It Breaks
- `backend/app/models/lifecycle.py:106` — FK exists, relationship disabled.
- `backend/app/models/inventory.py:163-194` — `InventoryAudit` has no knowledge of `ItemLifecycleEvent`.
- `backend/app/models/__init__.py:26` vs `:39` — Import gap of 13 lines means intermediate imports could fail and prevent lifecycle from loading.

---

## Edge Case 7: Alembic Migration Autogenerate Detects Phantom Differences

### Scenario
Running `alembic revision --autogenerate` detects the ForeignKey columns (`related_audit_id`, `related_weeding_id`) in the database schema but finds no ORM relationships for them. This can cause autogenerate to propose removing the columns or creating confusing migration scripts.

### Execution Flow
```
alembic revision --autogenerate
  → Imports all models via env.py → target_metadata = Base.metadata
  → Compares database schema to ORM model definitions
  → Finds columns related_audit_id and related_weeding_id in DB
  → Finds matching Column() definitions in model (lines 106-107)
  → Schema matches ✓

  BUT if a developer:
  1. Removes the ForeignKey columns from the model (thinking they're unused since relationships are commented out)
  2. Autogenerate creates: op.drop_column('item_lifecycle_events', 'related_weeding_id')
  3. Migration runs in production
  4. Now any existing data with related_weeding_id values is lost
  5. If relationship is later uncommented → column doesn't exist → hard crash
```

### Where It Breaks
- The gap between schema (ForeignKey columns exist) and ORM (relationships commented out) creates confusion for migration tooling and developers.

---

## Edge Case 8: Weeding Workflow Creates Lifecycle Event with NULL FK

### Scenario
The weeding workflow creates an `ItemLifecycleEvent` with `event_type=MARKED_FOR_WEEDING` but cannot populate `related_weeding_id` because the ORM relationship is disabled and the service code may not explicitly set the FK.

### Execution Flow
```python
# In some service function processing weeding:
lifecycle_event = ItemLifecycleEvent(
    item_copy_id=item.id,
    event_type=LifecycleEventType.MARKED_FOR_WEEDING,
    performed_by_id=staff.id,
    description="Item marked for weeding",
    # related_weeding_id=??? — No ORM relationship to auto-populate
    # Developer must manually set: related_weeding_id=weeding_candidate.id
)
session.add(lifecycle_event)

# If developer forgets to set related_weeding_id:
# → Column is nullable (no nullable=False constraint)
# → Row inserted with related_weeding_id = NULL
# → Lifecycle event exists but cannot be linked back to weeding candidate
# → Audit trail broken: "Which weeding candidate triggered this?"
```

### Where It Breaks
- `backend/app/models/lifecycle.py:107` — `related_weeding_id` is nullable by default.
- Without the ORM relationship, there's no programmatic way to traverse from event → weeding candidate via the ORM.
- Any service code creating weeding-type lifecycle events must manually manage the FK, prone to omission.

---

## Edge Case 9: Eager Loading Chain Causes N+1 or Cartesian Product

### Scenario
A query loads `ItemLifecycleEvent` with eager loading on all relationships. Since `related_weeding` and `related_audit` are disabled, the query returns incomplete data. If later re-enabled, the eager load chain becomes: `ItemLifecycleEvent → WeedingCandidate → ItemCopy → CatalogItem`, potentially creating a cartesian product.

### Execution Flow
```python
# Current (relationships disabled):
events = session.query(ItemLifecycleEvent).options(
    joinedload(ItemLifecycleEvent.item_copy),
    joinedload(ItemLifecycleEvent.performed_by),
    joinedload(ItemLifecycleEvent.related_checkout),
    joinedload(ItemLifecycleEvent.related_purchase_order),
    # Cannot joinedload related_weeding or related_audit
).all()
# → Missing weeding/audit context in results

# If relationships re-enabled:
events = session.query(ItemLifecycleEvent).options(
    joinedload(ItemLifecycleEvent.item_copy),
    joinedload(ItemLifecycleEvent.related_weeding)
        .joinedload(WeedingCandidate.item_copy),  # Same item_copy!
).all()
# → Joins item_copies TWICE (once via lifecycle, once via weeding)
# → Cartesian product risk if many events + many weeding candidates
```

### Where It Breaks
- `backend/app/api/v1/lifecycle.py` — Any API endpoint that lists lifecycle events with includes/expansions.
- The dual path to `ItemCopy` (direct and through `WeedingCandidate`) creates redundant joins.

---

## Edge Case 10: Concurrent Weeding + Lifecycle Event Creation Under Load

### Scenario
Two concurrent requests: one creates a `WeedingCandidate`, the other creates an `ItemLifecycleEvent` referencing that candidate. Without proper transaction isolation or ORM relationship management, the FK reference may point to a not-yet-committed row.

### Execution Flow
```
Transaction A (Staff initiates weeding):
  BEGIN
  INSERT INTO weeding_candidates (id=100, item_copy_id=42, ...) — not yet committed

Transaction B (System creates lifecycle event):
  BEGIN
  INSERT INTO item_lifecycle_events (
    item_copy_id=42,
    event_type='marked_for_weeding',
    related_weeding_id=100  ← References uncommitted row!
  )
  COMMIT ← PostgreSQL FK check: weeding_candidates.id=100 not visible
  → ERROR: insert or update on table "item_lifecycle_events" violates foreign key constraint

Transaction A:
  COMMIT ← Too late, Transaction B already failed
```

### Where It Breaks
- `backend/app/models/lifecycle.py:107` — FK to `weeding_candidates.id` enforced at DB level.
- Without the ORM relationship, the two operations aren't managed in the same session/transaction.
- The weeding service and lifecycle service operate independently.

---

## Edge Case 11: Hot Module Reload in Development Breaks Mapper

### Scenario
During development with `--reload` (uvicorn), a code change to `weeding.py` triggers a hot reload. The module is re-imported, but SQLAlchemy's mapper registry from the previous load cycle may hold stale references.

### Execution Flow
```
Developer edits weeding.py
  → uvicorn detects file change
  → Process restarts (or module reloads)
  → Base.metadata may or may not be cleared
  → models/__init__.py re-imports all models
  → If mapper was partially configured from previous cycle:
    → Duplicate table registration warnings
    → String references may resolve to old class objects
    → Mapper configuration may silently succeed but use stale schema
  → First query after reload: unpredictable behavior
```

### Where It Breaks
- `backend/app/core/database.py` — `Base = DeclarativeBase()` creates a new Base on each import, but uvicorn's reload behavior may not cleanly reset the module cache.
- Development-only edge case, but causes confusing intermittent failures.

---

## Edge Case 12: Database Table Exists but Model Not Loaded

### Scenario
The `weeding_candidates` table exists in PostgreSQL (created by a migration), but the `WeedingCandidate` Python model was never imported (e.g., removed from `__init__.py` during cleanup). The ForeignKey in `ItemLifecycleEvent` references the table name (a string), not the Python class.

### Execution Flow
```
lifecycle.py:107
  related_weeding_id = Column(Integer, ForeignKey("weeding_candidates.id"))
  # "weeding_candidates" is a TABLE NAME, not a class name
  # This resolves at the SCHEMA level, not the ORM level

If WeedingCandidate is removed from __init__.py:
  → ForeignKey("weeding_candidates.id") still works at schema level
    (table exists in DB, metadata knows about it from reflection or migration)
  → But relationship("WeedingCandidate") would fail (class not in registry)
  → Current state: relationship is commented out, so no immediate crash
  → BUT: Alembic autogenerate no longer knows about WeedingCandidate columns
  → Future migration may try to drop the table, breaking the FK constraint
```

### Where It Breaks
- `backend/app/models/__init__.py:38` — If this import is removed.
- Alembic environment that uses `target_metadata = Base.metadata` — incomplete metadata.

---

## Impact Summary Table

| Edge Case | Severity | Likelihood | Current Status |
|-----------|----------|------------|----------------|
| 1. Startup race condition | Critical | Medium | Mitigated by import order in `__init__.py` |
| 2. Circular import on uncomment | Critical | High | Dormant — triggered by re-enabling relationship |
| 3. Cascade deletion failure | High | Medium | Active — no `ondelete` on FKs |
| 4. Cold start job failure | Critical | High | Active — error every 1-15 min |
| 5. Partial import in tests/scripts | Medium | Medium | Active risk for any new test |
| 6. Double disabled relationship | Medium | Medium | Active — both audit and weeding disabled |
| 7. Alembic phantom diffs | Low | Low | Latent risk during migration work |
| 8. NULL FK in weeding events | High | High | Active — no enforcement on nullable FK |
| 9. Eager loading cartesian product | Medium | Low | Dormant — triggered by re-enabling relationships |
| 10. Concurrent FK race | Medium | Low | Active — only under high concurrency |
| 11. Hot reload mapper corruption | Low | Medium | Dev-only |
| 12. Table exists, model unloaded | Medium | Low | Latent risk during codebase cleanup |

---

## Key Files Referenced

| File | Lines | Role |
|------|-------|------|
| `backend/app/models/lifecycle.py` | 106-120 | FKs defined, relationships disabled |
| `backend/app/models/weeding.py` | 54-125 | WeedingCandidate model, no back-reference |
| `backend/app/models/inventory.py` | 163-194 | InventoryAudit model, no lifecycle link |
| `backend/app/models/__init__.py` | 26, 38-39 | Import ordering (fragile) |
| `backend/app/main.py` | 256-279 | Startup sequence, scheduler init |
| `backend/app/services/schedulers/main.py` | Full file | 40+ jobs registered before mapper guaranteed |
| `backend/app/services/schedulers/circulation_jobs.py` | 173-339 | `expire_old_holds` — hourly, uses heavy joinedloads |
| `backend/app/services/schedulers/room_jobs.py` | 48-161 | Room jobs — every 5 min, first to hit mapper |

---

## Recommended Fix Priority

1. **Call `configure_mappers()` explicitly** in `main.py` before scheduler initialization (fixes Edge Cases 1, 4, 5)
2. **Add `ondelete="SET NULL"` to `related_weeding_id` and `related_audit_id`** ForeignKeys (fixes Edge Case 3)
3. **Uncomment both relationships** with proper `foreign_keys=[]` specification (fixes Edge Cases 6, 8, 9)
4. **Add `back_populates`** on both sides of all relationships involving lifecycle and weeding models (fixes Edge Case 2, prevents future circular issues)
5. **Add a `NOT NULL` constraint or default** to `related_weeding_id` for weeding-type events via a check constraint (fixes Edge Case 8)
