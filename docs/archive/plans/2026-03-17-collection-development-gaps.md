# Collection Development Gaps — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Close all 7 gaps in the collection development pipeline so every stage (discovery → ordering → receiving → processing → cataloging → inventory → weeding → disposal) is fully functional end-to-end.

**Architecture:** Each gap is an independent task that can be implemented in any order. All follow L30 conventions: FastAPI router + Pydantic schemas + SQLAlchemy models on backend; React + TypeScript + Tailwind on frontend. Feature flags gate new pages where appropriate.

**Tech Stack:** Python 3.12 / FastAPI / SQLAlchemy async / PostgreSQL 16 / React 18 / TypeScript / Tailwind CSS

---

## Task 1: Donations Intake Workflow

**Problem:** `AcquisitionSource.DONATION` exists as an enum value but there's no workflow to receive donated items — no model, no routes, no UI. Staff can't log incoming book donations, track donors, or process donated items into the catalog.

**Files:**
- Create: `backend/app/models/donation.py`
- Create: `backend/app/schemas/donation.py`
- Create: `backend/app/api/v1/donations.py`
- Create: `frontend/src/api/donations-api.ts`
- Create: `frontend/src/pages/StaffDonationsPage.tsx`
- Modify: `backend/app/models/__init__.py` — add DonationRecord import
- Modify: `backend/app/api/v1/registry.py` — register donations router
- Modify: `frontend/src/routes/StaffRoutes.tsx` — add /staff/donations route
- Create: `backend/migrations/027_donation_records.sql`

### Step 1: Create the DonationRecord model

**File: `backend/app/models/donation.py`**

```python
"""Donation intake tracking for book/material donations."""

import enum
from datetime import date

from sqlalchemy import (Boolean, Column, Date, DateTime, Enum, ForeignKey,
                        Integer, String, Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base
from .mixins import TimestampMixin


class DonationStatus(str, enum.Enum):
    PENDING = "pending"          # Received, not yet reviewed
    UNDER_REVIEW = "under_review"  # Staff is evaluating
    ACCEPTED = "accepted"        # Will add to collection
    DECLINED = "declined"        # Not suitable for collection
    PROCESSED = "processed"      # Added to catalog / item copies created


class DonationRecord(Base, TimestampMixin):
    """Tracks incoming material donations from the public."""

    __tablename__ = "donation_records"

    id = Column(Integer, primary_key=True, index=True)

    # Donor info (optional — anonymous donations allowed)
    donor_name = Column(String(255), nullable=True)
    donor_email = Column(String(255), nullable=True)
    donor_phone = Column(String(50), nullable=True)
    donor_address = Column(Text, nullable=True)
    is_anonymous = Column(Boolean, nullable=False, default=False)
    tax_receipt_requested = Column(Boolean, nullable=False, default=False)
    tax_receipt_sent = Column(Boolean, nullable=False, default=False)

    # Donation details
    title = Column(String(500), nullable=True)
    author = Column(String(500), nullable=True)
    isbn = Column(String(20), nullable=True)
    material_type = Column(String(50), nullable=True)  # book, dvd, cd, etc.
    quantity = Column(Integer, nullable=False, default=1)
    condition_notes = Column(Text, nullable=True)
    estimated_value = Column(Integer, nullable=True)  # cents

    # Workflow
    status = Column(
        Enum(DonationStatus, name="donation_status"),
        nullable=False,
        default=DonationStatus.PENDING,
    )
    received_date = Column(Date, nullable=False, default=date.today)
    received_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    decline_reason = Column(Text, nullable=True)
    staff_notes = Column(Text, nullable=True)

    # Link to created catalog item (set when PROCESSED)
    catalog_item_id = Column(Integer, ForeignKey("catalog_items.id"), nullable=True)
    item_copy_id = Column(Integer, ForeignKey("item_copies.id"), nullable=True)

    # Relationships
    received_by = relationship("User", foreign_keys=[received_by_id])
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    item_copy = relationship("ItemCopy", foreign_keys=[item_copy_id])
```

### Step 2: Create Pydantic schemas

**File: `backend/app/schemas/donation.py`**

