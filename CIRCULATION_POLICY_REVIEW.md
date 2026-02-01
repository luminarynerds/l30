# Circulation Policy Configurability Review

**Review Date:** 2026-02-01
**Codebase:** LSC Library System
**Status:** ✅ COMPREHENSIVE CONFIGURABILITY CONFIRMED

---

## Executive Summary

The LSC library system provides **excellent circulation policy configurability** with a robust multi-tier hierarchy supporting:
- System-wide defaults
- Branch-level overrides
- User role-specific settings
- Item/material type variations
- Fine policy matching by item type and user role

All six requested areas have been implemented with appropriate flexibility.

---

## 1. Loan Periods Per Item Type and Patron Type

### ✅ FULLY CONFIGURABLE

**Implementation Locations:**
- `backend/app/models/permission.py:61` - `RoleSettings.checkout_duration_days`
- `backend/app/models/multi_branch.py:221` - `SystemSettings.default_loan_period_days`
- `backend/app/models/multi_branch.py:503` - `BranchSettings.loan_period_days`
- `backend/app/core/authorization.py:337` - `get_checkout_duration()`

**Configuration Hierarchy:**
| Level | Setting | Default |
|-------|---------|---------|
| System | `SystemSettings.default_loan_period_days` | 21 days |
| Branch | `BranchSettings.loan_period_days` | Nullable (inherits from system) |
| Patron Role | `RoleSettings.checkout_duration_days` | 21 days |
| Equipment | `EquipmentType.max_checkout_days` | 7 days |
| Outreach Partner | `OutreachPartnerCreate.loan_period_days` | 28 days |

**Per Item Type:**
- Equipment items have separate `max_checkout_days` configuration in `backend/app/schemas/equipment.py`
- Different item types (book, dvd, equipment, etc.) defined in `backend/app/models/catalog.py:12-24`

**Per Patron Type:**
- Each `UserRole` (PATRON, CHILD, HOMEBOND, BOOKMOBILE, etc.) can have unique `checkout_duration_days` via `RoleSettings`
- Outreach partners can have custom loan periods

---

## 2. Fine Rates Configurable Per Material Type

### ✅ FULLY CONFIGURABLE

**Implementation Locations:**
- `backend/app/models/fine.py:205-270` - `FinePolicy` database model
- `backend/app/core/fine_policy.py:31-38` - Item category multipliers
- `backend/app/services/fine_policy_service.py:101-168` - Policy matching logic

**Fine Policy Features:**

```python
# Fine Policy Types (fine.py:27-32)
- daily_rate      # Fixed amount per day overdue
- progressive     # Increases with days (compound)
- tiered          # Different rates for different periods
- maximum_cap     # Flat max regardless of days
```

**Per Material Type Configuration:**
```python
# Item Category Multipliers (fine_policy.py:31-38)
ItemCategory.regular:   1.0x  # Standard books/media
ItemCategory.reference: 2.0x  # Reference materials
ItemCategory.equipment: 3.0x  # Equipment/tech items
ItemCategory.dvd:       1.5x  # Movies
ItemCategory.ebook:     0.0x  # No physical overdue
```

**Database Fine Policy Fields:**
- `applies_to_item_types`: Comma-separated item types or 'all' (line 230)
- `applies_to_user_roles`: Comma-separated user roles or 'all' (line 233)
- `fine_per_day`: Base daily rate (default $0.25)
- `tiered_configuration`: JSON for complex tier definitions
- `maximum_cap`: Maximum total fine cap

**Policy Matching Priority** (`fine_policy_service.py:101-168`):
1. Policies matching BOTH item type AND user role (score 3)
2. Policies matching item type OR user role (score 1)
3. Default 'all' policy (fallback)

---

## 3. Renewal Limits and Hold Limits Adjustable

### ✅ FULLY CONFIGURABLE

**Renewal Limits:**
| Level | Setting | Default | Location |
|-------|---------|---------|----------|
| Role | `RoleSettings.max_renewals` | 2 | `permission.py:58` |
| System | `SystemSettings.default_renewal_limit` | 2 | `multi_branch.py:222` |

