# PTO Request System - Complete Guide

## Overview

The PTO (Paid Time Off) Request System allows staff to request time off in **under a minute** with automatic conflict detection, coverage planning, and balance visibility.

### Key Features

✅ **Quick Request (< 1 minute)**
- Pre-filled forms with smart defaults
- Real-time balance display
- One-click submission

✅ **Calendar View**
- See who else is off
- Team coverage at a glance
- Conflict warnings before submission

✅ **Multiple PTO Types**
- Vacation
- Sick Leave
- Personal Time
- Bereavement
- Medical
- Jury Duty

✅ **Flexible Options**
- Full day requests
- Partial days (morning off, leave early)
- Recurring requests (weekly, monthly)
- Documentation upload for medical/bereavement

✅ **Smart Planning**
- Automatic conflict detection
- Balance verification before submission
- Coverage coordination
- Task delegation support
- Gradual inbox return

---

## For Staff: Requesting Time Off

### Quick Start (< 1 minute)

1. Click **"Request Time Off"** button
2. Select start and end dates
3. Choose PTO type (vacation, sick, etc.)
4. Click **"Submit Request"**
5. ✓ Done! You'll get confirmation

### Step-by-Step Guide

#### Step 1: Check Your Balance
Before requesting, your PTO balance is displayed:
- Shows available days for each type
- Color-coded: Green (plenty available), Yellow (limited), Red (none available)
- Year-end carryover info

#### Step 2: Select Dates
- **Start Date**: First day off
- **End Date**: Last day off
- Calendar shows team coverage to help planning

#### Step 3: Choose PTO Type
| Type | When to Use | Requires Docs |
|------|-------------|---------------|
| Vacation | Time off to rest and recharge | No |
| Sick | Illness or medical appointment | Optional |
| Personal | Personal errands or time off | No |
| Bereavement | Death of family member | Yes |
| Medical | Medical procedures or recovery | Optional |
| Jury Duty | Court/jury service | Yes |

#### Step 4: Partial Days (optional)
If requesting a single day, choose:
- **Full Day Off** - Entire day unavailable
- **Morning Off** - Back in afternoon
- **Leave Early** - Morning only

#### Step 5: Add Coverage Plan (optional)
Help your team by noting:
- Who will cover your work
- Any urgent delegation
- Coverage notes

#### Step 6: Enable Optional Features
- **Auto-Delegate**: Let system suggest task assignments
- **Gradual Inbox Return**: Emails return over 3 days instead of overwhelming you

#### Step 7: Recurring Requests (optional)
Set recurring time off:
- Every Monday
- Every Wednesday
- Every two weeks
- Monthly
- (Example: recurring Wednesday for class)

#### Step 8: Attach Documentation (if needed)
For bereavement, medical, or jury duty:
- Attach PDF, images, or documents
- File size limit: 10 MB
- Types: PDF, JPG, PNG, DOC, DOCX

#### Step 9: Review & Submit
- Review all details
- Check for conflicts
- Click **"Submit Request"**

### Tracking Your Requests

**Status Legend:**
- 🟡 **Draft** - Saved but not submitted
- 🔵 **Submitted** - Waiting for approval
- 🟢 **Approved** - Your time off is confirmed
- 🔴 **Denied** - Request was not approved

### What to Expect

1. **Immediate confirmation** when you submit
2. **Manager review** within 24-48 hours (usually same-day)
3. **Email notification** when approved or denied
4. **Calendar updated** - Team sees you're out
5. **Return day reminder** - Welcome back email

---

## For Managers: Approving PTO

### Approval Queue

Access pending requests from:
- Dashboard → PTO Approvals
- `/staff/pto/approval-queue`

### Information Provided

Each request shows:
- Staff member name and department
- Dates requested
- PTO type and reason
- Coverage plan
- Conflict warnings
- Task delegation notes

### Approving a Request

1. Review request details
2. Check team coverage
3. Verify no conflicts
4. Add approval notes (optional)
5. Click **"Approve"**

### Denying a Request

1. Review request
2. Note reason for denial
3. Add constructive feedback
4. Click **"Deny"**

**Important:** Always provide feedback when denying.

### Team Coverage View

See your entire team's PTO:
- Month view of all approvals
- Coverage status per person
- Utilization metrics
- Conflicts and gaps

---

## API Reference

### Base URL
```
/api/v1/pto
```

### Staff Endpoints

#### Create PTO Request
```bash
POST /requests
Content-Type: application/json

{
  "start_date": "2025-03-10",
  "end_date": "2025-03-14",
  "pto_type": "vacation",
  "partial_day_type": "full_day",
  "reason": "Family vacation",
  "coverage_notes": "Sarah covering emails",
  "is_recurring": false,
  "auto_delegate": true,
  "gradual_return_enabled": true
}
```

