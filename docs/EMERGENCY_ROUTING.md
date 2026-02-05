# After-Hours Emergency Routing System

## Overview

The Emergency Routing System provides comprehensive after-hours emergency incident management for LSC. It ensures that security doesn't end at closing time by providing automated incident detection, classification, and multi-level response coordination.

**Protection doesn't end at closing time.**

## Key Features

### 1. Building Status Management
- Track building operational status: OPEN, CLOSING, CLOSED, EMERGENCY
- Maintain status change history with timestamps
- Automatic status-based response routing
- Audit trail for compliance tracking

### 2. Emergency Incident Classification
- **Incident Types**: Intrusion, Alarm, Fire, Medical, Suspicious Activity, Environmental, Equipment Failure, Security Breach
- **Severity Levels**: LOW, MEDIUM, HIGH, CRITICAL
- **Response Types**: Security Company, Police Non-Emergency, Police Emergency (911), Internal Only, Combined

### 3. Intelligent Incident Routing

The system automatically routes incidents based on building status and severity:

```
CRITICAL Severity:
  → Always: Call 911 (Police Emergency)

HIGH Severity:
  → If Building Closed: Police Non-Emergency + Security Company
  → If Building Open: Police Non-Emergency only

MEDIUM Severity:
  → If Building Closed: Security Company + Notify On-Call Manager
  → If Building Open: Notify On-Call Manager only

LOW Severity:
  → Internal notification only (On-Call Manager)
```

### 4. Emergency Contact Management
- **Contact Types**:
  - Security Company (Primary & Backup)
  - On-Call Manager
  - Police (Non-Emergency & 911)
  - Facilities
  - Executive
- Multi-level escalation system
- 24/7 availability tracking
- External system integration (dispatch systems)

### 5. On-Call Manager Schedule
- Create rotating on-call schedules
- Escalation levels for multiple managers
- Phone/email override for specific periods
- Automatic current manager lookup

### 6. Automated Notifications
- SMS/Phone/Email notifications to appropriate contacts
- Response tracking and acknowledgment
- Automatic retry logic for failed notifications
- Incident-specific notification messages

### 7. System Security Integration
- **Door Lock Status**: Track and verify all doors are locked
- **Camera Access**: Remote camera footage review URLs
- **Alarm System**: Arm/disarm status and triggered alerts
- **Access Logs**: Historical security event tracking

### 8. Next-Day Follow-Up Workflow
- Automatic follow-up task creation
- Task categories: Investigation, Repair, Notification, Review
- Priority-based task assignment
- Time tracking (estimated vs actual hours)
- Due date management and reminders

## API Endpoints

### Building Status
```
GET  /api/v1/emergency/building-status
     Get current building status and history

POST /api/v1/emergency/building-status
     Update building status
```

### Emergency Incidents
```
POST /api/v1/emergency/incidents
     Report new emergency incident

GET  /api/v1/emergency/incidents
     List incidents (unresolved by default)

GET  /api/v1/emergency/incidents/{id}
     Get incident details

PATCH /api/v1/emergency/incidents/{id}
      Update incident information

POST /api/v1/emergency/incidents/{id}/resolve
     Mark incident as resolved
```

### Emergency Contacts
```
POST /api/v1/emergency/emergency-contacts
     Create emergency contact

GET  /api/v1/emergency/emergency-contacts?contact_type=security_primary
     List emergency contacts by type
```

### On-Call Manager
```
GET  /api/v1/emergency/oncall-manager
     Get current on-call manager

POST /api/v1/emergency/oncall-schedules
     Create on-call schedule
```

### Follow-Up Tasks
```
POST /api/v1/emergency/followups
     Create follow-up task

GET  /api/v1/emergency/followups?assigned_to_me=true
     Get pending follow-up tasks

PATCH /api/v1/emergency/followups/{id}
      Update follow-up task status
```

### System Security
```
POST /api/v1/emergency/security-check
     Log door/camera/alarm status

GET  /api/v1/emergency/security-check/latest
     Get latest security status
```

### Dashboard
```
GET  /api/v1/emergency/dashboard
     Get emergency routing dashboard with all metrics
```

## Data Models

### BuildingStatusLog
Tracks building operational status changes:
```python
id: int
status: BuildingStatus (open, closing, closed, emergency)
changed_by_id: Optional[int]  # User who changed status
reason: Optional[str]
created_at: datetime
updated_at: datetime
```

### EmergencyIncident
Main incident record with complete context:
```python
id: int
incident_type: IncidentType
severity: IncidentSeverity
response_type: ResponseType  # Auto-determined
location_description: str
building_status_at_incident: BuildingStatus  # State at incident time
reported_by_id: Optional[int]
description: str
camera_footage_available: bool
camera_footage_urls: List[str]
alarm_triggered: bool
doors_unlocked_count: int
response_initiated: bool
response_initiated_at: Optional[datetime]
resolved: bool
resolution_notes: Optional[str]
created_at: datetime
updated_at: datetime

# Relationships
notifications: List[EmergencyNotification]
follow_ups: List[IncidentFollowUp]
```