**Hold Limits:**
| Level | Setting | Default | Location |
|-------|---------|---------|----------|
| Role | `RoleSettings.max_holds` | 5 | `permission.py:57` |
| System | `SystemSettings.default_hold_limit` | 10 | `multi_branch.py:223` |
| Branch | `BranchSettings.hold_limit` | Nullable | `multi_branch.py:505` |

**Enforcement:**
- `unified_circulation_service.py:772-800` - `check_renewal_limit()` function
- `authorization.py:343` - `get_max_renewals()` retrieves setting
- Checkout limit enforced with `SELECT FOR UPDATE` lock to prevent race conditions

**Additional Hold Settings:**
- `SystemSettings.hold_pickup_days`: Days until hold expires (default 7)
- `SystemSettings.allow_hold_on_available`: Allow holds on available items
- `BranchSettings.allow_hold_pickup`: Enable/disable pickup at branch

---

## 4. Grace Period Configuration Options

### ✅ FULLY CONFIGURABLE

**Implementation Locations:**
- `backend/app/core/circulation_config.py:23` - `OVERDUE_GRACE_HOURS = 48`
- `backend/app/models/multi_branch.py:229` - `SystemSettings.grace_period_days`
- `backend/app/models/fine.py:250` - `FinePolicy.grace_period_hours`
- `backend/app/core/fine_policy.py:61-62` - `grace_hours` and `grace_days`

**Grace Period Hierarchy:**
| Level | Setting | Default |
|-------|---------|---------|
| Global Constant | `OVERDUE_GRACE_HOURS` | 48 hours |
| System | `SystemSettings.grace_period_days` | 0 days |
| Fine Policy | `FinePolicy.grace_period_hours` | 0 hours |
| Card Expiration | `DEFAULT_CARD_EXPIRATION_GRACE_PERIOD_DAYS` | 7 days |

**Grace Period Calculation** (`fine_policy_service.py:292-337`):
```python
# Subtracts grace period from overdue hours
overdue_hours = max(0, overdue_hours - grace_hours)
# Rounds up partial days (0.5 hours = 1 day)
days_overdue = math.ceil(overdue_hours / 24)
```

**Additional Grace Features:**
- `FinePolicy.applies_on_weekends`: Boolean (default True)
- `FinePolicy.applies_on_holidays`: Boolean (default False)
- Card expiration grace: 7-day default for expired card checkout

---

## 5. Checkout Blocks Can Be Overridden By Staff

### ✅ FULLY IMPLEMENTED

**Implementation Location:** `backend/app/services/unified_circulation_service.py:83-200`

**Staff Override Parameter:**
```python
async def checkout_item(
    patron: User,
    item_id: int,
    db: AsyncSession,
    is_staff_operation: bool = False,  # Staff override flag
) -> Tuple[CheckoutResponse, CatalogItem]:
```

**Block Types and Override Capability:**

| Block Type | Can Staff Override? | Code Location |
|------------|---------------------|---------------|
| Deceased Patron | ❌ NO (Hard block) | Line 112-118 |
| Blocked Patron | ❌ NO (Hard block) | Line 112-118 |
| Suspended Patron | ✅ YES | Line 112-114 |
| Card Expiration | ✅ YES | Line 120-131 |
| Outstanding Fines | ✅ YES | Line 133-155 |
| Long-Overdue Items | ✅ YES | Line 133-155 |
| Checkout Limit | ✅ YES (via role) | Line 162-177 |
| Item On Hold | ✅ YES (for ready patron) | Line 188-208 |

**Staff Override Logging:**
```python
logger.info(f"Staff override for suspended patron {patron.id} checkout")
```

**Renewal Override** (`unified_circulation_service.py:385-480`):
```python
async def renew_checkout(
    checkout_id: int,
    patron_id: int,
    db: AsyncSession,
    allow_override: bool = False,  # Staff override for renewals
)
```

---

## 6. Policies Can Differ By Branch Location

### ✅ FULLY CONFIGURABLE

