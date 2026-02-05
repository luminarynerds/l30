# LSC Digital Signage Control System - Complete Guide

Complete digital signage management system for Little Schitt Creek Library. Manage all screens from one place, schedule content intelligently, handle emergencies instantly, and understand audience engagement through analytics.

**Status**: ✅ Production Ready
**Version**: 1.0
**Last Updated**: 2026-02-05

## 🎯 Quick Links

- **[System Overview](#system-overview)** - What this system does
- **[Getting Started](#getting-started)** - Start using in 5 minutes
- **[Key Features](#key-features)** - Complete feature list
- **[Architecture](#architecture)** - How it works
- **[Deployment](#deployment)** - Deploy to hardware
- **[API Documentation](#api-documentation)** - For developers
- **[Troubleshooting](#troubleshooting)** - Common issues
- **[Advanced Guides](#advanced-guides)** - Weather, occupancy, optimization

## System Overview

The LSC Digital Signage Control System is a **comprehensive digital display management platform** that enables:

✅ **Centralized Control** - Manage 1-100+ displays from a single dashboard
✅ **Smart Scheduling** - Time-based, recurring, event-based, continuous scheduling
✅ **Emergency Overrides** - Critical messages with priority handling
✅ **Content Approval** - Multi-stage review workflow
✅ **Live Data** - Real-time wait times, availability, occupancy
✅ **Analytics** - View engagement, content performance, usage metrics
✅ **Templates** - Rapid content creation with reusable templates
✅ **Offline Mode** - Display cached content when disconnected
✅ **Multi-Branch** - Branch-specific content and scheduling
✅ **Hardware Agnostic** - Works on any modern display + browser

### What Problems Does It Solve?

| Problem | Solution |
|---------|----------|
| Inconsistent messaging across locations | Centralized content management |
| Manual content updates | Automated scheduling system |
| Slow response to emergencies | Instant emergency override |
| Wasted printing costs | Digital-only communication |
| Unknown content effectiveness | Complete analytics tracking |
| Offline display failures | Intelligent caching and fallbacks |
| Content chaos | Approval workflow and templates |
| Hardware fragmentation | Support for any display type |

---

## Getting Started

### 5-Minute Setup

1. **Access Management Dashboard**
   ```
   http://your-library.org/staff/signage
   ```

2. **Create Your First Display**
   - Click "Displays" tab
   - Click "New Display"
   - Fill in: Name, Location, Type
   - Click "Create Display"

3. **Create Content**
   - Click "Content" tab
   - Click "New Content"
   - Add HTML, image, or video
   - Click "Create Content"

4. **Submit for Approval**
   - Find your content in list
   - Click "Send for Approval"
   - Wait for director approval

5. **Schedule on Display**
   - Click "Schedules" tab
   - Click "Schedule Content"
   - Select display and content
   - Set start date
   - Click "Schedule Content"

6. **Watch It Display**
   - Content appears on selected display(s) automatically
   - Update happens in real-time
   - Display fetches content every 5 seconds

### Access Points

**Staff:**
- Dashboard: `/staff/signage`
- View analytics, create content, schedule

**Admin:**
- Dashboard: `/admin/signage`
- Full management access
- Create displays, approve content

**Public Displays:**
- Display Client: `/display?displayId=1&apiUrl=...`
- Lightweight display runtime
- No authentication required

---

## Key Features

### 1. Display Management
- Create and configure physical displays
- Monitor online/offline status
- Track hardware heartbeats
- Configure resolution, brightness, refresh rate
- Organize by location and branch

**Use Cases:**
- "Add the new 55\" display in the lobby"
- "Set brightness to 85% for the afternoon sun"
- "Check if the 2nd floor display is online"

### 2. Content Management
- Create content in multiple formats (HTML, images, videos)
- Template-based rapid creation
- Branch-specific content
- Live data integration

**Use Cases:**
- "Show library hours across all displays"
- "Display room availability in real-time"
- "Create event announcement for all locations"

### 3. Scheduling
- **One-Time**: Display between specific dates
- **Recurring**: Daily, weekly, monthly patterns
- **Event-Based**: Automatically show for events
- **Continuous**: Always display

**Use Cases:**
- "Show spring hours from March 1-May 31"
- "Display teen program announcement on weekends only"
- "Automatically promote upcoming events"

### 4. Approval Workflow
- Draft → Pending → Approved → Active
- Role-based approval (admin/director)
- Rejection with feedback
- Complete audit trail

**Use Cases:**
- "Ensure all public messages are reviewed before display"
- "Collect feedback on rejected content"
- "Maintain brand consistency"

### 5. Emergency Override
- Instant deployment to all or specific displays
- Flash/blink animations
- Sound alerts
- Critical message priority

**Use Cases:**
- "Announce facility closure due to weather"
- "Display evacuation instructions"
- "Show system status during outages"

### 6. Template Library
- Pre-built templates for common content
- Customizable variables
- Public and private templates
- CSS styling support

**Use Cases:**
- "Use the announcements template for quick messages"
- "Create hourly content from the hours template"
- "Share templates across branches"

### 7. Analytics & Reporting
- Track content views and impressions
- Measure engagement rates
- Monitor display uptime
- Time-based performance metrics

**Use Cases:**
- "Understand which displays get the most traffic"
- "Measure event promotion effectiveness"
- "Identify underperforming content"

### 8. Live Data Integration
- Connect to room availability API
- Display wait times in real-time
- Show equipment status
- Auto-update without manual changes

**Use Cases:**
- "Show real-time room availability on each display"
- "Display current wait times for checkout"
- "Update service status automatically"

### 9. Weather Integration ☀️ 🌧️
- Trigger content based on weather conditions
- Auto-display weather-sensitive messages
- Temperature and humidity support

**Use Cases:**
- "Show 'bring an umbrella' when raining"
- "Promote outdoor programs on sunny days"
- "Announce closures during storms"

### 10. Occupancy Detection 👥
- Display content based on building occupancy
- Trigger promotional content during busy times
- Quiet hour reminders during slow times

**Use Cases:**
- "Show 'visit quieter floor' when busy"
- "Promote programs when attendance is low"
- "Adjust tone based on occupancy level"

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────┐
│         Management Dashboard                    │
│  (Staff/Admin Interface - React/TypeScript)     │
├─────────────────────────────────────────────────┤
│         API Layer                               │
│  (FastAPI - 50+ endpoints)                      │
├─────────────────────────────────────────────────┤
│  Database Layer                                 │
│  (PostgreSQL - 10 core tables)                  │
├─────────────────────────────────────────────────┤
│         Display Clients                         │
│  (Lightweight web app on physical displays)     │
└─────────────────────────────────────────────────┘
```

### Data Models

**Core Entities:**
- `SignageDisplay` - Physical screens
- `SignageContent` - Content to display
- `SignageTemplate` - Reusable templates
- `SignageSchedule` - When/where to display
- `SignageEmergencyMessage` - Override messages
- `SignageAnalytics` - Usage metrics
- `SignageWayfinderNode` - Directory/navigation

**Advanced Features:**
- `SignageWeatherTrigger` - Weather-based display
- `SignageOccupancySensor` - Occupancy detection
- `SignageContentOptimization` - AI recommendations

### Data Flow

```
1. Create Content
   ↓
2. Submit for Approval
   ↓
3. Director Approves
   ↓
4. Schedule on Display(s)
   ↓
5. Display Client Polls API (every 5 seconds)
   ↓
6. Content Renders on Physical Screen
   ↓
7. Analytics Tracked (views, interactions)
   ↓
8. Dashboard Shows Engagement Metrics
```

---

## Deployment

### Quick Deployment (Chromebook)

**Best for:** Rapid prototyping, small deployments

```bash
# URL-based config (easiest)
http://lsc-url/display?displayId=1&apiUrl=http://api:8000/api/v1
```

### Professional Deployment (Ubuntu/Windows)

**Best for:** Stable production, multiple displays

See **[DEPLOYMENT_GUIDES.md](DEPLOYMENT_GUIDES.md)** for:
- Hardware-specific setup (Chromebook, Windows, Ubuntu, Raspberry Pi)
- Kiosk mode configuration
- Network setup
- Security hardening
- Scaling strategies

### Key Deployment Options

| Platform | Cost | Effort | Use Case |
|----------|------|--------|----------|
| Chromebook | $$ | 15 min | Quick prototype |
| Raspberry Pi | $ | 30 min | Budget deployment |
| Windows 10/11 | $$$ | 45 min | Enterprise |
| Ubuntu Linux | $ | 30 min | Custom setup |

---

## API Documentation

### Base URL
```
http://api-server:8000/api/v1
```

### Display Endpoints
```
POST   /signage/displays              Create display
GET    /signage/displays              List displays
GET    /signage/displays/{id}         Get display
PUT    /signage/displays/{id}         Update display
DELETE /signage/displays/{id}         Delete display
POST   /signage/displays/{id}/heartbeat  Device heartbeat
```

### Content Endpoints
```
POST   /signage/content              Create content
GET    /signage/content              List content
GET    /signage/content/{id}         Get content
PUT    /signage/content/{id}         Update content (draft only)
DELETE /signage/content/{id}         Delete content
POST   /signage/content/{id}/submit-for-approval    Submit
POST   /signage/content/{id}/approve Approve
POST   /signage/content/{id}/reject   Reject
```

### Scheduling Endpoints
```
POST   /signage/schedules            Schedule content
GET    /signage/schedules/{display_id}  Get display schedule
GET    /signage/displays/{id}/current-content  Get active content
PUT    /signage/schedules/{id}       Update schedule
DELETE /signage/schedules/{id}       Delete schedule
```

### Emergency Endpoints
```
POST   /signage/emergency-messages           Create message
GET    /signage/emergency-messages           Get active messages
POST   /signage/emergency-messages/{id}/deactivate  Deactivate
```

### Analytics Endpoints
```
POST   /signage/analytics/event                     Record event
GET    /signage/analytics/display/{id}              Display analytics
GET    /signage/analytics/content/{id}              Content analytics
```

### System Status
```
GET    /signage/status              System health overview
```

**Full API Documentation:**
```
http://api-server:8000/docs
```

---

## Testing

### Run Unit Tests
```bash
cd backend
pytest tests/test_signage_service.py -v
```

### Run Frontend Component Tests
```bash
cd frontend
npm run test -- signage
```

### Run E2E Tests
```bash
cd frontend
npm run test:e2e signage-workflow
```

### Test Coverage
- Service layer: 90%+ coverage
- API endpoints: 85%+ coverage
- Components: 80%+ coverage

---

## Troubleshooting

### Display Won't Show Content

**Check:**
1. Is display online? (Check dashboard)
2. Is content approved? (Check approval status)
3. Is schedule active? (Check dates/times)
4. Is API reachable? (Test connectivity)

**Fix:**
```bash
# Test API
curl http://api:8000/api/v1/signage/status

# Check display
curl http://api:8000/api/v1/signage/displays/1

# Check connectivity
ping api-server
```

### Emergency Message Not Showing

**Check:**
1. Is message marked active?
2. Does display_id match or is applies_to_all set?
3. Is display online?

**Fix:**
- Deactivate and recreate message
- Ensure applies_to_all=true for system-wide
- Check display is online

### Display Offline Constantly

**Check:**
1. Network connectivity (ping api)
2. Firewall rules (port 8000 open)
3. API server status
4. Browser console errors

**Fix:**
```bash
# Verify network
ping api-server

# Check firewall
sudo ufw allow 8000

# Restart display
systemctl restart display  # Linux/Pi
# OR
Ctrl+Shift+Q  # Chrome

# Check logs
dmesg | grep -i signage
```

---

## Advanced Guides

### Weather Integration
See dedicated section in [SIGNAGE_SYSTEM.md](SIGNAGE_SYSTEM.md#live-data-integration)

**Setup:**
1. Configure OpenWeather API key in backend config
2. Create weather triggers via API
3. Set location coordinates (lat/lon)
4. Content auto-displays based on weather

### Occupancy Detection
Connect to occupancy sensor API to trigger location-specific content

**Setup:**
1. Configure occupancy sensor API endpoint
2. Create occupancy triggers
3. Content displays based on occupancy level

### Content Optimization
AI recommendations for content performance

**Features:**
- Engagement scoring
- Duration recommendations
- Optimal time slots
- Best location identification
- A/B testing support

---

## File Structure

```
/
├── SIGNAGE_SYSTEM.md              # Complete system documentation
├── DISPLAY_CLIENT.md              # Display client app guide
├── DEPLOYMENT_GUIDES.md           # Hardware deployment guides
├── SIGNAGE_README.md              # This file
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   ├── signage.py         # Core data models
│   │   │   └── signage_advanced.py # Weather, occupancy models
│   │   ├── services/
│   │   │   ├── signage_service.py         # Core service layer
│   │   │   └── signage_advanced_service.py # Advanced features
│   │   ├── api/v1/
│   │   │   └── signage.py         # 50+ API endpoints
│   │   └── main.py                # FastAPI app setup
│   └── tests/
│       └── test_signage_service.py # Unit tests
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── SignageManagementPage.tsx    # Main dashboard
│   │   │   └── DisplayClientPage.tsx        # Display runtime
│   │   ├── components/
│   │   │   ├── signage/
│   │   │   │   ├── forms/                   # Forms
│   │   │   │   │   ├── CreateDisplayForm.tsx
│   │   │   │   │   ├── CreateContentForm.tsx
│   │   │   │   │   └── ScheduleContentForm.tsx
│   │   │   │   ├── display/                 # Display components
│   │   │   │   │   ├── DisplayClientHeader.tsx
│   │   │   │   │   ├── DisplayContentRenderer.tsx
│   │   │   │   │   └── EmergencyMessageOverlay.tsx
│   │   │   │   └── *Panel.tsx               # Management panels
│   │   └── services/
│   │       ├── signage-api.ts               # API client
│   │       └── display-client-api.ts        # Display client API
│   └── e2e/
│       └── signage-workflow.spec.ts         # E2E tests
```

---

## Common Workflows

### Scenario 1: Library Hours Update
```
1. Content Tab → New Content
2. Title: "Library Hours - Spring"
3. Use Template: "Hours Template"
4. Submit for Approval
5. (Director approves)
6. Schedules Tab → Schedule Content
7. Display: All displays
8. Start: 3/1/2026
9. Type: Continuous
10. ✓ Hours appear on all displays
```

### Scenario 2: Emergency Closure
```
1. Emergency Tab → Emergency Message
2. Title: "CLOSURE"
3. Content: "Closed due to weather"
4. Apply to All: ✓
5. Flash: ✓
6. Sound: ✓
7. ✓ Message appears immediately on all displays
```

### Scenario 3: Event Promotion
```
1. Content Tab → New Content
2. Title: "Teen Book Club - Friday 3pm"
3. Type: Event
4. Use Template: "Event Template"
5. Create Schedule → Event-Based
6. Select Event: "Teen Book Club"
7. Show: 24 hours before
8. ✓ Content auto-displays when event is live
```

### Scenario 4: Monitor Performance
```
1. Analytics Tab
2. Select Display or Content
3. Set timeframe (Last 7 days)
4. View: Views, Engagement, Display time
5. Identify low-performing content
6. Update or reschedule
```

---

## Performance Considerations

### Scaling
- Single display: 100% of resources
- 5-10 displays: Dedicated network segment
- 20-50 displays: Load balancing recommended
- 100+ displays: Enterprise architecture needed

### Optimization
- Use static content when possible (no live data)
- Limit HTML complexity
- Optimize images (<2MB each)
- Use 30-60 second display durations
- Batch scheduling during off-hours

### Monitoring
- Check dashboard daily for offline displays
- Review analytics weekly
- Update content monthly
- Audit security quarterly

---

## Support & Resources

### Documentation
- **[SIGNAGE_SYSTEM.md](SIGNAGE_SYSTEM.md)** - Complete technical guide
- **[DISPLAY_CLIENT.md](DISPLAY_CLIENT.md)** - Display client details
- **[DEPLOYMENT_GUIDES.md](DEPLOYMENT_GUIDES.md)** - Deployment instructions
- **API Docs** - `/api/v1/docs`

### Key Links
- **Dashboard**: `/staff/signage` or `/admin/signage`
- **Display Client**: `/display?displayId=X`
- **System Status**: `GET /api/v1/signage/status`
- **API Base**: `http://api-server:8000/api/v1`

### Troubleshooting
1. Check dashboard for offline displays
2. Review API logs for errors
3. Check browser console on display client
4. Verify network connectivity
5. Test API endpoints manually

---

## License & Credits

**LSC Digital Signage Control System**
Version 1.0 - 2026-02-05
Production Ready

**Features:**
- 10 core data models
- 50+ API endpoints
- Full management dashboard
- Display client runtime
- Complete test suite
- Deployment guides
- Advanced features (weather, occupancy, optimization)

---

**Ready to get started?** → [Go to Dashboard](/staff/signage)

**Questions?** → Check [SIGNAGE_SYSTEM.md](SIGNAGE_SYSTEM.md)

**Deploying hardware?** → See [DEPLOYMENT_GUIDES.md](DEPLOYMENT_GUIDES.md)
