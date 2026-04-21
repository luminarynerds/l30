# Unified System Monitoring Dashboard

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Frontend consolidation of 8 system monitoring admin pages into one dashboard

## Problem

System and monitoring settings are spread across 8 separate admin pages. An admin
checking on system health has to visit multiple pages to get a complete picture --
server status in one place, cache metrics in another, security config in a third.
There is no at-a-glance view of whether everything is running normally.

## Goal

One page at `/staff/admin/system` that shows system health at a glance with
green/red indicators. Click any card to drill into that section's full UI.

## Audience

Same as other dashboards -- small-library staff, ND-friendly, plain language.
Staff who need to answer "is everything working?" without understanding
infrastructure terminology.

## Architecture

### Landing: Dashboard Cards

The default view is a dashboard with 8 status cards in a responsive grid
(1 col mobile, 2 col tablet, 3 col desktop). Each card shows:

- Plain-language name and 1-2 sentence description
- System status badge (Healthy / Degraded / Down)
- Key metric summary (1-3 inline stats)
- Click-through to detail section

#### Cards

**1. System Health** (`#system-health`)
- Description: "Server health and dependency checks. Shows whether the database,
  cache, scheduler, and websockets are all responding."
- Status logic: Maps from `GET /api/v1/health/dashboard` `status` field --
  "healthy" = green, "degraded" = yellow, "unhealthy" = red
- Key metrics: Uptime, overall status, version
- Detail content: Full existing AdminSystemHealthPage content (dependency cards
  for PostgreSQL, Redis, APScheduler, WebSockets; cache status; scheduled jobs
  table; WS channel subscriptions). Includes auto-refresh toggle (15s interval).

**2. Performance Monitoring** (`#monitoring`)
- Description: "Performance metrics, error rates, and alert tracking.
  Shows how the system is performing right now."
- Status logic: Maps from `GET /api/v1/admin/monitoring/system-health` --
  healthy/degraded/unhealthy based on `status` field
- Key metrics: Error rate %, API p50 response time, cache hit rate %
- Detail content: Full existing AdminMonitoringPage content. Has 4 internal
  tabs: Health (metrics grid), Privacy (alerts list with acknowledge),
  Moderation (queue alerts), Settings (alert thresholds). Tabs become sub-tabs
  within the section.

**3. API Status** (`#api-status`)
- Description: "API endpoint health checks. Shows which endpoints are
  responding and how fast."
- Status logic: Derived from `GET /api/v1/api-status/endpoints` summary --
  all online = green, any offline = yellow, majority offline = red.
  Also checks `GET /api/v1/api-status/summary` for overall status.
- Key metrics: X online, X offline of Y total endpoints
- Detail content: Full existing AdminAPIStatusPage content (overall summary
  banner, endpoints list with method badges and response times).

**4. Cache Metrics** (`#cache`)
- Description: "Redis cache performance. Shows whether the cache is saving
  the database from extra work."
- Status logic: Redis connected + hit rate >= 70% = green,
  connected + hit rate >= 40% = yellow, disconnected or hit rate < 40% = red
- Key metrics: Hit rate %, memory usage, Redis connected/disconnected
- Detail content: Full existing AdminCacheMetricsPage content. Has 3 internal
  tabs: Overview (keyspace metrics, memory, eviction, health analysis),
  Prefixes (per-prefix hit rates, TTL distribution), Latency (GET/SET
  latency cards and details). Includes "Clear All Caches" action button
  with confirmation dialog.

**5. Storage** (`#storage`)
- Description: "Where uploaded files are stored. Choose between local
  disk or cloud storage (S3)."
- Status logic: Always green (configuration page, no live health check).
  Shows "Local" or "S3" as the status text instead.
- Key metrics: Current backend type (Local / S3)
- Detail content: Full existing AdminStorageSettingsPage content
  (SettingsFormPage with backend selector, local path or S3 bucket/region/
  endpoint fields). Uses `useConfigurationSection('storage')` hook.

**6. Security** (`#security`)
- Description: "Authentication and password rules. Controls how long
  sessions last and when accounts get locked."
- Status logic: Always green (configuration page). Could derive from
  whether settings are at recommended values.
- Key metrics: Token expiry (X min), lockout after X attempts,
  min password length
- Detail content: Full existing AdminSecuritySettingsPage content
  (SettingsFormPage with token config, account lockout, password policy
  summary). Uses `useConfigurationSection('security')` hook.

**7. Scheduler** (`#scheduler`)
- Description: "Background jobs that run automatically -- overdue notices,
  hold expiration, data cleanup. Controls when and how often they run."