### EmergencyContact
Contact information for emergency response:
```python
id: int
contact_type: ContactType
name: str
phone_number: str
email: Optional[str]
title: Optional[str]
organization: Optional[str]
user_id: Optional[int]  # Link to user if staff
is_active: bool
available_24h: bool
escalation_level: int  # Priority in notification order
external_system_id: Optional[str]  # External dispatch ID
created_at: datetime
updated_at: datetime
```

### OnCallSchedule
Manager on-call rotation:
```python
id: int
manager_id: int  # Foreign key to User
start_date: datetime
end_date: datetime
escalation_level: int  # Which manager to contact first
phone_override: Optional[str]  # Use different number during this period
email_override: Optional[str]
notes: Optional[str]
created_at: datetime
updated_at: datetime
```

### EmergencyNotification
Notification delivery tracking:
```python
id: int
incident_id: int  # Foreign key to EmergencyIncident
contact_id: Optional[int]  # Foreign key to EmergencyContact
recipient_name: str
recipient_phone: Optional[str]
recipient_email: Optional[str]
notification_type: str  # sms, call, email
sent_successfully: bool
sent_at: Optional[datetime]
delivery_error: Optional[str]
acknowledged: bool
acknowledged_at: Optional[datetime]
response_notes: Optional[str]
retry_count: int
next_retry_at: Optional[datetime]
created_at: datetime
```

### IncidentFollowUp
Next-day investigation and task tracking:
```python
id: int
incident_id: int  # Foreign key to EmergencyIncident
task_description: str
task_category: str  # investigation, repair, notification, review
assigned_to_id: Optional[int]  # Foreign key to User
status: FollowUpStatus  # pending, in_progress, completed, cancelled
due_date: Optional[datetime]
completed_at: Optional[datetime]
completion_notes: Optional[str]
priority: int  # 1=high, 2=medium, 3=low
estimated_hours: Optional[float]
actual_hours: Optional[float]
created_at: datetime
updated_at: datetime
```

### SystemSecurityCheck
Door, camera, and alarm system status:
```python
id: int
incident_id: Optional[int]  # Related incident if any
all_doors_locked: bool
cameras_operational: bool
alarm_armed: bool
alarm_triggered: bool
door_status: Dict  # {door_name: {locked: bool, ...}}
camera_status: Dict  # {camera_id: {operational: bool, ...}}
alarm_status_details: Dict
verified_at: Optional[datetime]
verified_by_id: Optional[int]  # Who verified the status
remote_access_available: bool
camera_review_url: Optional[str]
access_log_url: Optional[str]
created_at: datetime
updated_at: datetime
```

## Usage Examples

### 1. Report an Emergency Incident

```bash
curl -X POST http://localhost:8000/api/v1/emergency/incidents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "incident_type": "intrusion",
    "severity": "critical",
    "location_description": "Front entrance",
    "description": "Unauthorized person attempting entry at front door",
    "reporter_name": "Security Guard",
    "reporter_contact": "+1-555-0123",
    "camera_footage_available": true,
    "camera_footage_urls": [
      "https://cameras.lsc.local/footage/2024-02-05-22-30.mp4"
    ]
  }'
```

**Response:** Automatically triggers 911 dispatch and sends notifications to all configured emergency contacts.

### 2. Create On-Call Schedule

```bash
curl -X POST http://localhost:8000/api/v1/emergency/oncall-schedules \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "manager_id": 42,
    "start_date": "2024-02-05T17:00:00Z",
    "end_date": "2024-02-06T09:00:00Z",
    "escalation_level": 1,
    "phone_override": "+1-555-0199",
    "notes": "Feb 5-6 evening shift"
  }'
```

### 3. Get Current Emergency Status

```bash
curl http://localhost:8000/api/v1/emergency/dashboard \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response includes:**
- Current building status
- Active incident count
- Pending follow-up tasks
- Current on-call manager
- System security status
- Recent incidents

### 4. Create Follow-Up Task

```bash
curl -X POST http://localhost:8000/api/v1/emergency/followups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "incident_id": 1,
    "task_description": "Review camera footage from incident and document timeline",
    "task_category": "investigation",
    "assigned_to_id": 42,
    "priority": 1,
    "estimated_hours": 2.0
  }'
