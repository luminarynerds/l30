# Focus Time Features Implementation Guide

## Overview

This document provides a comprehensive guide to the Focus Time features added to LSC (Little Schitt Creek Library System). These features enable staff to protect dedicated time for deep work while maintaining operational continuity through intelligent query routing and management oversight.

## Features Implemented

### 1. **Deep Work Status & Protected Time**
- Staff can schedule "focus time" blocks for protected, uninterrupted work
- Work types: Cataloging, Programming, Writing, Analysis, Research, Strategic Planning, Collection Development, Training, System Maintenance, Content Creation, Other
- Recurring support via RRULE format for regular focus schedules
- Automatic status indicator showing staff are in focus mode

### 2. **Manager-Approved Focus Blocks**
- Optional or required manager approval based on organizational settings
- Managers can approve/reject requests with conditional notes
- Approval workflow with expiration dates
- Decision tracking and audit logging

### 3. **Non-Urgent Query Routing**
- Queries routed to available staff during focus time
- Backup contact designation for emergencies
- Automatic notification to backup staff
- Query logging for workload analysis

### 4. **Emergency Override Capability**
- Critical overrides with 8 severity categories:
  - Urgent patron issues
  - System emergencies
  - Staffing emergencies
  - Emergency operations
  - Critical incidents
  - Management override
  - Urgent meetings
  - Other
- Urgency levels (1-5 scale) for prioritization
- Escalation flags for critical incidents
- Resolution tracking and notes

### 5. **Visual Status Indicators**
- **Door Sign**: Large, visible "IN FOCUS TIME" display with end time
- **Status Light**: LED-style indicator (red=busy, green=available)
- **Compact Badge**: Show availability in staff directories
- **Expanded Card**: Detailed focus status with timing

### 6. **Batch Notifications During Focus Time**
- Queue notifications instead of interrupting
- Deliver summary at end of focus block
- Reduces cognitive load and context switching
- Customizable batch intervals

### 7. **Focus Time Analytics & Tracking**
- Completion rate metrics (% of blocks completed)
- Interruption tracking and analysis
- Productivity ratings (1-5 scale)
- Work quality assessment
- Optimal time analysis for scheduling
- Work type breakdown
- Recommendations based on patterns

### 8. **Cultural Respect & Support**
- Manager approval ensures organizational buy-in
- Clear communication about focus time importance
- Transparent override logging for fairness
- Analytics support continuous improvement
- Team insights for resource planning

## Architecture

### Backend Components

#### Models (`/backend/app/models/focus_time.py`)
- **FocusTimeBlock**: Core scheduling entity
- **FocusTimeApproval**: Manager approval workflow
- **FocusTimeOverride**: Emergency interruption logging
- **FocusTimeTracking**: Metrics and analytics
- **FocusTimeSettings**: Organization-wide configuration

#### API Endpoints (`/backend/app/api/v1/focus_time.py`)
```
POST   /api/v1/staff/focus-time/blocks
GET    /api/v1/staff/focus-time/blocks
GET    /api/v1/staff/focus-time/blocks/{block_id}
PATCH  /api/v1/staff/focus-time/blocks/{block_id}/cancel

GET    /api/v1/staff/focus-time/approvals/pending
POST   /api/v1/staff/focus-time/approvals/{id}/approve
POST   /api/v1/staff/focus-time/approvals/{id}/reject

POST   /api/v1/staff/focus-time/overrides
PATCH  /api/v1/staff/focus-time/overrides/{id}/resolve

GET    /api/v1/staff/focus-time/analytics
GET    /api/v1/staff/focus-time/settings
GET    /api/v1/focus-time/status/{user_id}
```

#### Services (`/backend/app/services/focus_time_notifications.py`)
- `FocusTimeNotificationService`: Handles all focus time notifications
- Event notifications:
  - Approval decisions
  - Upcoming reminders
  - Override alerts
  - Summary batching

### Frontend Components

#### API Client (`/frontend/src/api/focus-time-api.ts`)
Complete TypeScript client with:
- Block creation and management
- Approval workflows
- Override handling
- Analytics queries
- Real-time status checks

#### Components
1. **FocusTimeScheduler** (`FocusTimeScheduler.tsx`)
   - Schedule new focus time blocks
   - View upcoming blocks
   - Manage settings compliance
   - Form validation

2. **FocusTimeApprovalDashboard** (`FocusTimeApprovalDashboard.tsx`)
   - Manager approval queue
   - Decision modal with reasoning
   - Block details view
   - Approval tracking

