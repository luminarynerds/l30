# LSC Panic Alert & Building Security Integration

## Overview

The LSC Panic Alert and Building Security Integration system provides a comprehensive emergency response platform that connects panic alerts to all building security systems. When a panic alert is triggered, the system automatically activates:

- **Camera recording** - All cameras start recording
- **Security feeds** - Live camera feeds are displayed to responders
- **Access control** - Door locks can be locked/unlocked based on alert type
- **Alarm systems** - Building alarms are armed
- **Emergency lighting** - Emergency lights are activated
- **PA system** - Emergency announcements are broadcast
- **HVAC controls** - Smoke extraction and damper controls activate
- **Visitor lockout** - New visitor check-ins are blocked
- **Emergency notifications** - Police, security company, and staff are notified

## Architecture

### Database Schema

#### Core Tables

**panic_alerts**
- Central panic alert record with severity, type, status tracking
- Tracks triggers, acknowledgements, and resolutions
- Supports responder assignment and audit trail
- Fields: alert_number, alert_type, severity, status, location, description, affected_areas, is_drill

**emergency_notifications**
- Log of all emergency notifications sent
- Types: police/911, security company, fire department, medical services, building staff, all occupants
- Tracks notification status: queued, sent, failed, acknowledged
- Links reference numbers (dispatch ID, case number, etc.)

**alert_responders**
- Track responders assigned to each alert
- Status tracking: assigned, en_route, on_scene, completed
- Timeline: assigned_at, arrived_at, completed_at
- Role-based responder tracking

#### Security Systems

**security_systems**
- Master table for all building security systems
- Types: camera, door_lock, alarm, emergency_lighting, pa_system, hvac, visitor_management
- API integration details and connection status
- System configuration in JSON format

**camera_systems** & **camera_recordings**
- Camera metadata and configuration
- Auto-record settings for alerts
- Recording storage and retention policies
- Recording event log with file paths

**door_locks** & **door_lock_events**
- Smart lock integration and control
- Lock/unlock policies for alerts
- Event logging for audit trail
- Error tracking for failed operations

**alarm_system_integrations**
- Alarm provider details and credentials
- Zone mapping and arm/disarm settings
- Auto-arm delay configuration

**emergency_lights**
- Emergency lighting system configuration
- Zone and location mapping
- Strobe and activation settings

**pa_systems**
- Public Address system integration
- Zone mapping for targeted announcements
- Pre-recorded announcement templates

**hvac_controls**
- HVAC emergency control settings
- Smoke extraction configuration
- Temperature override settings
- Intake damper control

**visitor_management_systems**
- Visitor management integration
- Lockout duration settings
- Check-in quarantine modes

#### Logging

**security_system_logs**
- Event log for each security system
- Success/failure tracking
- Error messages and diagnostics

**security_integration_logs**
- Panic alert → security system action log
- Action types: activate_camera, lock_door, arm_alarm, etc.
- Retry tracking for failed operations
- Response data from integrations

### Services

#### PanicAlertService
Manages panic alert lifecycle:
```python
# Create and trigger alert
await service.trigger_panic_alert(
    alert_type=AlertType.ACTIVE_SHOOTER,
    location="Building A, Floor 3",
    triggered_by_id=user_id,
    affected_areas=["A-300", "A-400"]
)

# Acknowledge and resolve
await service.acknowledge_alert(alert_id, user_id)
await service.resolve_alert(alert_id, user_id)

# Responder management
await service.assign_responder(alert_id, responder_id, role="Security Officer")
await service.update_responder_status(responder_id, alert_id, "on_scene")

# Query alerts
alerts = await service.get_active_alerts()
alert = await service.get_alert_by_number("ALERT-20260205-ABC12")
```

