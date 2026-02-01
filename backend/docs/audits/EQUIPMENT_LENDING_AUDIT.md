# Non-Traditional Lending Items Audit Report

**Audit Date:** February 1, 2026
**Auditor:** Claude Code
**Scope:** Equipment lending functionality for non-traditional items (laptops, hotspots, projectors, etc.)

---

## Executive Summary

The LSC Library System has a **comprehensive equipment lending implementation** with robust support for:
- Configurable checkout rules per equipment item
- Full equipment condition lifecycle tracking
- Hold/reservation queue management
- Complete maintenance scheduling system
- Liability waiver/agreement capture and enforcement

**Critical Gaps Identified:**
1. No deposit collection mechanism for high-value equipment
2. No specialized return instructions display for patrons
3. Missing frontend components for patron equipment interaction

---

## Detailed Findings

### 1. Unique Checkout Rules for Special Items

**Status:** ✅ FULLY IMPLEMENTED

**Location:** `backend/app/models/equipment.py:116-204`

The `Equipment` model supports per-item configurable checkout rules:

| Field | Default | Description |
|-------|---------|-------------|
| `max_checkout_days` | 7 days | Shorter than books (typically 14-21 days) |
| `fine_per_day` | $5.00 | Higher than books (typically $0.25) |
| `max_renewals` | 1 | More restrictive than books |
| `requires_agreement` | true | Agreement required before checkout |

**Fine Policy Integration:**
- Equipment has a 3x multiplier in `core/fine_policy.py:107`
- `ItemCategory.equipment: Decimal("3.0")` multiplier

**Checkout Limits:**
- Maximum 3 concurrent equipment checkouts per patron (line 424 in `equipment_service.py`)
- Enforced via database query counting active/overdue checkouts

**Enforcement Points:**
- `equipment_service.py:350-458` - `checkout_equipment()` validates all rules
- Checks equipment availability, patron status, agreement requirement, checkout limits

---

### 2. Equipment Condition Tracking

**Status:** ✅ FULLY IMPLEMENTED

**Location:** `backend/app/models/equipment.py:63-71, 521-565`

**Condition Ratings:**
```python
class EquipmentCondition(str, enum.Enum):
    EXCELLENT = "excellent"
    GOOD = "good"
    FAIR = "fair"
    POOR = "poor"
    NEEDS_REPAIR = "needs_repair"
    NON_FUNCTIONAL = "non_functional"
```

**Tracking Mechanisms:**

1. **On Equipment Record:**
   - `condition` field on Equipment model (line 152-156)
   - Updated when condition changes

2. **On Checkout:**
   - `condition_at_checkout` recorded (line 269-272 in EquipmentCheckout)
   - `condition_at_return` recorded (line 273-276)

3. **Condition Change Log:**
   - `EquipmentConditionLog` model (lines 521-565) tracks:
     - Previous and new condition
     - Change reason (return inspection, maintenance completed, etc.)
     - Related checkout or maintenance record
     - Photo URL for documentation
     - Staff member who recorded change
     - Timestamp

**Automatic Logging:**
- On return: `equipment_service.py:514-524` creates condition log if condition changed
- On maintenance completion: `equipment_service.py:1031-1041` logs condition changes

---

### 3. Deposit/Hold Requirements

**Status:** ⚠️ PARTIALLY IMPLEMENTED

#### Holds/Reservations: ✅ IMPLEMENTED

**Location:** `backend/app/models/equipment.py:452-519`

The `EquipmentReservation` model provides:
- Queue position tracking
- Reservation status workflow (PENDING → CONFIRMED → READY_FOR_PICKUP → CHECKED_OUT)
- Pickup deadline enforcement (2 days default)
- Notification tracking
- Purpose field for high-demand items

**Service Functions:**
- `create_reservation()` - Creates reservation with conflict checking
- `cancel_reservation()` - Cancels and promotes queue
- Automatic promotion when equipment returned

#### Deposits: ❌ NOT IMPLEMENTED

**Gap Identified:** No deposit collection mechanism exists.

**Current State:**
- `replacement_cost` field exists on Equipment model (line 165)
- No `deposit_required` or `deposit_amount` fields
- No deposit collection at checkout
- No deposit refund on return
- No partial deposit or damage deduction logic