```python
"""Schemas for donation intake workflow."""

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field


class DonationCreate(BaseModel):
    donor_name: Optional[str] = None
    donor_email: Optional[str] = None
    donor_phone: Optional[str] = None
    donor_address: Optional[str] = None
    is_anonymous: bool = False
    tax_receipt_requested: bool = False
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    material_type: Optional[str] = None
    quantity: int = Field(default=1, ge=1)
    condition_notes: Optional[str] = None
    estimated_value: Optional[int] = None
    received_date: Optional[date] = None
    staff_notes: Optional[str] = None


class DonationUpdate(BaseModel):
    donor_name: Optional[str] = None
    donor_email: Optional[str] = None
    donor_phone: Optional[str] = None
    donor_address: Optional[str] = None
    is_anonymous: Optional[bool] = None
    tax_receipt_requested: Optional[bool] = None
    tax_receipt_sent: Optional[bool] = None
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    material_type: Optional[str] = None
    quantity: Optional[int] = None
    condition_notes: Optional[str] = None
    estimated_value: Optional[int] = None
    staff_notes: Optional[str] = None


class DonationReviewRequest(BaseModel):
    action: str = Field(..., pattern="^(accept|decline)$")
    decline_reason: Optional[str] = None
    staff_notes: Optional[str] = None


class DonationProcessRequest(BaseModel):
    """Process an accepted donation into the catalog."""
    catalog_item_id: Optional[int] = None  # Link to existing catalog item
    create_new_catalog_item: bool = False
    location: Optional[str] = None


class DonationResponse(BaseModel):
    id: int
    donor_name: Optional[str]
    donor_email: Optional[str]
    donor_phone: Optional[str]
    donor_address: Optional[str]
    is_anonymous: bool
    tax_receipt_requested: bool
    tax_receipt_sent: bool
    title: Optional[str]
    author: Optional[str]
    isbn: Optional[str]
    material_type: Optional[str]
    quantity: int
    condition_notes: Optional[str]
    estimated_value: Optional[int]
    status: str
    received_date: date
    received_by_id: Optional[int]
    received_by_name: Optional[str] = None
    reviewed_by_id: Optional[int]
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[datetime]
    decline_reason: Optional[str]
    staff_notes: Optional[str]
    catalog_item_id: Optional[int]
    item_copy_id: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
```

### Step 3: Create API router

**File: `backend/app/api/v1/donations.py`**

Endpoints needed:
- `GET /donations` — list all donations (filterable by status, date range)
- `GET /donations/{id}` — get single donation
- `POST /donations` — log new incoming donation
- `PATCH /donations/{id}` — update donation details
- `POST /donations/{id}/review` — accept or decline
- `POST /donations/{id}/process` — create catalog item + item copy with `acquisition_source=DONATION`, link back to donation record, fire lifecycle events
- `GET /donations/stats` — counts by status, monthly totals
- `DELETE /donations/{id}` — soft delete (only PENDING)

Key implementation details for the `/process` endpoint:
1. Verify donation status is ACCEPTED
2. If `create_new_catalog_item` is true, create a `CatalogItem` with `cataloging_status=UNCATALOGED`
3. Create `ItemCopy` with `acquisition_source=AcquisitionSource.DONATION`
4. Set `donation.catalog_item_id` and `donation.item_copy_id`
5. Set `donation.status = PROCESSED`
6. Fire `RECEIVED` lifecycle event with metadata `{"source": "donation", "donation_id": donation.id}`

### Step 4: Register router

**Modify: `backend/app/api/v1/registry.py`**

Add to the acquisition router group (around line 220):
```python
donations = _lazy_import('app.api.v1.donations')
app.include_router(donations.router, prefix="/api/v1", dependencies=[Depends(require_acquisition_enabled)])
```

### Step 5: Create migration

**File: `backend/migrations/027_donation_records.sql`**

