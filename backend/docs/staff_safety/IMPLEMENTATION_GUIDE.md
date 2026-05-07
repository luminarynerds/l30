<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Staff Safety System - Implementation Guide

## Quick Start

### 1. Database Setup
```bash
# Run migrations
alembic upgrade head
```

This creates all necessary tables:
- `panic_alerts` - Panic button activations
- `staff_incident_reports` - Incident reports
- `anonymous_incident_patterns` - Pattern analysis
- `retaliation_prevention_policies` - Policy documents
- `staff_protection_measures` - Protection actions
- `staff_support_resources` - Support directory
- `data_retention_policies` - Data lifecycle management

### 2. Load Initial Data
```bash
python /opt/l30/backend/scripts/seed_staff_safety.py
```

This loads:
- No-retaliation policy
- Good-faith protection policy
- Confidentiality policy
- Data retention policy
- Default support resources (EAP, legal, union, etc.)

### 3. Enable Feature Flags
```python
# In settings or config
STAFF_SAFETY_ENABLED = True
PANIC_SYSTEM_ENABLED = True
INCIDENT_REPORTING_ENABLED = True
```

### 4. API Registration
The following new endpoints are available:

#### Staff Endpoints
- `POST /api/v1/staff/panic-alert` - Activate panic button
- `GET /api/v1/staff/panic-alerts` - View own panic alerts
- `POST /api/v1/staff/incident-report` - File incident report
- `GET /api/v1/staff/incident-reports` - View own incident reports
- `GET /api/v1/staff/support-resources` - View support resources
- `GET /api/v1/staff/policies/no-retaliation` - View protection policies
- `GET /api/v1/staff/safety-system/status` - Check system status

#### Admin Endpoints
- `GET /api/v1/staff/incident-patterns` - View anonymized patterns
- `POST /api/v1/admin/support-resources` - Add support resources
- `POST /api/v1/admin/policies` - Create policies

### 5. Notification Setup
Ensure notification service is configured:
```python
# Email notifications for panic alerts and incidents
ENABLE_PANIC_ALERTS_EMAIL = True
PANIC_ALERT_RECIPIENTS = ['admin@library.org', 'director@library.org']
```

---

## Component Overview

### Models (`/backend/app/models/staff_safety.py`)
7 database models implementing staff protection:

1. **PanicAlert** - Emergency activation records
2. **StaffIncidentReport** - Incident documentation
3. **AnonymousIncidentPattern** - Aggregated data analysis
4. **RetaliationPreventionPolicy** - Policy documents
5. **StaffProtectionMeasure** - Protection actions
6. **StaffSupportResource** - Resource directory
7. **DataRetentionPolicy** - Data lifecycle rules

### Service (`/backend/app/services/staff_safety_service.py`)
Comprehensive business logic:

#### Panic Alerts
- `activate_panic_alert()` - Create alert, notify responders
- `acknowledge_panic_alert()` - Responder acknowledges
- `resolve_panic_alert()` - Close alert
- `get_staff_panic_alerts()` - View history

#### Incident Reporting
- `file_incident_report()` - File incident with protection
- `update_incident_status()` - Update status/response
- `can_staff_view_incident()` - Access control
- `get_staff_incident_history()` - View own incidents

#### Patterns & Analysis
- `create_anonymous_pattern()` - Aggregate incidents anonymously
- `get_incident_patterns()` - View patterns (admin only)

#### Protection
- `get_retaliation_policies()` - View policies
- `create_retaliation_policy()` - Add policy
- `create_protection_measure()` - Create protection action
- `get_staff_protection_measures()` - View measures

#### Resources
- `get_support_resources()` - List resources
- `create_support_resource()` - Add resource

#### Data Management
- `enforce_data_retention()` - Delete expired data
- `log_incident_access()` - Audit trail

### API Endpoints (`/backend/app/api/v1/staff/safety.py`)
RESTful interface for all operations:

**Protected by `require_staff` middleware** - Staff only

**Request/Response Models:**
- `PanicAlertResponse`
- `IncidentReportResponse`
- `StaffSupportResourceResponse`
- `RetaliationPolicyResponse`
- `AnonymousPatternResponse`

---

## Configuration

### Environment Variables
```bash
# Data retention (days)
STAFF_DATA_RETENTION_DAYS=1095  # 3 years

# Notifications
PANIC_ALERT_EMAIL_ENABLED=true
UNION_NOTIFICATION_ENABLED=true

# Feature toggles
ANONYMOUS_REPORTING_ENABLED=true
GOOD_FAITH_PROTECTION_ENABLED=true
```

### Database Enums
Automatically created during migration:
- `panic_alert_status_enum` - (activated, acknowledged, responded, resolved, false_alarm)
- `incident_type_enum` - (threat, harassment, assault, discrimination, theft, unsafe_conditions, retaliation, other)
- `incident_severity_enum` - (low, medium, high, critical)
- `incident_status_enum` - (reported, under_review, action_taken, closed, escalated)
- `anonymity_level_enum` - (identified, semi_anonymous, fully_anonymous)

---

## Scheduled Jobs

### Daily Tasks
```python
# Run daily at 2 AM
@app.scheduled_job('cron', hour=2, minute=0)
async def daily_staff_safety_tasks():
    service = StaffSafetyService(db)

    # Enforce data retention
    await service.enforce_data_retention()

    # Generate anonymous patterns for the day
    # Create protection measure reviews
```

### Hourly Tasks
```python
# Run hourly for critical incidents
@app.scheduled_job('interval', hours=1)
async def hourly_incident_check():
    # Check for unresolved critical incidents
    # Send follow-up notifications
```

---

## Seed Data

Initial data loaded by `seed_staff_safety.py`:

### Retaliation Prevention Policies
1. **No-Retaliation Policy**
   - Type: `no_retaliation`
   - Provisions: Protection from termination, discipline, adverse action
   - Applicable to: All staff roles

2. **Good-Faith Protection Policy**
   - Type: `good_faith_protection`
   - Provisions: No punishment for honest mistakes
   - Applicable to: All staff roles

3. **Confidentiality Policy**
   - Type: `confidentiality`
   - Provisions: Access restrictions, audit trails
   - Applicable to: Management enforcing policy

4. **Data Retention Policy**
   - Type: `data_retention`
   - Duration: 3 years
   - Deletion: Soft delete then purge

### Support Resources
1. **Employee Assistance Program (EAP)**
   - Type: mental_health
   - Available: 24/7
   - Anonymous: Yes

2. **Union Legal Services**
   - Type: legal
   - Available: 24/7
   - Union-provided: Yes

3. **Crisis Helpline**
   - Type: crisis
   - Available: 24/7
   - Anonymous: Yes

4. **Internal HR Support**
   - Type: internal
   - Available: Business hours
   - Union-involved: Yes

---

## Access Control

### Permission Requirements
```python
# View own panic alerts
Requires: UserRole.STAFF or higher

# File incident report
Requires: UserRole.STAFF or higher

# View own incident reports
Requires: UserRole.STAFF or higher

# View support resources
Requires: UserRole.STAFF or higher

# View policies (anyone)
Requires: UserRole.PATRON or higher

# View incident patterns
Requires: UserRole.ADMIN or higher

# Manage resources/policies
Requires: UserRole.DIRECTOR or higher
```

### Access Logging
Every access to sensitive data is logged:
```python
# Stored in StaffIncidentReport.accessed_by_ids
[
    {
        "user_id": 42,
        "accessed_at": "2026-02-05T14:30:00Z"
    },
    ...
]
```

---

## Testing

### Unit Tests
```bash
pytest tests/test_staff_safety_service.py
pytest tests/test_staff_safety_api.py
```