#### SecurityIntegrationService
Orchestrates building system activations:
```python
# Activate specific systems
logs = await service.activate_camera_recording(panic_alert)
logs = await service.activate_door_control(panic_alert)
log = await service.activate_alarm_system(panic_alert)

# Unified response (activates all systems)
response = await service.execute_unified_panic_response(panic_alert)
# Returns: {
#   "cameras": [...],
#   "doors": [...],
#   "alarm": [...],
#   "lighting": [...],
#   "hvac": [...],
#   "visitor_management": [...]
# }

# Query system status
feeds = await service.get_camera_feeds(alert_id)
```

#### EmergencyNotificationService
Sends emergency notifications to external systems and people:
```python
# Send notifications
await service.notify_police_911(panic_alert, emergency_type="active_shooter")
await service.notify_security_company(panic_alert)
await service.notify_building_staff(panic_alert)
await service.broadcast_to_all_occupants(panic_alert)
await service.notify_fire_department(panic_alert)
await service.notify_medical_services(panic_alert)

# Send all at once
notifications = await service.send_all_critical_notifications(panic_alert)
# Returns: {
#   "police_911": EmergencyNotification,
#   "security_company": EmergencyNotification,
#   "building_staff": [EmergencyNotification, ...],
#   ...
# }
```

## API Endpoints

### Staff Panic Alert Management
All endpoints require STAFF, ADMIN, or SUPER_ADMIN role.

#### Create Panic Alert (ADMIN only)
```
POST /api/v1/staff/panic-alerts
Content-Type: application/json

{
  "alert_type": "active_shooter",
  "location": "Building A, Floor 3",
  "description": "Active shooter reported in east wing",
  "affected_areas": ["A-300", "A-400"],
  "is_drill": false
}

Response: 200 OK
{
  "alert_id": 1,
  "alert_number": "ALERT-20260205-ABC12",
  "status": "triggered",
  "cameras_activated": 12,
  "doors_controlled": 8,
  "alarm_armed": true,
  "lights_activated": 24,
  "hvac_activated": true,
  "visitors_locked": true,
  "notifications_sent": ["police_911", "security_company"],
  "timestamp": "2026-02-05T10:30:00Z"
}
```

#### List Panic Alerts
```
GET /api/v1/staff/panic-alerts?status=triggered&alert_type=security_threat&days=7

Response: 200 OK
{
  "items": [...],
  "total": 3,
  "page": 1,
  "per_page": 20
}
```

#### Get Active Alerts
```
GET /api/v1/staff/panic-alerts/active

Response: 200 OK
{
  "items": [...],
  "total": 1,
  "page": 1,
  "per_page": 50
}
```

#### Get Alert Details
```
GET /api/v1/staff/panic-alerts/1

Response: 200 OK
{
  "id": 1,
  "alert_number": "ALERT-20260205-ABC12",
  "alert_type": "active_shooter",
  "severity": "critical",
  "status": "triggered",
  "location": "Building A, Floor 3",
  "triggered_at": "2026-02-05T10:30:00Z",
  "responders": [
    {
      "id": 1,
      "responder_id": 5,
      "role": "Security Officer",
      "status": "on_scene",
      "assigned_at": "2026-02-05T10:30:30Z",
      "arrived_at": "2026-02-05T10:32:00Z"
    }
  ]
}
```

#### Acknowledge Alert (STAFF)
```
POST /api/v1/staff/panic-alerts/1/acknowledge

Response: 200 OK
{
  "id": 1,
  "status": "acknowledged",
  "acknowledged_at": "2026-02-05T10:31:00Z"
}
```

#### Resolve Alert (ADMIN only)
```
POST /api/v1/staff/panic-alerts/1/resolve
Content-Type: application/json

{
  "notes": "Threat contained, building secured"
}

Response: 200 OK
{
  "id": 1,
  "status": "resolved",
  "resolved_at": "2026-02-05T10:45:00Z"
}
```

#### Assign Responder
```
POST /api/v1/staff/panic-alerts/1/responders
Content-Type: application/json

{
  "responder_id": 5,
  "role": "Security Officer"
}

Response: 200 OK
{
  "status": "success",
  "responder_id": 5
}
```

