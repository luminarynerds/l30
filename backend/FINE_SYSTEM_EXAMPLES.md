# Overdue Fine System - Quick Reference & Examples

## Example 1: Create Default Fine Policy

```python
# File: app/services/fine_policy_service.py
from app.services.fine_policy_service import create_or_update_fine_policy
from app.models.fine import FinePolicyType
from decimal import Decimal

# Create a simple daily rate policy
policy = await create_or_update_fine_policy(
    db,
    name="Standard Daily Rate",
    policy_type=FinePolicyType.daily_rate,
    fine_per_day=Decimal("0.25"),
    applies_to_item_types="all",
    applies_to_user_roles="all",
    grace_period_hours=0,
    minimum_fine_amount=Decimal("0.00"),
    maximum_daily_fine=Decimal("50.00"),
    description="Default fine policy for all patrons"
)
```

## Example 2: Calculate Fine with Progressive Policy

```python
# Create a progressive policy (fines increase 10% per day)
policy = await create_or_update_fine_policy(
    db,
    name="Progressive Fines",
    policy_type=FinePolicyType.progressive,
    fine_per_day=Decimal("0.25"),
    progressive_increase_percent=Decimal("10"),  # 10% daily increase
    maximum_cap=Decimal("10.00"),  # But cap at $10 total
)

# Fine calculation for 5 days:
# Day 1: $0.25
# Day 2: $0.25 * 1.10 = $0.275
# Day 3: $0.25 * 1.1^2 = $0.3025
# Day 4: $0.25 * 1.1^3 = $0.33275
# Day 5: $0.25 * 1.1^4 = $0.366025
# Total: $1.522 (before cap)

amount = calculate_fine_amount(policy, 5)
# Result: Decimal("1.52")
```

## Example 3: Create Tiered Policy for Books vs DVDs

```python
# Create tiered policy: escalates with time
tiered_config = '''[
    {"min_days": 0, "max_days": 7, "rate": 0.25},
    {"min_days": 8, "max_days": 14, "rate": 0.50},
    {"min_days": 15, "max_days": 30, "rate": 1.00},
    {"min_days": 31, "max_days": 999, "rate": 2.00}
]'''

policy = await create_or_update_fine_policy(
    db,
    name="Tiered Overdue - Books",
    policy_type=FinePolicyType.tiered,
    applies_to_item_types="book",
    tiered_configuration=tiered_config,
    maximum_cap=Decimal("50.00"),  # Even 999 days capped at $50
)

# Examples:
# 3 days overdue: 3 * $0.25 = $0.75
# 10 days overdue: 10 * $0.50 = $5.00
# 20 days overdue: 20 * $1.00 = $20.00
```

## Example 4: Configure Children to Use Reading Minutes

```python
# In database or via initialization:
from app.models.permission import RoleSettings
from app.models.user import UserRole

child_settings = RoleSettings(
    role=UserRole.CHILD,
    max_checkouts=5,
    checkout_duration_days=14,
    fine_exempt=False,
    use_reading_minutes=True,
    minutes_per_day_overdue=10,      # 10 minutes per day
    max_reading_minutes_owed=60,      # Maximum 60 minutes
)
db.add(child_settings)
await db.commit()

# When child has overdue item for 3 days:
# - No fine created
# - 3 days * 10 minutes = 30 minutes added to reading_minutes_owed
# - User can log reading to pay off obligation

# If overdue for 10 days:
# - Would be 100 minutes, but capped at 60 minutes maximum
```

## Example 5: Fine-Exempt User Role

```python
# Home delivery service users don't pay fines
homebond_settings = RoleSettings(
    role=UserRole.HOMEBOND,
    max_checkouts=3,
    checkout_duration_days=28,
    fine_exempt=True,  # No fines for this role
)
db.add(homebond_settings)
await db.commit()

# When HOMEBOND user's item is overdue:
# - Checkout status updated to "overdue"
# - NO fine record created
# - NO reading minutes added
```

## Example 6: Automatic Fine Creation (Scheduler)

```python
# This runs automatically at 2 AM daily
# File: app/services/scheduler_service.py

async def calculate_daily_overdue_fines():
    """Runs daily at 2 AM"""
    async with AsyncSessionLocal() as db:
        # Finds all overdue checkouts
        now = datetime.now(timezone.utc)
        stmt = select(Checkout).where(
            Checkout.due_date < now,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            Checkout.returned_at.is_(None),
        )
        result = await db.execute(stmt)
        overdue_checkouts = result.scalars().all()

        # For each checkout:
        for checkout in overdue_checkouts:
            fine, was_created = await apply_fine_policy(
                checkout, checkout.user, checkout.item, db
            )

        await db.commit()

# Result: All overdue fines created/updated in database
# At 6 AM: Notifications sent to users
```

## Example 7: Record Fine Payment