- Status logic: Scheduler enabled = green, disabled = red. Could also
  check from system-health endpoint's scheduler check.
- Key metrics: Enabled/disabled, timezone, retry policy on/off
- Detail content: Full existing AdminSchedulerSettingsPage content
  (SettingsFormPage with general settings, retry policy, job alerting).
  Uses `useConfigurationSection('scheduler')` hook.

**8. Virus Scanning** (`#virus-scan`)
- Description: "Scans uploaded files for malware using ClamAV before
  accepting them into the system."
- Status logic: Scanning enabled = green, disabled = red. Fail-on-error
  disabled could show yellow.
- Key metrics: Enabled/disabled, fail-on-error on/off, connection type
- Detail content: Full existing AdminVirusScanSettingsPage content
  (SettingsFormPage with scanning policy toggles and ClamAV connection
  config). Uses `useConfigurationSection('virus_scan')` hook.

### Status Badges

Reuse the existing pattern from the Compliance Dashboard -- each card gets
a `SystemStatusBadge` component showing:

- **Healthy** -- green badge with check icon + "Healthy" text
- **Degraded** -- yellow/amber badge with warning icon + "Degraded" text
- **Down** -- red badge with X icon + "Down" text
- **Configured** -- blue/neutral badge for settings-only cards (Storage,
  Security, Scheduler, Virus Scanning) that have no live health endpoint

Color is never the sole indicator -- always icon + text + color.

### Navigation

Same hash-routing pattern as AI Settings and Compliance Dashboard:

- Dashboard is the default view at `/staff/admin/system`
- Clicking a card opens that section (detail content replaces card grid)
- "Back to System Dashboard" button at top-left returns to card grid
- URL updates with hash (`/staff/admin/system#cache`,
  `/staff/admin/system#security`, etc.) for bookmarking
- Browser back button works correctly
- Escape key returns to dashboard from any section

### Settings Hub Changes

`AdminSettingsHubPage` "System & Monitoring" category collapses from
8 items to 1:

```
{ label: "System & Monitoring",
  path: "/staff/admin/system",
  description: "System health, performance, cache, security, and background jobs" }
```

### Route Changes

Old routes redirect to the unified page with the appropriate hash:

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/system-health` | `/staff/admin/system#system-health` |
| `/staff/admin/monitoring` | `/staff/admin/system#monitoring` |
| `/staff/admin/api-status` | `/staff/admin/system#api-status` |
| `/staff/admin/cache` | `/staff/admin/system#cache` |
| `/staff/admin/storage` | `/staff/admin/system#storage` |
| `/staff/admin/security` | `/staff/admin/system#security` |
| `/staff/admin/scheduler` | `/staff/admin/system#scheduler` |
| `/staff/admin/virus-scan` | `/staff/admin/system#virus-scan` |

## Data Fetching Strategy

The dashboard landing page needs lightweight status data from multiple
endpoints. Use `Promise.allSettled` to fetch in parallel without blocking
on failures:

- `GET /api/v1/health/dashboard` -- system health + dependency checks
  (covers System Health card and partially Cache, Scheduler)
- `GET /api/v1/admin/monitoring/system-health` -- performance metrics
  (covers Monitoring card)
- `GET /api/v1/api-status/summary` -- API status overview
  (covers API Status card)
- `GET /api/v1/admin/cache/stats` -- cache metrics
  (covers Cache card)
- `GET /api/v1/admin/configuration/storage` -- storage config
- `GET /api/v1/admin/configuration/security` -- security config
- `GET /api/v1/admin/configuration/scheduler` -- scheduler config
- `GET /api/v1/admin/configuration/virus_scan` -- virus scan config

If any endpoint fails, that card shows "Unknown" status with a retry button.
Other cards still render normally.

## Accessibility & ND Requirements

Same as AI Settings and Compliance Dashboard (reuses SectionShell pattern):

### Spatial Consistency
- Dashboard cards always render in the same grid positions
- Back button is always top-left, same position in every section
- No layout shift when data loads (skeleton placeholders match final dimensions)

### Keyboard Navigation
- All cards, tabs, buttons, and form controls are keyboard-accessible
- Visible focus indicators on every interactive element
- Tab order follows visual reading order
- Escape key returns from section to dashboard
- Arrow keys navigate within tab bars (for sections that have tabs)

### Screen Reader Support
- Dashboard uses `<nav aria-label="System monitoring settings">` landmark
- Each card section uses `<section aria-label="[card name]">`
- Status badges have `aria-label` (e.g., "System status: Healthy")
- Tab panels in Monitoring and Cache sections use proper ARIA roles
- Loading states announced with `aria-live="polite"`