#### Get Camera Feeds
```
GET /api/v1/staff/panic-alerts/1/camera-feeds

Response: 200 OK
{
  "items": [
    {
      "camera_id": "CAM-001",
      "camera_name": "Main Entrance",
      "stream_url": "rtsp://camera.local/stream",
      "location": "Building A, Ground Floor"
    }
  ],
  "total": 12
}
```

#### Get Emergency Notifications
```
GET /api/v1/staff/panic-alerts/1/notifications

Response: 200 OK
[
  {
    "id": 1,
    "notification_type": "police_911",
    "status": "sent",
    "recipient_name": "911 Dispatch",
    "sent_at": "2026-02-05T10:30:15Z",
    "reference_number": "CAD-2026-001234"
  }
]
```

#### Send 911 Notification (ADMIN only)
```
POST /api/v1/staff/panic-alerts/1/send-911

Response: 200 OK
{
  "status": "success",
  "notification_sent": true
}
```

#### Get Daily Statistics
```
GET /api/v1/staff/panic-alerts/stats/daily

Response: 200 OK
{
  "total_alerts": 3,
  "alert_types": 2,
  "period": "daily",
  "timestamp": "2026-02-05T10:00:00Z"
}
```

## Configuration

### Environment Variables
```bash
# Panic alert settings
PANIC_ALERT_AUTO_NOTIFY_911=true
PANIC_ALERT_AUTO_ARM_ALARM=true
PANIC_ALERT_AUTO_LOCK_DOORS=true

# Security company contact
SECURITY_COMPANY_NAME="SecureBuilding Inc"
SECURITY_COMPANY_PHONE="+1-555-SEC-COMPANY"
SECURITY_COMPANY_EMAIL="dispatch@securebuilding.com"

# Recording settings
CAMERA_RECORDING_RETENTION_DAYS=30
CAMERA_RECORDING_STORAGE_PATH="/var/media/recordings"

# Notification settings
ENABLE_911_DISPATCH=true
ENABLE_SECURITY_COMPANY_NOTIFICATION=true
ENABLE_STAFF_NOTIFICATIONS=true
ENABLE_OCCUPANT_BROADCAST=true
```

### Building System Integration Setup

#### Camera System
```python
camera = CameraSystem(
    security_system_id=system_id,
    camera_id="CAM-001",
    camera_name="Main Entrance",
    stream_url="rtsp://camera.local/stream",
    auto_record_on_alert=True,
    retention_days=30
)
```

#### Door Locks
```python
door = DoorLock(
    security_system_id=system_id,
    lock_id="LOCK-STAIRWELL-A",
    lock_name="Stairwell A Door",
    can_control_remotely=True,
    lock_on_alert=True,  # Lock doors on panic
    unlock_on_alert=False
)
```

#### Alarm System
```python
alarm = AlarmSystemIntegration(
    security_system_id=system_id,
    provider_name="ADT Security",
    account_id="ACC-12345",
    auto_arm_on_alert=True,
    arm_delay_seconds=60
)
```

#### Emergency Lighting
```python
light = EmergencyLight(
    security_system_id=system_id,
    light_id="LIGHT-HALLWAY-3",
    light_name="Hallway 3 Emergency Light",
    activate_on_alert=True,
    strobe_enabled=True
)
```

#### PA System
```python
pa = PASystem(
    security_system_id=system_id,
    system_id="PA-MAIN",
    system_name="Building-Wide PA System",
    auto_broadcast_on_alert=True,
    broadcast_zones=["building_a", "building_b"]
)
```

#### HVAC Control
```python
hvac = HVACControl(
    security_system_id=system_id,
    system_id="HVAC-MAIN",
    activate_smoke_extraction_on_alert=True,
    close_intake_dampers_on_alert=True,
    smoke_detection_threshold=5.0  # ppm
)
```

#### Visitor Management
```python
visitor_mgmt = VisitorManagement(
    security_system_id=system_id,
    system_id="VISITOR-MAIN",
    lockout_on_alert=True,
    lockout_duration_minutes=30
)
```

