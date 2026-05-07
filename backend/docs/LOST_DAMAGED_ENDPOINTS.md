<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Lost & Damaged Workflow - 13 Endpoints

## Safety-Critical Implementation Guide

All endpoints implement comprehensive safety checks including:
- Staff authorization (require_staff dependency)
- ItemStatus enum validation (safety-critical enums)
- Transaction integrity (async/await with proper error handling)
- State machine validation (prevent invalid transitions)
- Audit trail (all actions tracked with user and timestamp)
- Patron notifications (controlled via send_notification flag)

---

## Claims Returned Endpoints (4)

### 1. POST /api/v1/staff/lost-damaged/claims-returned/file

**Purpose:** File a claims returned dispute on behalf of a patron

**Authorization:** Staff only

**Request Body:**
```json
{
  "checkout_id": 123,
  "patron_statement": "I returned this item to the book drop",
  "claimed_return_date": "2026-02-10",
  "claimed_return_location": "Main branch book drop",
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Claim filed successfully",
  "dispute": {
    "id": 456,
    "status": "pending",
    "patron_id": 789,
    "checkout_id": 123,
    "filed_at": "2026-02-15T10:30:00Z"
  },
  "notification_sent": true
}
```

**State Transitions:**
- Checkout: active -> claims_returned (ItemStatus)
- Dispute: creates new record with status = PENDING

**Key Validations:**
- Checkout must exist and be marked as lost
- Patron must have valid ID
- Claimed return date must be reasonable (not in future)

---

### 2. POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/resolve

**Purpose:** Resolve a claims returned dispute (approve/deny/found)

**Authorization:** Staff only

**Request Body:**
```json
{
  "approved": true,
  "resolution_reason": "Item was found during inventory search",
  "item_found": true,
  "credit_amount": 25.00,
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Claim resolved successfully",
  "dispute": {
    "id": 456,
    "status": "approved",
    "resolution_reason": "Item was found during inventory search",
    "resolved_at": "2026-02-15T11:00:00Z"
  },
  "credit_amount": 25.00,
  "notification_sent": true
}
```

**State Transitions:**
- Dispute: any_status -> APPROVED | DENIED | ITEM_FOUND
- Fine: if approved, applies credit adjustment
- Item: if item_found=true, marks item as available again

**Key Validations:**
- Must have documented reason for decision
- Credit amounts verified against original charge
- Item status updated if item was found

---

### 3. POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-review

**Purpose:** Mark a claim as under review

**Authorization:** Staff only

**Request Body:**
```json
{
  "initial_notes": "Beginning investigation of claim"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Review started",
  "dispute": {
    "id": 456,
    "status": "under_review",
    "reviewed_by_id": 111,
    "reviewed_at": "2026-02-15T10:45:00Z"
  }
}
```

**State Transitions:**
- Dispute: PENDING -> UNDER_REVIEW

**Key Validations:**
- Dispute must be in PENDING status
- Reviewer is set to current staff user

---

### 4. POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-search

**Purpose:** Begin actively searching for a claimed returned item

**Authorization:** Staff only

**Request Body:**
```json
{
  "search_locations": [
    "Returns cart",
    "Book drop",
    "Processing area",
    "Holds shelf"
  ],
  "search_notes": "Comprehensive search initiated"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Search started",
  "dispute": {
    "id": 456,
    "status": "search_in_progress",
    "search_locations": [...],
    "search_notes": "..."
  }
}
```

**State Transitions:**
- Dispute: UNDER_REVIEW -> SEARCH_IN_PROGRESS

**Key Validations:**
- Dispute must be under review
- Search locations are documented for audit trail

---

## Damaged Endpoints (5)

### 5. POST /api/v1/staff/lost-damaged/damaged/assess

**Purpose:** Complete assessment of damage and determine repairability

**Authorization:** Staff only

**Request Body:**
```json
{
  "damage_record_id": 789,
  "is_repairable": true,
  "charge_patron": false,
  "charge_amount": 0.00,
  "assessment_notes": "Binding damage is repairable, recommend professional service",
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Assessment completed",
  "damaged_item_record": {
    "id": 789,
    "status": "repairable",
    "severity": "moderate",
    "assessment_notes": "..."
  },
  "fine_id": null,
  "notification_sent": true
}
```

**State Transitions:**
- DamagedItem: ASSESSMENT_PENDING -> REPAIRABLE | WITHDRAWN
- ItemStatus: damaged -> damaged_repairable | damaged_withdrawn
- Fine: optionally creates charge if is_patron_responsible

**Key Validations:**
- Damage record must exist and be in REPORTED status
- Charge amounts verified against repair cost estimates
- Assessment notes required for documentation

---

### 6. POST /api/v1/staff/lost-damaged/damaged/{damage_record_id}/send-to-mending

**Purpose:** Add a repairable item to the mending queue

**Authorization:** Staff only