### Integration Tests
```bash
# Test full panic alert flow
pytest tests/integration/test_panic_flow.py

# Test incident reporting flow
pytest tests/integration/test_incident_flow.py
```

### Manual Testing
1. **Activate Panic Alert**
   - Go to staff portal
   - Click panic button
   - Verify responders notified
   - Check alert in history

2. **File Incident Report**
   - Go to staff portal
   - Click "File Incident"
   - Fill form with various options
   - Verify report in history
   - Check management notification

3. **View Resources**
   - Go to staff portal
   - Click "Support Resources"
   - Verify all resources displayed
   - Check 24/7 indicators

4. **Check Confidentiality**
   - File incident as staff member
   - Try accessing as different user
   - Verify access denied (except managers)
   - Check audit trail logged

---

## Monitoring & Compliance

### Daily Checks
- [ ] No unresolved panic alerts > 1 hour
- [ ] All critical incidents have management response
- [ ] Notification system operational

### Weekly Checks
- [ ] Pattern analysis up to date
- [ ] Support resources all active
- [ ] No unauthorized access attempts

### Monthly Checks
- [ ] Data retention compliance (deletions on schedule)
- [ ] Access log review for anomalies
- [ ] Policy effectiveness survey

### Quarterly Checks
- [ ] Incident pattern analysis with union
- [ ] Policy review and updates
- [ ] Staff training on procedures
- [ ] Manager accountability review

---

## Troubleshooting

### Panic Alerts Not Sending Notifications
```python
# Check notification service
from app.services.notification_service import NotificationService

service = NotificationService(db)
await service.send_panic_alert_notification(alert_id)
```

### Incidents Not Creating Anonymous Patterns
```python
# Check pattern generation job is running
# Verify job logs for errors
# Manually trigger pattern creation
from app.services.staff_safety_service import StaffSafetyService

service = StaffSafetyService(db)
await service.create_anonymous_pattern(
    incident_type='harassment',
    date_start=datetime.now() - timedelta(days=30),
    date_end=datetime.now()
)
```

### Data Retention Issues
```python
# Check data retention job
# Verify soft deletes are working
# Check for legal holds

from app.services.staff_safety_service import StaffSafetyService
service = StaffSafetyService(db)
panic_count, incident_count = await service.enforce_data_retention()
```

### Access Control Problems
```python
# Verify user permissions
# Check role assignments
# Review access log

SELECT accessed_by_ids FROM staff_incident_reports
WHERE id = ?;
```

---

## Maintenance

### Regular Updates
- **Quarterly:** Review and update support resource contact info
- **Annually:** Update protection policies with union
- **As-needed:** Add new incident types as necessary

### Archival
- After 3-year retention: Records are purged from production
- Backup copies maintained per data policy
- Certificates of destruction filed

### Audit
- Annual third-party audit of system
- Quarterly union-management review
- Monthly compliance reports

---

## Integration with Existing Systems

### With Notification System
```python
# Panic alerts trigger email/SMS notification
# Incident reports send email to management
# Support resources listed in staff portal
```

### With User Management
```python
# User roles: STAFF can activate/report
# User roles: DIRECTOR can manage
# Access control: ForeignKey to users table
```

### With Audit System
```python
# All actions logged to audit_logs table
# Access tracked in staff_incident_reports.accessed_by_ids
# Retention policy enforced by scheduled job
```

---

## Training Requirements

### For Staff
- How to activate panic button
- How to file incident report
- Support resources available
- Protection policies overview
- Confidentiality expectations

### For Managers
- Non-retaliation obligations
- Investigation procedures
- Confidentiality requirements
- Union notification process
- Data access restrictions

### For Admins
- System administration
- Access control
- Pattern analysis
- Data retention
- Audit procedures

---

## Support and Questions

For implementation questions:
- Review this guide
- Check staff protection policies documentation
- Contact: [Director/Admin Email]

For staff questions:
- See support resources list
- Contact union representative
- Employee Assistance Program: 1-800-XXX-XXXX
