# LSC Fine Policies by User Role

**Reference Documentation for Fine Configuration**

---

## Role-Based Fine Policy Configuration

Each user role can have custom fine policies configured via `RoleSettings`. This document provides recommended configurations for different user roles.

### Configuration Fields

```python
# Located in: app/models/permission.py / RoleSettings

max_fine_amount = Column(Integer, default=2500)  # cents ($25.00 default)
fine_exempt = Column(Boolean, default=False)     # Complete fine exemption
use_reading_minutes = Column(Boolean, default=False)  # Alternative to fines
minutes_per_day_overdue = Column(Integer, default=10)  # For reading minutes
max_reading_minutes_owed = Column(Integer, default=60) # Cap for reading minutes
```

---

## Recommended Role Configurations

### 1. ADULT PATRON (Standard Library User)

**Configuration:**
```python
max_fine_amount = 2500          # $25.00 max
fine_exempt = False             # Subject to fines
use_reading_minutes = False     # Uses monetary fines
```

**Fine Behavior:**
- Standard fine calculation: $0.25/day (when fine-free mode disabled)
- 48-hour grace period
- Auto-suspended at $25.00 fine balance or 14 days overdue
- Can pay fines via: cash, card, check, online
- Staff can waive fines with documented reason

**Typical Fine Scenarios:**
- 1 week overdue: $1.75
- 2 weeks overdue: $3.50
- 1 month overdue: $7.50
- 100+ days overdue: $25.00 (capped)

---

### 2. CHILD/JUVENILE (Under 13)

**Configuration:**
```python
max_fine_amount = 1000          # $10.00 max (lower than adults)
fine_exempt = False             # Subject to fine enforcement
use_reading_minutes = True      # Alternative to monetary fines
minutes_per_day_overdue = 10    # 10 minutes per day overdue
max_reading_minutes_owed = 60   # Cap at 60 minutes
```

**Fine Behavior:**
- **No monetary fines** - Uses reading minutes instead
- When item overdue → child owes reading minutes to clear
- Each day overdue = 10 minutes owed (capped at 60 total)
- Child logs reading time to fulfill obligation
- Encourages reading as accountability mechanism
- More patron-friendly for families

**Example Flow:**
1. Child's book due Friday, returned Tuesday (3 days late)
2. System adds 30 minutes to reading minutes owed (3 days × 10 min)
3. Child logs reading sessions to clear the minutes
4. Once 30+ minutes logged, obligation cleared

**API Access:**
- `GET /reading-minutes/status` - Check status
- `POST /reading-minutes/log` - Log reading time
- `GET /reading-minutes/leaderboard` - See rankings

---

### 3. TEEN (Ages 13-17)

**Configuration (Option A - Graduated Fines):**
```python
max_fine_amount = 1500          # $15.00 max (moderate)
fine_exempt = False
use_reading_minutes = False     # Some libraries use fines for accountability
```

**Configuration (Option B - Reading Minutes Still):**
```python
max_fine_amount = 1000
fine_exempt = False
use_reading_minutes = True
minutes_per_day_overdue = 15    # Slightly higher than children
max_reading_minutes_owed = 90   # Slightly higher cap
```

**Recommendation:**
Use Option B (reading minutes) as bridge between children and adults, encouraging reading habits while building responsibility.

---

### 4. STAFF MEMBER

**Configuration:**
```python
max_fine_amount = 0             # No fines for staff
fine_exempt = True              # Complete exemption
use_reading_minutes = False     # Not applicable
```

**Fine Behavior:**
- **No fines charged** - Professional courtesy for employees
- Checkouts still tracked as overdue
- Item return deadline enforced but without monetary penalty
- Suspension may still apply for extremely overdue items (14+ days)
- Library retains right to discipline staff for lost/damaged items

---

### 5. HOME DELIVERY PATRON (Senior/Mobility Limited)

**Configuration:**
```python
max_fine_amount = 1500          # $15.00 max (reduced)
fine_exempt = False             # Can have fines
use_reading_minutes = False
```

**Special Considerations:**
- May have extended loan periods due to delivery constraints
- Consider staff waiving fines for items not returned due to health issues
- Checkout duration may be longer (via separate settings)

---

### 6. BOOKMOBILE PATRON

**Configuration:**
```python
max_fine_amount = 1500          # $15.00 max
fine_exempt = False
use_reading_minutes = False
```