#### Get PTO Balance
```bash
GET /balance

Response:
[
  {
    "pto_type": "vacation",
    "accrued_days": 20.0,
    "used_days": 5.0,
    "available_days": 15.0,
    "pending_days": 3.0,
    "carryover_days": 2.0
  },
  ...
]
```

#### Check for Conflicts
```bash
GET /conflicts?start_date=2025-03-10&end_date=2025-03-14&partial_day_type=full_day

Response:
{
  "has_conflicts": false,
  "conflicts": [],
  "message": "No conflicts detected"
}
```

#### Get Calendar View
```bash
GET /calendar?start_date=2025-03-01&end_date=2025-03-31

Response:
{
  "calendar": {
    "2025-03-10": [
      {
        "id": 123,
        "user_name": "Jane Smith",
        "pto_type": "vacation",
        "coverage_assigned": true
      }
    ]
  }
}
```

#### Get Team Coverage
```bash
GET /team-coverage?start_date=2025-03-10&end_date=2025-03-17

Response:
{
  "team_members_off": [
    {
      "user_name": "John Doe",
      "start_date": "2025-03-10",
      "end_date": "2025-03-14",
      "pto_type": "vacation",
      "coverage_assigned": true
    }
  ],
  "total_out": 1
}
```

#### List User's Requests
```bash
GET /requests?status=approved

Response:
[
  {
    "id": 1,
    "start_date": "2025-03-10",
    "end_date": "2025-03-14",
    "pto_type": "vacation",
    "status": "approved",
    "partial_day_type": "full_day"
  }
]
```

#### Cancel Request
```bash
DELETE /requests/{id}

Response:
{
  "success": true,
  "message": "PTO request cancelled"
}
```

### Manager Endpoints

#### Get Approval Queue
```bash
GET /approval-queue

Response:
[
  {
    "id": 1,
    "user_name": "Jane Smith",
    "start_date": "2025-03-10",
    "end_date": "2025-03-14",
    "status": "submitted",
    "coverage_notes": "...",
    "conflicts": []
  }
]
```

#### Approve Request
```bash
POST /requests/{id}/approve
Content-Type: application/json

{
  "coverage_assessment": "Coverage plan looks good",
  "notes": "Approved"
}
```

#### Deny Request
```bash
POST /requests/{id}/deny
Content-Type: application/json

{
  "notes": "Schedule conflict with team event"
}
```

---

## Database Schema

### pto_requests
Main PTO request table with status tracking and coverage info.

**Key Columns:**
- `user_id` - Staff member requesting time off
- `start_date`, `end_date` - Time off period
- `pto_type` - Type of PTO (vacation, sick, etc.)
- `partial_day_type` - full_day, morning_off, leave_early
- `status` - draft, submitted, approved, denied, cancelled
- `documentation_url` - Attachment for medical/bereavement
- `has_conflicts` - Boolean flag for quick lookup
- `is_recurring` - Whether this is a recurring request
- `coverage_manager_assigned` - Person covering while away

### pto_recurrences
Tracks recurring time off patterns.

**Key Columns:**
- `pto_request_id` - Links to main request
- `recurrence_rule` - iCalendar RRULE format (e.g., FREQ=WEEKLY;BYDAY=WE)
- `next_occurrence_date` - Indexed for quick lookups
- `is_active` - Whether recurrence is active

### pto_coverage
Coverage assignments for a request.

**Key Columns:**
- `pto_request_id` - The request being covered
- `coverage_user_id` - Person providing coverage
- `coverage_status` - assigned, accepted, declined
- `assigned_at` - When assignment was made
- `responded_at` - When coverage person responded

### pto_conflicts
Detected conflicts between requests.

**Key Columns:**
- `pto_request_id` - Request with conflict
- `conflict_type` - overlapping_request, coverage_unavailable, etc.
- `conflicting_request_ids` - CSV of related request IDs
- `is_resolved` - Whether conflict was resolved

### pto_status_history
Audit trail of all status changes.

**Key Columns:**
- `pto_request_id` - Request being tracked
- `old_status`, `new_status` - Status transition
- `changed_by_id` - Who made the change (if manager approval)
- `changed_at` - When change occurred

---

## Business Rules

### Balance Calculations

**Annual Accrual by Employee Type:**
- Full-time: 20 days/year
- Part-time: 10 days/year
- Temporary: 0 days/year
- Contractors: Defined per contract

**Monthly Accrual:**
- Annual allotment ÷ 12 = monthly accrual
- Applied automatically on 1st of each month

**Carryover:**
- Max 5 days can be carried to next year
- Unused days beyond carryover limit are forfeited (Dec 31)
- Carryover days used first (FIFO)

### Request Validation

1. **Date Validation:**
   - Start date cannot be in the past
   - End date must be >= start date
   - Reasonable future limit (typically 1-2 years)

2. **Balance Check:**
   - Sufficient balance for requested days
   - Pending requests count against balance
   - System prevents over-requesting

