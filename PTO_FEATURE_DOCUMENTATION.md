# PTO Promotion & Management System

## Overview

The PTO (Paid Time Off) Promotion System in LSC is a comprehensive feature designed to encourage staff to take time off while maintaining manageable coverage and reducing guilt around taking vacation. Built on a culture of "time off isn't weakness," this system emphasizes rest, planning, and seamless transitions.

### Core Principles

1. **You have X days to use** - Reminders encourage advance planning
2. **Encourage advance planning** - Coverage is manageable messaging
3. **Coverage is manageable** - Clear communication reduces anxiety
4. **No guilt for using time** - Positive reinforcement around rest
5. **Return refreshed not buried** - Gradual inbox return prevents overwhelm
6. **Pre-vacation task triage** - Organize work before leaving
7. **Auto-delegate while away** - Systems handle task reassignment
8. **Gradual inbox return** - 3-phase message staggering
9. **Celebrate vacations** - Team acknowledgment of time off
10. **Time off isn't weakness** - Normalized rest culture

---

## Architecture

### Backend Components

#### Models (`app/models/pto.py`)

- **PTORequest**: Main request object with status tracking
- **PTOApproval**: Audit trail of approval decisions
- **PTOBalance**: Accrual and usage tracking per user
- **PTOReminder**: Balance and encouragement notifications
- **PTOVacationCelebration**: Team messages celebrating time off

#### Service (`app/services/pto_service.py`)

Core business logic:
- Request creation and management
- Approval workflows
- Balance calculations and accruals
- Reminder generation with positive messaging
- Vacation celebration creation
- Delegation handoff information
- Gradual inbox return scheduling

#### API Endpoints (`app/api/v1/pto.py`)

```
POST   /pto/requests                    # Create PTO request
GET    /pto/balance                     # Get user's PTO balance
GET    /pto/reminders                   # Get PTO reminders
GET    /pto/requests                    # List user's requests
GET    /pto/requests/{id}               # Get specific request
PUT    /pto/requests/{id}               # Update request
POST   /pto/requests/{id}/approve       # Approve request (manager)
POST   /pto/requests/{id}/deny          # Deny request (manager)
GET    /pto/upcoming                    # Get upcoming approved PTO
POST   /pto/requests/{id}/celebrate     # Create celebration
GET    /pto/requests/{id}/delegation    # Get delegation info
GET    /pto/requests/{id}/inbox-return  # Get inbox return schedule
```

#### Schemas (`app/schemas/pto.py`)

Pydantic models for request/response validation:
- `PTORequestCreate`, `PTORequestUpdate`, `PTORequestResponse`
- `PTOBalanceResponse`
- `PTOReminderResponse`
- `PTOVacationCelebrationResponse`
- `PTODelegationResponse`
- `PTOInboxReturnResponse`

#### Notifications

Notification types defined in `app/schemas/notification_types.py`:
- `PTO_REQUEST_SUBMITTED`
- `PTO_REQUEST_APPROVED`
- `PTO_REQUEST_DENIED`
- `PTO_BALANCE_WARNING`
- `PTO_BALANCE_EXPIRING`
- `PTO_ENCOURAGEMENT`
- `PTO_VACATION_CELEBRATED`
- `PTO_WELCOME_BACK`

### Frontend Components

#### Pages

- **PTOManagementPage** (`src/pages/PTOManagementPage.tsx`)
  - Overview tab with balance cards and upcoming PTO
  - Request tab for submitting new requests
  - Calendar view of all PTO

#### Components

1. **PTOBalanceCard** - Visual PTO balance display
   - Shows available days prominently
   - Displays breakdown (annual, used, pending)
   - Progress bar for usage
   - Positive messaging based on balance level

2. **PTORequestForm** - Request submission form
   - Date range selection
   - PTO type selection
   - Reason and coverage planning
   - Delegation notes
   - Auto-delegate toggle
   - Gradual return toggle
   - Positive reinforcement messages

3. **PTOCalendarView** - Visual calendar of PTO requests
   - Month-based calendar view
   - Color-coded by PTO type
   - Shows approved/pending/denied status
   - Stats overview

4. **PreVacationTaskTriage** - Task organization before leaving
   - Task categorization (complete/delegate/postpone)
   - Timeline to vacation
   - Pre-vacation checklist
   - Example tasks for each category