```python
from app.services.fine_service import record_fine_payment
from decimal import Decimal

# Patron pays $0.50 toward a $1.25 fine
fine = await record_fine_payment(
    fine_id=123,
    amount=Decimal("0.50"),
    db=db,
    payment_method="online",
    notes="Payment via patron portal"
)

print(f"Amount Paid: {fine.amount_paid}")  # $0.50
print(f"Balance: {fine.balance}")          # $0.75
print(f"Status: {fine.status}")            # "partial"

# Later, patron pays remaining balance
fine = await record_fine_payment(
    fine_id=123,
    amount=Decimal("0.75"),
    db=db,
    payment_method="online"
)

print(f"Status: {fine.status}")            # "paid"
```

## Example 8: Waive a Fine (Staff Action)

```python
from app.services.fine_service import waive_fine

# Librarian forgives fine due to library system error
fine = await waive_fine(
    fine_id=123,
    db=db,
    waived_by_id=librarian_user_id,
    reason="Item availability false alarm - auto-renewed without notice"
)

print(f"Status: {fine.status}")           # "waived"
print(f"Waived By: {fine.waived_by_id}")  # librarian_user_id
print(f"Waived At: {fine.waived_at}")     # timestamp
print(f"Notes: {fine.notes}")             # includes waive reason
```

## Example 9: Get User's Fine Summary

```python
from app.services.fine_service import get_user_fines_summary

summary = await get_user_fines_summary(user_id=456, db=db)

# Result:
# {
#   "total_outstanding": Decimal("3.50"),  # Unpaid balance
#   "total_paid": Decimal("1.00"),         # Already paid
#   "outstanding_count": 2,                # Number of unpaid fines
#   "paid_count": 1,                       # Number of paid fines
#   "waived_count": 0,                     # Number of waived fines
#   "total_balance": Decimal("3.50")       # Same as outstanding
# }

print(f"User owes: ${summary['total_outstanding']}")
```

## Example 10: Find Fines Needing Collection Action

```python
from app.services.fine_service import get_overdue_fines_requiring_action

# Get fines that are 30+ days old and unpaid
old_fines = await get_overdue_fines_requiring_action(
    db=db,
    days_overdue_threshold=30
)

# Useful for:
# - Generating collection letters
# - Identifying problem accounts
# - Revenue reporting

for fine in old_fines:
    print(f"User {fine.user_id}: ${fine.balance} overdue, "
          f"since {fine.created_at}")
```

## Example 11: Query All User Fines with Filters

```python
from app.services.fine_service import get_user_fines
from app.models.fine import FineStatus, FineType

# Get all unpaid overdue fines for a user
unpaid_fines = await get_user_fines(
    user_id=456,
    db=db,
    status=FineStatus.unpaid,
    fine_type=FineType.overdue
)

# Or get all fines (any status, any type)
all_fines = await get_user_fines(user_id=456, db=db)

for fine in unpaid_fines:
    print(f"Fine #{fine.id}: ${fine.amount} (${fine.amount_paid} paid)")
```

## Example 12: Policy Selection in Action

```python
# System has 3 policies:
# 1. "Universal Daily Rate" - applies to: all items, all roles, rate=$0.25
# 2. "Patron Premium" - applies to: all items, PATRON role, rate=$0.50
# 3. "Media Fine" - applies to: dvd, all roles, rate=$1.00

# When processing PATRON with DVD book:
found = await find_applicable_policy(db, checkout, patron_user, dvd_item)
# Selects "Media Fine" (most specific: item type match wins)
# Result: $1.00/day fine

# When processing PATRON with regular book:
found = await find_applicable_policy(db, checkout, patron_user, book_item)
# Selects "Patron Premium" (role match specific)
# Result: $0.50/day fine

# When processing CHILD with book:
found = await find_applicable_policy(db, checkout, child_user, book_item)
# Selects "Universal Daily Rate" (no more specific match)
# Result: $0.25/day (but actually reading minutes due to role settings)
```

## Example 13: Grace Period in Action

```python
# Create policy with 24-hour grace period
policy = await create_or_update_fine_policy(
    db,
    name="Gracious Fines",
    policy_type=FinePolicyType.daily_rate,
    fine_per_day=Decimal("0.25"),
    grace_period_hours=24,  # 1 day grace
)

# Checkout due: Jan 15, 2024, 5:00 PM
# Current time: Jan 17, 2024, 6:00 PM
# Time overdue: 25 hours

# Without grace: 25 hours / 24 = 1.04 days → rounds up to 2 days
# With 24-hour grace: (25 - 24) / 24 = 0.04 hours → rounds up to 1 day

# So fine is $0.25 instead of $0.50
```

## Example 14: Maximum Cap in Action

```python
# Create policy with $25 maximum cap
policy = await create_or_update_fine_policy(
    db,
    name="Capped Fines",
    policy_type=FinePolicyType.maximum_cap,
    fine_per_day=Decimal("0.25"),
    maximum_cap=Decimal("25.00"),
)

# Checkout overdue by 365 days (1 year)
# Normal calculation: 365 * $0.25 = $91.25
# With cap: min($91.25, $25.00) = $25.00

amount = calculate_fine_amount(policy, 365)
# Result: Decimal("25.00")
```

