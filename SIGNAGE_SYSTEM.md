# LSC Digital Signage Control System

## Overview

The Digital Signage Control System is a comprehensive platform for managing digital displays throughout the Little Schitt Creek Library system. It enables centralized control of content across multiple locations without printing, supporting everything from emergency messages to event promotions and wayfinding.

## Key Features

### 1. **Display Management**
- Manage all digital signage displays from one central location
- Support for multiple display types: wall-mounted, kiosks, digital posters, wayfinding, directory boards
- Real-time hardware monitoring and status tracking
- Heartbeat system to detect offline displays
- Per-display brightness and refresh rate configuration
- Branch-specific display assignment

### 2. **Content Management**
- Create and manage signage content with approval workflows
- Support for multiple content types:
  - Announcements
  - Event promotions
  - Wayfinding/directory information
  - Hours of operation
  - Wait times and availability data
  - Emergency messages
- Template-based content creation
- Branch-specific content targeting
- Live data integration for dynamic content

### 3. **Scheduling System**
- Multiple scheduling modes:
  - **One-time**: Display content at specific date/time
  - **Recurring**: Daily, weekly, or monthly schedules
  - **Event-based**: Auto-display for library events
  - **Continuous**: Always-on displays
- Priority-based display when multiple items are scheduled
- Automatic schedule deactivation when end date is reached
- Conflict detection and warnings

### 4. **Approval Workflow**
- Multi-stage content approval process:
  - **Draft**: Initial creation
  - **Pending Review**: Submitted for approval
  - **Approved**: Ready for scheduling
  - **Rejected**: Returned with feedback
  - **Scheduled/Active**: Currently displaying
  - **Archived**: Historical content
- Role-based approval (admin/director only)
- Rejection reasons and feedback tracking
- Edit capability for draft content only

### 5. **Template Library**
- Reusable templates for common signage types
- Public and private template support
- Customizable variables for template substitution
- Data source configuration for live updates
- Template categories for organization
- CSS styling support for consistent branding

### 6. **Emergency Message Override**
- Critical messages that override all normal content
- Instant deployment to single, multiple, or all displays
- Flash/blink animation options
- Sound alert capability
- Custom color schemes for visual priority
- Separate tracking from normal content
- Automatic deactivation when emergency passes

### 7. **Live Data Integration**
- Real-time data source support:
  - Wait times for services/programs
  - Room availability status
  - Equipment availability
  - Special event information
  - Library status messages
- Configurable refresh intervals
- Data binding to specific display types
- Automatic content updates without manual intervention

### 8. **Wayfinding System**
- Directory and navigation nodes
- Location-based service mapping
- Room availability and hours
- Staff directory integration
- Multi-floor building support
- Connected node navigation
- Services catalog per location

### 9. **Event Integration**
- Automatic event promotion display
- Configurable display windows (hours before/after)
- Event-specific templates
- Display type and branch targeting
- Auto-creation of promotional content
- Event image and description display

### 10. **Usage Analytics**
- Content performance tracking:
  - View counts
  - Display time duration
  - Interaction metrics
  - Engagement rates
- Display-specific analytics:
  - Hardware uptime
  - Content exposure time
  - Most-viewed content
- Time-based analytics (last 30 days configurable)
- Exportable reports

## Database Schema

### Core Tables

```
signage_display
├── id (primary key)
├── name
├── display_type (enum)
├── status (enum: active, inactive, maintenance, offline)
├── location (description, lat, lon)
├── hardware (device_identifier, mac_address, last_heartbeat)
├── configuration (brightness, refresh rate, resolution)
└── relationships: schedules, content, analytics, emergency_message
```

```
signage_content
├── id (primary key)
├── title, description
├── content_type (enum)
├── approval_status (enum)
├── html_content, css_styles, image/video URLs
├── template_id (optional, for template-based content)
├── live_data_source (optional, for dynamic content)
├── branch_id (for branch-specific content)
└── relationships: displays, schedules, template, created_by
```

```
signage_template
├── id (primary key)
├── name, category
├── html_template, css_styles
├── template_variables (JSON)
├── data_source_config (JSON for live data)
├── is_public
└── relationships: created_by, content_items
```