```

### 5. Resolve an Incident

```bash
curl -X POST http://localhost:8000/api/v1/emergency/incidents/1/resolve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d 'resolution_notes=Unauthorized person apprehended by police. Premises secured.'
```

## Frontend Integration

### Emergency Routing Dashboard Component

The React component at `src/pages/EmergencyRouting.tsx` provides:

1. **Real-time Status Display**
   - Building status with color coding
   - Live incident count
   - Pending task count
   - On-call manager info
   - System security status

2. **Incident Reporting Form**
   - Guided incident type selection
   - Severity level assessment
   - Location and detailed description
   - Reporter contact information

3. **Recent Incidents List**
   - Incident summary with severity icons
   - Quick status (active/resolved)
   - Click to view details

4. **System Security Dashboard**
   - Door lock status
   - Camera operational status
   - Alarm arm/trigger status
   - Remote access links

### Integration Points

```typescript
// Fetch emergency dashboard
const { data: dashboard } = useQuery({
  queryKey: ['emergency-dashboard'],
  queryFn: async () => {
    const response = await fetch('/api/v1/emergency/dashboard');
    return response.json();
  },
  refetchInterval: 30000, // Refresh every 30 seconds
});

// Report new incident
const mutation = useMutation({
  mutationFn: async (data) => {
    return fetch('/api/v1/emergency/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
});
```

## Security Considerations

### Access Control
- **Admins Only**: Can change building status, manage contacts
- **Staff**: Can report incidents, create follow-ups
- **Managers**: Can access on-call schedules
- **Public**: Can report emergencies anonymously

### Data Protection
- Incident details are encrypted in transit (HTTPS)
- Sensitive contact information is role-restricted
- Audit logs track all access to incident records
- PII in incident descriptions can be masked

### Emergency Bypass
- 911 calls are always made regardless of authentication
- Anonymous incident reporting is allowed
- System remains operational during outages

## Integration with External Services

### Security Company Dispatch
```python
# Implement in emergency_routing_service.py
async def send_security_dispatch(incident: EmergencyIncident, contact: EmergencyContact):
    """Send incident to security company via their API."""
    # POST to security company endpoint with:
    # - incident type and severity
    # - location
    # - camera URLs
    # - access codes if needed
    pass
```

### Police Dispatch
```python
# Send to police non-emergency or 911 based on severity
async def dispatch_police(incident: EmergencyIncident, severity: IncidentSeverity):
    """Route to police dispatch system."""
    if severity == IncidentSeverity.CRITICAL:
        # Call 911
        pass
    else:
        # Call police non-emergency
        pass
```

### SMS/Phone/Email Notifications
```python
# Integrate with existing services:
# - SendGrid for email
# - Twilio for SMS/Phone
# - Custom email service for on-call manager
```

## Deployment

### Database Migration
```bash
cd backend
alembic upgrade head
```

This creates all emergency routing tables:
- building_status_logs
- emergency_incidents
- emergency_contacts
- oncall_schedules
- emergency_notifications
- incident_followups
- system_security_checks

### Environment Variables
```env
# Optional: Set up external integrations
SECURITY_COMPANY_API_URL=https://security-api.example.com
SECURITY_COMPANY_API_KEY=xxx
POLICE_DISPATCH_NUMBER=911
POLICE_NONEMERGENCY_NUMBER=311
SMS_SERVICE_PROVIDER=twilio  # or vonage, bandwidth
```

## Monitoring & Alerts

### Key Metrics
- Average response time per severity level
- Contact notification success rate
- Incident resolution time
- Follow-up task completion rate
- System security check status

### Alerting Rules
```yaml
- Alert if incident unresolved for > 4 hours
- Alert if follow-up tasks overdue
- Alert if security check fails
- Alert if on-call manager unavailable
```

## Troubleshooting

### Incident Not Sending Notifications
1. Check emergency contacts are marked `is_active=true`
2. Verify contact phone/email is correct
3. Check external service API status (Twilio, etc.)
4. Review notification retry count and errors

### Follow-Up Tasks Not Created
1. Verify incident was created successfully
2. Check task assignment permissions
3. Ensure due date is in future

### Building Status Not Updating
1. Verify user has admin permissions
2. Check database migration was applied
3. Verify status is valid enum value

## Future Enhancements

1. **AI-Powered Incident Classification**
   - Auto-classify incidents from descriptions
   - Suggest appropriate response type

2. **Mobile Push Notifications**
   - Native iOS/Android alerts
   - Map integration for responders

3. **Incident Pattern Detection**
   - Identify recurring issues
   - Suggest preventive measures

4. **Integration with Physical Systems**
   - Automatic door unlock logs
   - Camera system integration
   - Alarm system arm/disarm

5. **Predictive Analytics**
   - Forecast when issues may occur
   - Recommend staffing levels

6. **Webhooks for External Systems**
   - Integrate with facility management
   - Send to insurance/compliance systems
   - Update security monitoring services

## Support

For issues or questions about the emergency routing system:
1. Check logs in `/var/log/lsc/`
2. Review API documentation at `/docs`
3. Contact system administrators
4. Submit issue to LSC development team