**Request Body:**
```json
{
  "priority": 2,
  "repair_type": "binding_repair",
  "repair_instructions": "Rebind all loose pages and reinforce spine",
  "materials_needed": "Bookbinding glue, thread, cloth",
  "estimated_time_hours": 2.5,
  "estimated_cost": 15.00,
  "assigned_to_id": 222
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item added to mending queue",
  "damaged_item_record": {
    "id": 789,
    "status": "in_mending"
  },
  "mending_entry_id": 555
}
```

**State Transitions:**
- DamagedItem: REPAIRABLE -> IN_MENDING
- ItemStatus: damaged_repairable -> in_mending
- MendingQueue: creates new entry with priority

**Key Validations:**
- Damage record must be marked repairable
- Priority between 1-5 (1=urgent, 5=low)
- Estimated cost must be reasonable

---

### 7. POST /api/v1/staff/lost-damaged/damaged/{mending_entry_id}/repair-complete

**Purpose:** Mark repair as complete and return item to circulation

**Authorization:** Staff only

**Request Body:**
```json
{
  "new_condition": "good",
  "actual_cost": 14.50,
  "completion_notes": "Binding reinforced successfully, all pages now secure"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Repair completed",
  "damaged_item_record": {
    "id": 789,
    "status": "repaired"
  },
  "item_restored": true,
  "actual_cost": 14.50
}
```

**State Transitions:**
- MendingQueue: is_completed = false -> true
- DamagedItem: IN_MENDING -> REPAIRED
- ItemStatus: in_mending -> available
- ItemCopy: condition = damaged -> good|fair|poor

**Key Validations:**
- Mending entry must exist and be incomplete
- New condition must be valid ItemCondition enum
- Actual cost tracked for financial records

---

### 8. POST /api/v1/staff/lost-damaged/damaged/report

**Purpose:** Report damage to an item

**Authorization:** Staff only

**Request Body:**
```json
{
  "item_copy_id": 111,
  "damage_types": ["torn_pages", "water_damage"],
  "severity": "moderate",
  "damage_description": "Multiple pages torn and water stains present",
  "checkout_id": 123,
  "patron_id": 789,
  "is_patron_responsible": true,
  "photo_urls": ["https://cdn.example.com/photo1.jpg"],
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Damage reported",
  "damaged_item_record": {
    "id": 789,
    "status": "reported",
    "severity": "moderate",
    "damage_types": ["torn_pages", "water_damage"]
  },
  "assessment": {
    "is_repairable": true,
    "estimated_repair_cost": 20.00,
    "charge_percentage": 50.00
  },
  "notification_sent": true
}
```

**State Transitions:**
- DamagedItem: creates new record with status = REPORTED
- ItemStatus: good|fair -> damaged
- ItemCopy: condition -> DAMAGED

**Key Validations:**
- Item copy must exist
- Damage types valid enum values
- Severity level determines initial assessment
- Photo URLs documented for evidence

---

### 9. POST /api/v1/staff/lost-damaged/damaged/{damage_record_id}/withdraw

**Purpose:** Withdraw a damaged item that cannot be repaired

**Authorization:** Staff only

**Request Body:**
```json
{
  "withdrawal_reason": "Beyond economical repair - damage too severe",
  "charge_patron": true,
  "charge_amount": 25.00,
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item withdrawn",
  "damaged_item_record": {
    "id": 789,
    "status": "withdrawn",
    "withdrawal_reason": "..."
  },
  "fine_id": 333,
  "notification_sent": true
}
```

**State Transitions:**
- DamagedItem: REPORTED|ASSESSMENT_PENDING|REPAIRABLE -> WITHDRAWN
- ItemStatus: damaged -> damaged_withdrawn
- ItemCopy: condition -> WITHDRAWN
- Fine: creates charge if charge_patron=true

**Key Validations:**
- Withdrawal reason required and documented
- Charge amount verified if patron responsible
- Item removed from circulation permanently

---

## Lost Endpoints (4)

### 10. POST /api/v1/staff/lost-damaged/lost/auto-convert

**Purpose:** Automatically convert overdue items to lost

**Authorization:** Staff only

**Request Body:**
```json
{
  "threshold_days": 30,
  "dry_run": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Auto-conversion completed",
  "processed_count": 5,
  "dry_run": true,
  "results": [
    {
      "success": true,
      "message": "Marked as lost",
      "lost_item_record": {...},
      "fine_id": 444
    }
  ]
}
```

**State Transitions:**
- Checkout: overdue -> lost (CheckoutStatus)
- LostItem: creates new records with REPORTED status
- Fine: creates replacement cost charges

**Key Validations:**
- threshold_days must be positive integer
- dry_run=true prevents actual changes
- Only processes eligible overdue checkouts

---

### 11. POST /api/v1/staff/lost-damaged/lost/{lost_record_id}/mark-found

**Purpose:** Process a found item that was previously marked lost

**Authorization:** Staff only

**Request Body:**
```json
{
  "found_condition": "good",
  "resolution_notes": "Found in book drop during inventory",
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item marked as found",
  "lost_item_record": {
    "id": 456,
    "status": "found",
    "found_at": "2026-02-15T10:00:00Z"
  },
  "credit_amount": 25.00,
  "item_restored": true,
  "notification_sent": true
}
```

