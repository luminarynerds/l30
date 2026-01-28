# Overdue Fine Generation System Documentation

## Overview

The LSC Library system now includes a comprehensive automatic overdue fine generation system that:

1. Automatically detects overdue checkouts daily
2. Calculates fines based on configurable policies
3. Creates fine records in the database
4. Updates checkout status to "overdue"
5. Handles special cases (children's reading minutes, fine-exempt users)
6. Sends overdue notifications to patrons
7. Provides fine payment and waiver management

## Architecture

### Core Components

#### 1. Data Models

**FinePolicy** (`/opt/lsc/backend/app/models/fine.py`)
- Configurable policies for fine calculation
- Supports multiple policy types: daily_rate, progressive, tiered, maximum_cap
- Per-item-type and per-role configuration
- Grace period support
- Maximum cap enforcement

**Fine** (Extended)
- Balance calculation via property
- Partial payment support
- Waiver tracking

#### 2. Service Layer

**fine_service.py** (`/opt/lsc/backend/app/services/fine_service.py`)
Main functions:
- `check_and_create_overdue_fine()` - Legacy fine creation (still supported)
- `get_user_fines_summary()` - Get user's fine statistics
- `record_fine_payment()` - Process payments
- `waive_fine()` - Forgive fines
- `get_user_fines()` - Query user's fines
- `get_overdue_fines_requiring_action()` - Find fines needing collection

**fine_policy_service.py** (`/opt/lsc/backend/app/services/fine_policy_service.py`)
Main functions:
- `apply_fine_policy()` - Main entry point for fine application
- `calculate_fine_amount()` - Calculate fine based on policy type
- `calculate_overdue_days()` - Calculate days overdue with grace period
- `find_applicable_policy()` - Find best matching policy
- `create_or_update_fine_policy()` - Policy management

#### 3. Scheduler Integration

**scheduler_service.py** (`/opt/lsc/backend/app/services/scheduler_service.py`)
- `calculate_daily_overdue_fines()` - Runs at 2 AM daily
- Processes all overdue checkouts
- Applies policies and creates/updates fines
- Error handling and logging

## Configuration

### Fine Policies

Fine policies are stored in the `fine_policies` database table and support four calculation types:

#### 1. Daily Rate (default)
Fixed amount per day overdue.

```json
{
  "policy_type": "daily_rate",
  "fine_per_day": 0.25
}
```

**Calculation**: `fine_amount = fine_per_day * days_overdue`

Example: 5 days overdue at $0.25/day = $1.25

#### 2. Progressive
Fines increase by a percentage each day (compound growth).

```json
{
  "policy_type": "progressive",
  "fine_per_day": 0.25,
  "progressive_increase_percent": 10
}
```

**Calculation**:
```
Day 1: $0.25
Day 2: $0.25 * (1.10) = $0.275
Day 3: $0.25 * (1.10)^2 = $0.3025
...
Total: Sum of all daily amounts
```

#### 3. Tiered
Different rates apply to different overdue periods.

```json
{
  "policy_type": "tiered",
  "tiered_configuration": "[
    {\"min_days\": 0, \"max_days\": 7, \"rate\": 0.25},
    {\"min_days\": 8, \"max_days\": 14, \"rate\": 0.50},
    {\"min_days\": 15, \"max_days\": 30, \"rate\": 1.00}
  ]"
}
```

**Calculation**: Uses the rate for the tier that contains the overdue days
- 5 days overdue = $0.25/day = $1.25
- 10 days overdue = $0.50/day = $5.00

#### 4. Maximum Cap
Charge a fixed maximum regardless of days overdue.

```json
{
  "policy_type": "maximum_cap",
  "fine_per_day": 0.25,
  "maximum_cap": 10.00
}
```

**Calculation**: `min(fine_per_day * days_overdue, maximum_cap)`

### Policy Scope

Policies can apply to:

**Item Types** (comma-separated or "all")
```python
applies_to_item_types = "book,dvd,ebook"  # Specific types
applies_to_item_types = "all"              # All types
```

**User Roles** (comma-separated or "all")
```python
applies_to_user_roles = "PATRON,ADMIN"    # Specific roles
applies_to_user_roles = "all"              # All roles
```

### Policy Boundaries

All policies respect these boundaries:

- **grace_period_hours**: Hours before fines start accruing (default: 0)
- **minimum_fine_amount**: Minimum fine to charge (default: $0.00)
- **maximum_daily_fine**: Maximum per-day charge (default: $50.00)
- **maximum_cap**: Absolute ceiling on total fine (optional)

## Creating Fine Policies

### Via Code (Service Method)

```python
from app.services.fine_policy_service import create_or_update_fine_policy
from app.models.fine import FinePolicyType
from decimal import Decimal

# Create daily rate policy
policy = await create_or_update_fine_policy(
    db,
    name="Standard Patron Fines",
    policy_type=FinePolicyType.daily_rate,
    fine_per_day=Decimal("0.25"),
    applies_to_item_types="all",
    applies_to_user_roles="PATRON",
    grace_period_hours=0,
    minimum_fine_amount=Decimal("0.00"),
    maximum_cap=Decimal("25.00"),
    description="Standard daily rate policy for all patrons",
)
```

### Via Database Migration

Create migration to add default policies:

```python
async def upgrade(db: AsyncSession):
    """Add default fine policies."""
    from app.services.fine_policy_service import create_or_update_fine_policy
    from app.models.fine import FinePolicyType
    from decimal import Decimal

    # Standard policy
    await create_or_update_fine_policy(
        db,
        name="Standard Daily Rate",
        policy_type=FinePolicyType.daily_rate,
        fine_per_day=Decimal("0.25"),
    )

    # Child policy (uses reading minutes instead, see below)
    # Configured in RoleSettings.use_reading_minutes

    await db.commit()
```

## Special Cases

### Children's Reading Minutes

Instead of fines, children accumulate "reading minutes" that they must complete.

**Configuration** (in `role_settings` table):
```python
role_settings = RoleSettings(
    role=UserRole.CHILD,
    use_reading_minutes=True,
    minutes_per_day_overdue=10,      # 10 minutes per day overdue
    max_reading_minutes_owed=60,      # Cap at 60 minutes
)
```

**How it works**:
1. When a child's item is overdue, no fine is created
2. Reading minutes are added to `user.reading_minutes_owed`
3. Capped at `max_reading_minutes_owed` (prevents runaway debt)
4. Tracks which days have been processed to prevent duplication

### Fine-Exempt Users

Some user roles may be exempt from fines entirely.

**Configuration** (in `role_settings` table):
```python
role_settings = RoleSettings(
    role=UserRole.HOMEBOND,  # Home delivery service
    fine_exempt=True,
)
```

**Behavior**:
- Overdue items still marked as "overdue" status
- No fine record is created
- No reading minutes added

### Item Return Same Day

If an item is returned on the same calendar day as the due date, it's considered on-time.

**Calculation**:
- Due date: Jan 15, 2024
- Returned: Jan 15, 2024 (any time)
- Days overdue: 0

Due to rounding behavior, the system calculates days overdue as:
```python
import math
overdue_hours = (now - due_date).total_seconds() / 3600
overdue_days = math.ceil((overdue_hours - grace_hours) / 24)
```

This means partial days always round UP to the next day.

### Partial Day Handling

Any portion of a day over the due date counts as a full day:
- 0.5 hours late = 1 day overdue
- 12 hours late = 1 day overdue
- 24.1 hours late = 2 days overdue

## Fine Lifecycle

### Fine Creation

1. **Daily Job** (2 AM): `calculate_daily_overdue_fines()` runs
2. **Detection**: Query finds all checkouts with `due_date < now`
3. **Policy Selection**: Finds best matching FinePolicy
4. **Calculation**: Calculates days overdue and fine amount
5. **Creation**: Creates new Fine record OR updates existing one
6. **Notification**: Notifies user (6 AM job)

```
Graph of fine creation timeline:
┌─────────────────────────────────────────┐
│ Fine Creation (2 AM Daily)              │
├─────────────────────────────────────────┤
│ 1. Find overdue checkouts               │
│ 2. Apply fine policies                  │
│ 3. Create/update fine records           │
│ 4. Update checkout status               │
└─────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────┐
│ Overdue Notification (6 AM Daily)       │
├─────────────────────────────────────────┤
│ 1. Find users with overdue items        │
│ 2. Build notification email             │
│ 3. Send to user email                   │
└─────────────────────────────────────────┘
```

### Fine Payment

```python
from app.services.fine_service import record_fine_payment

# Record a payment
fine = await record_fine_payment(
    fine_id=123,
    amount=Decimal("0.50"),
    db=db,
    payment_method="online",
    notes="Payment via website",
)

# Status automatically updated:
# - Full payment → status = "paid"
# - Partial payment → status = "partial"
```

### Fine Waiver

```python
from app.services.fine_service import waive_fine

# Waive a fine (staff action)
fine = await waive_fine(
    fine_id=123,
    db=db,
    waived_by_id=staff_user_id,
    reason="Waived due to library error",
)

# Status → "waived"
# Record who waived it and when
```

## Database Schema

### fine_policies table

```sql
CREATE TABLE fine_policies (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    policy_type ENUM (daily_rate, progressive, tiered, maximum_cap),
    applies_to_item_types VARCHAR(255) DEFAULT 'all',
    applies_to_user_roles VARCHAR(255) DEFAULT 'all',

    -- Daily rate config
    fine_per_day NUMERIC(10, 2) DEFAULT 0.25,

    -- Progressive config
    progressive_increase_percent NUMERIC(5, 2) DEFAULT 0.00,

    -- Tiered config
    tiered_configuration TEXT,

    -- Caps and boundaries
    maximum_cap NUMERIC(10, 2),
    grace_period_hours INTEGER DEFAULT 0,
    minimum_fine_amount NUMERIC(10, 2) DEFAULT 0.00,
    maximum_daily_fine NUMERIC(10, 2) DEFAULT 50.00,

    -- Flags
    is_active BOOLEAN DEFAULT TRUE,
    applies_on_weekends BOOLEAN DEFAULT TRUE,
    applies_on_holidays BOOLEAN DEFAULT FALSE,

    -- Tracking
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    created_by_id INTEGER REFERENCES users(id),
);
```

### fines table (extended)

```sql
ALTER TABLE fines ADD COLUMN checkout_id INTEGER REFERENCES checkouts(id);

-- Existing columns:
-- id, user_id, fine_type, status, amount, amount_paid
-- description, notes, created_at, updated_at
-- paid_at, waived_at, waived_by_id
```

### checkouts table (extended)

```sql
ALTER TABLE checkouts ADD COLUMN last_overdue_days_processed INTEGER DEFAULT 0;
-- Tracks how many days of overdue have been processed for reading minutes
```

## Configuration Via Environment Variables

In `.env` file:

```env
# Overdue fine per day (default from FinePolicy table, but can be overridden)
OVERDUE_FINE_PER_DAY=0.25

# Overdue notice interval (days between notifications)
OVERDUE_NOTICE_INTERVAL_DAYS=7

# Enable/disable scheduler
SCHEDULER_ENABLED=true
SCHEDULER_TIMEZONE=UTC
```

## API Endpoints

### Staff Only: View Fine Policies

```
GET /api/v1/admin/fine-policies
GET /api/v1/admin/fine-policies/{id}
POST /api/v1/admin/fine-policies
PUT /api/v1/admin/fine-policies/{id}
DELETE /api/v1/admin/fine-policies/{id}
```

### Patrons: View Fines

```
GET /api/v1/account/fines
  Response:
  {
    "fines": [
      {
        "id": 123,
        "checkout_id": 456,
        "amount": "1.25",
        "amount_paid": "0.50",
        "balance": "0.75",
        "status": "partial",
        "created_at": "2024-01-15T10:00:00Z"
      }
    ],
    "summary": {
      "total_outstanding": "5.50",
      "total_paid": "2.00",
      "outstanding_count": 3,
      "paid_count": 1
    }
  }
```

### Staff Only: Process Fine

```
POST /api/v1/admin/fines/{id}/payment
  Body: {"amount": "0.50", "payment_method": "online"}

POST /api/v1/admin/fines/{id}/waive
  Body: {"reason": "Library error"}
```

## Monitoring and Alerts

### Key Metrics to Track

1. **Fine Creation Rate**
   - Fines created per day
   - Average fine amount by policy
   - Distribution by user role

2. **Fine Collection**
   - Fines paid vs outstanding
   - Average days to payment
   - Waiver rate

3. **Overdue Items**
   - Count by age (0-7 days, 8-14 days, 15+ days)
   - Items approaching high fine amounts
   - Users with multiple overdue items

### Logs

All fine operations are logged with context:

```
{
  "timestamp": "2024-01-15T02:00:05Z",
  "event": "fine_created",
  "checkout_id": 456,
  "user_id": 789,
  "amount": "0.25",
  "policy_name": "Standard Daily Rate",
  "days_overdue": 1,
  "checkout_status": "overdue"
}
```

## Edge Cases Handled

### 1. Item Returned Same Day as Due Date
- Correctly rounds up partial hours to full days
- Item returned 1 hour after due date = 1 day overdue

### 2. Multiple Policy Matches
- Selects most specific policy first
- Priority: both item type AND role match > either match > all match

### 3. Concurrent Checkout Processing
- Uses atomic database operations
- Fine amounts only increase, never decrease
- Partial payments tracked correctly

### 4. User Role Changes
- Reading minutes policies calculated at time of overdue detection
- Changing role doesn't retroactively alter existing fines

### 5. Policy Changes
- New policy applies to future fines only
- Existing fines maintain original policy reference (via description)

### 6. Deleted User
- Fine record preserved (user_id set to NULL, fine data intact)
- Maintains audit trail

## Testing

Comprehensive test suite in `/opt/lsc/backend/app/tests/test_fine_generation.py`

Run tests:
```bash
pytest app/tests/test_fine_generation.py -v
```

Test coverage:
- Fine policy creation and updates
- All 4 policy calculation types
- Grace period application
- Minimum and maximum boundaries
- Reading minutes tracking
- Fine-exempt users
- Fine payment (full and partial)
- Fine waiver
- Policy selection algorithm
- Edge cases (partial days, concurrent processing)

## Performance Considerations

### Query Optimization

The daily fine calculation job uses:
- Composite indexes on `(due_date, status)` for fast overdue detection
- Eager loading of relationships to avoid N+1 queries
- Batch processing of large result sets

### Scaling

For libraries with millions of checkouts:
- Consider partitioning by date ranges
- Process overdue checkouts in smaller batches
- Use connection pooling in async driver
- Archive old fines to separate table after 1+ year

## Future Enhancements

1. **Forgiveness Policies**
   - First-time offender discounts
   - Loyalty-based reductions

2. **Payment Plans**
   - Installment agreements for large fines
   - Automatic payment scheduling

3. **Holiday Support**
   - Skip fine accrual on library closures
   - Apply `applies_on_holidays` flag

4. **Analytics Dashboard**
   - Fine revenue by policy type
   - Overdue trends by item type
   - User delinquency reports

5. **Integration**
   - Payment gateway integration
   - Collections agency reporting
   - ILS sync for other fine systems

## Troubleshooting

### Fines Not Creating

1. Check scheduler is enabled: `SELECT * FROM settings WHERE key = 'SCHEDULER_ENABLED'`
2. Verify FinePolicy exists: `SELECT * FROM fine_policies WHERE is_active = true`
3. Check cron job ran: `SELECT * FROM scheduler_logs WHERE job = 'calculate_daily_overdue_fines'`
4. Verify checkout due dates are in the past

### Fine Amounts Wrong

1. Check applicable FinePolicy: `SELECT * FROM fine_policies ORDER BY is_active DESC`
2. Verify days overdue calculation: `SELECT NOW() - due_date FROM checkouts WHERE id = ?`
3. Check for grace periods: `SELECT grace_period_hours FROM fine_policies`
4. Verify user role settings don't exempt or use reading minutes

### Reading Minutes Not Updating

1. Verify user role is CHILD: `SELECT role FROM users WHERE id = ?`
2. Check RoleSettings: `SELECT * FROM role_settings WHERE role = 'CHILD'`
3. Verify use_reading_minutes = true
4. Check last_overdue_days_processed isn't stuck: `SELECT last_overdue_days_processed FROM checkouts`

## Support

For issues or questions:
1. Check this documentation
2. Review test cases for examples
3. Check scheduler logs for errors
4. Contact library technical staff
