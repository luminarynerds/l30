# LSC Display Client Application

## Overview

The Display Client is a lightweight web application designed to run on physical signage display hardware. It's the runtime component that actually renders and displays content managed by the Signage Control System.

The display client connects to the LSC backend API, fetches scheduled content, renders it with smooth transitions, handles emergency overrides, and sends back telemetry data for analytics and monitoring.

## Key Features

### 1. **Content Display**
- Real-time content rendering from API
- Support for multiple content types:
  - HTML/CSS content
  - Images
  - Videos
  - Fallback title-only display
- Smooth transition animations (fade, slide, zoom)
- Configurable display duration per content item

### 2. **Live Content Updates**
- Automatic polling of API for scheduled content
- Smart content change detection
- Automatic refresh when content changes
- Configurable polling intervals

### 3. **Emergency Message Override**
- Critical messages override all normal content
- Support for:
  - Custom colors and styling
  - Flash/blink animations
  - Sound alerts
  - Message priority levels
- Instant emergency deployment

### 4. **Hardware Monitoring**
- Regular heartbeat signals to backend
- Online/offline status tracking
- Real-time connection status indicator
- Automatic recovery from disconnects

### 5. **Analytics & Telemetry**
- View event tracking (start/end)
- Engagement metrics
- Content performance data
- Automatic analytics reporting

### 6. **Offline Mode**
- Cached content for offline operation
- Graceful degradation when disconnected
- Automatic reconnection
- Visual offline status indicator

### 7. **Display Management**
- Fullscreen kiosk mode
- Auto-hiding control header
- System status monitoring
- Quick exit/restart capability

### 8. **Configuration**
- Per-display configuration via URL parameters
- LocalStorage persistence
- Easy setup wizard
- Dynamic API endpoint configuration

## Architecture

### Component Structure

```
DisplayClientPage (Main component)
├── DisplayClientHeader (Status & controls)
├── DisplayContentRenderer (Content display)
├── EmergencyMessageOverlay (Emergency display)
└── Status Indicators (Connection, offline mode)
```

### Service Layer

```
displayClientAPI (API Communication Service)
├── getCurrentContent()
├── getEmergencyMessages()
├── sendHeartbeat()
├── trackEvent()
├── getDisplayConfig()
└── Cache Management
```

### Data Flow

```
[API Server]
     ↓
[displayClientAPI - fetch with retry]
     ↓
[DisplayClientPage - React state management]
     ↓
[Components - Render content/emergency messages]
     ↓
[Physical Display Output]
     ↑
[Analytics tracking & heartbeats - back to API]
```

## Installation & Setup

### For Display Hardware

#### Option 1: URL-based Configuration (Simplest)
1. Install any modern browser (Chrome, Firefox, Safari, Edge)
2. Navigate to: `http://lsc-app-url/display?displayId=1&apiUrl=http://api-server:8000/api/v1`
3. Display will load and configure automatically

