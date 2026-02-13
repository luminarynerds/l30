# PR Conflict Analysis: #667 and #665

## Executive Summary

Both PRs have **merge conflicts that must be resolved manually**. Neither can be cleanly rebased onto main due to schema and structural changes in the models and API layers.

- **PR #667** (Hold expiration refactoring): 2 merge conflicts (model + test files)
- **PR #665** (Staff fines consolidation): 2 merge conflicts (model + registry files)

**Recommendation**: Resolve #665 first (simpler, more isolated), then #667 (depends on fine model state).

---

## PR #667: Hold Expiration Refactoring

### Files Impacted
```
backend/app/models/__init__.py      (imports)
backend/app/models/circulation.py   (schema + relationships)
backend/app/services/hold_service.py
backend/app/services/checkout_service.py
backend/tests/test_hold_expiration_scheduler.py
```

### Conflict Type: STRUCTURAL MERGE CONFLICT

**Location 1: `backend/app/models/circulation.py` (CRITICAL)**

#### The Problem
PR #667 adds hold expiration logic to the `Hold` model, but main branch has made significant changes to `Checkout` model structure:

**Main branch changes:**
- Modified `Checkout.user_id` ForeignKey: `ondelete="SET NULL"` (was no constraint)
- Modified `Checkout.item_id` ForeignKey: `ondelete="SET NULL"`
- Modified `Checkout.item_copy_id` ForeignKey: `ondelete="SET NULL"`
- Added `Index` definitions with PostgreSQL partial indexes
- Reorganized relationship definitions using `back_populates` (was `backref`)
- Added `updated_at` timestamp column
- **Duplicate column definitions** (lines 64-70 have `renewal_count` and `last_overdue_days_processed` defined twice)

**PR #667 changes:**
- Modified `Hold` model with new fields and logic
- Uses `backref="holds"` (old pattern)
- No `ondelete` constraints on ForeignKeys

**Current conflict state:**
```
Lines 130-160 in circulation.py have merge conflict marker:
<<<<<<< HEAD
    user = relationship("User", back_populates="holds")
    item = relationship("CatalogItem", back_populates="holds")
    pickup_location = relationship("Branch", foreign_keys=[pickup_location_id])
=======
    user = relationship("User", backref="holds")
    item = relationship("CatalogItem", backref="holds")
>>>>>>> 9e3a4ad0
```

#### Resolution Strategy
**Type**: LOGICAL CONFLICT (not just syntax)

1. **Keep main's relationship pattern** (use `back_populates`, not `backref`)
2. **Adopt main's ForeignKey constraints** (`ondelete="SET NULL"`)
3. **Merge both column sets** - PR #667 adds important hold expiration fields
4. **Fix the duplicate columns** in Checkout (remove lines 69-70, keep 64-68)

**Specific merged version should be:**

```python
class Hold(Base):
    __tablename__ = "holds"

    id = Column(Integer, primary_key=True, index=True)
    # SET NULL on delete to preserve hold history for audit/reporting
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True
    )
    pickup_location_id = Column(
        Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True
    )

    status = Column(
        SQLEnum(HoldStatus, name="holdstatus", create_type=False),
        default=HoldStatus.pending,
        nullable=False,
    )

    position = Column(Integer, default=1)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    notified_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    reminder_sent_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships - use back_populates (new pattern from main)
    user = relationship("User", back_populates="holds")
    item = relationship("CatalogItem", back_populates="holds")
    pickup_location = relationship("Branch", foreign_keys=[pickup_location_id])

    # Partial unique index
    __table_args__ = (
        Index(
            "ix_active_user_item_hold",
            "user_id",
            "item_id",
            unique=True,
            postgresql_where=text("status IN ('pending', 'ready')"),
        ),
        Index("ix_holds_user_status", "user_id", "status"),
        Index("ix_holds_status_created", "status", "created_at"),
    )
```

**Location 2: `backend/tests/test_hold_expiration_scheduler.py` (LOGICAL CONFLICT)**

#### The Problem
PR #667 refactors hold expiration processing but main and PR are importing from different modules:

**Main branch**:
```python
from app.services.schedulers import expire_old_holds  # In schedulers package
```

**PR #667**:
```python
from app.services.hold_service import process_expired_holds  # Direct service
```

Multiple test functions have this conflict (test_expire_ready_hold_past_expiry_date, etc.)

#### Resolution Strategy
**Type**: DEPENDENCY CONFLICT

The conflict reveals an **architectural divergence**:
- Main keeps hold expiration in `scheduler_service`
- PR #667 moves it to `hold_service`

**Decision**:
- If PR #667 architecture is better (single-responsibility), adopt its imports
- Update all test imports to use `from app.services.hold_service import process_expired_holds`
- Verify that `process_expired_holds` exists and is exported properly

**Test fix pattern:**
```python
# Replace all instances of:
# from app.services.schedulers import expire_old_holds

# With:
from app.services.hold_service import process_expired_holds

# Then update test calls:
# OLD: await expire_old_holds()
# NEW: count = await process_expired_holds(test_db)
```

### Rebase Commands for PR #667

```bash
# 1. Create isolated branch
git fetch origin pull/667/head:pr-667-rebase

# 2. Start rebase
git checkout pr-667-rebase
git rebase main

# 3. When conflicts occur:
# Resolve circulation.py: keep main pattern, merge both schema versions
# Resolve test file: use PR #667's process_expired_holds import
git add backend/app/models/circulation.py
git add backend/tests/test_hold_expiration_scheduler.py

# 4. Continue rebase
git rebase --continue

# 5. Verify
git log --oneline | head -5
pytest backend/tests/test_hold_expiration_scheduler.py
```

### Estimated Resolution Time
- **Analysis**: 30 minutes (already done)
- **Manual conflict resolution**: 45 minutes
  - circulation.py merge: 20 min
  - test file updates: 15 min
  - Validation: 10 min
- **Testing**: 30 minutes
- **Total**: ~2 hours

---

## PR #665: Staff Fines Consolidation

### Files Impacted
```
backend/app/models/fine.py
backend/app/api/v1/registry.py
backend/app/api/v1/staff.py
backend/app/api/v1/staff/fines.py (deleted)
backend/tests/test_fine_workflow_integration.py
```

### Conflict Type: SEMANTIC MERGE CONFLICT (with schema design divergence)

**Location 1: `backend/app/models/fine.py` (CRITICAL)**

#### The Problem
Main branch and PR #665 have significantly different approaches to fine models:

**Main branch approach:**
- Uses `ondelete="CASCADE"` for ForeignKeys
- Simpler `PaymentMethod` and `PaymentPlanStatus` as plain Strings
- No `FinePolicy` model
- Fewer columns in intermediate tables

**PR #665 approach:**
- Uses `ondelete="CASCADE"` for user_id, `ondelete="SET NULL"` elsewhere (mixed strategy)
- Introduces `PaymentMethod` and `PaymentPlanStatus` as Enums (more strict)
- Adds new `FinePolicy` model for policy-based fine calculation
- More comprehensive payment tracking columns

**Specific conflicts in the code:**

1. **Import ordering conflict** (lines 1-7):
```python
# Main has:
from decimal import Decimal
from enum import Enum
from sqlalchemy import ...

# PR #665 has different import order and groups
```

2. **FinePaymentHistory ForeignKeys** (lines ~120-130):
```python
# Main:
fine_id = Column(Integer, ForeignKey("fines.id"), ...)
user_id = Column(Integer, ForeignKey("users.id"), ...)
processed_by_id = Column(Integer, ForeignKey("users.id"), ...)

# PR #665:
fine_id = Column(Integer, ForeignKey("fines.id", ondelete="CASCADE"), ...)
user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), ...)
processed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), ...)
```

3. **PaymentPlan schema divergence** (lines ~140-200):
```python
# Main: simpler structure with String fields
frequency = Column(String(30), nullable=False, default="monthly")
status = Column(String(30), nullable=False, default="active", index=True)

# PR #665: Enum-based with better type safety
frequency = Column(
    SQLEnum(PaymentPlanFrequency, ...),
    default=PaymentPlanFrequency.monthly,
    nullable=False,
)
status = Column(
    SQLEnum(PaymentPlanStatus, ...),
    default=PaymentPlanStatus.active,
    nullable=False,
    index=True,
)
```