3. **FocusTimeStatusIndicator** (`FocusTimeStatusIndicator.tsx`)
   - Compact: Staff directory badge
   - Expanded: Detailed status card
   - Door Sign: Large office door display
   - Status Light: LED-style indicator
   - Real-time status polling

4. **FocusTimeEmergencyOverride** (`FocusTimeEmergencyOverride.tsx`)
   - Emergency override initiation
   - Multi-step confirmation
   - Critical incident warnings
   - Resolution tracking
   - Escalation options

5. **FocusTimeAnalyticsDashboard** (`FocusTimeAnalyticsDashboard.tsx`)
   - Completion rates with charts
   - Interruption analysis
   - Work type breakdown
   - AI-powered insights
   - Recommendations

6. **FocusTimeWidget** (`FocusTimeWidget.tsx`)
   - Dashboard summary widget
   - Today's schedule
   - Pending approvals alert
   - Quick action buttons

## Usage Guide

### For Staff Members

#### Scheduling Focus Time
1. Click "Schedule Focus Time" on the dashboard
2. Select work type and time range
3. Add description of work
4. Designate backup contact (optional)
5. Submit for approval (if required)

#### Managing Focus Blocks
- View all scheduled blocks
- Cancel blocks if plans change
- Receive approval notifications
- See analytics on completion

#### During Focus Time
- Status shows automatically
- Query routing handles routine requests
- Backup contact notified for emergencies
- Batch notifications at end

### For Managers

#### Approving Focus Time
1. Check "Approval Queue" section
2. Review each request with details
3. Approve (with optional notes) or reject with reason
4. Track approval decisions

#### Overriding for Emergencies
1. Click "Emergency Override"
2. Select reason and urgency level
3. Confirm with details
4. System notifies staff and logs event
5. Resolve with notes when complete

#### Analytics Review
- Team focus time patterns
- Interruption frequency
- Peak focus hours
- Workload distribution
- Individual productivity trends

### For Administrators

#### Configuration
```python
FocusTimeSettings:
- requires_manager_approval: bool
- min_advance_notice_hours: int
- max_duration_hours: int
- min_duration_minutes: int
- max_blocks_per_week: int
- allow_recurring_blocks: bool
- allow_emergency_override: bool
- require_backup_contact: bool
- notification_enabled: bool
```

#### Monitoring
- Override frequency analysis
- Approval patterns
- Staff productivity trends
- System utilization metrics

## Integration Points

### Notification System
Focus time events integrate with the unified notification system:
- Email notifications for approvals/rejections
- Batch notifications during focus time
- Emergency alerts for overrides
- Summary emails after focus time ends

### Calendar Integration (Future)
- Export focus blocks to calendar systems
- Calendar hold blocking during focus time
- Integration with meeting scheduling tools

### Workload Management
- Focus time data feeds into workload analysis
- Productivity metrics inform resource allocation
- Interruption patterns guide process improvements

### Audit & Compliance
- All overrides logged with audit trail
- Manager decisions tracked for review
- Staff metrics available for performance review
- Organizational patterns tracked for HR

## Notification Events

### Event: Focus Time Approval Request
**Recipient**: Manager
**When**: Staff submits request requiring approval
**Content**: Block details, staff name, duration, work type

### Event: Focus Time Approved
**Recipient**: Staff
**When**: Manager approves request
**Content**: Approval confirmation, optional manager notes

### Event: Focus Time Rejected
**Recipient**: Staff
**When**: Manager rejects request
**Content**: Rejection reason, guidance for resubmission

### Event: Focus Time Reminder
**Recipient**: Staff
**When**: 15 minutes before focus time starts
**Content**: Upcoming block details, final opportunity to cancel

### Event: Focus Time Override Alert
**Recipient**: Staff + Manager
**When**: Emergency override created
**Content**: Override reason, urgency, initiator, escalation status

### Event: Query Routed to Backup
**Recipient**: Backup Contact
**When**: Query received during focus time
**Content**: Original requester info, query context

### Event: Focus Time Batch Summary
**Recipient**: Staff
**When**: Focus time ends
**Content**: Summary of events during focus time (if enabled)

## Configuration Guide

### Organization-Level Settings

```typescript
{
  requires_manager_approval: true,      // Enforce approval workflow
  min_advance_notice_hours: 24,          // 24h notice required
  max_duration_hours: 4,                 // Max 4-hour blocks
  min_duration_minutes: 30,              // Min 30-minute blocks
  max_blocks_per_week: 3,                // Max 3 blocks/week
  allow_recurring_blocks: true,          // Support FREQ=WEEKLY etc
  allow_emergency_override: true,        // Allow overrides
  require_backup_contact: false,         // Backup contact optional
  notification_enabled: true             // Send notifications
}
```