#### Option 2: Setup Wizard
1. Navigate to: `http://lsc-app-url/display`
2. Enter Display ID in the form
3. Enter API URL (defaults to http://localhost:8000/api/v1)
4. Click "Configure Display"
5. Display will save settings and start running

#### Option 3: Batch Deployment
Create a bookmark or set as homepage in kiosk mode:
```
http://your-lsc-url/display?displayId=1&apiUrl=http://api-server:8000/api/v1
```

### Configuration Parameters

#### URL Query Parameters
- `displayId` (required): Display ID from database
- `apiUrl` (optional): API base URL, defaults to http://localhost:8000/api/v1

#### LocalStorage
- `displayId`: Persisted display ID
- `apiUrl`: Persisted API URL

### Hardware Requirements

**Minimum Requirements:**
- Modern browser (Chrome, Firefox, Safari, Edge)
- 1GB RAM
- 500MB disk space for caching
- Network connectivity (WiFi or Ethernet)

**Recommended:**
- Latest browser version
- 2GB+ RAM
- Dedicated internet connection
- External power supply

### Kiosk Mode Setup

#### Chrome/Chromebook
```bash
google-chrome --start-fullscreen --kiosk http://lsc-url/display?displayId=1
```

#### Firefox
- Tools → Options → General → Startup → Always show home page
- Tools → Options → Home → Set custom URLs
- Use Firefox full-screen mode (F11)

#### Windows Kiosk Mode
Use Windows Kiosk Mode feature to lock device to a single app/URL

#### macOS Kiosk
- System Preferences → Security & Privacy → Kiosk Mode
- Or use third-party kiosk apps

## Usage

### Starting a Display

1. **Via Setup Wizard:**
   - Open `/display` route
   - Enter Display ID
   - Enter API URL
   - Click Configure
   - Display starts immediately

2. **Via Direct URL:**
   - Use URL with parameters: `/display?displayId=1&apiUrl=...`
   - Display loads and starts immediately

3. **Via Saved Configuration:**
   - If previously configured, just open `/display`
   - Display loads saved settings and starts

### Display Controls

**Header Controls (Auto-hide after 10s inactivity):**
- **Status Indicator**: Shows Online/Offline with color coding
- **Fullscreen Button**: Toggle fullscreen mode
- **Exit Button**: Exit display mode and return to management UI
- **Clock**: Current time display

**Keyboard Shortcuts:**
- `F11` or `F`: Toggle fullscreen (browser-dependent)
- `Esc`: Exit fullscreen
- `Ctrl+Q`: Quit application (if in kiosk)
- `Right-click` → Settings (in some browsers)

### Managing Content

**From Management Dashboard:**
1. Create content in "Content Management" panel
2. Submit for approval in "Approval Workflow"
3. Approve content
4. Schedule on desired displays in "Scheduling" panel
5. Content automatically displays on target displays

**Display Behavior:**
- Polls API every 5 seconds for current content
- Automatically switches when scheduled content changes
- Shows emergency messages immediately when activated
- Falls back to "No Scheduled Content" screen if no content

## API Integration

### Endpoints Used

```
GET  /api/v1/signage/displays/{displayId}/current-content
GET  /api/v1/signage/emergency-messages?display_id={displayId}
POST /api/v1/signage/displays/{displayId}/heartbeat
POST /api/v1/signage/analytics/event?display_id={displayId}&content_id={contentId}&event_type={type}
GET  /api/v1/signage/displays/{displayId}
```

### Error Handling

**Connection Failures:**
- Automatic retry with exponential backoff (1s, 2s, 4s)
- Maximum 3 retries per request
- Falls back to cached content if available
- Shows offline indicator

**Invalid Configuration:**
- Check if Display ID exists in backend
- Verify API URL is correct
- Check network connectivity
- Review browser console for errors

**Content Rendering Errors:**
- Invalid HTML shows error message
- Missing images display placeholder
- Video errors show fallback
- Always maintains some display output

## Analytics & Monitoring

### Events Tracked

**Display Events:**
- Heartbeat (every 30 seconds)
- Content view start
- Content view end
- Emergency message display

**Analytics Endpoints:**
- Track view start/end for engagement
- Monitor display uptime
- Measure content exposure
- Calculate engagement rates

### Monitoring Display Health

**From Management Dashboard:**
1. Navigate to "Signage Control Center"
2. Check "System Status" at top
3. View "Display Management" panel
4. Look for:
   - Online/Offline status
   - Last heartbeat time
   - Current content
   - Hardware status

## Offline Mode

### How It Works

1. **Online Mode:**
   - Fetches latest content every 5 seconds
   - Caches received content
   - Reports all events to API

2. **Offline Mode (No Internet):**
   - Uses cached content from last 5 minutes
   - Queues analytics events locally
   - Shows "Offline" indicator
   - Keeps displaying last known content
   - Automatically reconnects when internet returns

3. **Offline Content Cache:**
   - Last 30 minutes of content cached
   - Emergency messages cached
   - Display configuration cached

### Cache Statistics

View cache status in browser console:
```javascript
import { displayClientAPI } from '@/services/display-client-api';

// Get cache stats
const stats = displayClientAPI.getCacheStats();
console.log(stats);
// Output: { size: 3, entries: [url1, url2, url3] }

// Clear cache (if needed)
displayClientAPI.clearCache();
```

## Troubleshooting

### Display Shows "Loading content..."

**Causes:**
- API server is down
- Network connectivity issue
- Invalid API URL
- Display ID doesn't exist

**Solutions:**
1. Check network connectivity
2. Verify API URL is correct
3. Verify Display ID exists in backend
4. Check if API server is running
5. Review browser console for errors

### Display Shows "No scheduled content"

**Causes:**
- No content is scheduled for this display
- Scheduled content hasn't started yet
- All scheduled content has ended

**Solutions:**
1. Schedule content in management dashboard
2. Verify scheduled dates/times are correct
3. Check display is assigned to schedule
4. Verify display status is "active"

### Emergency Message Not Showing

**Causes:**
- Emergency message not activated
- Display doesn't match target
- Message deactivated elsewhere

**Solutions:**
1. Create new emergency message
2. Ensure "Apply to all displays" is checked if needed
3. Verify display_id if targeting specific display
4. Check message is marked "active"

### Display Offline Indicator Persistent

**Causes:**
- Network connectivity issue
- API server unreachable
- Firewall blocking requests

**Solutions:**
1. Check WiFi/Ethernet connection
2. Restart display hardware
3. Check firewall rules
4. Ping API server to verify connectivity
5. Check browser console for network errors

### Content Not Updating

**Causes:**
- Polling disabled
- API returning old content
- Schedule not properly set

**Solutions:**
1. Refresh browser (F5)
2. Clear browser cache
3. Verify schedule in management dashboard
4. Check if content is approved
5. Check display polling interval

## Performance Optimization

### Recommended Settings

**Polling Intervals:**
- Normal polling: 5 seconds
- Emergency check: 2 seconds
- Heartbeat: 30 seconds

**Cache Settings:**
- Online cache: 1 minute
- Offline cache: 5 minutes
- Content retention: 30 minutes

**Display Settings:**
- Brightness: 80-90% (depends on location)
- Refresh rate: 60Hz minimum
- Resolution: Adjust based on display

### Performance Tips

1. **Reduce API Calls:**
   - Increase polling interval if content changes rarely
   - Use longer content durations

2. **Improve Responsiveness:**
   - Use efficient image formats (WebP)
   - Minimize HTML/CSS complexity
   - Use server-side resizing for images

3. **Optimize Resources:**
   - Close other browser tabs
   - Disable unnecessary extensions
   - Use latest browser version

## Security Considerations

### API Security

**Authentication:**
- Display client API requests don't require authentication
- Display ID is public (visible in URL)
- API should be rate-limited per display

**HTTPS:**
- Use HTTPS for API URLs in production
- Mixed content warnings indicate security issues
- Verify SSL certificates

### Display Hardware Security

**Physical Security:**
- Consider hardware in secure locations
- Use device management solutions
- Enable BIOS password if possible
- Use full-disk encryption

**Software Security:**
- Keep browser updated
- Use OS security updates
- Disable unnecessary features
- Monitor for suspicious activity

## Advanced Configuration

### Custom Content Rendering

Edit `DisplayContentRenderer.tsx` to customize:
- Transition effects
- Animation timing
- Fallback styling
- Content behavior

### API Integration

Modify `display-client-api.ts` to:
- Change polling intervals
- Add retry logic
- Implement custom caching
- Add authentication if needed

### Header Customization

Edit `DisplayClientHeader.tsx` to:
- Add branding
- Change controls
- Modify status display
- Add custom indicators

## Deployment

### Single Display
1. Point browser to `/display?displayId=1&apiUrl=...`
2. Let display load and start running
3. Monitor via management dashboard

### Multiple Displays
1. Configure each display with unique displayId
2. Use management dashboard to schedule content
3. Monitor all displays from single dashboard
4. Use groups/branches for batch scheduling

### Scaling Considerations

- One instance per physical display
- Lightweight (minimal CPU/Memory)
- Independent failures (one display down ≠ all down)
- Easy to deploy/restart individual units

## Maintenance

### Regular Tasks

- Monitor display online status weekly
- Review content performance monthly
- Update browser software quarterly
- Check cache/storage periodically

### Troubleshooting Checklist

- [ ] Is display online?
- [ ] Is API server running?
- [ ] Is content scheduled?
- [ ] Is schedule active?
- [ ] Is display approved?
- [ ] Check browser console for errors
- [ ] Verify API URL
- [ ] Check network connectivity
- [ ] Try browser refresh
- [ ] Restart display hardware

## Support

For issues or questions:
1. Check this documentation
2. Review browser console (F12)
3. Check management dashboard status
4. Review backend API logs
5. Verify network connectivity

## Future Enhancements

- [ ] GPU acceleration for smoother animations
- [ ] WebGL content support
- [ ] Real-time content updates via WebSocket
- [ ] Touch interaction tracking
- [ ] Advanced caching strategies
- [ ] Machine learning for content optimization
- [ ] Mobile app for remote management
- [ ] Advanced security (OAuth, mTLS)
- [ ] Custom plugin system
- [ ] Multi-zone display support

---

**Version**: 1.0
**Last Updated**: 2026-02-05
**Status**: Production Ready