5. **GradualInboxReturn** - Inbox management strategy
   - 3-phase return schedule visualization
   - Phase-specific message categories
   - Tips for smooth re-integration
   - Celebration message upon return

### Database Schema

#### pto_requests
- Core PTO request tracking
- Approval workflow state
- Coverage coordination
- Delegation information
- Inbox return settings

#### pto_approvals
- Immutable approval history
- Audit trail for compliance
- Coverage assessments
- Approval notes

#### pto_balance
- Per-user PTO accrual tracking
- Annual allotment and carryover
- Used and pending tracking
- Carryover limits

#### pto_reminders
- Notification history
- Message content and type
- Read/dismissed tracking

#### pto_vacation_celebrations
- Celebration messages
- Team notification status
- Welcome back messages

### Database Migration

Migration: `pto001_add_pto_management.py`
- Creates all PTO tables
- Sets up indexes on user_id and status
- Adds enums for status and type
- Establishes foreign keys to user table

---

## Features

### 1. Balance Management

**Display Available Days**
- Shows remaining PTO balance prominently
- Calculates: `available = accrued - used - pending`
- Color-coded status indicators
- Encouragement messages for low balances

**Messaging by Balance**
- High balance (>7 days): Encouragement to plan vacation
- Medium balance (3-7 days): Plan soon reminder
- Low balance (1-2 days): Urgency to use before expiry
- Zero balance: Offer carryover info

### 2. Request Workflow

**Draft Mode**
- Users can save incomplete requests
- Edit before submission

**Submission**
- Sends to manager for approval
- Notifies stakeholders

**Approval Flow**
- Managers review with coverage assessment
- Can approve with notes or deny with reason
- Creates audit trail

**Status Tracking**
- DRAFT → SUBMITTED → APPROVED/DENIED
- Can cancel submitted requests

### 3. Coverage Planning

**Coverage Notes**
- Requester describes coverage plan
- Manager assigns coverage person
- System notes coverage is manageable

**Delegation Support**
- Pre-vacation task triage interface
- Categorize tasks: complete/delegate/postpone
- Auto-delegate checkbox enables system assignment
- Delegation notes passed to coverage person

### 4. Reminders & Notifications

**Balance Reminders** (Positive Messaging)
- "You have X days to use before year-end"
- Sent 30 days before expiry
- Can be dismissed

**Encouragement Reminders**
- "Time off isn't weakness. You deserve rest."
- Timed reminders to plan vacation
- Highlight mental health benefits

**Approval Notifications**
- Manager receives pending approval alerts
- Staff notified of approval/denial
- Success messages celebrate approved time off

**Team Celebration**
- When PTO approved, team sees celebration message
- Includes emoji and positive framing
- Reinforces culture of rest

### 5. Inbox Management

**Gradual Return Phase 1** (Return day)
- Only critical/urgent emails
- Production issues, security alerts
- Executive priorities

**Gradual Return Phase 2** (+1 day)
- Important project updates
- Team follow-ups
- Key decisions made

**Gradual Return Phase 3** (+2 days)
- Full inbox restored
- Regular flow resumed
- Tips for catching up

**Benefits**
- Prevents overwhelming return
- Allows getting context before seeing low-priority items
- Reduces stress and burnout
- Supports gradual re-engagement

### 6. Pre-Vacation Task Organization

**Critical Tasks**
- Complete before leaving
- Finalizes deliverables
- Closes urgent items

**Tasks to Delegate**
- Assign to coverage person
- System can auto-delegate based on type
- Coverage person gets full context

**Tasks to Postpone**
- Deferred to after return
- Non-urgent strategic work
- Prevents work pile-up

**Pre-Vacation Checklist**
- Out-of-office auto-reply
- Forward urgent contacts
- Secure credentials
- Clear desk
- Disable notifications

---

## Usage Examples

### For Employees

#### Requesting PTO

1. Navigate to Time Off Management
2. Click "Request Time Off"
3. Select vacation type and dates
4. Describe reason and coverage plan
5. Enable auto-delegate and gradual return if desired
6. Submit for manager approval

#### Viewing Balance

1. Open Time Off Management
2. View PTO Balance Card
3. See available days, usage, and pending
4. Receive encouragement messages based on balance

#### Planning Vacation

1. Open Pre-Vacation Task Triage
2. Add tasks to each category
3. Ensure critical items are handled
4. Delegate responsibilities
5. Review pre-vacation checklist
6. Set out-of-office message

#### Returning from Vacation