```
signage_schedule
├── id (primary key)
├── display_id, content_id
├── schedule_type (enum)
├── start_datetime, end_datetime
├── recurrence rules (for recurring schedules)
├── display_priority
├── is_active
└── relationships: display, content, event
```

```
signage_emergency_message
├── id (primary key)
├── display_id (nullable, NULL = all displays)
├── message_title, message_content
├── message_type (warning, alert, critical, info)
├── visual_config (colors, flash_enabled, sound_enabled)
├── is_active, activated_at, deactivated_at
└── relationships: display, created_by
```

```
signage_analytics
├── id (primary key)
├── display_id, content_id
├── view_count, display_time_seconds, interaction_count
├── event_type (view_start, view_end, interaction)
├── recorded_at, date
└── relationships: display, content
```

## API Endpoints

### Display Management
```
POST   /api/v1/signage/displays              Create new display
GET    /api/v1/signage/displays              List displays (with filtering)
GET    /api/v1/signage/displays/{id}         Get display details
PUT    /api/v1/signage/displays/{id}         Update display
DELETE /api/v1/signage/displays/{id}         Delete display
POST   /api/v1/signage/displays/{id}/heartbeat  Record display heartbeat
```

### Content Management
```
POST   /api/v1/signage/content               Create content
GET    /api/v1/signage/content               List content
GET    /api/v1/signage/content/{id}          Get content
PUT    /api/v1/signage/content/{id}          Update content (draft only)
DELETE /api/v1/signage/content/{id}          Delete content
POST   /api/v1/signage/content/{id}/submit-for-approval  Submit for review
POST   /api/v1/signage/content/{id}/approve  Approve content
POST   /api/v1/signage/content/{id}/reject   Reject content
```

### Template Management
```
POST   /api/v1/signage/templates             Create template
GET    /api/v1/signage/templates             List templates
GET    /api/v1/signage/templates/{id}        Get template
DELETE /api/v1/signage/templates/{id}        Delete template
```

### Scheduling
```
POST   /api/v1/signage/schedules             Schedule content
GET    /api/v1/signage/schedules/{display_id}  Get display schedule
GET    /api/v1/signage/displays/{id}/current-content  Get current content
PUT    /api/v1/signage/schedules/{id}        Update schedule
DELETE /api/v1/signage/schedules/{id}        Delete schedule
```

### Emergency Messages
```
POST   /api/v1/signage/emergency-messages    Create emergency message
GET    /api/v1/signage/emergency-messages    Get active messages
POST   /api/v1/signage/emergency-messages/{id}/deactivate  Deactivate message
```

### Analytics
```
POST   /api/v1/signage/analytics/event       Record analytics event
GET    /api/v1/signage/analytics/display/{id}  Get display analytics
GET    /api/v1/signage/analytics/content/{id}  Get content performance
```

### Wayfinding
```
POST   /api/v1/signage/wayfinding/nodes      Create wayfinding node
GET    /api/v1/signage/wayfinding/nodes      List nodes
GET    /api/v1/signage/wayfinding/nodes/{id} Get node
```

### System
```
GET    /api/v1/signage/status                Get system status
```

## Frontend Components

### Pages
- **SignageManagementPage**: Main hub for all signage management

### Panels/Sections
- **DisplayManagementPanel**: Create and manage displays
- **ContentManagementPanel**: Create and manage content
- **SchedulingPanel**: Schedule content on displays
- **TemplateLibraryPanel**: Browse and create templates
- **ApprovalWorkflowPanel**: Review and approve content
- **EmergencyMessagePanel**: Create emergency overrides
- **AnalyticsPanel**: View usage and performance metrics
- **WayfinderManagementPanel**: Configure directory/navigation
- **SignageSystemStatus**: System health overview

## Service Layer Architecture

### SignageService
Core display management functionality

### SignageContentService
Content creation, updates, and approval workflow

### SignageTemplateService
Template library management

### SignageScheduleService
Scheduling logic and active content resolution

### SignageEmergencyService
Emergency message management

### SignageAnalyticsService
Event tracking and reporting

### SignageWayfinderService
Wayfinding node management

## Usage Examples

### Create a Display
```bash
curl -X POST http://localhost:8000/api/v1/signage/displays \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "name": "Main Entrance Display",
    "location_description": "Main entrance lobby",
    "display_type": "wall_mounted",
    "width_pixels": 1920,
    "height_pixels": 1080,
    "branch_id": 1
  }'
```