#### Root Cause Analysis
This is a **DESIGN CONFLICT**, not just syntax. Two different philosophies:

**Main branch**: Minimalist, String-based enums, loose constraints
**PR #665**: Stricter typing, Enum fields, cascade policies, FinePolicy model

#### Resolution Strategy
**Recommendation**: ADOPT PR #665 APPROACH (superior design)

Rationale:
1. **Type safety**: Enums prevent invalid values at database level
2. **Cascade strategy**: CASCADE for user->fine relationships makes sense (if user deleted, clean up fines)
3. **FinePolicy model**: Enables configurable fine calculation rules (critical for launch)
4. **Payment tracking**: More comprehensive audit trail

**Merged resolution:**

```python
from decimal import Decimal
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class FineStatus(str, Enum):
    unpaid = "unpaid"
    paid = "paid"
    waived = "waived"
    partial = "partial"


class FineType(str, Enum):
    overdue = "overdue"
    lost_item = "lost_item"
    damaged_item = "damaged_item"
    other = "other"


class PaymentMethod(str, Enum):
    cash = "cash"
    check = "check"
    card = "card"
    online = "online"
    waived = "waived"


class PaymentPlanFrequency(str, Enum):
    weekly = "weekly"
    biweekly = "biweekly"
    monthly = "monthly"
    quarterly = "quarterly"


class PaymentPlanStatus(str, Enum):
    active = "active"
    completed = "completed"
    cancelled = "cancelled"
    paused = "paused"


class Fine(Base):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    checkout_id = Column(
        Integer, ForeignKey("checkouts.id", ondelete="SET NULL"), nullable=True, index=True
    )

    fine_type = Column(
        SQLEnum(FineType, name="finetype", create_type=False),
        default=FineType.overdue, nullable=False
    )
    status = Column(
        SQLEnum(FineStatus, name="finestatus", create_type=False),
        default=FineStatus.unpaid, nullable=False
    )

    amount = Column(Numeric(10, 2), nullable=False)
    amount_paid = Column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)

    description = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    paid_at = Column(DateTime(timezone=True), nullable=True)
    waived_at = Column(DateTime(timezone=True), nullable=True)
    waived_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="fines")
    checkout = relationship("Checkout", backref="fines")
    waived_by = relationship("User", foreign_keys=[waived_by_id])

    @property
    def balance(self) -> Decimal:
        return self.amount - self.amount_paid


class FinePaymentHistory(Base):
    """Track individual fine payments."""
    __tablename__ = "fine_payment_history"

    id = Column(Integer, primary_key=True, index=True)
    fine_id = Column(
        Integer, ForeignKey("fines.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(
        SQLEnum(PaymentMethod, name="paymentmethod", create_type=False),
        default=PaymentMethod.cash,
        nullable=False,
    )
    receipt_number = Column(String(50), nullable=True, unique=True, index=True)
    notes = Column(Text, nullable=True)
    processed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    fine = relationship("Fine", backref="payment_history")
    user = relationship("User", foreign_keys=[user_id])
    processed_by = relationship("User", foreign_keys=[processed_by_id])


class PaymentPlan(Base):
    """Payment plan for breaking up fines into smaller installments."""
    __tablename__ = "payment_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fine_id = Column(
        Integer, ForeignKey("fines.id", ondelete="CASCADE"), nullable=True, index=True
    )

    total_amount = Column(Numeric(10, 2), nullable=False)
    installment_amount = Column(Numeric(10, 2), nullable=False)
    frequency = Column(
        SQLEnum(PaymentPlanFrequency, name="paymentplanfrequency", create_type=False),
        default=PaymentPlanFrequency.monthly,
        nullable=False,
    )

    status = Column(
        SQLEnum(PaymentPlanStatus, name="paymentplanstatus", create_type=False),
        default=PaymentPlanStatus.active,
        nullable=False,
        index=True,
    )

    # Track progress
    amount_paid = Column(Numeric(10, 2), default=Decimal("0.00"), nullable=False)
    payments_made = Column(Integer, default=0, nullable=False)
    total_payments_expected = Column(Integer, nullable=False, default=0)

    # Dates
    start_date = Column(DateTime(timezone=True), server_default=func.now())
    end_date = Column(DateTime(timezone=True), nullable=True)
    next_payment_date = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Reminders
    reminder_enabled = Column(Boolean, default=True, nullable=False)
    last_reminder_sent = Column(DateTime(timezone=True), nullable=True)

    notes = Column(Text, nullable=True)

    # Staff who created the plan
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="payment_plans")
    fine = relationship("Fine", backref="payment_plans")
    created_by = relationship("User", foreign_keys=[created_by_id])

    @property
    def remaining_balance(self) -> Decimal:
        return self.total_amount - self.amount_paid

    @property
    def progress_percentage(self) -> float:
        if self.total_amount == 0:
            return 100.0
        return float((self.amount_paid / self.total_amount) * 100)
```