```sql
-- Migration: Create donation_records table for donation intake workflow
-- Date: 2026-03-17

BEGIN;

CREATE TYPE donation_status AS ENUM ('pending', 'under_review', 'accepted', 'declined', 'processed');

CREATE TABLE IF NOT EXISTS donation_records (
    id SERIAL PRIMARY KEY,
    donor_name VARCHAR(255),
    donor_email VARCHAR(255),
    donor_phone VARCHAR(50),
    donor_address TEXT,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    tax_receipt_requested BOOLEAN NOT NULL DEFAULT FALSE,
    tax_receipt_sent BOOLEAN NOT NULL DEFAULT FALSE,
    title VARCHAR(500),
    author VARCHAR(500),
    isbn VARCHAR(20),
    material_type VARCHAR(50),
    quantity INTEGER NOT NULL DEFAULT 1,
    condition_notes TEXT,
    estimated_value INTEGER,
    status donation_status NOT NULL DEFAULT 'pending',
    received_date DATE NOT NULL DEFAULT CURRENT_DATE,
    received_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP,
    decline_reason TEXT,
    staff_notes TEXT,
    catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE SET NULL,
    item_copy_id INTEGER REFERENCES item_copies(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_donation_records_status ON donation_records(status);
CREATE INDEX idx_donation_records_received_date ON donation_records(received_date);

COMMIT;
```

### Step 6: Create frontend API client

**File: `frontend/src/api/donations-api.ts`**

TypeScript interfaces mirroring the Pydantic schemas, plus fetch functions for all endpoints.

### Step 7: Create staff donations page

**File: `frontend/src/pages/StaffDonationsPage.tsx`**

Three tabs:
- **Intake** — form to log new donations (donor info, item details, condition)
- **Queue** — table of pending/under_review donations with accept/decline actions + bulk actions
- **Processed** — history of completed donations with links to catalog items

Add `WorkflowNextStep` breadcrumb linking to `/staff/processing` (items go to processing queue after donation intake).

### Step 8: Add route

**Modify: `frontend/src/routes/StaffRoutes.tsx`**

Add lazy import and route:
```tsx
const StaffDonationsPage = lazy(() => import('../pages/StaffDonationsPage'))
// ...
<Route path="donations" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffDonationsPage /></Auth></RequireFeature>} />
```

### Step 9: Add model import

**Modify: `backend/app/models/__init__.py`**

Add: `from .donation import DonationRecord, DonationStatus`

---

## Task 2: Patron Purchase Request → Selection List Integration

**Problem:** When staff approves a patron purchase request, they have to manually create it on the selection list separately. There's no automated bridge. Also, the `SelectionListItem` model is missing a `status` column that the frontend expects.

**Files:**
- Modify: `backend/app/models/acquisition.py` — add `status` column to `SelectionListItem`
- Modify: `backend/app/schemas/acquisition.py` — add `status` to response schema
- Modify: `backend/app/api/v1/purchase_requests.py` — add "Add to Selection List" endpoint
- Modify: `backend/app/api/v1/acquisition/selection.py` — add status transitions
- Modify: `frontend/src/pages/StaffPurchaseRequestsPage.tsx` — add "Add to Selection List" button
- Create: `backend/migrations/028_selection_list_status.sql`

### Step 1: Add `status` column to SelectionListItem

**Modify: `backend/app/models/acquisition.py`** (around line 140)

Add to `SelectionListItem`:
```python
class SelectionListStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    ORDERED = "ordered"
    REJECTED = "rejected"

# Add column to SelectionListItem:
status = Column(
    Enum(SelectionListStatus, name="selection_list_status"),
    nullable=False,
    default=SelectionListStatus.PENDING,
)
purchase_request_id = Column(Integer, ForeignKey("patron_purchase_requests.id"), nullable=True)
```

### Step 2: Add status to schemas

**Modify: `backend/app/schemas/acquisition.py`**

Add `status: str` to `SelectionItemResponse` and `status: Optional[str] = None` to `SelectionItemCreate`.
Add `purchase_request_id: Optional[int] = None` to both.

### Step 3: Add bridge endpoint

**Modify: `backend/app/api/v1/purchase_requests.py`**

Add endpoint:
```python
@router.post("/purchase-requests/queue/{request_id}/add-to-selection")
async def add_to_selection_list(request_id: int, ...):
    """Convert an approved purchase request into a selection list item."""
    # 1. Verify request exists and status is APPROVED
    # 2. Create SelectionListItem with data from the request
    # 3. Set purchase_request_id FK on the selection item
    # 4. Return the created selection list item
```

### Step 4: Add selection list status transitions

**Modify: `backend/app/api/v1/acquisition/selection.py`**