## Example 15: Partial Day Rounding

```python
# Rounding rules: any part of a day = 1 full day
# Math: ceil(hours / 24) = days_overdue

checkout = Checkout(
    user_id=user.id,
    item_id=item.id,
    due_date=now - timedelta(hours=1),  # 1 hour late
    status=CheckoutStatus.active,
)

days = await calculate_overdue_days(checkout, policy)
# Calculation: 1 hour / 24 = 0.042 days → ceil = 1 day
# Result: 1 day overdue

fine = calculate_fine_amount(policy, days)
# Result: $0.25 (1 day * $0.25/day)
```

## Complete End-to-End Example

```python
# Setup: Create everything needed for fine generation

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem
from app.models.circulation import Checkout, CheckoutStatus
from app.models.permission import RoleSettings
from app.services.fine_policy_service import (
    create_or_update_fine_policy,
    apply_fine_policy,
)
from datetime import datetime, timedelta, timezone
from decimal import Decimal

async def setup_fine_system(db):
    """Complete setup of fine system."""

    # 1. Create patron user
    patron = User(
        email="john@example.com",
        password_hash="hashed",
        first_name="John",
        last_name="Patron",
        role=UserRole.PATRON,
    )
    db.add(patron)

    # 2. Create item
    book = CatalogItem(
        title="Great Gatsby",
        author="F. Scott Fitzgerald",
        isbn="123456",
    )
    db.add(book)

    # 3. Create overdue checkout
    now = datetime.now(timezone.utc)
    checkout = Checkout(
        user_id=patron.id,  # Will work after commit
        item_id=book.id,
        due_date=now - timedelta(days=3),  # 3 days overdue
        status=CheckoutStatus.active,
    )
    db.add(checkout)

    # 4. Create role settings (patron pays fines)
    role_settings = RoleSettings(
        role=UserRole.PATRON,
        fine_exempt=False,
        use_reading_minutes=False,
    )
    db.add(role_settings)

    # 5. Create fine policy
    policy = await create_or_update_fine_policy(
        db,
        name="Standard",
        policy_type=FinePolicyType.daily_rate,
        fine_per_day=Decimal("0.25"),
    )

    await db.commit()
    await db.refresh(patron)
    await db.refresh(checkout)

    # 6. Apply fine policy
    fine, created = await apply_fine_policy(
        checkout, patron, book, db
    )
    await db.commit()

    # 7. Check result
    print(f"Fine Created: {fine is not None}")           # True
    print(f"Fine Amount: ${fine.amount}")                # $0.75 (3 days * $0.25)
    print(f"Checkout Status: {checkout.status}")         # "overdue"
    print(f"User Reading Minutes: {patron.reading_minutes_owed}")  # 0

# Run it
await setup_fine_system(db)
```

## Configuration Examples

### .env File
```env
# Fine configuration
OVERDUE_FINE_PER_DAY=0.25
OVERDUE_NOTICE_INTERVAL_DAYS=7

# Scheduler configuration
SCHEDULER_ENABLED=true
SCHEDULER_TIMEZONE=America/Chicago

# Email notification
FROM_EMAIL=fines@library.org
SENDGRID_API_KEY=your-key-here
```

### Database Initialization
```sql
-- Default fine policies
INSERT INTO fine_policies (
    name, policy_type, fine_per_day,
    applies_to_item_types, applies_to_user_roles,
    is_active
) VALUES (
    'Standard Daily Rate',
    'daily_rate',
    0.25,
    'all',
    'all',
    TRUE
);

-- Role settings for children
INSERT INTO role_settings (
    role, use_reading_minutes,
    minutes_per_day_overdue, max_reading_minutes_owed
) VALUES (
    'CHILD',
    TRUE,
    10,
    60
);
```

## Testing Checklist

```python
# Verify setup works
assert policy.name == "Standard Daily Rate"
assert policy.fine_per_day == Decimal("0.25")

# Verify fine calculation
amount = calculate_fine_amount(policy, 5)
assert amount == Decimal("1.25")

# Verify fine creation
fine, created = await apply_fine_policy(checkout, user, item, db)
assert fine is not None
assert fine.amount == Decimal("0.75")
assert checkout.status == CheckoutStatus.overdue

# Verify payment
paid = await record_fine_payment(fine.id, Decimal("0.50"), db)
assert paid.status == FineStatus.partial
assert paid.balance == Decimal("0.25")

# Verify waiver
waived = await waive_fine(fine.id, db, staff_id, "Test waive")
assert waived.status == FineStatus.waived
```

---

For more detailed information, see:
- `/opt/lsc/backend/OVERDUE_FINE_SYSTEM.md` - Full documentation
- `/opt/lsc/backend/app/tests/test_fine_generation.py` - Working test examples
- `/opt/lsc/backend/app/services/fine_policy_service.py` - Implementation details