**Location 2: `backend/app/api/v1/registry.py` (IMPORT CONFLICT)**

#### The Problem
Simple import divergence in router registration:

**Main branch**:
```python
from . import (
    auth,
    ...
    panic_alert,
    system_status,
)
```

**PR #665**:
```python
from . import (
    auth,
    ...
    staff_fines,
)
```

#### Resolution Strategy
**Type**: SIMPLE MERGE CONFLICT

Keep both imports since both modules are needed:

```python
from . import (
    auth,
    catalog,
    circulation,
    users,
    equipment,
    events,
    reports,
    admin,
    health,
    permissions,
    roles,
    api_status,
    organization_features,
    outreach,
    panic_alert,
    system_status,
    staff_fines,  # From PR #665
)
```

Verify that both `panic_alert` and `staff_fines` modules exist and are properly registered.

### Rebase Commands for PR #665

```bash
# 1. Create isolated branch
git fetch origin pull/665/head:pr-665-rebase

# 2. Start rebase
git checkout pr-665-rebase
git rebase main

# 3. When conflicts occur:
# - Accept PR #665's fine.py (superior design with Enums)
# - Merge registry.py imports (both modules needed)
git checkout --theirs backend/app/models/fine.py

# 4. Manually edit registry.py to include both sets of imports
# Add staff_fines to the import list

git add backend/app/models/fine.py
git add backend/app/api/v1/registry.py

# 5. Continue rebase
git rebase --continue

# 6. Verify
git log --oneline | head -5
pytest backend/tests/test_fine_workflow_integration.py
```

### Estimated Resolution Time
- **Analysis**: 20 minutes (already done)
- **Manual conflict resolution**: 30 minutes
  - fine.py merge: 15 min (design decision)
  - registry.py merge: 10 min (trivial)
  - Validation: 5 min
- **Testing**: 25 minutes (payment plan tests)
- **Total**: ~1.25 hours

---

## Recommended Sequence

### Phase 1: Resolve PR #665 (Simpler, fewer dependencies)
```bash
# Time: ~1.25 hours
# Commands below under "Resolution Instructions" section
```

### Phase 2: Resolve PR #667 (Depends on fine.py being stable)
```bash
# Time: ~2 hours
# Can proceed after PR #665 is merged to main
```

**Why this order?**
1. PR #665 has fewer files and simpler conflicts
2. PR #667 imports Fine model from models/__init__.py (depends on stable fine.py)
3. Testing PR #667 is easier if fine models are already finalized
4. Reduces risk of circular dependencies or stale imports

---

## Detailed Resolution Instructions

### PR #665 Resolution (Do This First)