### Color Independence
- Status badges use color + icon + text (never color alone)
- All metrics use text labels, not just colored numbers

### Cognitive Load
- 8 cards on dashboard (one per section, consistent grid)
- Descriptions use short sentences and common words
- Destructive actions (clear cache) require confirmation dialog
- Settings-only pages keep their existing SettingsFormPage layout

## Component Reuse

### Reused from AI Settings
- `SectionShell` -- back button + tab navigation wrapper (update back
  button text from "Back to AI Dashboard" to accept a prop)

### New Components
- `components/admin/system-monitoring/SystemDashboard.tsx` -- card grid
  landing with parallel data fetching
- `components/admin/system-monitoring/SystemStatusCard.tsx` -- individual
  dashboard card (similar to AIStatusCard/ComplianceStatusCard but with
  system status badge instead of locality/compliance badge)
- `components/admin/system-monitoring/SystemStatusBadge.tsx` -- green/
  yellow/red badge component

### 8 Section Wrappers (lazy-loaded)
- `components/admin/system-monitoring/SystemHealthSection.tsx` --
  wraps existing AdminSystemHealthPage content
- `components/admin/system-monitoring/MonitoringSection.tsx` --
  wraps existing AdminMonitoringPage content (keeps 4 internal tabs)
- `components/admin/system-monitoring/ApiStatusSection.tsx` --
  wraps existing AdminAPIStatusPage content
- `components/admin/system-monitoring/CacheMetricsSection.tsx` --
  wraps existing AdminCacheMetricsPage content (keeps 3 internal tabs)
- `components/admin/system-monitoring/StorageSection.tsx` --
  wraps existing AdminStorageSettingsPage content
- `components/admin/system-monitoring/SecuritySection.tsx` --
  wraps existing AdminSecuritySettingsPage content
- `components/admin/system-monitoring/SchedulerSection.tsx` --
  wraps existing AdminSchedulerSettingsPage content
- `components/admin/system-monitoring/VirusScanSection.tsx` --
  wraps existing AdminVirusScanSettingsPage content

### New Page
- `pages/AdminSystemDashboardPage.tsx` -- unified page with dashboard
  + hash-based section routing (follows AdminAISettingsPage pattern)

### Modified
- `AdminSettingsHubPage.tsx` -- collapse 8 items to 1
- `SectionShell.tsx` -- make back button text configurable via prop
  (currently hardcoded to "Back to AI Dashboard")

### Route Files Modified
- `routes/AdminRoutes.tsx` -- add new route, add 8 redirects

### Deleted (after redirects are in place)
- `AdminSystemHealthPage.tsx` (525 lines)
- `AdminMonitoringPage.tsx` (554 lines)
- `AdminAPIStatusPage.tsx` (300 lines)
- `AdminCacheMetricsPage.tsx` (821 lines)
- `AdminStorageSettingsPage.tsx` (123 lines)
- `AdminSecuritySettingsPage.tsx` (154 lines)
- `AdminSchedulerSettingsPage.tsx` (226 lines)
- `AdminVirusScanSettingsPage.tsx` (103 lines)

## API Endpoints (all existing, no changes)

| Endpoint | Used by | Method |
|----------|---------|--------|
| `/api/v1/health/dashboard` | System Health | GET |
| `/api/v1/admin/monitoring/system-health` | Monitoring | GET |
| `/api/v1/admin/monitoring/privacy-alerts` | Monitoring | GET |
| `/api/v1/admin/monitoring/moderation-queue-status` | Monitoring | GET |
| `/api/v1/admin/monitoring/thresholds` | Monitoring | GET |
| `/api/v1/admin/monitoring/privacy-alerts/:id/acknowledge` | Monitoring | POST |
| `/api/v1/api-status/endpoints` | API Status | GET |
| `/api/v1/api-status/summary` | API Status | GET |
| `/api/v1/admin/cache/stats` | Cache Metrics | GET |
| `/api/v1/admin/cache/evict` | Cache Metrics | POST |
| `useConfigurationSection('storage')` | Storage | GET/PUT |
| `useConfigurationSection('security')` | Security | GET/PUT |
| `useConfigurationSection('scheduler')` | Scheduler | GET/PUT |
| `useConfigurationSection('virus_scan')` | Virus Scanning | GET/PUT |

## Out of Scope

- Backend API changes (all existing endpoints stay the same)
- Adding new monitoring features or health checks
- Changing what any setting does (only changing where settings live)
- Real-time WebSocket-based status updates (current polling is fine)
- Combining cache metrics with the system health cache check
  (they use different endpoints and show different data)
