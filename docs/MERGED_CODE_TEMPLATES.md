# Merged Code Templates for PR #665 and #667

This document contains the exact merged code that should result from resolving conflicts in both PRs.

---

## PR #665: fine.py Merged Version

**File**: `backend/app/models/fine.py`

Use this exact content to resolve the conflict:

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

---

## PR #665: registry.py Merged Version

**File**: `backend/app/api/v1/registry.py`

For the imports section, replace with:

```python
"""Router registration registry for API domain groups - MINIMAL BACKEND v0.1

CORE ONLY: auth, catalog, circulation, users, reports, admin

This is a minimal backend focusing on essential library functions.
Non-core modules are disabled but UI code is preserved (disabled in frontend).
"""

from fastapi import FastAPI

# Canonical domain router entrypoints
# NOTE: For duplicated domains with both flat module and package forms,
# always import the package router from <domain>.main.
from .acquisition import main as acquisition_main
from .board import main as board_main
from .staff import main as staff_main

# CORE MODULES ONLY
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

# Explicit canonical router references (kept for discoverability and to avoid
# reintroducing legacy flat-module imports).
CANONICAL_DOMAIN_ROUTERS = {
    "acquisition": acquisition_main.router,
    "board": board_main.router,
    "staff": staff_main.router,
}

# ... rest of registry.py continues unchanged
```

**Key change**: Add `staff_fines,` to the import list while keeping `panic_alert,` and `system_status,`

---

## PR #667: circulation.py Merged Version (Excerpt)

**File**: `backend/app/models/circulation.py`

Replace the `Hold` class definition with:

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
    # Pickup location - defaults to user's home branch
    pickup_location_id = Column(
        Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True
    )

    status = Column(
        SQLEnum(HoldStatus, name="holdstatus", create_type=False),
        default=HoldStatus.pending,
        nullable=False,
    )

    position = Column(Integer, default=1)  # Position in hold queue

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    notified_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    reminder_sent_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships - use back_populates (new pattern from main)
    user = relationship("User", back_populates="holds")
    item = relationship("CatalogItem", back_populates="holds")
    pickup_location = relationship("Branch", foreign_keys=[pickup_location_id])

    # Partial unique index: only prevent duplicate active holds (pending/ready)
    # This allows users to place new holds on items they previously held
    __table_args__ = (
        Index(
            "ix_active_user_item_hold",
            "user_id",
            "item_id",
            unique=True,
            postgresql_where=text("status IN ('pending', 'ready')"),
        ),
        # Composite index for holds by user (GET /holds queries)
        Index("ix_holds_user_status", "user_id", "status"),
        # Composite index for status and creation time
        Index("ix_holds_status_created", "status", "created_at"),
    )
```

**Key changes**:
1. ForeignKeys include `ondelete="SET NULL"` (from main)
2. Relationships use `back_populates` not `backref` (from main)
3. Has `pickup_location_id` and `updated_at` (from main)
4. Has `expires_at` and `reminder_sent_at` (from PR #667)
5. Includes Index definitions with PostgreSQL partial indexes (from main)

---

## PR #667: Checkout Class (Fix Duplicate Columns)

**File**: `backend/app/models/circulation.py`

The Checkout class in main has duplicate column definitions. After merging, it should look like:

```python
class Checkout(Base):
    __tablename__ = "checkouts"

    id = Column(Integer, primary_key=True, index=True)
    # SET NULL on delete to preserve checkout history for audit/reporting
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Changed from item_id to item_copy_id for individual copy tracking
    # Legacy item_id kept nullable for backwards compatibility during migration
    # SET NULL on delete to preserve checkout history
    item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True
    )
    item_copy_id = Column(
        Integer, ForeignKey("item_copies.id", ondelete="SET NULL"), nullable=True
    )

    status = Column(
        SQLEnum(CheckoutStatus, name="checkoutstatus", create_type=False),
        default=CheckoutStatus.active,
        nullable=False,
    )

    checked_out_at = Column(DateTime(timezone=True), server_default=func.now())
    due_date = Column(DateTime(timezone=True), nullable=False)
    returned_at = Column(DateTime(timezone=True), nullable=True)

    # Track overdue days already processed for reading minutes (prevents duplicate additions)
    last_overdue_days_processed = Column(Integer, default=0, nullable=False)

    # Timestamps
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    renewal_count = Column(Integer, default=0, nullable=False)

    # Relationships
    user = relationship("User", back_populates="checkouts")
    item = relationship(
        "CatalogItem", back_populates="checkouts"
    )  # Legacy, kept for migration
    item_copy = relationship("ItemCopy", back_populates="checkouts")

    # PERFORMANCE OPTIMIZATION: Composite indexes for common query patterns
    __table_args__ = (
        Index(
            "ix_active_item_checkout",
            "item_id",
            unique=True,
            postgresql_where=text("status = 'active'"),
        ),
        # Composite index for user's checkouts by status (GET /checkouts, patron queries)
        Index("ix_checkouts_user_status", "user_id", "status"),
        # Composite index for overdue detection queries (due_date + status)
        Index("ix_checkouts_due_status", "due_date", "status"),
    )