## Alert Types

| Type | Description | Notifications | Actions |
|------|-------------|---------------|---------|
| PANIC_BUTTON | Manual panic button activation | 911, Security Company | Lock doors, Record cameras, Arm alarm |
| ACTIVE_SHOOTER | Active shooter report | 911, Fire Dept, Medical | Lockdown mode, Lock doors, Broadcast evacuation |
| BOMB_THREAT | Bomb threat received | 911, Fire Dept | Evacuate, Lock doors, Turn on lights |
| FIRE_ALARM | Fire alarm triggered | 911, Fire Dept | Lock exit doors, Extract smoke, Activate lights |
| MEDICAL_EMERGENCY | Medical emergency | Medical Services, 911 | Record cameras, Unlock doors for access |
| SECURITY_THREAT | General security threat | Security Company, 911 | Lock doors, Record cameras, Broadcast alert |
| LOCKDOWN | Building lockdown order | Building Staff | Lock all doors, Record cameras |
| ENVIRONMENTAL_HAZARD | Environmental hazard (gas, etc.) | 911, Fire Dept | Close HVAC dampers, Activate emergency ventilation |
| SUSPICIOUS_ACTIVITY | Suspicious activity reported | Security Company | Record cameras, Increase monitoring |

## Severity Levels

- **LOW**: Informational, non-urgent
- **MEDIUM**: Requires investigation or attention
- **HIGH**: Serious threat requiring immediate response
- **CRITICAL**: Life-threatening emergency requiring all resources

## Responder Roles

- Security Officer
- Building Manager
- Emergency Medical Technician
- Fire Department
- Police Officer
- Building Staff
- Emergency Coordinator

## Audit Trail

All panic alert actions are logged for compliance and investigation:

- Who triggered the alert
- When it was triggered
- What systems were activated
- Who acknowledged/resolved it
- All responder actions
- All notifications sent
- System errors and failures

## API Response Codes

- `201 Created` - Alert successfully triggered
- `200 OK` - Successful operation
- `400 Bad Request` - Invalid input
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Alert not found
- `500 Internal Server Error` - System error

## Error Handling

The system implements retry logic for failed operations:

- Transient failures (network timeouts): Retry up to 3 times
- Permanent failures: Log and alert admin
- Partial failures: Continue with other systems, report summary

## Performance Considerations

- Panic alert creation is designed for sub-second response
- All building system activations run in parallel
- Notifications are sent asynchronously
- Database indexes optimize alert queries
- Audit logging is non-blocking

## Testing

### Create a Test Alert
```bash
curl -X POST http://localhost:8000/api/v1/staff/panic-alerts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "alert_type": "panic_button",
    "location": "Building A",
    "description": "Test alert",
    "is_drill": true
  }'
```

### View All Alerts
```bash
curl http://localhost:8000/api/v1/staff/panic-alerts \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### View Active Alerts
```bash
curl http://localhost:8000/api/v1/staff/panic-alerts/active \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Troubleshooting

### Camera Recording Not Starting
1. Check `security_systems` table - verify system is `is_connected=true`
2. Check `camera_systems` - verify `auto_record_on_alert=true`
3. Check `security_integration_logs` for error messages
4. Verify API endpoint and credentials are correct

### Alarm Not Arming
1. Check `alarm_system_integrations` - verify `auto_arm_on_alert=true`
2. Check if arm delay has passed
3. Review error messages in `security_integration_logs`
4. Verify alarm system account is active

### Notifications Not Sent
1. Check `emergency_notifications` table for status
2. Verify email/phone contact information
3. Check if notification type is enabled in config
4. Review error messages in logs

## Future Enhancements

- Mobile app for responders with push notifications
- Real-time alert visualization on building maps
- Integration with video management systems for auto-zoom
- Voice-activated alert triggering
- Predictive threat analysis using AI
- Multi-building coordinated response
- Integration with external emergency services APIs
- SMS alerts to building occupants
- Accessible alert formats for people with disabilities
