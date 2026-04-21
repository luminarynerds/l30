# System Monitoring Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Consolidate 8 system monitoring admin pages into a single dashboard at `/staff/admin/system`.
**Architecture:** Same pattern as AI Settings and Compliance dashboards.
**Tech Stack:** React, TypeScript, React Router (hash routing), SectionShell, lucide-react.

**Spec:** `docs/superpowers/specs/2026-04-21-system-monitoring-dashboard-design.md`

---

## File Map

### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/system-monitoring/SystemStatusBadge.tsx` | Health badge: Healthy/Degraded/Down/Configured |
| `frontend/src/components/admin/system-monitoring/SystemStatusCard.tsx` | Dashboard card with health badge + key metrics |
| `frontend/src/components/admin/system-monitoring/SystemDashboard.tsx` | Card grid landing with parallel status fetching |
| `frontend/src/components/admin/system-monitoring/SystemHealthSection.tsx` | Wraps AdminSystemHealthPage content |
| `frontend/src/components/admin/system-monitoring/MonitoringSection.tsx` | Wraps AdminMonitoringPage content (4 internal tabs) |
| `frontend/src/components/admin/system-monitoring/ApiStatusSection.tsx` | Wraps AdminAPIStatusPage content |
| `frontend/src/components/admin/system-monitoring/CacheMetricsSection.tsx` | Wraps AdminCacheMetricsPage content (3 internal tabs) |
| `frontend/src/components/admin/system-monitoring/StorageSection.tsx` | Wraps AdminStorageSettingsPage content |
| `frontend/src/components/admin/system-monitoring/SecuritySection.tsx` | Wraps AdminSecuritySettingsPage content |
| `frontend/src/components/admin/system-monitoring/SchedulerSection.tsx` | Wraps AdminSchedulerSettingsPage content |
| `frontend/src/components/admin/system-monitoring/VirusScanSection.tsx` | Wraps AdminVirusScanSettingsPage content |
| `frontend/src/pages/AdminSystemDashboardPage.tsx` | Unified page: dashboard + hash routing + lazy loading |

### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Collapse 8 items to 1 in "System & Monitoring" |
| `frontend/src/routes/AdminRoutes.tsx` | Add new route, replace 8 old routes with redirects |

### Deleted Files (Task 8, after verification)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/AdminSystemHealthPage.tsx` (525 lines) | SystemHealthSection |
| `frontend/src/pages/AdminMonitoringPage.tsx` (554 lines) | MonitoringSection |
| `frontend/src/pages/AdminAPIStatusPage.tsx` (300 lines) | ApiStatusSection |
| `frontend/src/pages/AdminCacheMetricsPage.tsx` (821 lines) | CacheMetricsSection |
| `frontend/src/pages/AdminStorageSettingsPage.tsx` (123 lines) | StorageSection |
| `frontend/src/pages/AdminSecuritySettingsPage.tsx` (154 lines) | SecuritySection |
| `frontend/src/pages/AdminSchedulerSettingsPage.tsx` (226 lines) | SchedulerSection |
| `frontend/src/pages/AdminVirusScanSettingsPage.tsx` (103 lines) | VirusScanSection |

---

## Task 1: SystemStatusBadge Component

**Files:**
- Create: `frontend/src/components/admin/system-monitoring/SystemStatusBadge.tsx`

- [ ] **Step 1: Create SystemStatusBadge**

Same pattern as `ComplianceStatusBadge` but with system health statuses.

```tsx
import { CheckCircle, AlertTriangle, XCircle, Settings } from 'lucide-react'

type SystemStatus = 'healthy' | 'degraded' | 'down' | 'configured'

interface SystemStatusBadgeProps {
  status: SystemStatus
  label?: string
  className?: string
}

const CONFIG: Record<SystemStatus, { icon: typeof CheckCircle; defaultLabel: string; ariaLabel: string; classes: string }> = {
  healthy: {
    icon: CheckCircle,
    defaultLabel: 'Healthy',
    ariaLabel: 'System is operating normally',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  degraded: {
    icon: AlertTriangle,
    defaultLabel: 'Degraded',
    ariaLabel: 'System is experiencing issues',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
  down: {
    icon: XCircle,
    defaultLabel: 'Down',
    ariaLabel: 'System is not responding',
    classes: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800',
  },
  configured: {
    icon: Settings,
    defaultLabel: 'Configured',
    ariaLabel: 'Settings page, no live health check',
    classes: 'bg-earth-50 text-earth-600 border-earth-200 dark:bg-earth-800/30 dark:text-earth-300 dark:border-earth-700',
  },
}

export type { SystemStatus }

export function SystemStatusBadge({ status, label, className = '' }: SystemStatusBadgeProps) {
  const { icon: Icon, defaultLabel, ariaLabel, classes } = CONFIG[status]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={ariaLabel}
      role="status"
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label || defaultLabel}
    </span>
  )
}
```

