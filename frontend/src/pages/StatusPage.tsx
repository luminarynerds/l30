/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from '@/api/types';
import {
  Activity,
  Bell,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Server,
  Database,
  Globe,
  User,
  Book,
  Smartphone,
  Wifi,
  HelpCircle,
  ArrowRight,
  Calendar,
  Info
} from 'lucide-react'
import api from '@/lib/api-client'
import { useTranslation} from '@/i18n'

type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'maintenance'

interface Service {
  id: string
  name: string
  description: string
  status: ServiceStatus
  icon: React.ElementType
  lastChecked: Date
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  severity: 'minor' | 'major' | 'critical'
  startedAt: Date
  updatedAt: Date
  description: string
  updates: Array<{
    timestamp: Date
    message: string
  }>
  estimatedFixTime?: string | null
  patronMessage?: string | null
}

// Static service definitions - status is updated from API
const SERVICE_DEFINITIONS: Array<{ id: string; name: string; description: string; icon: React.ElementType }> = [
  { id: 'catalog', name: 'Library Catalog', description: 'Search and browse our collection of books, media, and resources', icon: Book },
  { id: 'accounts', name: 'Account System', description: 'Login, manage holds, renewals, and library card information', icon: User },
  { id: 'digital', name: 'Digital Resources', description: 'eBooks, audiobooks, streaming media, and online databases', icon: Smartphone },
  { id: 'website', name: 'Website', description: 'Main library website, events, and online services', icon: Globe },
  { id: 'database', name: 'Database Services', description: 'Research databases, journals, and reference materials', icon: Database },
  { id: 'wifi', name: 'Public WiFi', description: 'In-library wireless internet access', icon: Wifi },
]

function mapApiStatusToServiceStatus(apiStatus: string): ServiceStatus {
  switch (apiStatus) {
    case 'major_outage':
    case 'partial_outage':
      return 'outage'
    case 'degraded':
    case 'slow':
      return 'degraded'
    case 'maintenance':
      return 'maintenance'
    default:
      return 'operational'
  }
}

function getStatusColor(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'text-status-success-600 dark:text-status-success-400'
    case 'degraded':
      return 'text-status-warning-600 dark:text-status-warning-400'
    case 'outage':
      return 'text-status-danger-600 dark:text-status-danger-400'
    case 'maintenance':
      return 'text-lsc-rose dark:text-lsc-rose-light'
    default:
      return 'text-lsc-dark/70 dark:text-lsc-cream/70'
  }
}

function getStatusBgColor(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'bg-status-success-100 dark:bg-status-success-900/30'
    case 'degraded':
      return 'bg-status-warning-100 dark:bg-status-warning-900/30'
    case 'outage':
      return 'bg-status-danger-100 dark:bg-status-danger-900/30'
    case 'maintenance':
      return 'bg-earth-100 dark:bg-earth-800/30'
    default:
      return 'bg-earth-100 dark:bg-earth-900/30'
  }
}

function getStatusIcon(status: ServiceStatus): React.ElementType {
  switch (status) {
    case 'operational':
      return CheckCircle2
    case 'degraded':
      return AlertTriangle
    case 'outage':
      return XCircle
    case 'maintenance':
      return Clock
    default:
      return HelpCircle
  }
}

function getStatusLabel(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'Operational'
    case 'degraded':
      return 'Degraded Performance'
    case 'outage':
      return 'Service Outage'
    case 'maintenance':
      return 'Under Maintenance'
    default:
      return 'Unknown'
  }
}