1. Messages trickle in over 3 days
2. Phase 1: Critical items only
3. Phase 2: Important items added
4. Phase 3: Full inbox resumed
5. Tips guide gradual re-engagement

### For Managers

#### Approving Requests

1. Navigate to PTO Approvals
2. Review coverage assessment
3. Assess business impact
4. Approve or deny with notes
5. System creates celebration (if approved)

#### Monitoring Team PTO

1. View Team PTO Calendar
2. See approved time off
3. Identify coverage needs
4. Plan for busy periods
5. Ensure fair distribution

#### Coverage Management

1. Assign coverage manager to request
2. System provides delegation info
3. Coverage person gets task list
4. Monitor handoff success

---

## Integration Points

### With Shift Scheduling
- PTO dates block staff from shifts
- Fairness policies updated when PTO approved
- Auto-reschedule if needed

### With Notifications
- Uses existing notification system
- PTO notification types documented
- Integrated with notification preferences

### With User Profiles
- Links to user table
- Respects user notification settings
- Tracks user roles (manager/staff)

### With Calendar Systems
- Exports to calendar endpoints
- Visible in public team calendars (when approved)
- iCalendar export support

---

## Configuration

### Accrual Rules
- Default annual allotment: 20 days (configurable per role)
- Carryover limit: 5 days (configurable per organization)
- Monthly vs. annual accrual (configurable)

### Approval Workflow
- Requires manager approval (configurable)
- Optional multi-level approval
- Auto-approval for certain periods

### Reminder Schedule
- Balance warning: 30 days before expiry
- Encouragement reminders: Monthly
- Upcoming reminders: 2 weeks before

### Inbox Return Phases
- Phase 1: Day of return (10% of emails)
- Phase 2: +1 day (40% of emails)
- Phase 3: +2 days (100% resumed)

---

## Error Handling

### Validation
- End date must be after start date
- Sufficient balance required
- Coverage assigned or notes provided
- Dates don't overlap with existing PTO

### Conflict Detection
- Scheduled shifts on PTO dates
- Multiple PTO requests same period
- Manager not available for coverage

### Graceful Degradation
- Notifications can fail without blocking requests
- Celebration creation optional
- Gradual return can be disabled

---

## Security & Privacy

### Access Control
- Users see only their own PTO
- Managers see team member PTO
- HR/Admin see organization-wide PTO

### Audit Trail
- All approvals logged with approver ID
- Timestamps on all state changes
- Change history preserved
- Denial reasons documented

### Data Protection
- PTO data included in backups
- GDPR compliant (supports data export)
- Soft deletes (cancel, not delete)

---

## Testing

### Unit Tests
- Balance calculation accuracy
- Date overlap detection
- Status transition validation
- Reminder message generation

### Integration Tests
- Full request workflow
- Approval state management
- Notification creation
- Calendar conflict detection

### UI Tests
- Form validation
- Calendar rendering
- Balance display accuracy
- Message positivity verification

---

## Future Enhancements

1. **Advanced Accrual**
   - Tenure-based accrual
   - Seasonal adjustments
   - Sabbatical support

2. **Analytics**
   - PTO usage trends
   - Team coverage metrics
   - Burnout prevention alerts

3. **Mobile Support**
   - Mobile app for requests
   - Push notifications
   - Quick balance check

4. **Integration**
   - Calendar sync (Google, Outlook)
   - Slack status updates
   - Email integration for approval

5. **Policy Customization**
   - Organization-specific rules
   - Role-based entitlements
   - Custom approval workflows

---

## Support

### Common Issues

**Q: Why is my balance showing zero?**
A: Check that your annual allotment has been set by HR. New employees need their balance initialized.

**Q: Can I cancel an approved PTO request?**
A: Yes, you can change status to CANCELLED, but this should be done carefully to allow proper coverage reassignment.

**Q: What if my coverage manager leaves?**
A: Manually reassign to a new coverage manager. All handoff info will be visible to the new manager.

### Getting Help

- Contact HR for accrual questions
- Speak with manager for approval issues
- Report bugs through standard channels
- Feedback on messaging culture welcome

---

## Conclusion

The PTO Promotion System is built on a commitment to staff wellbeing. By making it easy to request, manage, and enjoy time off—while keeping coverage manageable—LSC demonstrates that time off isn't weakness; it's essential for sustainable, healthy teams.

"When you take time off, you're investing in being a better version of yourself—and that benefits everyone."