Note: The `label` prop override allows Storage to show "Local" or "S3" instead of generic "Configured", and Scheduler/Virus Scan to show "Enabled"/"Disabled".

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'SystemStatusBadge' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/system-monitoring/SystemStatusBadge.tsx
git commit -m "feat: add SystemStatusBadge component"
```

---

## Task 2: SystemStatusCard Component

**Files:**
- Create: `frontend/src/components/admin/system-monitoring/SystemStatusCard.tsx`

- [ ] **Step 1: Create SystemStatusCard**

Same pattern as `ComplianceStatusCard` but uses `SystemStatusBadge` and shows key metrics instead of action items.

```tsx
import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { SystemStatusBadge, type SystemStatus } from './SystemStatusBadge'

interface KeyMetric {
  label: string
  value: string
}

interface SystemStatusCardProps {
  id: string
  icon: ReactNode
  title: string
  description: string
  status: SystemStatus
  statusLabel?: string
  metrics: KeyMetric[]
  onClick: (id: string) => void
}

export function SystemStatusCard({
  id,
  icon,
  title,
  description,
  status,
  statusLabel,
  metrics,
  onClick,
}: SystemStatusCardProps) {
  return (
    <button
      onClick={() => onClick(id)}
      className="w-full text-left bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-lsc-orange/50 dark:hover:border-lsc-orange/50 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 focus:ring-offset-2 dark:focus:ring-offset-earth-900 group"
      aria-label={`${title}. ${description}. Click to view details.`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg" aria-hidden="true">
            {icon}
          </div>
          <div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3>
            <SystemStatusBadge status={status} label={statusLabel} className="mt-1" />
          </div>
        </div>
        <ChevronRight
          className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30 group-hover:text-lsc-orange transition-colors flex-shrink-0 mt-1"
          aria-hidden="true"
        />
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
        {description}
      </p>
      {metrics.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {metrics.map((m) => (
            <span key={m.label} className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">{m.value}</span>{' '}{m.label}
            </span>
          ))}
        </div>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'SystemStatusCard' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/system-monitoring/SystemStatusCard.tsx
git commit -m "feat: add SystemStatusCard component"
```

---

## Task 3: SystemDashboard Component

**Files:**
- Create: `frontend/src/components/admin/system-monitoring/SystemDashboard.tsx`

- [ ] **Step 1: Create SystemDashboard**

Fetches lightweight status from 8 endpoints using `Promise.allSettled`. Each card computes its status from the response. Failed endpoints show card with default/fallback values.

```tsx
import { useEffect, useState } from 'react'
import {
  Activity, BarChart3, Server, Database, HardDrive, Shield, Clock, ShieldCheck,
} from 'lucide-react'
import { API_BASE } from '@/api/types'
import { useAuth } from '@/contexts/AuthContext'
import { SystemStatusCard } from './SystemStatusCard'
import type { SystemStatus } from './SystemStatusBadge'

export type SectionId = 'system-health' | 'monitoring' | 'api-status' | 'cache' | 'storage' | 'security' | 'scheduler' | 'virus-scan'

interface DashboardData {
  // System Health
  systemStatus: SystemStatus
  uptime: string
  version: string
  // Monitoring
  monitoringStatus: SystemStatus
  errorRate: string
  p50: string
  cacheHitRate: string
  // API Status
  apiStatus: SystemStatus
  onlineCount: number
  offlineCount: number
  totalEndpoints: number
  // Cache
  cacheStatus: SystemStatus
  cacheHitPercent: string
  cacheMemory: string
  redisConnected: boolean
  // Storage
  storageBackend: string
  // Security
  tokenExpiry: number
  lockoutAttempts: number
  passwordMinLength: number
  // Scheduler
  schedulerEnabled: boolean
  schedulerTimezone: string
  retryEnabled: boolean
  // Virus Scan
  virusScanEnabled: boolean
  failOnError: boolean
}

const EMPTY: DashboardData = {
  systemStatus: 'healthy',
  uptime: '--',
  version: '--',
  monitoringStatus: 'healthy',
  errorRate: '--',
  p50: '--',
  cacheHitRate: '--',
  apiStatus: 'healthy',
  onlineCount: 0,
  offlineCount: 0,
  totalEndpoints: 0,
  cacheStatus: 'healthy',
  cacheHitPercent: '--',
  cacheMemory: '--',
  redisConnected: true,
  storageBackend: 'local',
  tokenExpiry: 15,
  lockoutAttempts: 5,
  passwordMinLength: 10,
  schedulerEnabled: true,
  schedulerTimezone: 'UTC',
  retryEnabled: true,
  virusScanEnabled: true,
  failOnError: true,
}

interface SystemDashboardProps {
  onSelectSection: (id: SectionId) => void
}

async function fetchJson(url: string, token: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  if (days > 0) return `${days}d ${hours}h`
  const mins = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${mins}m`
}

export function SystemDashboard({ onSelectSection }: SystemDashboardProps) {
  const { token } = useAuth()
  const [data, setData] = useState<DashboardData>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    const load = async () => {
      const d = { ...EMPTY }
      const results = await Promise.allSettled([
        fetchJson(`${API_BASE}/health/dashboard`, token),              // 0: system health
        fetchJson(`${API_BASE}/admin/monitoring/system-health`, token), // 1: monitoring
        fetchJson(`${API_BASE}/api-status/summary`, token),            // 2: api status
        fetchJson(`${API_BASE}/admin/cache/stats`, token),             // 3: cache
        fetchJson(`${API_BASE}/admin/configuration/storage`, token),   // 4: storage
        fetchJson(`${API_BASE}/admin/configuration/security`, token),  // 5: security
        fetchJson(`${API_BASE}/admin/configuration/scheduler`, token), // 6: scheduler
        fetchJson(`${API_BASE}/admin/configuration/virus_scan`, token),// 7: virus scan
      ])

      // System Health
      if (results[0].status === 'fulfilled') {
        const r = results[0].value
        const s = r.status?.toLowerCase() ?? 'healthy'
        d.systemStatus = s === 'unhealthy' ? 'down' : s === 'degraded' ? 'degraded' : 'healthy'
        d.uptime = r.uptime_seconds ? formatUptime(r.uptime_seconds) : '--'
        d.version = r.version ?? '--'
      }

      // Performance Monitoring
      if (results[1].status === 'fulfilled') {
        const r = results[1].value
        const cur = r.current ?? r
        const s = (cur.status ?? 'healthy').toLowerCase()
        d.monitoringStatus = s === 'unhealthy' ? 'down' : s === 'degraded' ? 'degraded' : 'healthy'
        d.errorRate = cur.error_rate_percent != null ? `${cur.error_rate_percent.toFixed(1)}%` : '--'
        d.p50 = cur.api_response_p50_ms != null ? `${Math.round(cur.api_response_p50_ms)}ms` : '--'
        d.cacheHitRate = cur.cache_hit_rate_percent != null ? `${cur.cache_hit_rate_percent.toFixed(0)}%` : '--'
      }

      // API Status
      if (results[2].status === 'fulfilled') {
        const r = results[2].value
        d.onlineCount = r.monitored_endpoints ?? r.online ?? 0
        d.offlineCount = r.offline ?? 0
        d.totalEndpoints = r.monitored_endpoints ?? (d.onlineCount + d.offlineCount)
        if (d.offlineCount > d.totalEndpoints / 2) d.apiStatus = 'down'
        else if (d.offlineCount > 0) d.apiStatus = 'degraded'
        else d.apiStatus = 'healthy'
      }

      // Cache
      if (results[3].status === 'fulfilled') {
        const r = results[3].value
        const redis = r.redis ?? r
        const connected = redis.connected !== false
        const hitRate = r.app_metrics?.keyspace?.hit_rate_percent ?? redis.keyspace?.hit_rate_percent ?? 0
        d.redisConnected = connected
        d.cacheHitPercent = `${hitRate.toFixed(0)}%`
        d.cacheMemory = redis.memory?.used ?? '--'
        if (!connected || hitRate < 40) d.cacheStatus = 'down'
        else if (hitRate < 70) d.cacheStatus = 'degraded'
        else d.cacheStatus = 'healthy'
      }

      // Storage (configuration endpoint returns {value: {...}})
      if (results[4].status === 'fulfilled') {
        const r = results[4].value?.value ?? results[4].value
        d.storageBackend = r.storage_backend ?? 'local'
      }

      // Security
      if (results[5].status === 'fulfilled') {
        const r = results[5].value?.value ?? results[5].value
        d.tokenExpiry = r.access_token_expire_minutes ?? 15
        d.lockoutAttempts = r.max_login_attempts ?? 5
        d.passwordMinLength = r.password_min_length ?? 10
      }

      // Scheduler
      if (results[6].status === 'fulfilled') {
        const r = results[6].value?.value ?? results[6].value
        d.schedulerEnabled = r.scheduler_enabled !== false
        d.schedulerTimezone = r.scheduler_timezone ?? 'UTC'
        d.retryEnabled = r.scheduler_retry_enabled !== false
      }

      // Virus Scan
      if (results[7].status === 'fulfilled') {
        const r = results[7].value?.value ?? results[7].value
        d.virusScanEnabled = r.virus_scan_enabled !== false
        d.failOnError = r.virus_scan_fail_on_error !== false
      }

      setData(d)
      setLoading(false)
    }
    void load()
  }, [token])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading system dashboard">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-44 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        ))}
      </div>
    )
  }

  const cards: {
    id: SectionId
    icon: React.ReactNode
    title: string
    description: string
    status: SystemStatus
    statusLabel?: string
    metrics: { label: string; value: string }[]
  }[] = [
    {
      id: 'system-health',
      icon: <Activity className="w-5 h-5 text-lsc-orange" />,
      title: 'System Health',
      description: 'Server health and dependency checks. Shows whether the database, cache, scheduler, and websockets are all responding.',
      status: data.systemStatus,
      metrics: [
        { label: 'uptime', value: data.uptime },
        { label: 'version', value: data.version },
      ],
    },
    {
      id: 'monitoring',
      icon: <BarChart3 className="w-5 h-5 text-lsc-orange" />,
      title: 'Performance Monitoring',
      description: 'Performance metrics, error rates, and alert tracking. Shows how the system is performing right now.',
      status: data.monitoringStatus,
      metrics: [
        { label: 'error rate', value: data.errorRate },
        { label: 'p50', value: data.p50 },
        { label: 'cache hit', value: data.cacheHitRate },
      ],
    },
    {
      id: 'api-status',
      icon: <Server className="w-5 h-5 text-lsc-orange" />,
      title: 'API Status',
      description: 'API endpoint health checks. Shows which endpoints are responding and how fast.',
      status: data.apiStatus,
      metrics: [
        { label: 'online', value: String(data.onlineCount - data.offlineCount) },
        { label: 'offline', value: String(data.offlineCount) },
        { label: 'total', value: String(data.totalEndpoints) },
      ],
    },
    {
      id: 'cache',
      icon: <Database className="w-5 h-5 text-lsc-orange" />,
      title: 'Cache Metrics',
      description: 'Redis cache performance. Shows whether the cache is saving the database from extra work.',
      status: data.cacheStatus,
      metrics: [
        { label: 'hit rate', value: data.cacheHitPercent },
        { label: 'memory', value: data.cacheMemory },
        { label: '', value: data.redisConnected ? 'Connected' : 'Disconnected' },
      ],
    },
    {
      id: 'storage',
      icon: <HardDrive className="w-5 h-5 text-lsc-orange" />,
      title: 'Storage',
      description: 'Where uploaded files are stored. Choose between local disk or cloud storage (S3).',
      status: 'configured',
      statusLabel: data.storageBackend === 's3' ? 'S3' : 'Local',
      metrics: [
        { label: 'backend', value: data.storageBackend === 's3' ? 'Amazon S3' : 'Local Filesystem' },
      ],
    },
    {
      id: 'security',
      icon: <Shield className="w-5 h-5 text-lsc-orange" />,
      title: 'Security',
      description: 'Authentication and password rules. Controls how long sessions last and when accounts get locked.',
      status: 'configured',
      metrics: [
        { label: 'token expiry', value: `${data.tokenExpiry}m` },
        { label: 'lockout after', value: `${data.lockoutAttempts} attempts` },
        { label: 'min password', value: `${data.passwordMinLength} chars` },
      ],
    },
    {
      id: 'scheduler',
      icon: <Clock className="w-5 h-5 text-lsc-orange" />,
      title: 'Scheduler',
      description: 'Background jobs that run automatically -- overdue notices, hold expiration, data cleanup.',
      status: data.schedulerEnabled ? 'healthy' : 'down',
      statusLabel: data.schedulerEnabled ? 'Enabled' : 'Disabled',
      metrics: [
        { label: 'timezone', value: data.schedulerTimezone },
        { label: 'retry', value: data.retryEnabled ? 'On' : 'Off' },
      ],
    },
    {
      id: 'virus-scan',
      icon: <ShieldCheck className="w-5 h-5 text-lsc-orange" />,
      title: 'Virus Scanning',
      description: 'Scans uploaded files for malware using ClamAV before accepting them into the system.',
      status: data.virusScanEnabled ? 'healthy' : 'down',
      statusLabel: data.virusScanEnabled ? 'Enabled' : 'Disabled',
      metrics: [
        { label: 'fail on error', value: data.failOnError ? 'On' : 'Off' },
      ],
    },
  ]

  return (
    <nav aria-label="System monitoring settings">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card) => (
          <SystemStatusCard
            key={card.id}
            id={card.id}
            icon={card.icon}
            title={card.title}
            description={card.description}
            status={card.status}
            statusLabel={card.statusLabel}
            metrics={card.metrics}
            onClick={onSelectSection as (id: string) => void}
          />
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'SystemDashboard' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/system-monitoring/
git commit -m "feat: add SystemDashboard with status cards and parallel data fetching"
```

---

## Task 4: Build 8 Section Wrappers

Each section wrapper ports content from the old standalone page into a `SectionShell`-based component. Same approach as AI Settings and Compliance sections.

**Files:**
- Create: `frontend/src/components/admin/system-monitoring/SystemHealthSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/MonitoringSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/ApiStatusSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/CacheMetricsSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/StorageSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/SecuritySection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/SchedulerSection.tsx`
- Create: `frontend/src/components/admin/system-monitoring/VirusScanSection.tsx`

Each wrapper follows this pattern:
1. Accept `onBack: () => void` prop
2. Port data-fetching and state from the old standalone page
3. Render `SectionShell` from `../ai-settings/SectionShell` with `backLabel="Back to System Dashboard"`
4. Drop `AdminShell` wrapper, auth guards, and navigation logic (the parent page handles those)

### Pages with live health data (port data-fetching inline)

- [ ] **Step 1: Create SystemHealthSection.tsx**

Port from `AdminSystemHealthPage.tsx` (525 lines). Uses `api` client and `API_BASE` to fetch `/health/dashboard`. Shows dependency cards (PostgreSQL, Redis, APScheduler, WebSockets), cache status, scheduled jobs table, WS channel subscriptions. Has auto-refresh toggle (15s interval). Uses `HealthChip` from `@/components/admin`.

Render `SectionShell` with tabs:
- `{ id: 'dependencies', label: 'Dependencies', icon: Activity }`
- `{ id: 'scheduler', label: 'Scheduler', icon: Clock }`
- `{ id: 'websockets', label: 'WebSockets', icon: Radio }`

Section title: "System Health"
Section description: "Server health and dependency checks. Shows whether the database, cache, scheduler, and websockets are all responding."

Port the entire page's state, effects, and JSX. Drop `AdminShell` wrapper, `useNavigate`, and auth guard. Keep the auto-refresh toggle and `HealthChip` usage. The dependency cards, scheduled jobs table, and WS details become tab content.

- [ ] **Step 2: Create MonitoringSection.tsx**

Port from `AdminMonitoringPage.tsx` (554 lines). Uses `fetch` with local `API_BASE` for `/admin/monitoring/system-health`, `/admin/monitoring/privacy-alerts`, `/admin/monitoring/moderation-queue-status`, `/admin/monitoring/thresholds`. Has 4 internal view modes: health, privacy, moderation, settings.

Render `SectionShell` with tabs:
- `{ id: 'health', label: 'Health', icon: Activity }`
- `{ id: 'privacy', label: 'Privacy', icon: Eye }`
- `{ id: 'moderation', label: 'Moderation', icon: Bell }`
- `{ id: 'settings', label: 'Settings', icon: Settings }`

Section title: "Performance Monitoring"
Section description: "Performance metrics, error rates, and alert tracking. Shows how the system is performing right now."

Map the old `viewMode` state to SectionShell's `activeTab`. The existing inline tab switching (`viewMode === 'health'` etc.) becomes the `children(activeTab)` render function, switching on the tab id.

- [ ] **Step 3: Create ApiStatusSection.tsx**

Port from `AdminAPIStatusPage.tsx` (300 lines). Uses `fetch` with local `API_BASE` for `/api-status/endpoints` and `/api-status/summary`. Single view, no internal tabs.

Render `SectionShell` with a single tab:
- `{ id: 'endpoints', label: 'Endpoints', icon: Server }`

Section title: "API Status"
Section description: "API endpoint health checks. Shows which endpoints are responding and how fast."

- [ ] **Step 4: Create CacheMetricsSection.tsx**

Port from `AdminCacheMetricsPage.tsx` (821 lines). Uses `api` client and `API_BASE` for `/admin/cache/stats` and `/admin/cache/evict`. Has 3 internal view modes: overview, prefixes, latency. Includes "Clear All Caches" action with `ConfirmDialog`.

Render `SectionShell` with tabs:
- `{ id: 'overview', label: 'Overview', icon: BarChart3 }`
- `{ id: 'prefixes', label: 'Prefixes', icon: Database }`
- `{ id: 'latency', label: 'Latency', icon: Layers }`

Section title: "Cache Metrics"
Section description: "Redis cache performance. Shows whether the cache is saving the database from extra work."

Map the old `viewMode` state to SectionShell tabs.

### Pages using `useConfigurationSection` (simpler wrappers)

These pages use `SettingsFormPage` with `useConfigurationSection`. The wrapper renders the existing `SettingsFormPage` content inside a SectionShell with a single tab.

- [ ] **Step 5: Create StorageSection.tsx**

Port from `AdminStorageSettingsPage.tsx` (123 lines). Uses `useConfigurationSection('storage')`.

Render `SectionShell` with a single tab:
- `{ id: 'config', label: 'Configuration', icon: HardDrive }`

Section title: "Storage"
Section description: "Where uploaded files are stored. Choose between local disk or cloud storage (S3)."

Port the `useConfigurationSection` hook call, config interface, defaults, and the `SettingsFormPage` JSX. Replace the top-level `SettingsFormPage` shell props (title, icon) since SectionShell handles the header. Keep the inner `SettingsCard`, `SettingsGrid`, field components, and save handler.

- [ ] **Step 6: Create SecuritySection.tsx**

Port from `AdminSecuritySettingsPage.tsx` (154 lines). Uses `useConfigurationSection('security')`.

Render `SectionShell` with a single tab:
- `{ id: 'config', label: 'Configuration', icon: Shield }`

Section title: "Security"
Section description: "Authentication and password rules. Controls how long sessions last and when accounts get locked."

- [ ] **Step 7: Create SchedulerSection.tsx**

Port from `AdminSchedulerSettingsPage.tsx` (226 lines). Uses `useConfigurationSection('scheduler')`.

Render `SectionShell` with a single tab:
- `{ id: 'config', label: 'Configuration', icon: Clock }`

Section title: "Scheduler"
Section description: "Background jobs that run automatically -- overdue notices, hold expiration, data cleanup."

- [ ] **Step 8: Create VirusScanSection.tsx**

Port from `AdminVirusScanSettingsPage.tsx` (103 lines). Uses `useConfigurationSection('virus_scan')`.

Render `SectionShell` with a single tab:
- `{ id: 'config', label: 'Configuration', icon: ShieldCheck }`

Section title: "Virus Scanning"
Section description: "Scans uploaded files for malware using ClamAV before accepting them into the system."

- [ ] **Step 9: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'system-monitoring/' | head -20`
Expected: No errors in system-monitoring components.

- [ ] **Step 10: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/system-monitoring/
git commit -m "feat: add 8 section wrappers for system monitoring dashboard"
```

---

## Task 5: AdminSystemDashboardPage

**Files:**
- Create: `frontend/src/pages/AdminSystemDashboardPage.tsx`

- [ ] **Step 1: Create the unified page**

Same pattern as `AdminComplianceDashboardPage.tsx`: reads URL hash, shows dashboard or lazy-loaded section.

```tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Activity, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { SystemDashboard, type SectionId } from '../components/admin/system-monitoring/SystemDashboard'

const SystemHealthSection = lazy(() =>
  import('../components/admin/system-monitoring/SystemHealthSection').then(m => ({ default: m.SystemHealthSection }))
)
const MonitoringSection = lazy(() =>
  import('../components/admin/system-monitoring/MonitoringSection').then(m => ({ default: m.MonitoringSection }))
)
const ApiStatusSection = lazy(() =>
  import('../components/admin/system-monitoring/ApiStatusSection').then(m => ({ default: m.ApiStatusSection }))
)
const CacheMetricsSection = lazy(() =>
  import('../components/admin/system-monitoring/CacheMetricsSection').then(m => ({ default: m.CacheMetricsSection }))
)
const StorageSection = lazy(() =>
  import('../components/admin/system-monitoring/StorageSection').then(m => ({ default: m.StorageSection }))
)
const SecuritySection = lazy(() =>
  import('../components/admin/system-monitoring/SecuritySection').then(m => ({ default: m.SecuritySection }))
)
const SchedulerSection = lazy(() =>
  import('../components/admin/system-monitoring/SchedulerSection').then(m => ({ default: m.SchedulerSection }))
)
const VirusScanSection = lazy(() =>
  import('../components/admin/system-monitoring/VirusScanSection').then(m => ({ default: m.VirusScanSection }))
)

const VALID_SECTIONS: SectionId[] = [
  'system-health', 'monitoring', 'api-status', 'cache',
  'storage', 'security', 'scheduler', 'virus-scan',
]

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminSystemDashboardPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState<SectionId | null>(
    parseSectionFromHash(location.hash)
  )

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  useEffect(() => {
    setActiveSection(parseSectionFromHash(location.hash))
  }, [location.hash])

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSection(id)
    navigate(`#${id}`, { replace: false })
  }, [navigate])

  const handleBack = useCallback(() => {
    setActiveSection(null)
    navigate('#', { replace: false })
  }, [navigate])

  const sectionMap: Record<SectionId, React.ReactNode> = {
    'system-health': <SystemHealthSection onBack={handleBack} />,
    monitoring: <MonitoringSection onBack={handleBack} />,
    'api-status': <ApiStatusSection onBack={handleBack} />,
    cache: <CacheMetricsSection onBack={handleBack} />,
    storage: <StorageSection onBack={handleBack} />,
    security: <SecuritySection onBack={handleBack} />,
    scheduler: <SchedulerSection onBack={handleBack} />,
    'virus-scan': <VirusScanSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="System Dashboard"
      {...(!activeSection && { subtitle: 'System health, performance, cache, security, and background jobs' })}
      {...(!activeSection && { icon: <Activity className="h-8 w-8" /> })}
      maxWidth="max-w-6xl"
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <SystemDashboard onSelectSection={handleSelectSection} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'SystemDashboardPage' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminSystemDashboardPage.tsx
git commit -m "feat: add AdminSystemDashboardPage with hash-based section routing"
```

---

## Task 6: Update Routes and Settings Hub

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Add lazy import for `AdminSystemDashboardPage`. Add new route. Replace old routes with redirects.

Add import:
```tsx
const AdminSystemDashboardPage = lazy(() => import('../pages/AdminSystemDashboardPage'))
```

Add new route (near existing admin routes):
```tsx
<Route path="system" element={<AdminAuth><AdminSystemDashboardPage /></AdminAuth>} />
```

Replace old routes (lines ~146-166) with redirects:
```tsx
<Route path="system-health" element={<Navigate to="/staff/admin/system#system-health" replace />} />
<Route path="monitoring" element={<Navigate to="/staff/admin/system#monitoring" replace />} />
<Route path="api-status" element={<Navigate to="/staff/admin/system#api-status" replace />} />
<Route path="cache" element={<Navigate to="/staff/admin/system#cache" replace />} />
<Route path="storage" element={<Navigate to="/staff/admin/system#storage" replace />} />
<Route path="security" element={<Navigate to="/staff/admin/system#security" replace />} />
<Route path="scheduler" element={<Navigate to="/staff/admin/system#scheduler" replace />} />
<Route path="virus-scan" element={<Navigate to="/staff/admin/system#virus-scan" replace />} />
```

Remove the 8 old lazy imports: `AdminAPIStatusPage`, `AdminSystemHealthPage`, `AdminMonitoringPage`, `AdminCacheMetricsPage`, `AdminSchedulerSettingsPage`, `AdminSecuritySettingsPage`, `AdminVirusScanSettingsPage`, `AdminStorageSettingsPage`.

Ensure `Navigate` is imported from `react-router-dom`.

- [ ] **Step 2: Update AdminSettingsHubPage.tsx**

Replace the "System & Monitoring" category (lines ~127-138). Collapse 8 items to 1:

```tsx
{
  title: "System & Monitoring",
  icon: Activity,
  items: [
    { label: "System Dashboard", path: "/staff/admin/system", description: "System health, performance, cache, security, and background jobs" },
  ],
},
```

- [ ] **Step 3: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'AdminRoutes|SettingsHub|SystemDashboard' | head -10`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add frontend/src/routes/AdminRoutes.tsx frontend/src/pages/AdminSettingsHubPage.tsx
git commit -m "feat: consolidate system monitoring routes and settings hub"
```

---

## Task 7: Build, Deploy, and Verify

- [ ] **Step 1: Full build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty && npm run build`
Expected: Clean build.

- [ ] **Step 2: Deploy**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d
```

- [ ] **Step 3: Verify dashboard**

- `/staff/admin/system` shows 8-card grid
- Click each card -- section opens with correct content
- Back button says "Back to System Dashboard" and returns to grid
- Old URLs redirect correctly:
  - `/staff/admin/system-health` -> `/staff/admin/system#system-health`
  - `/staff/admin/monitoring` -> `/staff/admin/system#monitoring`
  - `/staff/admin/api-status` -> `/staff/admin/system#api-status`
  - `/staff/admin/cache` -> `/staff/admin/system#cache`
  - `/staff/admin/storage` -> `/staff/admin/system#storage`
  - `/staff/admin/security` -> `/staff/admin/system#security`
  - `/staff/admin/scheduler` -> `/staff/admin/system#scheduler`
  - `/staff/admin/virus-scan` -> `/staff/admin/system#virus-scan`
- Settings hub shows single "System Dashboard" entry under "System & Monitoring"
- Escape key returns from section to dashboard
- Browser back button works

- [ ] **Step 4: Accessibility spot-check**

- Tab through all 8 dashboard cards -- focus indicators visible
- Press Enter on a card -- section opens
- Press Escape -- returns to dashboard
- Status badges show icon + text (not color-only)
- Key metrics are readable text, not color-coded numbers
- Skeleton loading matches final card dimensions
- Screen reader: cards announced with title + description

---

## Task 8: Delete Old Standalone Pages

Only after Task 7 verification passes.

**Files:**
- Delete: `frontend/src/pages/AdminSystemHealthPage.tsx` (525 lines)
- Delete: `frontend/src/pages/AdminMonitoringPage.tsx` (554 lines)
- Delete: `frontend/src/pages/AdminAPIStatusPage.tsx` (300 lines)
- Delete: `frontend/src/pages/AdminCacheMetricsPage.tsx` (821 lines)
- Delete: `frontend/src/pages/AdminStorageSettingsPage.tsx` (123 lines)
- Delete: `frontend/src/pages/AdminSecuritySettingsPage.tsx` (154 lines)
- Delete: `frontend/src/pages/AdminSchedulerSettingsPage.tsx` (226 lines)
- Delete: `frontend/src/pages/AdminVirusScanSettingsPage.tsx` (103 lines)

- [ ] **Step 1: Delete old pages**

```bash
cd /opt/l30
git rm frontend/src/pages/AdminSystemHealthPage.tsx
git rm frontend/src/pages/AdminMonitoringPage.tsx
git rm frontend/src/pages/AdminAPIStatusPage.tsx
git rm frontend/src/pages/AdminCacheMetricsPage.tsx
git rm frontend/src/pages/AdminStorageSettingsPage.tsx
git rm frontend/src/pages/AdminSecuritySettingsPage.tsx
git rm frontend/src/pages/AdminSchedulerSettingsPage.tsx
git rm frontend/src/pages/AdminVirusScanSettingsPage.tsx
```

- [ ] **Step 2: Verify build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'SystemHealth|Monitoring|APIStatus|CacheMetrics|StorageSettings|SecuritySettings|SchedulerSettings|VirusScan' | head -10`
Expected: No broken imports.

- [ ] **Step 3: Build and deploy**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d
```

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add -A
git commit -m "chore: remove 8 old standalone system monitoring pages"
```

---

## Task 9: Final Verification

- [ ] **Step 1: Full build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty && npm run build`
Expected: Clean build, no warnings related to system monitoring.

- [ ] **Step 2: Smoke test all 8 sections**

Navigate to each section and confirm:
1. System Health -- dependency cards, auto-refresh toggle, scheduled jobs table
2. Performance Monitoring -- 4 tabs (Health, Privacy, Moderation, Settings)
3. API Status -- endpoint list with method badges and response times
4. Cache Metrics -- 3 tabs (Overview, Prefixes, Latency), "Clear All Caches" button
5. Storage -- backend selector, local path or S3 fields, save works
6. Security -- token config, lockout settings, password policy, save works
7. Scheduler -- general settings, retry policy, job alerting, save works
8. Virus Scanning -- scanning toggles, ClamAV connection config, save works

- [ ] **Step 3: Commit any fixes**

```bash
cd /opt/l30 && git add -A
git commit -m "fix: final cleanup for system monitoring dashboard"
```