**Implementation Location:** `backend/app/models/multi_branch.py:495-540`

**Branch-Specific Settings (BranchSettings model):**

```python
class BranchSettings(Base):
    __tablename__ = "branch_settings"

    # Override circulation policies (null = use system default)
    loan_period_days = Column(Integer)       # Line 503
    renewal_limit = Column(Integer)          # Line 504
    hold_limit = Column(Integer)             # Line 505
    checkout_limit = Column(Integer)         # Line 506

    # Override fine policies
    overdue_fine_per_day = Column(Numeric)   # Line 509
    max_fine = Column(Numeric)               # Line 510
    fine_free = Column(Boolean)              # Line 511 - Branch can go fine-free!

    # Branch-specific features
    allow_ill_pickup = Column(Boolean)       # Line 514
    allow_hold_pickup = Column(Boolean)      # Line 515
    allow_returns = Column(Boolean)          # Line 516

    # Floating collection behavior
    floating_type = Column(FloatingCollectionType)  # Line 519-522

    # Custom messaging
    checkout_message = Column(Text)          # Line 528
    hold_pickup_message = Column(Text)       # Line 529
    print_receipt_header = Column(Text)      # Line 532
    print_receipt_footer = Column(Text)      # Line 533
```

**Policy Hierarchy Resolution:**
```
1. Branch override (BranchSettings) - Most specific
2. System default (SystemSettings)
3. Role-based (RoleSettings)
4. Global constants (circulation_config.py)
```

**Floating Collection Types** (`multi_branch.py:150-156`):
```python
class FloatingCollectionType(str, enum.Enum):
    NO_FLOAT = "no_float"           # Always returns to home branch
    SYSTEM_FLOAT = "system_float"   # Floats within the system
    REGION_FLOAT = "region_float"   # Floats within region only
    CONSORTIUM_FLOAT = "consortium_float"  # Floats across consortium
```

---

## Summary: Policy Configuration Matrix

| Policy Element | System | Branch | Role | Item Type | Fine Policy |
|----------------|--------|--------|------|-----------|-------------|
| Loan Period | ✅ 21d | ✅ Override | ✅ Override | ✅ Equipment | ❌ |
| Renewal Limit | ✅ 2 | ❌ | ✅ Override | ❌ | ❌ |
| Hold Limit | ✅ 10 | ✅ Override | ✅ 5 | ❌ | ❌ |
| Checkout Limit | ✅ 50 | ✅ Override | ✅ 10 | ❌ | ❌ |
| Fine Rate | ✅ $0.25 | ✅ Override | ❌ | ✅ Multipliers | ✅ Full |
| Grace Period | ✅ Days | ❌ | ❌ | ❌ | ✅ Hours |
| Max Fine | ✅ $10 | ✅ Override | ✅ Role max | ❌ | ✅ Cap |
| Fine-Free Mode | ❌ | ✅ Override | ✅ Exempt | ❌ | ❌ |
| Staff Override | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Recommendations

All requested configurability features are present. Minor suggestions for enhancement:

1. **Consider adding branch-level renewal limits** - Currently only at system/role level
2. **Add item-type-specific renewal limits** - DVDs might need different renewal rules
3. **Document policy inheritance** - Add admin UI tooltip explaining override hierarchy

---

## Files Reviewed

| File | Purpose |
|------|---------|
| `backend/app/core/circulation_config.py` | Global circulation constants |
| `backend/app/core/fine_policy.py` | Fine policy dataclasses |
| `backend/app/core/authorization.py` | Policy retrieval with caching |
| `backend/app/models/permission.py` | RoleSettings model |
| `backend/app/models/fine.py` | FinePolicy database model |
| `backend/app/models/multi_branch.py` | Branch/System settings |
| `backend/app/services/fine_policy_service.py` | Policy matching & calculation |
| `backend/app/services/unified_circulation_service.py` | Checkout/checkin with RBAC |

---

*Review completed. The LSC circulation policy system demonstrates comprehensive configurability suitable for multi-branch library systems with diverse patron populations.*