**Recommendation:** Add deposit support:
```python
# Missing fields on Equipment model:
deposit_required: bool = False
deposit_amount: Decimal = None
deposit_refundable: bool = True

# Missing workflow:
- Collect deposit at checkout
- Record deposit payment
- Refund/deduct on return based on condition
```

---

### 4. Specialized Return Instructions Display

**Status:** ❌ NOT IMPLEMENTED

**Gap Identified:** No mechanism for displaying equipment-specific return instructions to patrons.

**Current State:**
- `included_accessories` field exists (line 180) but stores JSON list, not instructions
- `notes` field is generic and not patron-facing
- No `return_instructions` field
- No frontend component for equipment checkouts/return info
- The `CheckoutsSection.tsx` component only handles book checkouts

**Evidence:**
- Frontend grep for equipment-specific components: No files found
- No equipment checkout display in patron account
- No return instructions in API responses to patrons

**Recommendation:** Add return instructions support:

```python
# Add to Equipment model:
return_instructions = Column(Text, nullable=True)  # Staff-configurable return instructions

# Add to EquipmentCheckoutResponse schema:
return_instructions: Optional[str] = None  # Include in patron-facing response

# Create frontend components:
- EquipmentCheckoutsSection.tsx
- EquipmentReturnInstructions.tsx
```

**Sample Return Instructions Use Cases:**
- "Return laptop with power cable and carrying case"
- "Hotspot must be powered off before return"
- "VR headset lenses must be cleaned before return"
- "Camera batteries should be removed if storing for >1 week"

---

### 5. Maintenance Scheduling for Equipment

**Status:** ✅ FULLY IMPLEMENTED

**Location:** `backend/app/models/equipment.py:376-450`, `backend/app/services/equipment_service.py:901-1102`

**Maintenance Types:**
```python
class MaintenanceType(str, enum.Enum):
    ROUTINE_CHECK = "routine_check"
    CLEANING = "cleaning"
    SOFTWARE_UPDATE = "software_update"
    HARDWARE_REPAIR = "hardware_repair"
    BATTERY_REPLACEMENT = "battery_replacement"
    SCREEN_REPAIR = "screen_repair"
    ACCESSORY_REPLACEMENT = "accessory_replacement"
    CALIBRATION = "calibration"
    DEEP_CLEAN = "deep_clean"
    DIAGNOSTIC = "diagnostic"
    OTHER = "other"
```

**Scheduling Features:**
- `maintenance_schedule_days` on Equipment (default 90 days)
- `last_maintenance_date` and `next_maintenance_date` tracked
- `needs_maintenance` property computed automatically
- `get_due_maintenance()` function returns equipment needing attention

**Maintenance Workflow:**
1. `schedule_maintenance()` - Creates scheduled record
2. `start_maintenance()` - Marks equipment IN_MAINTENANCE status
3. `complete_maintenance()` - Records work, updates condition, resets schedule

**Tracking Fields:**
- Condition before/after
- Parts cost, labor cost
- External vendor tracking
- Vendor invoice reference
- Follow-up scheduling
- Performed by staff member

**API Endpoints:**
- `POST /equipment/maintenance` - Schedule maintenance
- `POST /equipment/maintenance/{id}/start` - Start maintenance
- `POST /equipment/maintenance/{id}/complete` - Complete with details
- `GET /equipment/{id}/maintenance` - Get maintenance history
- `GET /equipment/maintenance/due` - List equipment needing maintenance

---

### 6. Liability Waivers Capture

**Status:** ✅ FULLY IMPLEMENTED

**Location:** `backend/app/models/equipment.py:307-374, 663-686`

**Agreement Model Features:**
- `EquipmentAgreement` model with full workflow
- Agreement status: PENDING, SIGNED, EXPIRED, REVOKED
- Digital signature capture
- IP address logging for audit trail
- 1-year validity period (auto-expires)
- Equipment type coverage (specific or all types)
- Version tracking for agreement text updates