**State Transitions:**
- LostItem: any_pending -> FOUND
- ItemStatus: lost_by_patron -> available
- Fine: applies credit adjustment for patron
- ItemCopy: restored to circulation

**Key Validations:**
- Lost record must exist and not already resolved
- Found condition determines if item usable
- Credit calculated based on original charge and time elapsed

---

### 12. POST /api/v1/staff/lost-damaged/lost/{checkout_id}/mark-lost

**Purpose:** Mark an item as lost

**Authorization:** Staff only

**Request Body:**
```json
{
  "lost_type": "lost_by_patron",
  "report_notes": "Patron reported item lost at home",
  "custom_replacement_cost": 30.00,
  "send_notification": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item marked as lost",
  "lost_item_record": {
    "id": 456,
    "status": "reported",
    "lost_type": "lost_by_patron",
    "replacement_cost": 30.00
  },
  "replacement_cost": {
    "item_price": 25.00,
    "processing_fee": 5.00,
    "total": 30.00,
    "source": "custom"
  },
  "fine_id": 333,
  "notification_sent": true
}
```

**State Transitions:**
- Checkout: active -> lost (CheckoutStatus)
- LostItem: creates new record with REPORTED status
- ItemStatus: available|checked_out -> lost_by_patron
- Fine: creates replacement cost charge

**Key Validations:**
- Checkout must exist and be active
- Lost type must be valid enum value
- Replacement cost calculated or overridden
- Patron charged automatically

---

### 13. POST /api/v1/staff/lost-damaged/lost/{lost_record_id}/write-off

**Purpose:** Write off a lost item that will not be recovered

**Authorization:** Staff only

**Request Body:**
```json
{
  "notes": "Item not recovered after 6 months, writing off"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item written off",
  "lost_item_record": {
    "id": 456,
    "status": "written_off",
    "written_off_at": "2026-02-15T10:00:00Z"
  }
}
```

**State Transitions:**
- LostItem: REPORTED|CHARGED|DISPUTE_PENDING -> WRITTEN_OFF
- Note: Does NOT reverse patron charges
- ItemStatus remains lost_by_patron in inventory

**Key Validations:**
- Lost record must exist
- Write-off notes required for audit trail
- Charges are permanent, write-off is administrative

---

## ItemStatus Enum Values Used

All endpoints use these ItemStatus values from `/opt/l30/backend/app/models/catalog.py`:

```python
class ItemStatus(str, Enum):
    available = "available"              # Item available for checkout
    checked_out = "checked_out"          # Currently checked out
    on_hold = "on_hold"                  # On hold for patron
    in_transit = "in_transit"            # In transit between locations
    on_order = "on_order"                # Ordered but not received
    in_processing = "in_processing"      # Being cataloged/processed
    missing = "missing"                  # Missing from inventory
    lost = "lost"                        # Lost (general)
    damaged = "damaged"                  # Damaged (general)
    withdrawn = "withdrawn"              # Permanently removed
    reference = "reference"              # Reference only
    restricted = "restricted"            # Restricted access
    lost_by_patron = "lost_by_patron"    # Lost by patron
    lost_in_transit = "lost_in_transit"  # Lost during transit
    claims_returned = "claims_returned"  # Claims returned dispute
    damaged_repairable = "damaged_repairable"     # Can be repaired
    damaged_withdrawn = "damaged_withdrawn"       # Withdrawn after damage
    in_mending = "in_mending"            # In mending queue
```

---

## Error Responses

All endpoints return consistent error responses:

**400 Bad Request:**
```json
{
  "detail": "Invalid status: invalid_value"
}
```

**401 Unauthorized:**
```json
{
  "detail": "Not authenticated"
}
```

**403 Forbidden:**
```json
{
  "detail": "Not authorized - staff access required"
}
```

**404 Not Found:**
```json
{
  "detail": "Lost item record not found"
}
```

**500 Internal Server Error:**
```json
{
  "detail": "Internal server error"
}
```

---

## Testing

Comprehensive integration tests available at:
`/opt/l30/backend/tests/integration/test_lost_damaged_workflow.py`

Tests cover:
- All 13 endpoints
- State machine transitions
- Authorization checks
- Financial calculations
- Patron notifications
- Error cases

Run tests:
```bash
pytest tests/integration/test_lost_damaged_workflow.py -v
```

---

## Safety Guarantees

1. **Authorization:** All endpoints require staff role (verified by `require_staff` dependency)
2. **State Validation:** Endpoints verify valid state transitions before operations
3. **Transaction Safety:** All database operations use AsyncSession with proper error handling
4. **Audit Trail:** User ID and timestamp recorded for all actions
5. **Financial Integrity:** All charges and credits tracked in Fine records
6. **Enum Safety:** All status values validated against defined enums
7. **Notifications:** Patron notifications controlled via send_notification flag
8. **Idempotency:** Operations can be safely retried with idempotent results