### Create Content and Submit for Approval
```bash
curl -X POST http://localhost:8000/api/v1/signage/content \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "Library Hours - March",
    "content_type": "hours",
    "html_content": "<h1>Hours of Operation</h1><p>Mon-Fri: 9am-9pm</p>",
    "display_duration_seconds": 30,
    "branch_id": 1
  }'

# Then submit for approval
curl -X POST http://localhost:8000/api/v1/signage/content/1/submit-for-approval \
  -H "Authorization: Bearer TOKEN"
```

### Schedule Content
```bash
curl -X POST http://localhost:8000/api/v1/signage/schedules \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "display_id": 1,
    "content_id": 1,
    "start_datetime": "2026-02-05T09:00:00Z",
    "end_datetime": "2026-02-28T21:00:00Z",
    "schedule_type": "continuous"
  }'
```

### Create Emergency Message
```bash
curl -X POST http://localhost:8000/api/v1/signage/emergency-messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "message_title": "FACILITY CLOSURE",
    "message_content": "Library is closed due to weather. Staff only.",
    "applies_to_all": true,
    "message_type": "critical",
    "flash_enabled": true,
    "sound_alert_enabled": true
  }'
```

## Migration and Setup

### Running Migrations
```bash
cd backend
alembic upgrade head
```

### Database Initialization
The migration creates all necessary tables:
- signage_display
- signage_content
- signage_template
- signage_schedule
- signage_emergency_message
- signage_analytics
- signage_event_promotion
- signage_branch_content
- signage_wayfinder_node
- Many-to-many junction tables

## Role-Based Access Control

### Staff Role
- View all displays and content
- Create content and schedules
- Submit content for approval
- View analytics

### Admin Role
- Full signage management access
- Create and delete displays
- Approve/reject content
- Create emergency messages
- Delete templates and schedules

### Director Role
- Content approval authority
- System-wide content decisions

### Patron Role
- View content only (no management access)

## Integration Points

### Events System
- Automatic event promotion display
- Event status integration
- Event-based scheduling

### Multi-Branch System
- Branch-specific display assignment
- Branch-specific content targeting
- System-wide and branch-level scheduling

### Live Data Sources
- Room availability API
- Wait times API
- Equipment status API
- Patron services API

## Best Practices

1. **Content Management**
   - Use templates for consistency
   - Always submit content for approval
   - Archive old content instead of deleting

2. **Display Configuration**
   - Set appropriate refresh intervals
   - Configure brightness for location lighting
   - Use correct display types for content

3. **Scheduling**
   - Use recurring schedules for regular content
   - Use event-based scheduling for promotions
   - Check for scheduling conflicts
   - Set appropriate priorities

4. **Emergency Messages**
   - Use sparingly for genuine emergencies
   - Always deactivate when emergency passes
   - Include clear action instructions

5. **Analytics**
   - Review engagement metrics regularly
   - Adjust content based on performance
   - Track display uptime

## Future Enhancements

- [ ] Mobile app for quick emergency messages
- [ ] AI-powered content recommendations
- [ ] Advanced scheduling with machine learning
- [ ] Predictive maintenance alerts
- [ ] Voice command integration
- [ ] QR code integration for mobile content
- [ ] Social media feed integration
- [ ] Weather-based content display
- [ ] Occupancy-based content switching
- [ ] Advanced segmentation and targeting

## Troubleshooting

### Displays Not Appearing Online
1. Check device connectivity
2. Verify heartbeat endpoint is accessible
3. Check display status configuration
4. Review firewall/network rules

### Content Not Displaying
1. Verify content approval status
2. Check schedule start/end times
3. Verify display is assigned to schedule
4. Check display status is "active"

### Emergency Messages Not Showing
1. Verify is_active flag is true
2. Check applies_to_all_displays setting
3. Verify display_id if targeting specific display
4. Check display is online

## Support and Maintenance

- Monitor display heartbeat signals regularly
- Review analytics weekly for insights
- Update content library seasonally
- Perform hardware maintenance as needed
- Keep templates current and relevant
- Archive old content periodically

---

For detailed API documentation, see `/docs` endpoint when running the backend.