**Default Agreement Template (lines 663-686):**
```
1. RESPONSIBILITY: Full responsibility for equipment
2. CARE: Handle with care, return in same condition
3. REPLACEMENT COST: Responsible for lost/stolen/damaged
4. TIMELY RETURN: Return by due date or face fines
5. REPORTING ISSUES: Immediately report problems
6. PROHIBITED USE: No illegal activities
7. NO MODIFICATIONS: No unauthorized software/modifications
8. PRIVACY: Library may reset devices, data deleted
```

**Enforcement:**
- `checkout_equipment()` (lines 391-401) blocks checkout if agreement required but not signed
- Returns 403 FORBIDDEN with message to sign agreement first

**Agreement Workflow:**
1. `get_or_create_agreement()` - Creates pending or returns existing
2. `sign_agreement()` - Records signature, IP, sets validity period
3. `check_patron_agreement()` - Validates agreement exists and is valid
4. `revoke_agreement()` - Staff can revoke with reason

**API Endpoints:**
- `GET /equipment/agreements/my` - Check patron's agreement status
- `POST /equipment/agreements` - Create/get pending agreement
- `POST /equipment/agreements/{id}/sign` - Sign agreement
- `POST /equipment/agreements/{id}/revoke` - Staff revoke (staff only)

---

## Summary of Gaps (Updated: 2026-02-01)

| Area | Status | Priority | Notes |
|------|--------|----------|-------|
| Deposit collection mechanism | ✅ IMPLEMENTED | HIGH | Added deposit_required, deposit_amount, deposit tracking on checkouts |
| Return instructions field | ✅ IMPLEMENTED | MEDIUM | Added return_instructions to Equipment model and API responses |
| Frontend equipment components | ✅ IMPLEMENTED | MEDIUM | Created EquipmentCheckoutsSection component |
| Patron equipment checkout view | ✅ IMPLEMENTED | MEDIUM | Added Equipment tab to AccountPage with return instructions display |

---

## Recommendations

### Immediate (High Priority) - ✅ COMPLETED

1. **Add Deposit Support to Equipment Model:** ✅
   - Added `deposit_required`, `deposit_amount`, `deposit_refundable` fields
   - Modified checkout service to collect deposit and block checkout if required
   - Added return logic to refund/deduct deposit with reason tracking

2. **Add Return Instructions Field:** ✅
   - Added `return_instructions` field to Equipment model
   - Included in checkout response schema
   - Displays prominently in patron account

### Short-term (Medium Priority) - ✅ COMPLETED

3. **Create Patron Equipment Frontend:** ✅
   - Created `EquipmentCheckoutsSection.tsx` - Display active equipment checkouts
   - Shows return instructions prominently with expandable panel
   - Displays included accessories as checklist
   - Shows deposit information
   - Renewal functionality included

4. **Add Equipment API to Frontend Service:** ✅
   - Created `equipment-api.ts` with patron-facing functions
   - Get my equipment checkouts
   - Get my equipment reservations
   - Create/cancel reservation
   - Agreement status and signing

### Long-term Enhancements (Future Work)

5. **Mobile-Friendly Return Checklist:**
   - QR code on equipment linking to return instructions
   - Checklist for accessories verification
   - Photo upload for condition documentation

6. **Self-Service Equipment Kiosk:**
   - Barcode/RFID scanning for equipment checkout
   - Agreement signing on kiosk
   - Condition acknowledgment at checkout

---

## Files Reviewed

- `backend/app/models/equipment.py` - 687 lines
- `backend/app/services/equipment_service.py` - 1376 lines
- `backend/app/api/v1/equipment.py` - 1364 lines
- `backend/app/schemas/equipment.py` - 547 lines
- `backend/app/core/fine_policy.py` - 228 lines
- `frontend/src/components/account/CheckoutsSection.tsx` - 135 lines
- `frontend/src/services/circulation-api.ts` - 209 lines

---

## Conclusion

The LSC Library System has a robust equipment lending foundation with well-designed models for condition tracking, maintenance scheduling, and liability waiver capture. The primary gaps are:

1. **No deposit mechanism** - High-value equipment has no financial safeguard
2. **No return instructions display** - Patrons don't see equipment-specific return requirements
3. **No patron-facing equipment UI** - Equipment checkouts don't appear in patron account

Addressing these gaps will complete the non-traditional lending workflow and ensure patrons understand their responsibilities when borrowing equipment.
