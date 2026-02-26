# LSC Module Dependency Analysis

**Date:** 2026-02-26
**Scope:** Full-stack dependency graph analysis (backend + frontend)
**Goal:** Map imports, find cycles, identify fragile/coupled modules, propose layered architecture

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Module Inventory](#2-module-inventory)
3. [Complete Dependency Map](#3-complete-dependency-map)
4. [Circular Dependencies](#4-circular-dependencies)
5. [Fragile Modules (Too Many Dependents)](#5-fragile-modules-too-many-dependents)
6. [Coupled Modules (Too Many Dependencies)](#6-coupled-modules-too-many-dependencies)
7. [God Modules](#7-god-modules)
8. [Proposed Layered Architecture](#8-proposed-layered-architecture)
9. [Migration Path](#9-migration-path)
10. [Refactoring Priority Matrix](#10-refactoring-priority-matrix)

---

## 1. Executive Summary

LSC's dependency structure is **surprisingly clean for a 2,600+ file codebase**. The major architectural layers flow correctly downward in most cases. However, there are specific structural issues that create brittleness and hidden coupling:

| Finding | Severity | Impact |
|---------|----------|--------|
| `core/ ↔ models/` circular dependency | **HIGH** | 6 core files import models, creating a bidirectional cycle |
| `models/user.py` is a God module | **HIGH** | 217 files depend on it; any change is a blast radius event |
| `services/ → schemas/` upward coupling | **MEDIUM** | 9 service files import schemas (layer violation) |
| `lib/api-client.ts` is a single point of failure | **MEDIUM** | 148 frontend files depend on one HTTP client |
| `core/authorization.py` is misplaced | **MEDIUM** | Heavy model imports make it belong in services/, not core/ |
| `core/optimized_queries.py` is misplaced | **MEDIUM** | Imports 6 model types; belongs in a repository or query layer |
| Broken imports in `checkout_facade_service.py` | **LOW** | Dead code referencing non-existent modules |
| No cross-domain cycles in `domain/` | **NONE** | DDD bounded contexts are properly isolated |

**Overall health: 7/10** — The bones are good, the spaghetti is manageable.

---

## 2. Module Inventory

### Backend (Python/FastAPI) — 1,110 `.py` files

| Module | Files | Purpose |
|--------|-------|---------|
| `app/core/` | 55 | Config, database, security, utilities |
| `app/models/` | 173 | SQLAlchemy ORM models |
| `app/schemas/` | 105 | Pydantic request/response schemas |
| `app/services/` | 348 | Business logic services |
| `app/api/v1/` | 308 | FastAPI route handlers |
| `app/domain/` | 91 | DDD aggregates, events, sagas |
| `app/infrastructure/` | 19 | Event store, message bus, ACL |
| `app/middleware/` | 11 | Request/response middleware |

### Frontend (TypeScript/React) — 1,352 `.ts`/`.tsx` files

| Module | Files | Purpose |
|--------|-------|---------|
| `src/pages/` | 445 | Page-level components |
| `src/components/` | 475 | Reusable UI components |
| `src/api/` | 239 | API client functions |
| `src/hooks/` | 57 | Custom React hooks |
| `src/features/` | 77 | Feature modules (accessibility, search) |
| `src/utils/` | 25 | Utility functions |
| `src/contexts/` | 11 | React Context providers |
| `src/constants/` | 7 | Application constants |
| `src/types/` | 6 | TypeScript type definitions |
| `src/lib/` | 3 | Core libraries (api-client) |
| `src/i18n/` | 5 | Internationalization |
| `src/services/` | 2 | Service layer |

---

## 3. Complete Dependency Map

### 3.1 Backend Dependency Flow

```
                    ┌─────────────────────────┐
                    │       main.py            │
                    │  (application entry)     │
                    └────┬───────────┬─────────┘
                         │           │
                    ┌────▼───┐  ┌────▼──────────┐
                    │ api/v1 │  │  middleware/   │
                    │ (308)  │  │  (11 files)   │
                    └──┬─┬───┘  └───────┬───────┘
                       │ │              │
              ┌────────┘ └──────┐       │
              ▼                 ▼       ▼
        ┌──────────┐    ┌────────────────────┐
        │services/ │    │     core/          │
        │ (348)    │◄───│  (55 files)        │
        └──┬──┬────┘    └───┬──────────┬─────┘
           │  │             │          │
           │  │    ┌────────┘    ┌─────┘
           │  └────┤             │ ◄── CYCLE! (6 files)
           │       │             │
           ▼       ▼             ▼
    ┌──────────┐  ┌──────────────────┐
    │ schemas/ │  │    models/       │
    │  (105)   │──│   (173 files)    │
    └──────────┘  └────────┬─────────┘
                           │
                    ┌──────▼──────┐
                    │core/database│
                    │  (Base)     │
                    └─────────────┘

    ┌──────────────────────────────────────┐
    │        domain/ (isolated DDD)        │
    │ ┌──────────┐ ┌────────────┐          │
    │ │shared/   │◄│cataloging/ │          │
    │ │(events,  │◄│circulation/│          │
    │ │interfaces│◄│finance/    │          │
    │ │value_obj)│◄│governance/ │          │
    │ └──────────┘◄│publishing/ │          │
    │              │makerspaces/│          │
    │              └────────────┘          │
    └──────────────┬───────────────────────┘
                   │
            ┌──────▼──────────┐
            │infrastructure/  │
            │(event_store,    │
            │ message_bus)    │
            └─────────────────┘
```

**Key observations:**
- `api/v1 → services → models/schemas → core/database` is the clean path
- `core/ → models/` is the problematic reverse dependency (6 files)
- `services/ → schemas/` is a minor layer violation (9 files)
- `domain/` is fully isolated from the legacy architecture
- Domain submodules only depend on `domain/shared/` (no cross-domain cycles)

### 3.2 Backend Inter-Module Dependency Matrix

Rows import from columns. Numbers = import statement count.

| From ↓ / To → | core | models | schemas | services | api | domain | infra | middleware |
|----------------|------|--------|---------|----------|-----|--------|-------|------------|
| **core** | internal | **21** | 0 | 0 | 0 | 0 | 0 | 0 |
| **models** | 62 (Base) | internal | 0 | 0 | 0 | 0 | 0 | 0 |
| **schemas** | 5 | 65 | internal | 0 | 0 | 0 | 0 | 0 |
| **services** | 80+ | 150+ | **9** | internal | 0 | 2 | 0 | 0 |
| **api/v1** | 100+ | 100+ | 100+ | 14 | internal | 0 | 0 | 0 |
| **domain** | 0 | 0 | 0 | 0 | 0 | internal | 2 | 0 |
| **infra** | 1 | 1 | 0 | 0 | 0 | 8 | internal | 0 |
| **middleware** | 8 | 0 | 0 | 0 | 0 | 0 | 0 | internal |

**Violations highlighted in bold.**

### 3.3 Frontend Dependency Flow

```
                 ┌──────────────────┐
                 │  pages/ (445)    │
                 └──┬──┬──┬──┬─────┘
                    │  │  │  │
         ┌──────────┘  │  │  └──────────────┐
         ▼             ▼  ▼                  ▼
  ┌────────────┐ ┌──────────┐ ┌───────────┐ ┌──────────┐
  │components/ │ │contexts/ │ │  hooks/   │ │features/ │
  │   (475)    │ │  (11)    │ │  (57)     │ │  (77)    │
  └──┬──┬──────┘ └──┬───┬──┘ └──┬────────┘ └──┬───────┘
     │  │           │   │       │              │
     │  └───────────┤   │   ┌──┘              │
     │              │   │   │                  │
     ▼              ▼   ▼   ▼                  ▼
  ┌──────────┐  ┌───────────────┐  ┌─────────────────┐
  │  api/    │  │    utils/     │  │   constants/    │
  │  (239)   │  │    (25)      │  │   types/ i18n/  │
  └────┬─────┘  └──────────────┘  └─────────────────┘
       │
       ▼
  ┌──────────┐
  │  lib/    │
  │api-client│
  │  (3)     │
  └──────────┘
```

### 3.4 Frontend Inter-Module Dependency Matrix

Import counts by directory (using `@/` alias imports):

| From ↓ / To → | components | api | utils | contexts | lib | hooks | constants | i18n | features | types | pages | services |
|----------------|-----------|-----|-------|----------|-----|-------|-----------|------|----------|-------|-------|----------|
| **pages** | 133 | 120 | 45 | 33 | 11 | 11 | 6 | 4 | 4 | 6 | 9 | 0 |
| **components** | 180 | 110 | 33 | 8 | 6 | 17 | 17 | 9 | 2 | 0 | 0 | 2 |
| **hooks** | 0 | 9 | 1 | 1 | 1 | 0 | 5 | 0 | 4 | 1 | 0 | 1 |
| **contexts** | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| **api** | 0 | 28 | 9 | 0 | 128 | 0 | 1 | 0 | 0 | 0 | 0 | 1 |
| **features** | 1 | 0 | 11 | 0 | 1 | 1 | 1 | 0 | 1 | 0 | 0 | 0 |
| **lib** | 0 | 1 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| **utils** | 0 | 1 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |

**Key observations:**
- **No upward dependency violations** — lower layers don't import from higher layers
- `contexts/` doesn't import from `components/` (clean)
- `api/` doesn't import from `contexts/` or `components/` (clean)
- `lib/` doesn't import from `contexts/` or `components/` (clean)
- `components/ → api/` (110 imports) is the strongest coupling to watch

---

## 4. Circular Dependencies

### 4.1 CONFIRMED: `core/ ↔ models/` (Backend)

**Direction A — `models/ → core/` (expected, 62 imports):**
Every model imports `Base` from `core.database`. This is correct and necessary.

**Direction B — `core/ → models/` (problematic, 6 files):**

| File | What it imports | Why it's a problem |
|------|----------------|-------------------|
| `core/authorization.py` | `Permission`, `RolePermission`, `User`, `UserRole`, `Fine`, `FineStatus`, `SystemSettings`, `ConsortiumPatronLink` | Authorization logic depends on 4 model files |
| `core/optimized_queries.py` | `User`, `CatalogItem`, `Checkout`, `CheckoutStatus`, `Fine`, `FineStatus`, `Hold`, `HoldStatus` | Pre-built queries reference 4 model files |
| `core/notification_tracker.py` | `FailedNotificationRecord`, etc. | Notification failure tracking references models |
| `core/pii_audit.py` | `UserRole` | PII audit checks user roles |
| `core/pii_scope.py` | `UserRole` | PII scope checks user roles |
| `core/timezone_utils.py` | `Branch` | Timezone lookup needs branch model |
| `core/test_utils.py` | `User`, `UserRole` | Test factory (acceptable in test code) |

**Why this matters:** Python loads modules eagerly. A circular import between `core/` and `models/` means import order matters at startup. Currently this works because:
- Most reverse imports use **lazy imports** (inside function bodies)
- `core/authorization.py` uses top-level imports but loads after models

**Risk:** Adding a new top-level import in either direction could break app startup with `ImportError`.

### 4.2 NOT CIRCULAR (but notable)

| Potential Cycle | Status | Details |
|-----------------|--------|---------|
| `models/ ↔ schemas/` | **Clean** | Schemas import models; models never import schemas |
| `services/ ↔ api/` | **Clean** | API imports services; services never import API |
| `services/ ↔ models/` | **Clean** | Services import models; models never import services |
| `domain/ cross-module` | **Clean** | Only `circulation/sagas/` imports `finance/events` (intentional for saga orchestration); no reverse |
| `domain/ ↔ infrastructure/` | **Acceptable** | Event wiring depends on message bus; infra depends on domain events |

### 4.3 Frontend: No Circular Dependencies Detected

The frontend has **zero circular dependency violations** at the directory level:
- `contexts/` does not import from `components/`
- `api/` does not import from `contexts/` or `components/`
- `lib/` does not import from `contexts/` or `components/`
- `utils/` does not import from `contexts/` or `components/`

---

## 5. Fragile Modules (Too Many Dependents)

A module is **fragile** when many other files depend on it. Changes to fragile modules have a large blast radius.

### 5.1 Backend — Top 15 Most-Depended-Upon Files

| Rank | Module | Dependents | Risk |
|------|--------|-----------|------|
| 1 | `models/user.py` | **217** | CRITICAL |
| 2 | `core/database.py` | **139** | CRITICAL |
| 3 | `models/mixins.py` | **124** | CRITICAL |
| 4 | `models/catalog.py` | **83** | HIGH |
| 5 | `core/datetime_utils.py` | **82** | HIGH |
| 6 | `models/circulation.py` | **77** | HIGH |
| 7 | `models/fine.py` | **51** | MEDIUM |
| 8 | `core/security.py` | **40** | MEDIUM |
| 9 | `models/inventory.py` | **31** | MEDIUM |
| 10 | `domain/shared/events/base.py` | **30** | MEDIUM |
| 11 | `core/config.py` | **26** | MEDIUM |
| 12 | `models/multi_branch.py` | **23** | LOW |
| 13 | `models/indie_author.py` | **22** | LOW |
| 14 | `models/acquisition.py` | **17** | LOW |
| 15 | `models/learning.py` | **14** | LOW |

### 5.2 Frontend — Top 15 Most-Depended-Upon Files

| Rank | Module | Dependents | Risk |
|------|--------|-----------|------|
| 1 | `lib/api-client.ts` | **148** | CRITICAL |
| 2 | `utils/helpers.ts` | **71** | HIGH |
| 3 | `api/api.ts` | **58** | HIGH |
| 4 | `components/ui/card.tsx` | **40** | MEDIUM |
| 5 | `components/ui/button.tsx` | **35** | MEDIUM |
| 6 | `contexts/AuthContext.tsx` | **34** | MEDIUM |
| 7 | `components/ui/Button.tsx` | **30** | MEDIUM |
| 8 | `api/client.ts` | **30** | MEDIUM |
| 9 | `api/staff-api.ts` | **29** | MEDIUM |
| 10 | `constants/timeouts.ts` | **26** | LOW |
| 11 | `components/ui/badge.tsx` | **25** | LOW |
| 12 | `utils/tokenStore.ts` | **21** | LOW |
| 13 | `components/ui/label.tsx` | **18** | LOW |
| 14 | `components/StandardPageLayout.tsx` | **15** | LOW |
| 15 | `components/ui/select.tsx` | **15** | LOW |

**Note:** Frontend has `button.tsx` (35) and `Button.tsx` (30) — possible case-sensitivity issue or intentional dual export. Worth investigating.

---

## 6. Coupled Modules (Too Many Dependencies)

A module is **coupled** when it imports from many other modules. Coupled modules are hard to test, move, or refactor.

### 6.1 Backend — Most Coupled Layers

| Module | Imports From | Coupling Assessment |
|--------|-------------|-------------------|
| `api/v1/` | core, models, schemas, services, auth, dependencies | **Expected** — API layer is the composition root |
| `services/` | core, models, schemas (9), domain (2), other services (12) | **Moderate** — service-to-service coupling is concerning |
| `core/authorization.py` | 4 model files, core internals | **Misplaced** — too coupled to be in core/ |
| `core/optimized_queries.py` | 4 model files | **Misplaced** — these are repository-pattern queries |
| `main.py` | core, api, middleware, services, infrastructure | **Expected** — app entry point |

### 6.2 Backend — Service-to-Service Coupling

12 service files import from other services. Key chains:

```
consortium_billing_scheduler → consortium_billing_service
                             → consortium_invoice_export_service

ncip/service → hold_service
             → checkout_service

pto_promotion_service → pto_service (7 lazy imports!)

shelf_reading_service → call_number_service

workflow_event_integration → workflow_engine

shift_swap_jobs → shift_swap_service
```

**Assessment:** Service-to-service coupling is **moderate and manageable**. Most cross-service imports use lazy imports or follow natural domain relationships. The `pto_promotion_service → pto_service` coupling (7 imports) is the strongest.

### 6.3 Frontend — Most Coupled Layers

| Module | Imports From (count) | Assessment |
|--------|---------------------|------------|
| `pages/` | components(133), api(120), utils(45), contexts(33), lib(11), hooks(11), pages(9) | **Expected** — pages compose everything |
| `components/` | components(180), api(110), utils(33), hooks(17), constants(17), contexts(8) | **Watch** — 110 direct api imports |
| `api/` | lib(128), api(28), utils(9) | **Clean** — depends on lib layer |

**Key concern:** `components/ → api/` (110 imports) means UI components directly call API functions rather than receiving data via props or hooks. This couples the component layer to the API layer.

---

## 7. God Modules

God modules are files that "know too much" — they either have too many dependents, too many dependencies, or export too many symbols.

### 7.1 Backend God Modules

#### `models/user.py` — 217 dependents
- Exports: `User`, `UserRole`, `RefreshToken`, `PasswordHistory`, `DeletedEmail`, `NoticePreference`, `AddressStatus`, `PatronStatus`
- **Problem:** Combines user identity, roles, auth tokens, password history, and patron status in one file
- **Impact:** Any schema change to the `User` model requires testing across 217 files

#### `models/__init__.py` — 911 lines, ~480 exported symbols
- Re-exports every model from every model file
- This is the "mega barrel" that forces SQLAlchemy to load all models at startup
- **Problem:** Changes to any model file ripple through this init

#### `core/authorization.py` — imports 4 model files
- Contains permission checking, role validation, fine checking, system settings
- **Problem:** Does too much for a "core" utility; it's effectively a service

#### `models/mixins.py` — 124 dependents
- Base mixins used by all models
- **Risk:** Acceptable (these are stable base classes), but changes cascade everywhere

### 7.2 Frontend God Modules

#### `lib/api-client.ts` — 148 dependents
- The single HTTP client used by every API module
- **Problem:** Single point of failure; no abstraction layer between API functions and HTTP transport

#### `utils/helpers.ts` — 71 dependents
- General utility bag imported everywhere
- **Problem:** Likely a "junk drawer" of unrelated functions; should be split by concern

#### `api/api.ts` — 58 dependents
- Central API function definitions
- **Risk:** High coupling but expected for a monolithic API layer

---

## 8. Proposed Layered Architecture

### 8.1 Backend Target Architecture

```
Layer 0: FOUNDATION (no app imports)
├── core/config.py
├── core/database.py (Base, engine, session)
├── core/datetime_utils.py
├── core/logging.py
├── core/exceptions.py
├── core/error_codes.py
└── core/encryption.py

Layer 1: DOMAIN TYPES (imports: Layer 0 only)
├── models/mixins.py
├── models/*.py (all ORM models)
├── domain/shared/value_objects/
└── domain/shared/events/base.py

Layer 2: SCHEMAS + REPOSITORIES (imports: Layer 0-1)
├── schemas/*.py
├── core/pagination.py
├── repositories/  ← NEW: extract from core/optimized_queries.py
└── domain/shared/interfaces/

Layer 3: DOMAIN LOGIC (imports: Layer 0-2)
├── domain/cataloging/
├── domain/circulation/
├── domain/finance/
├── domain/governance/
├── domain/publishing/
├── domain/makerspaces/
├── core/security.py (pure auth token logic)
└── validators/

Layer 4: APPLICATION SERVICES (imports: Layer 0-3)
├── services/*.py
├── authorization.py  ← MOVED from core/
├── infrastructure/
└── domain/event_wiring.py

Layer 5: PRESENTATION (imports: Layer 0-4)
├── api/v1/*.py
├── middleware/*.py
└── main.py
```

**Key changes from current architecture:**
1. **Move `core/authorization.py` → `services/authorization_service.py`**
2. **Move `core/optimized_queries.py` → `repositories/` new module**
3. **Move `core/notification_tracker.py` → `services/`**
4. **Move `core/pii_audit.py` and `core/pii_scope.py` → `services/`** (or extract `UserRole` enum to a shared types module)
5. **Move `core/timezone_utils.py` branch lookup → `services/`** (keep pure timezone math in core)

### 8.2 Frontend Target Architecture

```
Layer 0: FOUNDATION (no app imports)
├── constants/
├── types/
├── i18n/
└── config/

Layer 1: INFRASTRUCTURE (imports: Layer 0 only)
├── lib/api-client.ts
├── utils/tokenStore.ts
└── utils/helpers/ ← SPLIT into focused modules

Layer 2: DATA ACCESS (imports: Layer 0-1)
├── api/*.ts (API functions)
└── services/*.ts

Layer 3: STATE + LOGIC (imports: Layer 0-2)
├── contexts/*.tsx
├── hooks/*.tsx
└── features/*.tsx

Layer 4: UI PRIMITIVES (imports: Layer 0-1 only)
├── components/ui/*.tsx (button, card, badge, etc.)
└── components/StandardPageLayout.tsx

Layer 5: COMPOSED UI (imports: Layer 0-4)
├── components/{domain}/*.tsx
└── components/*.tsx

Layer 6: PAGES (imports: all layers)
├── pages/*.tsx
└── routes/
```

**Key changes from current architecture:**
1. **Split `utils/helpers.ts`** into focused modules (formatting, validation, etc.)
2. **Move direct API calls out of components** — use hooks as intermediary
3. **Establish `components/ui/` as a stable, API-independent layer**

---

## 9. Migration Path

### Phase 1: Break the Core↔Models Cycle (HIGH IMPACT, LOW RISK)

**Goal:** Eliminate the `core/ → models/` reverse dependency

**Step 1.1:** Extract `UserRole` enum to a shared location
```
# Create: app/core/enums.py (or app/models/enums/user_enums.py)
# Move: UserRole enum from models/user.py
# Update: core/pii_audit.py, core/pii_scope.py to import from new location
# Keep: models/user.py re-exports UserRole for backward compatibility
```

**Step 1.2:** Move `core/authorization.py` → `app/services/authorization_service.py`
```
# This file imports Permission, RolePermission, User, UserRole, Fine,
# FineStatus, SystemSettings, ConsortiumPatronLink
# It belongs in the service layer, not core
# Update: api/v1/auth.py and api/v1/dependencies.py imports
```

**Step 1.3:** Move `core/optimized_queries.py` → `app/repositories/optimized_queries.py`
```
# This file contains pre-built SQLAlchemy queries for User, CatalogItem,
# Checkout, Fine, Hold models
# It's a repository pattern — should live in a repository layer
# Update: all importers (likely api/ and services/)
```

**Step 1.4:** Use lazy imports for remaining `core/ → models/` references
```python
# core/notification_tracker.py — already uses lazy import (inside function)
# core/timezone_utils.py — move Branch lookup to lazy import
```

**Estimated effort:** 2-3 hours
**Files changed:** ~15-20
**Risk:** Low — mostly moving files and updating import paths

### Phase 2: Split Backend God Modules (MEDIUM IMPACT, MEDIUM RISK)

**Step 2.1:** Split `models/user.py` into focused files
```
models/user.py          → models/user/user.py (User, UserRole)
                        → models/user/auth.py (RefreshToken, PasswordHistory)
                        → models/user/patron.py (PatronStatus, NoticePreference)
                        → models/user/__init__.py (re-export all for compatibility)
```

**Step 2.2:** Split `models/__init__.py` into lazy registration
```python
# Instead of importing 480+ symbols eagerly, use a configure_mappers()
# call at startup (already done in main.py startup_event)
# Reduce __init__.py to only the most commonly imported symbols
```

**Estimated effort:** 4-6 hours
**Files changed:** ~20-30 (mostly import path updates)
**Risk:** Medium — SQLAlchemy relationship resolution depends on import order

### Phase 3: Decouple Frontend Components from API (MEDIUM IMPACT, HIGH EFFORT)

**Step 3.1:** Create data-fetching hooks for common patterns
```typescript
// Instead of: components directly importing from @/api/
// Create: hooks/usePatronData.ts, hooks/useCatalogSearch.ts, etc.
// Components receive data via props or hooks, not direct API calls
```

**Step 3.2:** Split `utils/helpers.ts` into focused modules
```
utils/helpers.ts → utils/formatting.ts (date, currency, string formatting)
                 → utils/validation.ts (input validation helpers)
                 → utils/url.ts (URL building/parsing)
                 → utils/helpers.ts (re-exports for backward compat)
```

**Step 3.3:** Consolidate `button.tsx` / `Button.tsx` duplication
```
Investigate: are these the same component with different casing?
If so: consolidate to single canonical import
```

**Estimated effort:** 8-12 hours
**Files changed:** 100+
**Risk:** High — touches many files; needs comprehensive testing

### Phase 4: Service Layer Cleanup (LOW IMPACT, LOW RISK)

**Step 4.1:** Extract schemas from services
```
# 9 service files import from schemas/
# Move schema construction to a "presenter" or "mapper" layer
# Services return domain objects; presenters convert to schemas
```

**Step 4.2:** Add `import-linter` to CI
```toml
# pyproject.toml
[tool.importlinter]
root_packages = ["app"]

[[tool.importlinter.contracts]]
name = "Core must not import models"
type = "forbidden"
source_modules = ["app.core"]
forbidden_modules = ["app.models"]

[[tool.importlinter.contracts]]
name = "Models must not import services"
type = "forbidden"
source_modules = ["app.models"]
forbidden_modules = ["app.services"]

[[tool.importlinter.contracts]]
name = "Services must not import API"
type = "forbidden"
source_modules = ["app.services"]
forbidden_modules = ["app.api"]
```

**Estimated effort:** 1-2 hours
**Files changed:** 1 (pyproject.toml) + CI config

---

## 10. Refactoring Priority Matrix

Sorted by **value/effort ratio** (highest first):

| # | Refactoring | Value | Effort | Ratio | Unlocks |
|---|-------------|-------|--------|-------|---------|
| 1 | **Add `import-linter` to CI** | HIGH | 1hr | **10x** | Prevents future regressions; makes all other work stick |
| 2 | **Move `core/authorization.py` to services/** | HIGH | 2hr | **5x** | Breaks biggest chunk of core↔models cycle; clarifies layer boundaries |
| 3 | **Move `core/optimized_queries.py` to repositories/** | MEDIUM | 2hr | **3x** | Breaks core↔models cycle; establishes repository pattern |
| 4 | **Extract `UserRole` enum to shared types** | MEDIUM | 1hr | **3x** | Breaks core/pii_audit and core/pii_scope model dependency |
| 5 | **Split `utils/helpers.ts`** | MEDIUM | 2hr | **2.5x** | Reduces blast radius of 71-dependent God module |
| 6 | **Lazy-import remaining core→model refs** | MEDIUM | 1hr | **2x** | Completes core↔models cycle elimination |
| 7 | **Consolidate Button/button component** | LOW | 0.5hr | **2x** | Removes confusion; 65 dependents unified |
| 8 | **Split `models/user.py`** | HIGH | 6hr | **1.5x** | Reduces 217-dependent God module blast radius |
| 9 | **Create data-fetching hooks for components** | MEDIUM | 8hr | **1x** | Decouples 110 component→api imports |
| 10 | **Extract schemas from 9 services** | LOW | 4hr | **0.5x** | Cleaner layer separation but low practical impact |

### Quick Wins (< 2 hours each, do first):

1. Add `import-linter` with layer contracts
2. Move `authorization.py` from `core/` to `services/`
3. Move `optimized_queries.py` from `core/` to new `repositories/`
4. Extract `UserRole` enum to `core/enums.py`
5. Make `core/timezone_utils.py` Branch lookup a lazy import

These 5 changes eliminate the `core/ ↔ models/` cycle entirely and establish enforcement to prevent regression.

### Medium-Term (1-2 sprints):

6. Split `models/user.py` into sub-package
7. Split `utils/helpers.ts` into focused modules
8. Create data-fetching hooks for top-20 most-API-coupled components
9. Fix broken imports in `checkout_facade_service.py`

### Long-Term (next quarter):

10. Establish formal repository layer for complex queries
11. Introduce presenter/mapper layer between services and schemas
12. Complete component→hook migration for API decoupling
13. Consider splitting `models/__init__.py` mega-barrel

---

## Appendix A: Domain Module Internal Dependencies

The DDD `domain/` module has exemplary structure. Each bounded context depends only on `shared/`:

```
shared/events/base.py      ← cataloging, circulation, finance, governance, publishing, makerspaces
shared/events/registry.py  ← cataloging, circulation
shared/interfaces/aggregate ← cataloging, circulation
shared/interfaces/repository← cataloging, circulation
shared/value_objects/base   ← cataloging, finance (Money type)
```

**Only intentional cross-domain dependency:**
- `circulation/sagas/loan_lifecycle_saga.py` → `finance/events` (FineAssessed, FinePaidInFull, FineWaived)
- This is correct saga orchestration: circulation reacts to finance events.
- Finance does NOT import from circulation (no reverse dependency).

## Appendix B: Broken Imports Found

`backend/app/services/checkout_facade_service.py` contains lazy imports referencing non-existent modules:
- Line 196: `from .lifecycle import process_expired_holds` — no `lifecycle.py` in services/
- Line 294: `from .circulation import check_and_create_overdue_fine` — no `circulation.py` in services/ (only `circulation_service.py`)
- Line 302: `from .lifecycle import process_expired_holds` — same as line 196

These are dead code paths that would raise `ModuleNotFoundError` if executed.

## Appendix C: Services → Schemas Coupling (9 files)

| Service File | Schema Import |
|-------------|---------------|
| `book_club_patron_service.py` | `schemas.book_club_patron` |
| `consortium_invoice_export_service.py` | `schemas.multi_branch` |
| `dashboard_service.py` | `schemas.dashboard` |
| `meeting_prep_service.py` | `schemas.meeting_prep` |
| `navigation_service.py` | `schemas.navigation` |
| `notification_preferences_service.py` | `schemas.notification_preferences` |
| `patron_reading_insights_service.py` | `schemas.patron_insights` |
| `quiz_service.py` | `schemas.learning` |
| `strategic_analytics_service.py` | `schemas.strategic` |

These services construct Pydantic response objects directly rather than returning domain objects. While functional, this couples business logic to API presentation concerns.