**Special Considerations:**
- May have extended fine grace periods (bookmobile doesn't visit weekly)
- Consider automatic waiver of small fines due to access limitations
- Staff may need flexibility in suspension enforcement

---

### 7. RESEARCHER/ACADEMIC

**Configuration:**
```python
max_fine_amount = 5000          # $50.00 max (higher for specialized items)
fine_exempt = False
use_reading_minutes = False
```

**Special Considerations:**
- May have longer loan periods for research materials
- Fine rate could be higher for rare/specialized items
- May warrant staff discretion for waiving fines on research holds

---

### 8. ADMINISTRATOR/SUPER_ADMIN

**Configuration:**
```python
max_fine_amount = 0
fine_exempt = True              # Complete exemption
use_reading_minutes = False
```

**Fine Behavior:**
- Full exemption for admin operations
- Can access all fine management endpoints
- Can waive, modify, or override any fine

---

## Fine Suspension Rules (All Roles)

### Automatic Suspension Triggers

**Overdue Suspension:**
- When items overdue > 14 days (`OVERDUE_SUSPENSION_DAYS`)
- Prevents new checkouts, holds, renewals
- Auto-lifts when items returned

**Fine Balance Suspension:**
- When fine balance ≥ $25.00 (`FINE_SUSPENSION_THRESHOLD`)
- Only applies if fines are enabled (fine-free mode disabled)
- Auto-lifts when fines paid below threshold

### Suspension Override Rules

**Fine-Exempt Roles:**
- May still be suspended for extremely overdue items (14+ days)
- Not subject to fine balance suspensions

**Reading Minutes Roles:**
- Not suspended for fine balance (no monetary fines)
- Still subject to overdue suspension (14+ days)

---

## Payment Plan Configuration

### Recommended Payment Plan Terms

**Standard Patron ($25.00 fine):**
- Monthly installments: $5.00/month (5 months)
- Bi-weekly installments: $2.50/payment (10 payments)

**Child/Juvenile ($10.00 fine):**
- Monthly: $2.50/month (4 months)
- Bi-weekly: $1.25/payment (8 payments)

**Staff/Researcher:**
- Not applicable (exempt from fines)

---

## Fine Waiver Guidelines

### Staff Authority to Waive

**Staff/Librarians:**
- Authorized to waive fines up to $5.00
- Document reason in notes (e.g., "Economic hardship", "Lost notice", "System error")
- Patron-friendly waiver program: Donate book → fine waived

**Supervisors/Managers:**
- Can waive fines up to $25.00
- Same documentation requirements

**Administrators:**
- Can waive any amount
- Use sparingly for legitimate reasons

### Waiver Reasons (Recommended Standard Texts)

- "Economic hardship" - Patron experiencing financial difficulty
- "Lost notice" - Patron didn't receive overdue notices
- "System error" - Fine calculated incorrectly
- "Good Samaritan" - Patron volunteered/donated
- "Collection drive" - Donated items to library during fine amnesty
- "Staff decision" - Outreach initiative or special circumstance
- "Bulk amnesty" - Library-wide fine amnesty program

---

## Configuration Examples

### Example 1: Family-Friendly Library

```python
# PATRON
RoleSettings(
    role=UserRole.PATRON,
    fine_exempt=False,
    max_fine_amount=2500,  # $25
)

# CHILD (reading minutes instead)
RoleSettings(
    role=UserRole.CHILD,
    use_reading_minutes=True,
    minutes_per_day_overdue=10,
    max_reading_minutes_owed=60,
    fine_exempt=False,
)

# STAFF
RoleSettings(
    role=UserRole.STAFF,
    fine_exempt=True,
)
```

### Example 2: Academic Library

```python
# PATRON
RoleSettings(
    role=UserRole.PATRON,
    fine_exempt=False,
    max_fine_amount=5000,  # $50 for longer loans
)

# RESEARCHER
RoleSettings(
    role=UserRole.RESEARCHER,
    fine_exempt=False,
    max_fine_amount=7500,  # $75 for rare materials
)

# FACULTY/ADMIN
RoleSettings(
    role=UserRole.STAFF,
    fine_exempt=True,
)
```

### Example 3: Fine-Free Library (Complete)

```python
# All patrons - Reading minutes or exempt
RoleSettings(
    role=UserRole.PATRON,
    fine_exempt=True,  # No monetary fines
)

RoleSettings(
    role=UserRole.CHILD,
    use_reading_minutes=True,
    minutes_per_day_overdue=10,
    max_reading_minutes_owed=60,
)

# System configured with FINE_FREE_MODE=True
# Accountability via suspension only
```

---

## Current LSC Configuration

**Status:** Fine-Free Library Mode

The LSC system is currently configured with:
- `FINE_FREE_MODE = True`
- `OVERDUE_FINE_PER_DAY = $0.00` (no monetary fines)
- Accountability through patron suspension (14 days overdue)
- Reading minutes for children/teens

### To Transition to Monetary Fines:

1. Set `FINE_FREE_MODE = False` in `app/services/fine_service.py`
2. Set `OVERDUE_FINE_PER_DAY = Decimal("0.25")` in `app/services/fine_service.py`
3. Configure role settings as needed using Admin UI
4. Test with sample checkouts before production

---

## API Endpoints for Fine Management

### Staff Fine Operations
- `GET /staff/fines` - List all fines (filtered by patron/status)
- `POST /staff/fines` - Create manual fine (lost/damaged item)
- `POST /staff/fines/{fine_id}/pay` - Record payment
- `POST /staff/fines/{fine_id}/partial-payment` - Partial payment
- `POST /staff/fines/{fine_id}/waive` - Waive fine with reason

### Payment Plans
- `POST /staff/patrons/{patron_id}/payment-plan` - Create plan
- `GET /staff/patrons/{patron_id}/payment-plan` - View plan
- `PUT /staff/patrons/{patron_id}/payment-plan` - Update plan
- `POST /staff/patrons/{patron_id}/payment-plan/payment` - Record installment

### Fine Analytics
- `GET /staff/patrons/{patron_id}/fines/history` - Fine history
- `GET /staff/patrons/{patron_id}/fines/analytics` - Patterns/trends
- `GET /staff/patrons/{patron_id}/payments` - Payment history

### Reading Minutes (Children)
- `GET /reading-minutes/status` - Check status
- `POST /reading-minutes/log` - Log reading time
- `GET /reading-minutes/leaderboard` - Rankings

---

## Conclusion

Fine policies should be configured based on your library's philosophy:

- **Patron-friendly:** Use reading minutes for children, lower maximums
- **Academic:** Higher maximums for longer loans, researcher distinctions
- **Fine-free:** All exempt, rely on suspension for accountability

Use the Admin UI to configure role settings without code changes. All configurations are stored in database and can be updated at runtime.