```bash
#!/bin/bash
set -e

# 1. Fetch and checkout PR
git fetch origin pull/665/head:pr-665-resolve
git checkout pr-665-resolve

# 2. Start rebase
git rebase main

# 3. When rebase fails with conflicts, resolve them:

# 3a. Accept PR #665's fine.py (it has better design)
#     This file has CASCADE constraints and Enum types
cp backend/app/models/fine.py.ours backend/app/models/fine.py 2>/dev/null || true
git checkout --theirs backend/app/models/fine.py

# 3b. Manually merge registry.py
#     Keep both panic_alert, system_status AND add staff_fines

# Edit backend/app/api/v1/registry.py and ensure imports include:
# from . import (
#     auth,
#     catalog,
#     circulation,
#     users,
#     equipment,
#     events,
#     reports,
#     admin,
#     health,
#     permissions,
#     roles,
#     api_status,
#     organization_features,
#     outreach,
#     panic_alert,
#     system_status,
#     staff_fines,  # <-- Add this
# )

# 4. Stage resolved files
git add backend/app/models/fine.py
git add backend/app/api/v1/registry.py

# 5. Continue rebase
git rebase --continue

# 6. Verify
git log --oneline -5
python -m pytest backend/tests/test_fine_workflow_integration.py -v
```

### PR #667 Resolution (After #665 is merged)

```bash
#!/bin/bash
set -e

# 1. Ensure main has latest (with PR #665 merged)
git fetch origin
git checkout main
git pull origin main

# 2. Fetch and checkout PR
git fetch origin pull/667/head:pr-667-resolve
git checkout pr-667-resolve

# 3. Start rebase
git rebase main

# 4. When rebase fails with conflicts:

# 4a. Resolve circulation.py - merge both versions
#     This requires manual editing to combine schemas
# Use the merged version from above (full class definition)

# 4b. Resolve test_hold_expiration_scheduler.py
#     Update imports from scheduler to hold_service
#     Change: from app.services.schedulers import expire_old_holds
#     To:     from app.services.hold_service import process_expired_holds

# Update test calls:
# OLD: await expire_old_holds()
# NEW: count = await process_expired_holds(test_db)

# 5. Stage resolved files
git add backend/app/models/circulation.py
git add backend/tests/test_hold_expiration_scheduler.py

# 6. Continue rebase
git rebase --continue

# 7. Verify
git log --oneline -5
python -m pytest backend/tests/test_hold_expiration_scheduler.py -v
```

---

## Testing Checklist

After resolving each PR:

### PR #665 Tests
```bash
pytest backend/tests/test_fine_workflow_integration.py -v
pytest backend/tests/test_scheduler_fine_calculation.py -v

# Manual smoke test
python -c "from app.models.fine import Fine, PaymentPlan, FineStatus; print('Imports OK')"
```

### PR #667 Tests
```bash
pytest backend/tests/test_hold_expiration_scheduler.py -v
pytest backend/tests/test_hold_reminder.py -v
pytest backend/tests/test_workflow_hold_lifecycle.py -v

# Manual smoke test
python -c "from app.services.hold_service import process_expired_holds; print('Imports OK')"
```

### Integration Tests
```bash
pytest backend/tests/test_checkout_workflow_integration.py -v
pytest backend/tests/test_concurrent_operations.py -v
```

---

## Risk Assessment

### PR #665 Risks
**Low Risk** - Isolated to fine models and fines API endpoint
- Enum types add compile-time validation (reduces bugs)
- CASCADE constraints simplify cleanup logic
- FinePolicy model is additive (no breaking changes)

**Mitigation**:
- Run payment workflow tests
- Verify Stripe integration still works
- Test payment plan creation

### PR #667 Risks
**Medium Risk** - Touches core circulation logic
- Hold expiration affects user experience
- Service refactoring could break tests
- Relationship changes might affect other services

**Mitigation**:
- Run full hold workflow tests
- Test queue promotion when hold expires
- Verify SMS notification triggering
- Test edge cases (multiple holds, rapid expirations)

---

## Summary Table

| PR | Files | Conflict Type | Severity | Est. Time | Recommendation |
|---|---|---|---|---|---|
| #665 | fine.py, registry.py | Semantic + Import | Medium | 1.25 hrs | Resolve first |
| #667 | circulation.py, tests | Structural + Logical | Medium | 2 hrs | Resolve second |

**Total estimated resolution time: 3.25 hours**
