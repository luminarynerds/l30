# Route God-File Split — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Split the 7 largest route files (1400–2400 lines) into domain-focused packages, one file at a time, with a verified Docker build after each.

**Architecture:** Each god file `foo.py` becomes a package `foo/` with an `__init__.py` that re-exports `router` for backward compatibility. Sub-modules get their own `APIRouter()` with the same prefix/tags, and `__init__.py` merges them into one router. This matches the working `acquisition/`, `staff/`, `indie/`, `board/` patterns already in the codebase.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy async, Docker Compose

---

## Key Rules

1. **One file per task. Build-test after each.** Never batch multiple splits.
2. **Backward compatibility:** `from .api.v1 import foo` and `foo.router` must still work after the split. The package `__init__.py` handles this.
3. **No logic changes.** Move code only. Do not rename endpoints, change imports in `main.py`, or refactor business logic.
4. **Import depth:** Files inside `app/api/v1/foo/` use `from ....core.database import get_db` (4 dots, one more than the flat file's 3 dots).
5. **Verification command** (run after every split):
   ```bash
   cd /opt/l30 && docker compose up -d --build backend && sleep 60 && docker compose ps backend
   ```
   Must show `(healthy)`. If not, check `docker compose logs --tail=30 backend` and fix before proceeding.

## Working Pattern (from `acquisition/__init__.py`)

```python
# foo/__init__.py
from . import sub_a, sub_b, sub_c
from fastapi import APIRouter
router = APIRouter()
router.include_router(sub_a.router)
router.include_router(sub_b.router)
router.include_router(sub_c.router)
__all__ = ["router", "sub_a", "sub_b", "sub_c"]
```

Each sub-module:
```python
# foo/sub_a.py
from fastapi import APIRouter, Depends, ...
from ....core.database import get_db     # <-- 4 dots (one deeper than flat file)
from ....core.rate_limit import limiter
# ... all needed imports ...
router = APIRouter()

@router.get("/whatever")
async def whatever(...):
    ...
```

## Split Plan for Each File

### Task 1: `privacy.py` (2368 lines → 5 sub-modules)

**Sections** (marked by `# ===` comments in the file):
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~75 | `hash_email_for_block`, `check_email_blocked`, `record_deleted_email`, `create_audit_log`, `check_deletion_eligibility` (private functions, no router) |
| `children.py` | ~200 | Child registration, parental consent, resend consent, get-my-children |
| `data_export.py` | ~200 | `/export` endpoint (GDPR data export) |
| `account_deletion.py` | ~400 | All `/account/*` deletion endpoints (patron-initiated) |
| `staff_deletion.py` | ~400 | All `/staff/*` deletion endpoints |
| `consent.py` | ~200 | Consent records, data-sharing settings |
| `data_correction.py` | ~200 | Data correction requests |
| `schemas.py` | ~180 | All `class *Request/Response(BaseModel)` defined inline in the file |

**Files:**
- Delete: `app/api/v1/privacy.py`
- Create: `app/api/v1/privacy/__init__.py`
- Create: `app/api/v1/privacy/schemas.py`
- Create: `app/api/v1/privacy/helpers.py`
- Create: `app/api/v1/privacy/children.py`
- Create: `app/api/v1/privacy/data_export.py`
- Create: `app/api/v1/privacy/account_deletion.py`
- Create: `app/api/v1/privacy/staff_deletion.py`
- Create: `app/api/v1/privacy/consent.py`
- Create: `app/api/v1/privacy/data_correction.py`

**Step 1:** Read `privacy.py` fully. Identify every import at the top and every section boundary.

**Step 2:** Create `privacy/schemas.py` — move all inline `BaseModel` classes (lines ~81–257).

**Step 3:** Create `privacy/helpers.py` — move helper functions (lines ~263–412). Import schemas from `.schemas`.

**Step 4:** Create sub-modules for each endpoint section. Each gets its own `router = APIRouter()` and imports from `....core.*`, `.schemas`, `.helpers`.

**Step 5:** Create `privacy/__init__.py`:
```python
from fastapi import APIRouter
from . import children, data_export, account_deletion, staff_deletion, consent, data_correction

router = APIRouter()
router.include_router(children.router)
router.include_router(data_export.router)
router.include_router(account_deletion.router)
router.include_router(staff_deletion.router)
router.include_router(consent.router)
router.include_router(data_correction.router)

__all__ = ["router", "children", "data_export", "account_deletion", "staff_deletion", "consent", "data_correction"]
```

**Step 6:** Delete `privacy.py`. Verify: `docker compose up -d --build backend`, wait for healthy.

**Step 7:** Commit: `refactor: split privacy.py (2368 lines) into domain-focused package`

---

### Task 2: `catalog.py` (2006 lines → 4 sub-modules)

**Sections:**
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~150 | `_escape_ilike`, `_execute_catalog_search`, `_get_catalog_item_with_images`, `require_staff_role`, `check_for_duplicates` |
| `browse.py` | ~400 | List/search/suggest/barcode-lookup/new-arrivals (public read endpoints) |
| `crud.py` | ~300 | Create/update/delete catalog items, bulk update, duplicate check endpoint |
| `search.py` | ~300 | Advanced search (POST + GET), MARC export |
| `images.py` | ~250 | Image upload/reorder/delete, cover fetch, cover populate, cover stats |

**Files:**
- Delete: `app/api/v1/catalog.py`
- Create: `app/api/v1/catalog/__init__.py`, `helpers.py`, `browse.py`, `crud.py`, `search.py`, `images.py`

**Same pattern as Task 1.** Build-test. Commit: `refactor: split catalog.py into domain-focused package`

---

### Task 3: `circulation.py` (2040 lines → 4 sub-modules)

**Sections** (well-marked with `# ===`):
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~80 | `require_admin_for_jobs`, `get_user_hold_expiry`, `check_hold_limit`, `validate_pickup_location` |
| `checkouts.py` | ~400 | Checkout, checkin, return, active checkouts, user checkouts, history, fines, fines summary |
| `holds.py` | ~500 | Place/cancel/list holds, aging report, renew |
| `hold_shelf.py` | ~300 | HOLD SHELF MANAGEMENT: assign slot, expiring holds, patron-on-way, QR pickup, slip printing, pull list, shelf capacity |
| `jobs.py` | ~200 | Background jobs: process-expired-holds, process-overdue-fines, resolve-problem |

**Files:**
- Delete: `app/api/v1/circulation.py`
- Create: `app/api/v1/circulation/__init__.py`, `helpers.py`, `checkouts.py`, `holds.py`, `hold_shelf.py`, `jobs.py`

Build-test. Commit: `refactor: split circulation.py into domain-focused package`

---

### Task 4: `outreach.py` (1980 lines → 5 sub-modules)

**Sections:**
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~20 | `require_staff` dependency |
| `partners.py` | ~300 | Partner CRUD + contacts |
| `deposits.py` | ~200 | Deposit collection, refund, apply |
| `visits.py` | ~250 | Visit scheduling, completion, cancellation |
| `institutional.py` | ~350 | Institutional cards, checkouts, bulk checkout/return |
| `statistics.py` | ~200 | Statistics dashboard, reports |

**Files:**
- Delete: `app/api/v1/outreach.py`
- Create: `app/api/v1/outreach/__init__.py`, `helpers.py`, `partners.py`, `deposits.py`, `visits.py`, `institutional.py`, `statistics.py`

Build-test. Commit: `refactor: split outreach.py into domain-focused package`

---

### Task 5: `cannabis_strains.py` (1978 lines → 7 sub-modules)

**Sections:**
| Sub-module | Lines | Content |
|---|---|---|
| `common.py` | ~100 | `require_seed_library_enabled`, `require_staff`, `require_admin`, paginated response models |
| `disclaimers.py` | ~20 | Legal disclaimers endpoint |
| `age_verification.py` | ~100 | Age verification status/verify/revoke |
| `strains.py` | ~350 | Strain CRUD, terpene profiles, lineage, dispensary links |
| `education.py` | ~200 | Terpene education, medical conditions, drug interactions, research |
| `reviews.py` | ~200 | Strain reviews, journal, consumption log |
| `community.py` | ~200 | Discussions, curated lists, events, social sharing |
| `analytics.py` | ~150 | Staff analytics, search trends |

**Files:**
- Delete: `app/api/v1/cannabis_strains.py`
- Create: `app/api/v1/cannabis_strains/__init__.py`, `common.py`, `disclaimers.py`, `age_verification.py`, `strains.py`, `education.py`, `reviews.py`, `community.py`, `analytics.py`

Build-test. Commit: `refactor: split cannabis_strains.py into domain-focused package`

---

### Task 6: `staff_fines.py` (1820 lines → 5 sub-modules)

**Sections:**
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~100 | `_track_payment`, `generate_receipt_number`, `calculate_next_payment_date`, `create_fine_audit_log` |
| `fines.py` | ~400 | List/create/waive/pay fines |
| `history.py` | ~100 | Patron fine history |
| `partial_payments.py` | ~270 | Partial payment endpoint |
| `payment_plans.py` | ~350 | Payment plan CRUD + payments |
| `receipts.py` | ~100 | Receipt generation |
| `analytics.py` | ~200 | Fine analytics, payment history list, check bounced/cleared |

**Files:**
- Delete: `app/api/v1/staff_fines.py`
- Create: `app/api/v1/staff_fines/__init__.py`, `helpers.py`, `fines.py`, `history.py`, `partial_payments.py`, `payment_plans.py`, `receipts.py`, `analytics.py`

Build-test. Commit: `refactor: split staff_fines.py into domain-focused package`

---

### Task 7: `auth.py` (1674 lines → 4 sub-modules)

**Sections:**
| Sub-module | Lines | Content |
|---|---|---|
| `helpers.py` | ~150 | Cache helpers, cookie helpers, `log_security_event`, `add_deprecated_get_headers`, `get_current_user`, `get_optional_user`, `generate_library_card` |
| `registration.py` | ~200 | Register, check-duplicate, address-suggestions, registration-preferences |
| `login.py` | ~500 | Login, logout, refresh, magic-link (request + verify) |
| `password.py` | ~200 | Forgot-password, reset-password, change-password |
| `sessions.py` | ~100 | List sessions, revoke session, revoke all |
| `profile.py` | ~100 | `/me` GET/PUT, UI mode patch |

**IMPORTANT:** `get_current_user` and `get_optional_user` are imported by many other modules via `from ..auth import get_current_user`. After splitting, these must be re-exported from `auth/__init__.py`:
```python
from .helpers import get_current_user, get_optional_user, get_current_user as get_current_user
```

**Files:**
- Delete: `app/api/v1/auth.py`
- Create: `app/api/v1/auth/__init__.py`, `helpers.py`, `registration.py`, `login.py`, `password.py`, `sessions.py`, `profile.py`

Build-test. Commit: `refactor: split auth.py into domain-focused package`

---

## Post-Split Cleanup (Task 8)

**Step 1:** Clean up `__init__.py` — remove disabled modules from `__all__` that don't exist.

**Step 2:** Run full verification:
```bash
cd /opt/l30 && docker compose down && docker compose up -d --build && sleep 90 && docker compose ps
```
All 5 containers must be `(healthy)`.

**Step 3:** Spot-check a few API endpoints:
```bash
curl -s http://localhost:8081/api/v1/catalog/items | head -c 200
curl -s http://localhost:8081/api/v1/health
```

**Step 4:** Commit: `refactor: clean up v1/__init__.py after god-file splits`