Add endpoints:
- `PATCH /selection-list/{id}/approve` — set status to APPROVED
- `PATCH /selection-list/{id}/reject` — set status to REJECTED

Update the existing "convert to PO" endpoint to set status to ORDERED on converted items (instead of deleting them).

### Step 5: Migration

**File: `backend/migrations/028_selection_list_status.sql`**

```sql
BEGIN;

CREATE TYPE selection_list_status AS ENUM ('pending', 'approved', 'ordered', 'rejected');

ALTER TABLE selection_list_items
    ADD COLUMN IF NOT EXISTS status selection_list_status NOT NULL DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS purchase_request_id INTEGER REFERENCES patron_purchase_requests(id) ON DELETE SET NULL;

CREATE INDEX idx_selection_list_status ON selection_list_items(status);

COMMIT;
```

### Step 6: Update frontend

**Modify: `frontend/src/pages/StaffPurchaseRequestsPage.tsx`**

Add "Add to Selection List" button on approved requests (alongside existing "Link Order" button). On click, calls the new endpoint. Shows success toast with link to selection list page.

---

## Task 3: Processing Queue Backend

**Problem:** The `StaffProcessingQueuePage` Kanban board exists in the frontend but has zero backend support — no router, no model column, no feature flag. The page always 404s because `processing_queue_enabled` doesn't exist.

**Files:**
- Create: `backend/app/api/v1/processing.py`
- Modify: `backend/app/models/inventory.py` — add `processing_step` column to ItemCopy
- Modify: `backend/app/schemas/inventory.py` — add `processing_step` to schemas
- Modify: `backend/app/models/organization_features.py` — add `processing_queue_enabled`
- Modify: `backend/app/api/v1/registry.py` — register processing router
- Modify: `backend/app/api/v1/feature_guards.py` — add `require_processing_queue_enabled`
- Modify: `backend/app/services/po_facade_service.py` — set processing_step on receive
- Create: `backend/migrations/029_processing_queue.sql`

### Step 1: Add processing_step to ItemCopy

**Modify: `backend/app/models/inventory.py`**

Add enum and column:
```python
class ProcessingStep(str, enum.Enum):
    RECEIVED = "received"
    LABELING = "labeling"
    RFID_TAGGING = "rfid_tagging"
    READY_TO_SHELVE = "ready_to_shelve"
    SHELVED = "shelved"

# On ItemCopy class:
processing_step = Column(
    Enum(ProcessingStep, name="processing_step"),
    nullable=True,  # NULL = not in processing queue (already shelved or pre-existing)
)
```

### Step 2: Add feature flag

**Modify: `backend/app/models/organization_features.py`**

Add after line 68:
```python
processing_queue_enabled = Column(Boolean, nullable=False, default=True)
```

### Step 3: Create processing router

**File: `backend/app/api/v1/processing.py`**

Endpoints matching the frontend's existing API contract (`frontend/src/api/processing-api.ts`):
- `GET /processing/queue` — list item copies where `processing_step IS NOT NULL AND processing_step != 'shelved'`, grouped by step. Join CatalogItem for title/author/call_number. Return shape matching `ProcessingQueueItem` interface.
- `POST /processing/queue/{copy_id}/advance` — move to next step in sequence. When advancing from `ready_to_shelve`, set `processing_step = SHELVED`, set `CatalogItem.cataloging_status = CATALOGED` if still UNCATALOGED, fire `SHELVED` lifecycle event.
- `POST /processing/queue/bulk-advance` — advance multiple copies at once.
- `GET /processing/queue/stats` — counts per step.

### Step 4: Wire PO receive to processing queue

**Modify: `backend/app/services/po_facade_service.py`** (in `receive_order`, around line 900)

After creating ItemCopy, set `item_copy.processing_step = ProcessingStep.RECEIVED`.

### Step 5: Register router and feature guard

**Modify: `backend/app/api/v1/feature_guards.py`** — add `require_processing_queue_enabled`

**Modify: `backend/app/api/v1/registry.py`** — register with processing_queue_enabled guard

### Step 6: Migration

**File: `backend/migrations/029_processing_queue.sql`**