3. **Conflict Detection:**
   - No overlapping requests for same user
   - Partial day logic respected:
     - morning_off + leave_early = no conflict on same day
     - Any full_day overlaps with any request = conflict

4. **Coverage Validation:**
   - Coverage person must exist
   - Coverage person available during dates
   - Manager can override if needed

### Approval Workflow

1. Staff submits request (status = submitted)
2. Manager receives notification
3. Manager reviews with coverage context
4. Manager approves or denies
5. Automatic email notification to staff
6. Team calendar updated on approval

### Balance Updates

- **Submitted:** Pending days reserved
- **Approved:** Pending moves to used days
- **Denied:** Pending days released
- **Cancelled:** Used/pending days released

---

## Examples

### Example 1: Quick Vacation Request

```python
# Request 1 week vacation
response = requests.post('/api/v1/pto/requests', json={
    "start_date": "2025-04-07",
    "end_date": "2025-04-11",
    "pto_type": "vacation",
    "partial_day_type": "full_day",
    "reason": "Spring break trip",
    "auto_delegate": True,
    "gradual_return_enabled": True
})
# ✓ 60 seconds later: request submitted!
```

### Example 2: Recurring Weekly Class

```python
# Every Wednesday for professional development class
response = requests.post('/api/v1/pto/requests', json={
    "start_date": "2025-03-12",  # First Wednesday
    "end_date": "2025-03-12",    # Single day
    "pto_type": "personal",
    "partial_day_type": "leave_early",
    "reason": "Professional development class",
    "is_recurring": True,
    "recurrence_rule": "FREQ=WEEKLY;BYDAY=WE"
})
# ✓ Recurring request created - every future Wednesday!
```

### Example 3: Medical with Documentation

```python
# Sick leave with doctor's note
with open('doctors_note.pdf', 'rb') as doc:
    files = {'documentation': doc}
    response = requests.post('/api/v1/pto/requests', json={
        "start_date": "2025-03-05",
        "end_date": "2025-03-05",
        "pto_type": "medical",
        "partial_day_type": "full_day",
        "reason": "Doctor recommended rest",
        "documentation_url": "doctors_note.pdf"
    })
# ✓ Request with medical documentation attached
```

### Example 4: Check Before Requesting

```python
# Check balance first
balance = requests.get('/api/v1/pto/balance').json()
print(f"Vacation days available: {balance[0]['available_days']}")

# Check for conflicts
conflicts = requests.get('/api/v1/pto/conflicts', params={
    'start_date': '2025-03-10',
    'end_date': '2025-03-14'
}).json()

if not conflicts['has_conflicts']:
    # Safe to request!
    requests.post('/api/v1/pto/requests', json={...})
```

### Example 5: Manager Approving with Coverage

```python
# Approve request and assign coverage
response = requests.post(
    '/api/v1/pto/requests/1/approve',
    json={
        "coverage_assessment": "Sarah Miller can cover all client calls",
        "notes": "Approved - team is covered"
    }
)
# ✓ Request approved, staff notified via email
```

---

## Notifications

### Automatic Emails

**Staff receive emails for:**
- Request submitted confirmation
- Request approved
- Request denied (with reason)
- Upcoming PTO reminder (7 days before)
- Welcome back (on return date)

**Managers receive emails for:**
- New PTO request submitted
- Request needs review (daily digest if multiple)

**Team receives emails for:**
- Colleague's vacation approved (context only)

---

## Troubleshooting

### "Not enough balance"
- Check your available days (not used + not pending)
- Pending requests count against your balance
- Carryover days are also counted

### "Conflict detected"
- Your request overlaps with existing request
- Or: Coverage person already has conflicting request
- Try different dates or adjust times

### "Cannot cancel approved request"
- Only draft/submitted requests can be cancelled
- Ask your manager to deny if needed

### Documentation upload fails
- Check file size (max 10 MB)
- Supported formats: PDF, JPG, PNG, DOC, DOCX
- Try different file format

---

## Best Practices

✅ **DO:**
- Check PTO balance before requesting
- Request time off in advance (2+ weeks)
- Plan coverage with your team
- Include notes about coverage plan
- Enable gradual inbox return
- Use recurring requests for regular time off

❌ **DON'T:**
- Request more than available balance
- Request last-minute without coordination
- Leave coverage notes empty
- Request over major events/deadlines
- Use recurring for one-off requests

---

## Support

For issues or questions:
- **Technical:** Check API documentation above
- **Policy questions:** Contact HR
- **Bugs/features:** Report to IT Support

---

## Version History

- **v1.0** (Feb 2025) - Initial release
  - Basic request/approval workflow
  - Balance tracking
  - Calendar view
  - Partial day support
  - Recurring requests
  - Documentation upload
  - Conflict detection
  - Status history audit trail