### Per-Staff Settings

- Preferred focus times (morning/afternoon)
- Regular focus schedule pattern
- Notification preferences
- Backup contact designation

## Best Practices

### For Staff
1. **Schedule regularly**: Consistent focus time builds habits
2. **Plan ahead**: Provide 24+ hours notice for manager approval
3. **Set realistic durations**: Start with 1-2 hour blocks
4. **Use descriptive work types**: Helps managers understand priority
5. **Designate backup contact**: Ensures continuity
6. **Review analytics**: Learn your peak focus hours

### For Managers
1. **Approve promptly**: Don't delay focus time requests
2. **Add supportive notes**: Help staff improve scheduling
3. **Log overrides carefully**: Document emergency reasons
4. **Review patterns**: Monitor team interruption rates
5. **Respect focus time**: Model the behavior you expect
6. **Use analytics**: Inform workload discussions

### For Organization
1. **Set clear policies**: Define focus time expectations
2. **Lead by example**: Managers use focus time too
3. **Monitor metrics**: Track completion rates and interruptions
4. **Adjust settings**: Based on team feedback and patterns
5. **Communicate value**: Share benefits with team
6. **Celebrate wins**: Highlight productivity improvements

## Data Privacy & Security

### Access Control
- Staff see only their own focus blocks
- Managers see blocks for their team
- Admins see organization-wide data
- Override logs are audit-protected

### Data Retention
- Focus blocks: Keep indefinitely
- Overrides: Keep for 2 years (audit trail)
- Approvals: Keep indefinitely
- Analytics: Aggregate for 5 years

### Encryption
- Backup contact IDs are stored securely
- Descriptions encrypted at rest
- Override reasons logged securely

## Troubleshooting

### Issue: Focus time not appearing on status indicator
**Solution**: Check that block status is "APPROVED" and current time is within block time range

### Issue: Manager not receiving approval requests
**Solution**:
1. Verify manager has staff members assigned
2. Check notification preferences
3. Verify organization_id matches

### Issue: Emergency override not working
**Solution**:
1. Verify allow_emergency_override is enabled in settings
2. Check that focus block exists and is in APPROVED status
3. Ensure current user has staff role

### Issue: Analytics showing no data
**Solution**:
1. Check date range includes actual focus blocks
2. Verify blocks have COMPLETED status (not just APPROVED)
3. Check that tracking data was created

## Future Enhancements

1. **Calendar Integration**
   - Two-way sync with calendar systems
   - Automatic block conflicts detection
   - Meeting decline for focus time

2. **AI-Powered Scheduling**
   - Recommend optimal focus times
   - Predict interruptions based on patterns
   - Smart recurring schedules

3. **Team Coordination**
   - Team focus time (all team members protected together)
   - Shared focus goals with progress tracking
   - Team analytics dashboard

4. **Real-Time Collaboration**
   - WebSocket-based status updates
   - Live interruption countdowns
   - Instant override notifications

5. **Integration Ecosystem**
   - Slack/Teams status integration
   - Mobile app notifications
   - Voice/SMS alerts for overrides

6. **Advanced Analytics**
   - Productivity correlation analysis
   - Machine learning predictions
   - ROI analysis for focus time program

## Support & Questions

For questions about focus time implementation:
1. Check this guide first
2. Review API documentation in focus_time.py
3. Check database schema in models/focus_time.py
4. Review component props/interfaces
5. Check backend test files for usage examples

## Related Files

- `/backend/app/models/focus_time.py` - Database models
- `/backend/app/api/v1/focus_time.py` - API endpoints
- `/backend/app/services/focus_time_notifications.py` - Notification service
- `/frontend/src/api/focus-time-api.ts` - TypeScript client
- `/frontend/src/components/staff/FocusTimeScheduler.tsx` - Scheduling UI
- `/frontend/src/components/staff/FocusTimeApprovalDashboard.tsx` - Approval workflow
- `/frontend/src/components/staff/FocusTimeStatusIndicator.tsx` - Status displays
- `/frontend/src/components/staff/FocusTimeEmergencyOverride.tsx` - Emergency override
- `/frontend/src/components/staff/FocusTimeAnalyticsDashboard.tsx` - Analytics dashboard
- `/frontend/src/components/staff/FocusTimeWidget.tsx` - Dashboard widget