```sql
BEGIN;

CREATE TYPE processing_step AS ENUM ('received', 'labeling', 'rfid_tagging', 'ready_to_shelve', 'shelved');

ALTER TABLE item_copies
    ADD COLUMN IF NOT EXISTS processing_step processing_step;

ALTER TABLE organization_features
    ADD COLUMN IF NOT EXISTS processing_queue_enabled BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX idx_item_copies_processing_step ON item_copies(processing_step)
    WHERE processing_step IS NOT NULL;

COMMIT;
```

---

## Task 4: Order Templates CRUD

**Problem:** `OrderTemplate` model and Pydantic schemas exist but there are no API routes, no service methods, and no frontend UI.

**Files:**
- Create: `backend/app/api/v1/acquisition/templates.py`
- Modify: `backend/app/api/v1/registry.py` — register templates router
- Modify: `backend/app/services/po_facade_service.py` — add template service methods
- Create: `frontend/src/api/domains/admin/order-templates-api.ts`
- Modify: `frontend/src/pages/StaffAcquisitionPage.tsx` — add Templates tab
- Create: `backend/migrations/030_order_templates_table.sql`

### Step 1: Create templates router

**File: `backend/app/api/v1/acquisition/templates.py`**

Endpoints using the existing schemas from `schemas/acquisition.py` (lines 411-484):
- `GET /acquisition/order-templates` — list templates (own + shared)
- `GET /acquisition/order-templates/{id}` — get single template
- `POST /acquisition/order-templates` — create template
- `PATCH /acquisition/order-templates/{id}` — update template
- `DELETE /acquisition/order-templates/{id}` — delete (own only, unless admin)
- `POST /acquisition/order-templates/{id}/create-po` — instantiate a PO from template (using `CreatePOFromTemplateRequest` schema)
- `POST /acquisition/purchase-orders/{po_id}/save-as-template` — snapshot existing PO as template (using `SaveAsTemplateRequest` schema)

### Step 2: Add service methods

**Modify: `backend/app/services/po_facade_service.py`**

Add methods:
- `create_po_from_template(template_id, overrides)` — loads template, creates PO in DRAFT status, copies template_items as PurchaseOrderItems
- `save_po_as_template(po_id, name, description, is_shared)` — reads PO items, serializes to JSON, creates OrderTemplate

### Step 3: Register router

**Modify: `backend/app/api/v1/registry.py`**

Add within acquisition router group:
```python
templates = _lazy_import('app.api.v1.acquisition.templates')
app.include_router(templates.router, prefix="/api/v1", dependencies=[Depends(require_acquisition_enabled)])
```

### Step 4: Ensure table exists

**File: `backend/migrations/030_order_templates_table.sql`**

```sql
BEGIN;

CREATE TABLE IF NOT EXISTS order_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
    fund_id INTEGER REFERENCES funds(id) ON DELETE SET NULL,
    created_by_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_shared BOOLEAN NOT NULL DEFAULT FALSE,
    template_items TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_order_templates_created_by ON order_templates(created_by_id);

COMMIT;
```

### Step 5: Create frontend API client

**File: `frontend/src/api/domains/admin/order-templates-api.ts`**

TypeScript interfaces and fetch functions for all template endpoints.

### Step 6: Add Templates tab to acquisition page

**Modify: `frontend/src/pages/StaffAcquisitionPage.tsx`**

Add a "Templates" tab showing:
- List of own + shared templates with vendor/fund/item count
- "Create Template" button → modal with name, description, vendor, fund, line items
- Per-template actions: "Create PO", "Edit", "Delete"
- On PO detail, add "Save as Template" button

---

## Task 5: EDI Fixes (Timestamps + Statistics + Stale Files)

**Problem:** EDI models are missing `TimestampMixin` (the import is in a docstring, not real code), `by_vendor` stats are always empty, and stale `.pyc` files exist in a dead subdirectory.

**Files:**
- Modify: `backend/app/models/edi.py` — add TimestampMixin to all 5 models
- Modify: `backend/app/services/edi/edi_processor.py` — fix `by_vendor` statistics
- Delete: `backend/app/api/v1/edi/` directory (stale .pyc files)
- Create: `backend/migrations/031_edi_timestamps.sql`

### Step 1: Fix TimestampMixin import

**Modify: `backend/app/models/edi.py`**