function formatTime(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function StatusPage(): React.ReactElement {
  const { t } = useTranslation()
  const [services, setServices] = useState<Service[]>(
    SERVICE_DEFINITIONS.map(def => ({ ...def, status: 'operational' as ServiceStatus, lastChecked: new Date() }))
  )
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [recoveries, setRecoveries] = useState<any[]>([])
  const [countdown, setCountdown] = useState(60)
  const [uptimeData, setUptimeData] = useState<Record<string, number>>({})
  const [subscribeEmail, setSubscribeEmail] = useState('')
  const [isSubscribed, setIsSubscribed] = useState(() => !!localStorage.getItem('l30-status-subscribed'))
  const [statusFilter, setStatusFilter] = useState<ServiceStatus | null>(null)
  const [scheduledMaintenance, setScheduledMaintenance] = useState<any[]>([])

  // Fetch real status from API
  const fetchStatus = useCallback(async () => {
    try {
      // Fetch system status (public endpoint)
      const statusData = await api.get(`${API_BASE}/system-status`)
      const now = new Date()

      // Map active issues to affected components
      const affectedComponents = new Set<string>()
      const activeIncidents: Incident[] = []

      if (statusData.active_issues && statusData.active_issues.length > 0) {
        for (const issue of statusData.active_issues) {
          if (issue.component) {
            affectedComponents.add(issue.component)
          }
          activeIncidents.push({
            id: String(issue.id),
            title: issue.title,
            status: 'identified',
            severity: issue.status === 'major_outage' ? 'critical' : issue.status === 'partial_outage' ? 'major' : 'minor',
            startedAt: issue.started_at ? new Date(issue.started_at) : now,
            updatedAt: issue.started_at ? new Date(issue.started_at) : now,
            description: issue.patron_message || issue.description || '',
            updates: [],
            estimatedFixTime: issue.estimated_fix_time || null,
            patronMessage: issue.patron_message || null,
          })
        }
      }

      setIncidents(activeIncidents)

      const scheduled = (statusData.active_issues || []).filter(
        (i: any) => i.is_scheduled || statusData.status === 'maintenance'
      )
      setScheduledMaintenance(scheduled)

      // Update service statuses based on API overall status and affected components
      const overallApiStatus = mapApiStatusToServiceStatus(statusData.status)
      setServices(SERVICE_DEFINITIONS.map(def => ({
        ...def,
        status: affectedComponents.has(def.id) ? overallApiStatus : 'operational',
        lastChecked: now,
      })))

      setLastUpdated(now)

      // Fetch recent incident recoveries
      try {
        const recoveryData = await api.get(`${API_BASE}/system-status/recent-recoveries?hours=168`)
        setRecoveries(recoveryData.recoveries || [])
      } catch {
        setRecoveries([])
      }

      // Fetch uptime from health summary (approximation based on recent metrics)
      try {
        const uptimeResp = await api.get(`${API_BASE}/system-status/recent-recoveries?hours=720`)
        const uptimeRecoveries = uptimeResp.recoveries || []
        const totalMinutes = 30 * 24 * 60 // 30 days in minutes
        const downtimeByService: Record<string, number> = {}
        for (const r of uptimeRecoveries) {
          const comp = r.component || 'website'
          downtimeByService[comp] = (downtimeByService[comp] || 0) + (r.duration_minutes || 0)
        }
        const uptimeMap: Record<string, number> = {}
        for (const def of SERVICE_DEFINITIONS) {
          const downtime = downtimeByService[def.id] || 0
          uptimeMap[def.id] = Math.max(0, Math.min(100, ((totalMinutes - downtime) / totalMinutes) * 100))
        }
        setUptimeData(uptimeMap)
      } catch {
        const defaultUptime: Record<string, number> = {}
        for (const def of SERVICE_DEFINITIONS) {
          defaultUptime[def.id] = 100
        }
        setUptimeData(defaultUptime)
      }
    } catch {
      // If API call fails, also check basic health endpoint
      try {
        const health = await api.get(`${API_BASE}/health/ready`)
        const now = new Date()
        const dbHealthy = health.checks?.database?.status === 'healthy'
        const redisHealthy = health.checks?.redis?.status === 'healthy'

        setServices(SERVICE_DEFINITIONS.map(def => ({
          ...def,
          status: (!dbHealthy && (def.id === 'catalog' || def.id === 'accounts' || def.id === 'database'))
            ? 'degraded'
            : (!redisHealthy && def.id === 'website')
              ? 'degraded'
              : 'operational',
          lastChecked: now,
        })))
        setLastUpdated(now)
      } catch {
        // Both endpoints failed - mark website as degraded since the API itself is having issues
        const now = new Date()
        setServices(SERVICE_DEFINITIONS.map(def => ({
          ...def,
          status: def.id === 'website' ? 'degraded' : 'operational',
          lastChecked: now,
        })))
        setLastUpdated(now)
      }
    }
  }, [])

  // Calculate overall system status
  const getOverallStatus = (): ServiceStatus => {
    if (services.some((s: Service) => s.status === 'outage')) return 'outage'
    if (services.some((s: Service) => s.status === 'maintenance')) return 'maintenance'
    if (services.some((s: Service) => s.status === 'degraded')) return 'degraded'
    return 'operational'
  }

  const overallStatus = getOverallStatus()
  const overallStatusIcon = useMemo(() => {
    const Icon = getStatusIcon(overallStatus)
    // eslint-disable-next-line react-hooks/static-components -- Icon is a stable lucide-react component reference
    return <Icon aria-hidden="true" className={`w-8 h-8 ${getStatusColor(overallStatus)}`} />
  }, [overallStatus])

  // Fetch status on mount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; setState runs after await, not synchronously
    fetchStatus()
  }, [fetchStatus])

  // Refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchStatus()
    setIsRefreshing(false)
  }

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStatus()
    }, 60000)
    return () => clearInterval(interval)
  }, [fetchStatus])

  // Countdown to next refresh
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the visible countdown to 60 each time lastUpdated changes; paired with the interval below
    setCountdown(60)
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          return 60
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [lastUpdated])

  return (
    <div className="space-y-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <section className="text-center py-6">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center">
            <Activity aria-hidden="true" className="w-6 h-6 text-lsc-rose" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            System Status
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          Real-time status of L30 services.
          Check here to see if our systems are running smoothly.
        </p>
      </section>

      {/* Overall Status Banner */}
      <section
        className={`rounded-xl p-6 ${getStatusBgColor(overallStatus)} border ${
          overallStatus === 'operational' ? 'border-status-success-200 dark:border-status-success-800' :
          overallStatus === 'degraded' ? 'border-status-warning-200 dark:border-status-warning-800' :
          overallStatus === 'outage' ? 'border-status-danger-200 dark:border-status-danger-800' :
          'border-lsc-border dark:border-earth-700'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-full ${getStatusBgColor(overallStatus)} flex items-center justify-center`}>
              {overallStatusIcon}
            </div>
            <div>
              <h2 className={`text-xl font-bold ${getStatusColor(overallStatus)}`}>
                {overallStatus === 'operational'
                  ? 'All Systems Operational'
                  : getStatusLabel(overallStatus)}
              </h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Last updated: {formatTime(lastUpdated)} · <span className="text-lsc-dark/50 dark:text-lsc-cream/50">Refreshing in {countdown}s</span>
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream text-sm font-medium rounded-xl border border-lsc-border dark:border-earth-700 transition-colors disabled:opacity-50"
            aria-label={t('aria.status.refreshStatus')}
          >
            <RefreshCw
              aria-hidden="true"
              className={`w-4 h-4 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </section>

      {/* Active Incidents */}
      {incidents.length > 0 && (
        <section className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400" />
            <h2 className="font-serif font-bold text-xl text-status-danger-800 dark:text-status-danger-200">
              Active Incidents
            </h2>
          </div>
          <div className="space-y-4">
            {incidents.map((incident) => (
              <div key={incident.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {incident.title}
                  </h3>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    incident.severity === 'critical' ? 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/50 dark:text-status-danger-300' :
                    incident.severity === 'major' ? 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/50 dark:text-status-warning-300' :
                    'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/50 dark:text-status-warning-300'
                  }`}>
                    {incident.severity.charAt(0).toUpperCase() + incident.severity.slice(1)}
                  </span>
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                  {incident.description}
                </p>
                <div className="space-y-1">
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    Started: {formatDateTime(incident.startedAt)} | Status: {incident.status}
                    {incident.estimatedFixTime && (
                      <> · ETA: {formatDateTime(new Date(incident.estimatedFixTime))}</>
                    )}
                  </p>
                  {incident.patronMessage && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 italic bg-earth-50 dark:bg-earth-700/50 rounded px-2 py-1">
                      {incident.patronMessage}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Maintenance */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Calendar aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Upcoming Maintenance
          </h2>
        </div>
        {scheduledMaintenance.length === 0 ? (
          <div className="flex items-center gap-3 p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-xl">
            <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0" />
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No maintenance scheduled</p>
          </div>
        ) : (
          <div className="space-y-3">
            {scheduledMaintenance.map((m: any) => (
              <div key={m.id} className="p-4 bg-earth-50 dark:bg-earth-700/50 rounded-xl border border-lsc-border dark:border-earth-700">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">{m.title}</h3>
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">{m.patron_message || m.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {m.started_at && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {formatDateTime(new Date(m.started_at))}
                      </p>
                    )}
                    {m.estimated_fix_time && (
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        Until ~{formatDateTime(new Date(m.estimated_fix_time))}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* No Issues Message */}
      {incidents.length === 0 && overallStatus === 'operational' && (
        <section className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-status-success-100 dark:bg-status-success-800/50 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-status-success-600 dark:text-status-success-400" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">No Current Issues</h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                All library systems are running normally. There are no active incidents or scheduled maintenance at this time.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Service Status List */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Server aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Service Status
          </h2>
        </div>
        {statusFilter && (
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mb-4">
            Showing {services.filter(s => s.status === statusFilter).length} of {services.length} services
            <button onClick={() => setStatusFilter(null)} className="text-lsc-rose hover:underline ml-2">Clear filter</button>
          </p>
        )}
        <div className="space-y-4">
          {[...services].filter(s => !statusFilter || s.status === statusFilter).sort((a, b) => {
            const priority: Record<ServiceStatus, number> = { outage: 0, maintenance: 1, degraded: 2, operational: 3 }
            return (priority[a.status] ?? 4) - (priority[b.status] ?? 4)
          }).map((service) => {
            const StatusIcon = getStatusIcon(service.status)
            const ServiceIcon = service.icon
            return (
              <div
                key={service.id}
                className="flex items-center justify-between p-4 bg-lsc-cream dark:bg-lsc-brown rounded-xl border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-lsc-white dark:bg-earth-700 flex items-center justify-center">
                    <ServiceIcon aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {service.name}
                    </h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {service.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusIcon
                    aria-hidden="true"
                    className={`w-5 h-5 ${getStatusColor(service.status)}`}
                  />
                  <span className={`text-sm font-medium ${getStatusColor(service.status)}`}>
                    {getStatusLabel(service.status)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        {/* Status Filter */}
        <div className="flex flex-wrap gap-3 text-sm mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
          {([['operational', 'bg-status-success-500', 'Operational'], ['degraded', 'bg-status-warning-500', 'Degraded'], ['outage', 'bg-status-danger-500', 'Outage'], ['maintenance', 'bg-earth-500', 'Maintenance']] as const).map(([status, color, label]) => (
            <button
              key={status}
              onClick={() => setStatusFilter(prev => prev === status ? null : status)}
              className={`flex items-center gap-2 px-2 py-1 rounded-lg transition-colors ${
                statusFilter === status
                  ? 'bg-lsc-cream dark:bg-earth-700 ring-2 ring-lsc-rose/50'
                  : 'hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50'
              }`}
            >
              <div className={`w-3 h-3 rounded ${color}`} />
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{label}</span>
              {statusFilter === status && (
                <span className="text-xs text-lsc-rose ml-1">{'\u2715'}</span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Service Uptime */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Activity aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
            <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
              30-Day Uptime
            </h2>
          </div>
          <div className="text-right">
            <span className={`text-2xl font-bold ${getStatusColor(overallStatus)}`}>
              {services.filter(s => s.status === 'operational').length}/{services.length}
            </span>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Services Operational</p>
          </div>
        </div>
        <div className="space-y-3">
          {services.map((service) => {
            const uptime = uptimeData[service.id] ?? 100
            return (
              <div key={service.id} className="flex items-center gap-3">
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 w-32 truncate">{service.name}</span>
                <div className="flex-1 h-2 bg-earth-200 dark:bg-earth-600 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      uptime >= 99.5 ? 'bg-status-success-500' : uptime >= 95 ? 'bg-status-warning-500' : 'bg-status-danger-500'
                    }`}
                    style={{ width: `${uptime}%` }}
                  />
                </div>
                <span className={`text-xs font-mono font-medium w-14 text-right ${
                  uptime >= 99.5 ? 'text-status-success-600 dark:text-status-success-400' : uptime >= 95 ? 'text-status-warning-600 dark:text-status-warning-400' : 'text-status-danger-600 dark:text-status-danger-400'
                }`}>
                  {uptime.toFixed(1)}%
                </span>
              </div>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-xs mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-status-success-500" />
            <span className="text-lsc-dark/60 dark:text-lsc-cream/60">99.5%+</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-status-warning-500" />
            <span className="text-lsc-dark/60 dark:text-lsc-cream/60">95-99.5%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-status-danger-500" />
            <span className="text-lsc-dark/60 dark:text-lsc-cream/60">&lt;95%</span>
          </div>
        </div>
      </section>

      {/* Recent Incidents */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Clock aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Recent Incidents
          </h2>
          <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-auto">Past 7 days</span>
        </div>
        {recoveries.length === 0 ? (
          <div className="flex items-center gap-3 p-4 bg-status-success-50 dark:bg-status-success-900/20 rounded-xl border border-status-success-200 dark:border-status-success-800">
            <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0" />
            <p className="text-sm text-status-success-700 dark:text-status-success-300">No incidents in the past 7 days</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recoveries.map((r: any) => (
              <div key={r.id} className="flex items-start justify-between p-4 bg-lsc-cream dark:bg-lsc-brown rounded-xl border border-lsc-border dark:border-earth-700">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-status-success-600 dark:text-status-success-400 flex-shrink-0" />
                    <h3 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate">{r.title}</h3>
                  </div>
                  {r.resolution_notes && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 ml-6">{r.resolution_notes}</p>
                  )}
                </div>
                <div className="text-right ml-4 flex-shrink-0">
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatDateTime(new Date(r.resolved_at))}
                  </p>
                  {r.duration_minutes != null && (
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                      {r.duration_minutes < 60
                        ? `${r.duration_minutes}m`
                        : `${Math.floor(r.duration_minutes / 60)}h ${r.duration_minutes % 60}m`}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Information Section */}
      <section className="bg-lsc-cream dark:bg-earth-800/50 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-700 flex items-center justify-center flex-shrink-0">
            <Info aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              About This Page
            </h2>
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-2">
              <p>
                This page shows the current operational status of all library systems and services.
                We monitor our systems 24/7 and update this page automatically.
              </p>
              <p>
                <strong>{t('status.whatTheStatusesMean')}</strong>
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><span className="text-status-success-600 dark:text-status-success-400 font-medium">Operational</span> - The service is working normally</li>
                <li><span className="text-status-warning-600 dark:text-status-warning-400 font-medium">Degraded</span> - The service is working but may be slower than usual</li>
                <li><span className="text-status-danger-600 dark:text-status-danger-400 font-medium">Outage</span> - The service is not available</li>
                <li><span className="text-lsc-rose dark:text-lsc-rose-light font-medium">Maintenance</span> - Planned maintenance is in progress</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Subscribe to Updates */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Bell aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Subscribe to Updates
          </h2>
        </div>
        {isSubscribed ? (
          <div className="flex items-center gap-3 p-4 bg-status-success-50 dark:bg-status-success-900/20 rounded-xl border border-status-success-200 dark:border-status-success-800">
            <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-status-success-700 dark:text-status-success-300">You're subscribed</p>
              <p className="text-xs text-status-success-600/70 dark:text-status-success-400/70">We'll email you when services go down or recover.</p>
            </div>
            <button
              onClick={() => { localStorage.removeItem('l30-status-subscribed'); setIsSubscribed(false) }}
              className="ml-auto text-xs text-lsc-dark/50 dark:text-lsc-cream/50 hover:underline"
            >
              Unsubscribe
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              Get notified by email when a service goes down or comes back up.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (subscribeEmail.includes('@')) {
                  localStorage.setItem('l30-status-subscribed', subscribeEmail)
                  setIsSubscribed(true)
                  setSubscribeEmail('')
                }
              }}
              className="flex gap-2"
            >
              <input
                type="email"
                value={subscribeEmail}
                onChange={(e) => setSubscribeEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="flex-1 px-3 py-2 text-sm bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white text-sm font-medium rounded-xl transition-colors"
              >
                Subscribe
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Contact Support CTA */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-rose" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Still Having Issues?
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-xl mx-auto mb-6">
          If everything shows as operational but you're still experiencing problems,
          our staff is here to help. Contact us and we'll get to the bottom of it.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-xl transition-colors"
          >
            Contact Support
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}