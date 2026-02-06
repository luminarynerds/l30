# LSC Repository Refactoring Plan

## Executive Summary

The LSC (Little Schitt Creek Library System) is a mature, feature-rich ILS with **123,242 lines of backend API code** across **182 router files**, **184 services**, **115 models**, and a React/TypeScript frontend with **56,643 lines** of component code. The system works, but its scale has outgrown its flat organizational structure, creating maintainability and onboarding challenges.

This plan breaks the refactoring into **10 independent sections** that can be tackled in any order. Each section is self-contained with clear before/after states, so work can be parallelized across developers or done incrementally over time.

---

## Table of Contents

1. [Section 1: main.py Router Registration Overhaul](#section-1-mainpy-router-registration-overhaul)
2. [Section 2: Backend API Router Reorganization](#section-2-backend-api-router-reorganization)
3. [Section 3: Oversized Router File Decomposition](#section-3-oversized-router-file-decomposition)
4. [Section 4: Model Layer Domain Grouping](#section-4-model-layer-domain-grouping)
5. [Section 5: Service Layer Consolidation](#section-5-service-layer-consolidation)
6. [Section 6: Cross-Cutting Backend Patterns](#section-6-cross-cutting-backend-patterns)
7. [Section 7: Frontend Large File Decomposition](#section-7-frontend-large-file-decomposition)
8. [Section 8: Frontend Architecture Improvements](#section-8-frontend-architecture-improvements)
9. [Section 9: Documentation Cleanup](#section-9-documentation-cleanup)
10. [Section 10: Test Coverage & Infrastructure](#section-10-test-coverage--infrastructure)

---

## Section 1: main.py Router Registration Overhaul

**Problem:** `backend/app/main.py` is 601 lines long. It contains 156 `app.include_router()` calls, a 27-line import block, 5 exception handlers, 6 middleware registrations, startup/shutdown lifecycle handlers, and health check endpoints. There are also **two orphaned text lines** (lines 435-437) that are dangling code outside any function. Adding a new feature requires modifying this single file in three places (import, registration, and sometimes comments).

**Current state (lines 10-27, 207-434):**
```python
# 27-line mega-import
from .api.v1 import (acquisition, acquisition_external, acquisition_po,
                     acquisition_selection, acquisition_vendors, admin, admin_analytics,
                     ai_settings, ai_tools, announcements, annual_reports, ...
                     unified_search, users, walk_in_rooms, z3950_cataloging)

# 156 repetitive registrations
app.include_router(admin.router, prefix="/api/v1")
app.include_router(admin_analytics.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
# ... 153 more
```

### Refactoring Steps

**Step 1: Create a router registry module**

Create `backend/app/api/v1/registry.py` that groups routers by domain:

```python
"""Centralized router registry. Add new routers to the appropriate domain group."""

from fastapi import FastAPI

def register_all_routers(app: FastAPI, prefix: str = "/api/v1") -> None:
    """Register all API routers grouped by domain."""
    _register_core(app, prefix)
    _register_catalog(app, prefix)
    _register_circulation(app, prefix)
    _register_board(app, prefix)
    _register_staff(app, prefix)
    _register_indie(app, prefix)
    _register_learning(app, prefix)
    _register_acquisition(app, prefix)
    _register_homebound(app, prefix)
    _register_compliance(app, prefix)
    _register_integrations(app, prefix)
    _register_community(app, prefix)
    _register_additional(app, prefix)

def _register_core(app: FastAPI, prefix: str) -> None:
    from . import auth, users, roles, permissions, admin, admin_analytics, notifications
    for module in [auth, users, roles, permissions, admin, admin_analytics, notifications]:
        app.include_router(module.router, prefix=prefix)

def _register_board(app: FastAPI, prefix: str) -> None:
    from . import board, board_committees, board_motions, board_public_comments, board_reports
    for module in [board, board_committees, board_motions, board_public_comments, board_reports]:
        app.include_router(module.router, prefix=prefix)

# ... similar functions for each domain group
```

**Step 2: Extract exception handlers**

Move to `backend/app/core/exception_handlers.py`:

```python
def register_exception_handlers(app: FastAPI) -> None:
    """Register all global exception handlers."""
    @app.exception_handler(APIError)
    async def api_error_handler(request, exc): ...
    # ... all 5 handlers
```

**Step 3: Extract middleware configuration**

Move to `backend/app/core/middleware_config.py`:

```python
def configure_middleware(app: FastAPI, settings) -> None:
    """Configure all middleware in the correct order."""
    # CORS, security headers, caching, logging, etc.
```

**Step 4: Simplify main.py**

Target: **~80 lines** (down from 601):

```python
from fastapi import FastAPI
from .api.v1.registry import register_all_routers
from .core.exception_handlers import register_exception_handlers
from .core.middleware_config import configure_middleware

app = FastAPI(title=settings.app_name, ...)
register_exception_handlers(app)
configure_middleware(app, settings)
register_all_routers(app)
```

**Step 5: Remove orphaned lines 435-437**

These are dangling text outside any function and should be deleted immediately.

### Files Changed
| File | Action |
|------|--------|
| `backend/app/main.py` | Reduce from 601 → ~80 lines |
| `backend/app/api/v1/registry.py` | New: router registration (~200 lines) |
| `backend/app/core/exception_handlers.py` | New: exception handlers (~100 lines) |
| `backend/app/core/middleware_config.py` | New: middleware setup (~60 lines) |

### Risk: Low
Pure structural extraction. No behavior changes. Verify with: `pytest tests/ -x` and manual `/docs` check.

---

## Section 2: Backend API Router Reorganization

**Problem:** All 182 router files sit flat in `backend/app/api/v1/`. There are already a few subdirectories (`_core/`, `acquisition/`, `board/`, `indie/`, `staff/`) but most routers ignore them. Finding related routers requires scanning 182 files. Related routers share name prefixes but nothing else (e.g., `homebound_applications.py`, `homebound_deliveries.py`, `homebound_reports.py`, `homebound_volunteers.py`).

### Proposed Directory Structure

```
backend/app/api/v1/
├── __init__.py
├── registry.py              # From Section 1
│
├── auth/                    # Authentication & authorization
│   ├── __init__.py
│   ├── auth.py              # Login, tokens, password reset
│   ├── users.py             # User CRUD
│   ├── roles.py             # Role management
│   └── permissions.py       # Permission management
│
├── catalog/                 # Catalog & discovery
│   ├── __init__.py
│   ├── catalog.py           # Core catalog CRUD
│   ├── bibframe.py          # BIBFRAME catalog
│   ├── linked_data.py       # Linked data / SPARQL
│   ├── series_management.py
│   ├── manga_cataloging.py
│   ├── z3950_cataloging.py
│   ├── unified_search.py
│   └── lcsh.py
│
├── circulation/             # Checkouts, holds, fines
│   ├── __init__.py
│   ├── circulation.py
│   ├── circulation_unified.py
│   ├── book_drop.py
│   └── sip2.py
│
├── board/                   # Board governance (already exists, expand)
│   ├── __init__.py
│   ├── board.py
│   ├── committees.py
│   ├── motions.py
│   ├── public_comments.py
│   └── reports.py
│
├── staff/                   # Staff operations (already exists, expand)
│   ├── __init__.py
│   ├── staff.py
│   ├── dashboard.py
│   ├── circulation.py
│   ├── fines.py
│   ├── catalog.py
│   ├── patrons_account.py
│   ├── rooms.py
│   ├── lost_damaged.py
│   ├── picks.py
│   ├── reports.py
│   ├── outreach.py
│   ├── makerspace.py
│   ├── tech_booking.py
│   └── panic_alerts.py
│
├── indie/                   # Indie author publishing (already exists, expand)
│   ├── __init__.py
│   ├── authors.py
│   ├── ebooks.py
│   ├── catalog.py
│   ├── discovery.py
│   ├── lending.py
│   ├── marc.py
│   ├── review.py
│   ├── royalties.py
│   ├── stripe_connect.py
│   ├── reading_lists.py
│   ├── admin_advanced.py
│   └── author_dashboard.py
│
├── acquisition/             # Already exists, consolidate
│   ├── __init__.py
│   ├── acquisition.py
│   ├── vendors.py
│   ├── selection.py
│   ├── purchase_orders.py
│   ├── external.py
│   └── edi.py
│
├── learning/                # Education & courses
│   ├── __init__.py
│   ├── learning.py
│   ├── paths.py
│   ├── lessons.py
│   ├── quizzes.py
│   ├── certificates.py
│   ├── gamification.py
│   └── rubrics.py
│
├── homebound/               # Homebound services
│   ├── __init__.py
│   ├── applications.py
│   ├── deliveries.py
│   ├── reports.py
│   └── volunteers.py
│
├── compliance/              # Legal & compliance
│   ├── __init__.py
│   ├── compliance.py
│   ├── cipa.py
│   ├── privacy.py
│   ├── state_compliance.py
│   ├── public_records.py
│   ├── law_enforcement.py
│   └── legal.py
│
├── community/               # Community & events
│   ├── __init__.py
│   ├── events.py
│   ├── community.py
│   ├── book_clubs.py
│   ├── book_challenges.py
│   ├── volunteers.py
│   ├── reading_programs.py
│   ├── storytime.py
│   └── outreach.py
│
├── patron/                  # Patron-facing features
│   ├── __init__.py
│   ├── reading.py
│   ├── reading_lists.py
│   ├── reading_minutes.py
│   ├── favorites.py
│   ├── notifications.py
│   ├── card_applications.py
│   ├── onboarding.py
│   └── social_sharing.py
│
├── admin/                   # Admin operations
│   ├── __init__.py
│   ├── admin.py
│   ├── analytics.py
│   ├── monitoring.py
│   ├── audit_logs.py
│   ├── audit_reversal.py
│   ├── content_flags.py
│   ├── system_status.py
│   └── organization_features.py
│
├── integrations/            # External service integrations
│   ├── __init__.py
│   ├── overdrive.py
│   ├── streaming.py
│   ├── gutenberg.py
│   ├── rfid.py
│   └── publishers.py
│
├── strategic/               # Strategic planning
│   ├── __init__.py
│   ├── strategic.py
│   ├── goals.py (if split from strategic.py)
│   └── milestones.py
│
└── facilities/              # Rooms, equipment, scheduling
    ├── __init__.py
    ├── rooms.py
    ├── walk_in_rooms.py
    ├── equipment.py
    ├── tech_booking.py
    └── intelligent_scheduling.py
```

### Migration Strategy

1. **Create subdirectories** with `__init__.py` files that re-export routers
2. **Move files** into subdirectories (one domain at a time)
3. **Update imports** in `registry.py` (from Section 1) — this is the only place imports need to change
4. **Keep backward-compatible re-exports** in the old `__init__.py` temporarily
5. **Remove re-exports** once all imports are migrated

### Risk: Medium
Requires updating imports. Do one domain at a time (e.g., start with `homebound/` — only 4 files, easy to verify). Run `pytest` after each domain move.

---

## Section 3: Oversized Router File Decomposition

**Problem:** Several router files are far too large. The top offenders:

| File | Lines | Endpoints | Problem |
|------|-------|-----------|---------|
| `staff.py` | 2,517 | ~60 | Mixed concerns: scheduling, safety, PTO, makerspace |
| `strategic.py` | 2,281 | ~50 | Plans + goals + milestones + templates all in one |
| `board.py` | 2,226 | ~55 | Governance + voting + attendance + compliance + PDF + 15 TODO stubs |
| `legal.py` | 2,120 | ~45 | Legal holds + discovery + review + privilege log |
| `staff_lost_damaged.py` | 2,022 | ~40 | Lost + damaged + claims + mending + reporting |
| `catalog.py` | 1,956 | ~45 | CRUD + search + duplicate checking + MARC |
| `cannabis_strains.py` | 1,942 | ~40 | Full CRUD + reviews + age verification |
| `staff_patrons_account.py` | 1,710 | ~35 | Account ops + communication + merge + estate |
| `reading_programs.py` | 1,667 | ~35 | Programs + milestones + prizes + enrollment |
| `equipment.py` | 1,627 | ~30 | Equipment CRUD + maintenance + reservations |

**Target:** No router file should exceed **500 lines** (~12-15 endpoints max).

### Decomposition Plans (Top 5)

#### 3.1 board.py (2,226 → 5 files)

Split into files within `api/v1/board/`:

| New File | Lines | Contains |
|----------|-------|----------|
| `meetings.py` | ~300 | Meeting CRUD, scheduling (currently lines 55-292) |
| `voting.py` | ~250 | Motion voting, tallying (lines 423-654) |
| `attendance.py` | ~250 | Check-in/out, tracking (lines 861-1098) |
| `action_items.py` | ~250 | Action item CRUD (lines 1099-1337) |
| `compliance.py` | ~450 | Public notice compliance, PDF exports (lines 1339-2118) |

**Also:** Delete the 15 unimplemented TODO stubs (lines 2121-2226). Move them to a GitHub issue instead.

#### 3.2 staff.py (2,517 → 4 files)

| New File | Lines | Contains |
|----------|-------|----------|
| `staff/scheduling.py` | ~500 | Shift management, schedule fairness |
| `staff/safety.py` | ~400 | Medical emergency, panic alerts, threat response |
| `staff/operations.py` | ~400 | End-of-day, end-of-shift, task batching |
| `staff/staff.py` | ~400 | Core staff CRUD, profile, dashboard |

#### 3.3 catalog.py (1,956 → 3 files)

| New File | Lines | Contains |
|----------|-------|----------|
| `catalog/catalog.py` | ~500 | Core CRUD, search |
| `catalog/duplicates.py` | ~300 | Duplicate detection, merge |
| `catalog/marc.py` | ~400 | MARC record handling, import/export |

#### 3.4 strategic.py (2,281 → 4 files)

Already suggested by the directory structure. Split into: `strategic.py`, `goals.py`, `milestones.py`, `templates.py`.

#### 3.5 legal.py (2,120 → 3 files)

Split into: `legal_holds.py`, `discovery.py`, `privilege_log.py`.

### Shared Pattern: Extract Permission Checks

Currently repeated 50+ times across routers:

```python
# BEFORE: Repeated in every endpoint
if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
    raise HTTPException(status_code=403, detail="Not authorized")
```

Create `backend/app/api/v1/dependencies.py` (or expand existing):

```python
# AFTER: Reusable dependency
from functools import wraps

def require_roles(*roles: str):
    """FastAPI dependency that validates user has one of the required roles."""
    async def dependency(current_user = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(status_code=403, detail="Not authorized")
        return current_user
    return Depends(dependency)

# Usage in router:
@router.get("/board/meetings")
async def list_meetings(user = require_roles("ADMIN", "BOARD_MEMBER", "SUPER_ADMIN")):
    ...
```

### Risk: Medium
Splitting routers requires updating imports and ensuring URL paths remain identical. Test each split router with `pytest tests/integration/` and verify OpenAPI schema at `/docs`.

---

## Section 4: Model Layer Domain Grouping

**Problem:** 115 model files sit flat in `backend/app/models/`. The only subdirectory is `board/`. Models with related data domains are scattered (e.g., `fine.py`, `circulation.py`, `lost_damaged.py` all relate to circulation but aren't grouped).

### Proposed Structure

```
backend/app/models/
├── __init__.py              # Re-exports all models for Alembic compatibility
│
├── core/                    # Core identity & shared
│   ├── __init__.py
│   ├── user.py              # User, RefreshToken, PasswordHistory, DeletedEmail
│   ├── permission.py
│   ├── notification.py
│   ├── audit_log.py
│   └── organization_features.py
│
├── catalog/                 # Bibliographic & inventory
│   ├── __init__.py
│   ├── catalog.py
│   ├── cataloging.py
│   ├── bibframe.py
│   ├── inventory.py
│   ├── series_management.py
│   ├── manga_cataloging.py
│   └── publisher_data.py
│
├── circulation/             # Loans, holds, fines
│   ├── __init__.py
│   ├── circulation.py
│   ├── fine.py
│   ├── lost_damaged.py
│   ├── book_drop.py
│   └── found_items.py
│
├── board/                   # Already exists — keep as-is
│
├── learning/                # Education
│   ├── __init__.py
│   ├── learning.py
│   ├── learning_path.py
│   ├── rubric.py
│   ├── gamification.py
│   └── cohort.py
│
├── community/               # Events, programs, volunteers
│   ├── __init__.py
│   ├── event.py
│   ├── event_registration.py
│   ├── event_review.py
│   ├── community.py
│   ├── volunteer.py
│   ├── teen_volunteer.py
│   ├── book_club.py
│   ├── book_challenge.py
│   └── storytime.py
│
├── staff/                   # Staff operations
│   ├── __init__.py
│   ├── staff_picks.py
│   ├── staff_safety.py
│   ├── staff_schedule_fairness.py
│   ├── shift_swap.py
│   ├── pto.py
│   ├── end_of_day.py
│   ├── end_of_shift.py
│   └── focus_time.py
│
├── indie/                   # Indie publishing
│   ├── __init__.py
│   ├── indie_author.py
│   ├── indie_features.py
│   └── indie_reading_list.py
│
├── compliance/              # Legal & compliance
│   ├── __init__.py
│   ├── legal.py
│   ├── compliance_tracking.py
│   ├── state_compliance.py
│   ├── cipa_compliance.py
│   ├── law_enforcement_request.py
│   └── public_records_request.py
│
├── integrations/            # External systems
│   ├── __init__.py
│   ├── overdrive.py
│   ├── streaming.py
│   ├── gutenberg.py
│   ├── sip2.py
│   ├── rfid.py
│   ├── edi.py
│   └── sms.py
│
├── facilities/              # Rooms, equipment
│   ├── __init__.py
│   ├── room.py
│   ├── equipment.py
│   ├── makerspace.py
│   └── tech_booking.py
│
├── patron/                  # Patron engagement
│   ├── __init__.py
│   ├── reading.py
│   ├── reading_list.py
│   ├── favorite.py
│   ├── patron_activity.py
│   ├── patron_boundaries.py
│   ├── patron_communication.py
│   ├── patron_segmentation.py
│   ├── onboarding.py
│   ├── card_application.py
│   └── social_sharing.py
│
└── misc/                    # Low-frequency domains
    ├── __init__.py
    ├── cannabis_strain.py
    ├── genealogy.py
    ├── homebound.py
    ├── outreach.py
    ├── partner_collaboration.py
    ├── emergency_operations.py
    ├── emergency_routing.py
    ├── emergency_alert.py
    ├── signage.py
    ├── signage_advanced.py
    ├── marketing.py
    ├── multi_branch.py
    ├── strategic.py
    └── ...remaining
```

### Critical: Alembic Compatibility

Alembic discovers models through the `__init__.py` import chain. The root `models/__init__.py` **must** continue to import all models:

```python
# backend/app/models/__init__.py
from .core.user import User, RefreshToken, PasswordHistory, DeletedEmail
from .core.permission import Permission
from .catalog.catalog import CatalogItem, CatalogRecord
from .circulation.circulation import Checkout, Hold
from .circulation.fine import Fine
# ... all models must be importable from here
```

### Also Consider: User Model Decomposition

`user.py` (499 lines) has a `User` model with **65+ columns** spanning suspension, blocking, deceased/estate, parental consent, privacy, and onboarding concerns. Consider splitting into related tables:

| Table | Columns to Extract | Relationship |
|-------|--------------------|--------------|
| `user_suspensions` | suspension_start, suspension_end, suspension_reason, suspended_by | OneToOne |
| `user_blocks` | blocked_at, blocked_reason, blocked_by | OneToOne |
| `user_estate` | is_deceased, deceased_date, estate_contact_* (6 cols) | OneToOne |
| `user_parental_consent` | coppa fields (5 cols) | OneToOne |
| `user_privacy` | privacy preference fields (5 cols) | OneToOne |

**Trade-off:** This requires a migration and JOINs. Only do this if the User table is causing real pain (slow queries, confusion). The current single-table approach is simpler for reads.

### Risk: Medium
Model imports are referenced everywhere. Use re-exports in `models/__init__.py` to maintain backward compatibility. Verify with Alembic: `alembic check`.

---

## Section 5: Service Layer Consolidation

**Problem:** 184 service files, many of which are thin wrappers or could be consolidated. Examples of fragmentation:

- 5 separate board reporting services: `board_audit_service.py`, `board_pdf.py`, `board_report_email_service.py`, `board_report_generator.py`, `board_report_scheduler.py`, `board_report_service.py`, `board_service.py`
- 4 checkout-related services: `checkout_facade_service.py`, `checkout_problem_resolution.py`, `checkout_resolution_service.py`, `checkout_service.py`
- 3 consortium billing services: `consortium_billing_scheduler.py`, `consortium_billing_service.py`, `consortium_invoice_export_service.py`
- 2 indie royalty services: `indie_royalty_service.py`, `indie_royalty_service_enhanced.py`

**The top 10 largest services:**

| File | Lines |
|------|-------|
| `scheduler_service.py` | 3,533 |
| `legal_service.py` | 2,207 |
| `cannabis_strain_service.py` | 2,036 |
| `makerspace_service.py` | 1,988 |
| `job_executor.py` | 1,933 |
| `rfid_service.py` | 1,483 |
| `equipment_service.py` | 1,413 |
| `state_compliance_service.py` | 1,392 |
| `streaming_service.py` | 1,353 |
| `marc_to_bibframe_service.py` | 1,260 |

### Consolidation Plan

#### 5.1 Merge Related Services

| Merge Into | Services to Absorb | Rationale |
|------------|-------------------|-----------|
| `board/reporting.py` | `board_pdf.py`, `board_report_email_service.py`, `board_report_generator.py`, `board_report_scheduler.py`, `board_report_service.py` | All board reporting concerns |
| `checkout_service.py` | `checkout_facade_service.py`, `checkout_resolution_service.py`, `checkout_problem_resolution.py` | Single domain; facade adds no value |
| `consortium_service.py` | `consortium_billing_service.py`, `consortium_billing_scheduler.py`, `consortium_invoice_export_service.py` | Billing is part of consortium logic |
| `indie_royalty_service.py` | `indie_royalty_service_enhanced.py` | Merge enhanced version into base |
| `fine_service.py` | `fine_jobs.py`, `fine_policy_service.py`, `fine_reversal_service.py` | All fine-related logic |
| `lost_item_service.py` | `lost_item_workflow_service.py`, `damaged_item_workflow_service.py` | Both are item-condition workflows |
| `reversal_service.py` | `circulation_reversal_service.py`, `audit_reversal_service.py`, `enhanced_reversal_service.py` | All reversal logic |

#### 5.2 Split Oversized Services

| File | Lines | Split Into |
|------|-------|------------|
| `scheduler_service.py` | 3,533 | `scheduler_core.py` (~500) + domain-specific scheduler functions moved to their domain services |
| `job_executor.py` | 1,933 | `job_executor.py` (~500) + `job_definitions/` directory for specific job types |
| `legal_service.py` | 2,207 | `legal_holds.py`, `legal_discovery.py`, `legal_privilege.py` |

#### 5.3 Directory Organization (mirrors router structure)

```
backend/app/services/
├── board/
│   ├── __init__.py
│   ├── board_service.py
│   ├── reporting.py          # Merged from 5 files
│   ├── meeting_prep_service.py
│   └── audit_service.py
├── circulation/
│   ├── __init__.py
│   ├── circulation_service.py
│   ├── checkout_service.py   # Merged from 4 files
│   ├── hold_service.py
│   ├── fine_service.py       # Merged from 4 files
│   └── book_drop_service.py
├── catalog/
├── staff/
├── indie/
├── learning/
├── compliance/
├── integrations/
├── scheduling/               # scheduler_service + job execution
└── ...
```

### Risk: Medium-High
Service consolidation requires updating all import sites. Do one group at a time. Use `grep -r "from.*service_name.*import" backend/` to find all callers before each merge.

---

## Section 6: Cross-Cutting Backend Patterns

**Problem:** Repeated patterns across the codebase that increase maintenance burden and inconsistency.

### 6.1 Standardize Permission Checks

**Currently:** 50+ manual role checks scattered across routers.

**Solution:** Create reusable FastAPI dependencies (as described in Section 3).

```python
# backend/app/api/dependencies.py

def require_roles(*allowed_roles: str):
    """Dependency that enforces role-based access."""
    async def _check(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(403, "Insufficient permissions")
        return current_user
    return Depends(_check)

def require_staff():
    return require_roles("STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR")

def require_admin():
    return require_roles("ADMIN", "SUPER_ADMIN")
```

**Impact:** Eliminates ~200 lines of duplicated permission checks.

### 6.2 Standardize Query Patterns

**Currently:** `select(Model).where(Model.id == id)` → `session.execute()` → `scalar_one_or_none()` repeated hundreds of times.

**Solution:** Create a lightweight repository base:

```python
# backend/app/services/repositories/base.py

class BaseRepository:
    def __init__(self, session: AsyncSession, model: type):
        self.session = session
        self.model = model

    async def get_by_id(self, id: int):
        result = await self.session.execute(
            select(self.model).where(self.model.id == id)
        )
        return result.scalar_one_or_none()

    async def get_or_404(self, id: int):
        obj = await self.get_by_id(id)
        if not obj:
            raise HTTPException(404, f"{self.model.__name__} not found")
        return obj
```

### 6.3 Standardize Timestamp Handling

**Currently:** `datetime.now(timezone.utc)` appears hundreds of times, sometimes with `datetime.utcnow()` (deprecated).

**Solution:** Already have `core/datetime_utils.py` and `core/timezone_utils.py` — audit and enforce usage:

```python
# backend/app/core/datetime_utils.py
def utc_now() -> datetime:
    return datetime.now(timezone.utc)
```

Run a codebase-wide search-and-replace for `datetime.now(timezone.utc)` and `datetime.utcnow()` → `utc_now()`.

### 6.4 Standardize Response Format

**Currently:** Some endpoints return plain dicts, others return Pydantic models, others use custom wrappers.

**Solution:** Define standard response envelopes:

```python
# backend/app/schemas/common.py

class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int

class SuccessResponse(BaseModel):
    message: str
    data: dict | None = None
```

### 6.5 Consolidate String Enums

**Currently:** Status values like `"approved"`, `"draft"`, `"published"` are hardcoded strings throughout board.py and other routers.

**Solution:** Define them as Python enums in models:

```python
class MeetingStatus(str, Enum):
    DRAFT = "draft"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
```

### Risk: Low-Medium
Each pattern fix is independent. Can be done incrementally alongside other work.

---

## Section 7: Frontend Large File Decomposition

> Note: The existing `REFACTORING_PLAN.md` in the repo root already covers frontend large file decomposition in detail. This section summarizes and adds what that plan misses.

**Problem:** The frontend has several files exceeding 1,500 lines:

| File | Lines | Core Issue |
|------|-------|------------|
| `StaffPatronsPage.tsx` | 3,765 | 50+ useState hooks, monolithic |
| `staff-api.ts` | 3,619 | 260+ exports in single file |
| `StaffRoomsPage.tsx` | 1,807 | 130+ hook calls, inline modals |
| `StaffLostDamagedPage.tsx` | 1,591 | 12+ modal state variables |
| `faq-data.tsx` | 1,580 | All FAQ content in one file |
| `StrategicAdminPage.tsx` | 1,563 | 160+ state variables, drag-drop |
| `AccountPage.tsx` | 1,521 | 13+ tabs |
| `EventsPage.tsx` | 1,500 | Multiple view modes |

**Target:** No component file > 500 lines. No service file > 600 lines.

### Key Decomposition Strategies

See `REFACTORING_PLAN.md` for detailed per-file plans. The universal patterns are:

1. **Tab-based pages** → Extract each tab into its own component
2. **50+ useState** → Extract into custom hooks (`usePatronSearch`, `useFinesManagement`, etc.)
3. **Monolithic API services** → Split by domain with re-export barrel for backward compatibility
4. **Inline modals** → Extract to `modals/` subdirectory
5. **Inline helpers** → Extract to `utils/` directory

### Priority Order for Frontend

1. `staff-api.ts` → Split into domain services (unblocks other refactors)
2. `StaffPatronsPage.tsx` → Highest complexity
3. `StaffRoomsPage.tsx` → Second highest complexity
4. Remaining Priority 1 files from `REFACTORING_PLAN.md`

---

## Section 8: Frontend Architecture Improvements

**Problem:** Beyond large files, there are structural patterns that could be improved.

### 8.1 API Client Duplication

**Currently:** Both `src/api/index.ts` (fetch wrapper) and `src/services/api.ts` (Axios-like) exist. Some components use one, some use the other.

**Solution:** Pick one and migrate. The fetch-based `api/index.ts` is more modern and has better TypeScript integration. Deprecate `services/api.ts` and migrate callers.

### 8.2 State Management Scaling

**Currently:** 8 React Context providers. As the app grows, this leads to prop drilling and unnecessary re-renders.

**Assessment:** For this app's scale, Context + React Query is adequate. No need to add Redux or Zustand. However:

- **Audit context providers** for unnecessary re-renders (use `React.memo` and `useMemo` on context values)
- **Consider splitting large contexts** (e.g., if `AuthContext` holds both auth state and session timeout logic, split them)

### 8.3 Component Directory Consistency

**Currently:** 34 component directories under `src/components/` with inconsistent patterns. Some have `__tests__/`, most don't. Some have `index.ts` barrel exports, most don't.

**Solution:** Standardize on a pattern:

```
components/
└── domain-name/
    ├── ComponentName.tsx
    ├── ComponentName.test.tsx    # Co-located test
    ├── useComponentHook.ts       # Co-located hook (if needed)
    └── index.ts                  # Barrel export
```

### 8.4 Type Definition Organization

**Currently:** Types are scattered between `src/types/`, inline in components, and in API service files.

**Solution:** All shared types go in `src/types/`, organized by domain. Component-local types stay in the component file. API response types live with their API service.

---

## Section 9: Documentation Cleanup

**Problem:** There are **222 markdown files in the repo root**. This is the most visible mess in the repository. Many are duplicates, completed phase reports, debug logs, or one-time analysis documents that have no ongoing value.

### Categorization

After reviewing all 222 files, they fall into these categories:

| Category | Count | Examples | Action |
|----------|-------|---------|--------|
| Active documentation | ~15 | `README.md`, `LICENSE-THIRD-PARTY.md`, `DEPLOYMENT_CHECKLIST.md` | Keep in root |
| Phase completion reports | ~20 | `PHASE_1_IMPLEMENTATION_REPORT.md`, `PHASE_6_FINAL_SESSION_REPORT.md` | Move to `docs/archives/phases/` |
| HTTP 405 analysis (duplicate) | 10 | `HTTP_405_*.md`, `FIX_405_GUIDE.md`, `FINAL_HTTP_405_REMEDIATION_SUMMARY.md` | Keep 1, archive rest |
| Debug logs | ~15 | `DEBUG_*.md`, `FILTERING_DEBUG_REPORT.md` | Move to `docs/archives/debug/` |
| Feature verification reports | ~30 | `*_VERIFICATION_REPORT.md`, `*_QUICK_START.md` | Move to `docs/features/` |
| Audit reports | ~15 | `*_AUDIT*.md`, `SECURITY_AUDIT.md` | Move to `docs/audits/` |
| Implementation summaries | ~25 | `*_IMPLEMENTATION*.md`, `*_COMPLETE.md` | Move to `docs/archives/implementation/` |
| Test reports | ~15 | `*_TEST*.md`, `TEST_RESULTS.md` | Move to `docs/archives/testing/` |
| Seed data docs | ~8 | `SEED_DATA_*.md`, `SEEDED_DATA_*.md` | Consolidate into 1, move to `docs/development/` |
| Quick references | ~10 | `*_QUICK_REFERENCE.md`, `*_QUICK_START.md` | Move to `docs/guides/` |
| Deployment docs | ~6 | `DEPLOYMENT_*.md` | Consolidate into `docs/operations/deployment.md` |
| Active planning docs | ~5 | `REFACTORING_PLAN.md`, `ROADMAP_*.md` | Keep in root or move to `docs/` |
| Remaining | ~48 | Various one-off analyses | Move to `docs/archives/` |

### Recommended Root Files (keep ~10)

```
/home/user/lsc/
├── README.md
├── LICENSE-THIRD-PARTY.md
├── REPO_REFACTORING_PLAN.md     # This document
├── REFACTORING_PLAN.md          # Existing frontend plan
├── DEPLOYMENT_CHECKLIST.md
├── GOLIVE_CHECKLIST.md
├── CURRENT_STATUS.md
└── ROADMAP_EXECUTIVE_SUMMARY.md
```

Everything else moves into organized subdirectories under `docs/`.

### Execution

```bash
# Create archive directories
mkdir -p docs/archives/{phases,debug,implementation,testing,http-405}
mkdir -p docs/features

# Move phase reports
mv PHASE_*_*.md docs/archives/phases/

# Move debug logs
mv DEBUG_*.md docs/archives/debug/

# Move HTTP 405 duplicates (keep one summary)
mv HTTP_405_*.md docs/archives/http-405/
mv FINAL_HTTP_405_REMEDIATION_SUMMARY.md docs/archives/http-405/
mv FIX_405_GUIDE.md docs/archives/http-405/

# ... continue for each category
```

### Risk: Low
Documentation moves don't affect runtime. Can be done in a single PR.

---

## Section 10: Test Coverage & Infrastructure

**Problem:**
- Backend has 158 test files but coverage breakdown per module is unknown
- Frontend has **virtually no tests** (1 E2E spec, vitest config exists but minimal usage)
- Coverage target is 85% global, 90-95% for critical paths — actual coverage is unverified

### 10.1 Backend Test Organization

**Currently:** Tests are in `backend/app/tests/` with subdirectories for `unit/`, `integration/`, `chaos/`, and `services/`.

**Improvement:** Mirror the domain structure from Sections 2-5:

```
backend/app/tests/
├── unit/
│   ├── board/
│   ├── circulation/
│   ├── catalog/
│   └── ...
├── integration/
│   ├── board/
│   ├── circulation/
│   └── ...
└── conftest.py
```

### 10.2 Frontend Test Infrastructure

**Priority actions:**
1. **Add vitest unit tests for all custom hooks** — these are pure logic, easy to test
2. **Add component tests for critical flows** — login, checkout, catalog search
3. **Expand Playwright E2E suite** — currently 1 spec file, target 10+ covering major user journeys
4. **Set up coverage thresholds** in `vitest.config.ts`:

```typescript
test: {
  coverage: {
    thresholds: {
      global: { lines: 50 },  // Start modest, increase over time
    }
  }
}
```

### 10.3 Test Fixtures & Factories

**Currently:** Test setup is likely repeated across files.

**Solution:** Create shared fixtures:

```python
# backend/app/tests/conftest.py
@pytest.fixture
def sample_patron(db_session):
    """Create a standard patron for testing."""
    ...

@pytest.fixture
def sample_book(db_session):
    """Create a standard catalog item for testing."""
    ...

@pytest.fixture
def checked_out_book(sample_patron, sample_book):
    """Create a checkout scenario."""
    ...
```

### 10.4 CI Coverage Enforcement

Add to GitHub Actions workflow:
- `pytest --cov=app --cov-fail-under=85` (already in pyproject.toml)
- Add per-module coverage checks for critical domains
- Add frontend coverage gate once baseline is established

---

## Dependency Graph Between Sections

```
Section 1 (main.py)  ──→  Section 2 (router dirs)  ──→  Section 3 (split large routers)
                                                    └──→  Section 4 (model dirs)
                                                    └──→  Section 5 (service dirs)

Section 6 (backend patterns) ← independent, do anytime

Section 7 (frontend files) ← independent, do anytime
Section 8 (frontend arch) ← after Section 7

Section 9 (docs cleanup) ← independent, do anytime (quick win)

Section 10 (tests) ← do alongside or after Sections 1-5
```

### Recommended Order

1. **Section 9** (docs cleanup) — Quick win, high visibility, zero risk
2. **Section 1** (main.py) — Unblocks Section 2, moderate effort
3. **Section 6** (backend patterns) — Permission deps + query patterns used by all subsequent work
4. **Section 2** (router dirs) — Creates the organizational structure
5. **Section 3** (split large routers) — Now routers have homes to split into
6. **Section 4** (model dirs) — Follows same pattern as routers
7. **Section 5** (service consolidation) — Highest risk, do after establishing patterns
8. **Section 7** (frontend files) — Independent track, can parallelize
9. **Section 8** (frontend arch) — After frontend files are manageable
10. **Section 10** (tests) — Ongoing, start early but intensify after refactoring

---

## Success Criteria

| Metric | Current | Target |
|--------|---------|--------|
| Root markdown files | 222 | ~10 |
| `main.py` lines | 601 | ~80 |
| Flat router files in `api/v1/` | 182 | 0 (all in subdirs) |
| Largest router file | 2,517 lines | <500 lines |
| Largest service file | 3,533 lines | <800 lines |
| Flat model files in `models/` | 115 | 0 (all in subdirs) |
| Largest frontend component | 3,765 lines | <500 lines |
| Largest frontend service | 3,619 lines | <600 lines |
| Frontend test files | 1 | 50+ |
| Backend test coverage | Unknown | 85%+ verified |

---

## Guiding Principles

1. **No behavior changes** — Refactoring means same inputs produce same outputs. No bug fixes or features mixed in.
2. **One PR per section** (or sub-section for large ones) — Keep reviews manageable.
3. **Backward-compatible re-exports** — When moving files, keep old import paths working via re-exports until all callers are migrated.
4. **Test after every move** — Run `pytest` and `npm test` after each structural change.
5. **Incremental progress** — Don't attempt all sections at once. Each section delivers standalone value.