Move the `from app.models.mixins import TimestampMixin` import out of the docstring and into the actual imports. Add `TimestampMixin` to all 5 model class definitions:
- `VendorEDIProfile(Base, TimestampMixin)`
- `EDITransaction(Base, TimestampMixin)`
- `EDIInvoice(Base, TimestampMixin)`
- `EDIShipmentNotice(Base, TimestampMixin)`
- `EDIOrderResponse(Base, TimestampMixin)`

Remove any manually-defined `created_at`/`updated_at` columns that conflict with the mixin.

### Step 2: Fix by_vendor statistics

**Modify: `backend/app/services/edi/edi_processor.py`** (around line 706)

In `get_statistics()`, add a query that groups transactions by vendor (via the EDI profile's vendor_id) and populates the `by_vendor` dict.

### Step 3: Clean up stale files

```bash
rm -rf backend/app/api/v1/edi/
```

### Step 4: Migration for timestamps

**File: `backend/migrations/031_edi_timestamps.sql`**

```sql
BEGIN;

ALTER TABLE vendor_edi_profiles
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

ALTER TABLE edi_transactions
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

ALTER TABLE edi_invoices
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

ALTER TABLE edi_shipment_notices
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

ALTER TABLE edi_order_responses
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

COMMIT;
```

---

## Task 6: Weeding Rules Editor

**Problem:** `WeedingRule` records can be created via API but the analysis service never reads them (all thresholds are hardcoded). No update route exists. No frontend UI for managing rules.

**Files:**
- Modify: `backend/app/api/v1/weeding.py` — add PATCH route for rules
- Modify: `backend/app/services/weeding_service.py` — read rules from DB instead of hardcoded constants
- Modify: `backend/app/schemas/weeding.py` — add WeedingRuleUpdate schema
- Modify: `frontend/src/pages/StaffWeedingPage.tsx` — add Rules tab
- Modify: `frontend/src/api/weeding-api.ts` — add updateRule function

### Step 1: Add update route for rules

**Modify: `backend/app/api/v1/weeding.py`**

Add:
```python
@router.patch("/weeding/rules/{rule_id}")
async def update_rule(rule_id: int, payload: WeedingRuleUpdate, ...):
    """Update an existing weeding rule."""
    rule = await db.get(WeedingRule, rule_id)
    if not rule:
        raise HTTPException(404, "Rule not found")
    for key, value in payload.dict(exclude_unset=True).items():
        setattr(rule, key, value)
    await db.commit()
    await db.refresh(rule)
    return _rule_to_response(rule)
```

### Step 2: Add WeedingRuleUpdate schema

**Modify: `backend/app/schemas/weeding.py`**

```python
class WeedingRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    crew_category: Optional[str] = None
    max_age_years: Optional[int] = None
    max_years_no_circulation: Optional[int] = None
    min_condition_score: Optional[float] = None
    max_duplicate_copies: Optional[int] = None
    section_fill_threshold: Optional[float] = None
    subject_keywords: Optional[str] = None
    location_filter: Optional[str] = None
```

### Step 3: Make analysis service use DB rules

**Modify: `backend/app/services/weeding_service.py`**

In `run_weeding_analysis()`:
1. Query all active `WeedingRule` records from DB
2. If rules exist, use them to build thresholds per CREW category (overriding the hardcoded `CREW_AGE_THRESHOLDS` dict)
3. If no rules exist (empty table), fall back to the existing hardcoded constants (backwards compatible)
4. Replace hardcoded `SECTION_CAPACITY = 150` with a configurable value from `WeedingRule.section_fill_threshold`

### Step 4: Add Rules tab to frontend

**Modify: `frontend/src/pages/StaffWeedingPage.tsx`**

Add a sixth tab "Rules" that shows:
- Table of all rules with name, category, thresholds, active toggle
- "Add Rule" button → modal with all WeedingRule fields
- Inline edit (click row → expand with editable fields)
- Delete button per row
- Toggle active/inactive per row via the PATCH endpoint

### Step 5: Add updateRule to API client

**Modify: `frontend/src/api/weeding-api.ts`**

```typescript
export async function updateRule(
  ruleId: number,
  data: Partial<WeedingRule>
): Promise<WeedingRule> {
  return fetchApi<WeedingRule>(`/weeding/rules/${ruleId}`, {
    method: 'PATCH',
    body: data,
  })
}
```

---

## Task 7: Disposal Tracking Completion

**Problem:** Withdraw works but doesn't capture recipient/date from the user. Disposal fields missing from response schemas. No lifecycle events fire. Batch withdraw ignores notes/recipient.

**Files:**
- Modify: `backend/app/api/v1/weeding.py` — fix withdraw + batch-withdraw, fire lifecycle events
- Modify: `backend/app/schemas/weeding.py` — add disposal fields to response, fix batch schema
- Modify: `frontend/src/pages/StaffWeedingPage.tsx` — add withdrawal confirmation modal
- Modify: `frontend/src/api/weeding-api.ts` — add disposal fields to types

### Step 1: Fix response schema

**Modify: `backend/app/schemas/weeding.py`**

Add to `WeedingCandidateResponse`:
```python
disposal_method: Optional[str] = None
disposal_date: Optional[date] = None
disposal_notes: Optional[str] = None
disposal_recipient: Optional[str] = None
```

Update `_candidate_to_response()` in `weeding.py` to include these fields.

### Step 2: Fix batch withdraw endpoint

**Modify: `backend/app/api/v1/weeding.py`**

Change `batch_withdraw` to accept a JSON body instead of query param:
```python
class BatchWithdrawRequest(BaseModel):
    candidate_ids: list[int]
    disposal_method: str
    disposal_notes: Optional[str] = None
    disposal_recipient: Optional[str] = None
```

Update the endpoint to set `disposal_notes` and `disposal_recipient` on each candidate.

### Step 3: Fire lifecycle events

**Modify: `backend/app/api/v1/weeding.py`**

In both `withdraw_candidate` and `batch_withdraw`, after setting disposal fields:
```python
from .lifecycle import create_lifecycle_event

# Fire WEEDED lifecycle event
await create_lifecycle_event(
    db=db,
    item_copy_id=candidate.item_copy_id,
    event_type=LifecycleEventType.WEEDED,
    performed_by_id=current_user.id,
    related_weeding_id=candidate.id,
    metadata={"disposal_method": candidate.disposal_method.value, "disposal_recipient": candidate.disposal_recipient},
)
```

Also add lifecycle events to `review_candidate`:
- `WEEDING_APPROVED` when approving
- `WEEDING_REJECTED` when rejecting

And to candidate creation:
- `MARKED_FOR_WEEDING` when creating candidates via analysis

### Step 4: Add withdrawal confirmation modal to frontend

**Modify: `frontend/src/pages/StaffWeedingPage.tsx`**

Replace the instant-fire `handleWithdraw` with a modal that captures:
- Disposal method (dropdown: discard, donation, sale, recycling, transfer, other)
- Disposal recipient (text input — who receives it)
- Disposal notes (textarea — optional)
- Confirm button

For batch withdraw, same modal but shows count of items being withdrawn.

### Step 5: Update TypeScript types

**Modify: `frontend/src/api/weeding-api.ts`**

Add to `WeedingCandidate` interface:
```typescript
disposal_method?: string
disposal_date?: string
disposal_notes?: string
disposal_recipient?: string
```

Update `batchWithdraw` to send JSON body instead of query param.

---

## Execution Order

Tasks are independent and can be parallelized, but a logical sequence for a single developer:

1. **Task 5: EDI Fixes** — smallest, least risk, pure bugfix
2. **Task 7: Disposal Tracking** — fixes existing broken behavior
3. **Task 6: Weeding Rules Editor** — extends existing feature
4. **Task 2: Purchase Request → Selection List** — bridges two existing systems
5. **Task 3: Processing Queue Backend** — builds missing backend for existing frontend
6. **Task 4: Order Templates** — new feature, model already exists
7. **Task 1: Donations Workflow** — largest, entirely new feature

## Commit Strategy

One commit per task after verification:
```
feat: add donation intake workflow (#task1)
feat: bridge purchase requests to selection list (#task2)
feat: add processing queue backend (#task3)
feat: add order template CRUD and PO creation (#task4)
fix: add timestamps and fix statistics for EDI models (#task5)
feat: add weeding rules editor with DB-driven analysis (#task6)
fix: complete disposal tracking with lifecycle events (#task7)
```