```

**Key fixes**:
- Remove the duplicate `renewal_count` definition (keep line 70, remove line 69)
- Remove the duplicate `last_overdue_days_processed` (keep lines 62-64, remove line 70)
- Keep the `updated_at` timestamp column
- Use `back_populates` for relationships

---

## PR #667: test_hold_expiration_scheduler.py Changes

**File**: `backend/tests/test_hold_expiration_scheduler.py`

Replace all instances of:

```python
from app.services.schedulers import expire_old_holds
```

With:

```python
from app.services.hold_service import process_expired_holds
```

Then replace all test calls like:

```python
# OLD
await expire_old_holds()

# NEW
count = await process_expired_holds(test_db)
```

Example transformed test:

```python
@pytest.mark.asyncio
async def test_expire_ready_hold_past_expiry_date(
    self, test_db: AsyncSession, test_patron: User, test_catalog_item: CatalogItem
):
    """Test that ready holds past expiry date are marked as expired"""
    from app.services.hold_service import process_expired_holds

    now = datetime.now(timezone.utc)
    hold = Hold(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        status=HoldStatus.ready,
        position=1,
        created_at=now - timedelta(days=10),
        notified_at=now - timedelta(days=3),
        expires_at=now - timedelta(days=2),  # Expired 2 days ago
    )
    test_db.add(hold)
    await test_db.commit()
    await test_db.refresh(hold)

    hold_id = hold.id

    # NEW: use process_expired_holds with db parameter
    count = await process_expired_holds(test_db)
    assert count == 1

    result = await test_db.execute(select(Hold).where(Hold.id == hold_id))
    expired_hold = result.scalar_one()
    assert expired_hold.status == HoldStatus.expired
```

---

## Verification Checklist

After applying these merged code templates:

### PR #665 Verification
```bash
# Verify imports work
python -c "from app.models.fine import Fine, FineStatus, PaymentPlan, PaymentPlanStatus; print('OK')"

# Verify Enum types are available
python -c "from app.models.fine import PaymentMethod; print(list(PaymentMethod))"

# Run specific tests
pytest backend/tests/test_fine_workflow_integration.py::TestFineWorkflow::test_fine_creation -v
pytest backend/tests/test_scheduler_fine_calculation.py -v
```

### PR #667 Verification
```bash
# Verify service imports work
python -c "from app.services.hold_service import process_expired_holds; print('OK')"

# Verify relationship patterns
python -c "from app.models.circulation import Hold, Checkout; print(Hold.user.property.back_populates)"

# Run specific tests
pytest backend/tests/test_hold_expiration_scheduler.py::TestHoldExpiration::test_expire_ready_hold_past_expiry_date -v
pytest backend/tests/test_workflow_hold_lifecycle.py -v
```

---

## Notes on Design Decisions

### Why PR #665's Fine Model?
1. **Type safety**: Enums prevent invalid values at DB level
2. **Better audit trails**: Strict types support compliance requirements
3. **FinePolicy model**: Enables launch-critical configurable fine calculation
4. **Industry standard**: Enum fields are best practice for status tracking

### Why Merged Circulation Model?
1. **Relationships**: Main's `back_populates` is cleaner and more explicit
2. **ForeignKey constraints**: Main's `ondelete="SET NULL"` is audit-friendly
3. **Expiration logic**: PR #667's new fields enable hold queue management
4. **Schema evolution**: Merged version is most compatible with existing code

### Why Hold Service Refactoring?
1. **Single responsibility**: Hold expiration logic belongs in hold_service
2. **Dependency injection**: Service pattern allows better testing
3. **Cleaner architecture**: Separates scheduler orchestration from business logic
4. **Maintainability**: Future hold-related changes stay in one place
