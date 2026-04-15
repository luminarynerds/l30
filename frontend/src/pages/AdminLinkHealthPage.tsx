import * as Sentry from "@sentry/browser"
/**
 * Admin Link Health Dashboard Page
 *
 * Provides comprehensive link health monitoring including:
 * - Overall health statistics and status summary
 * - Broken and degraded links management
 * - Validation history for specific URLs
 * - Alert management (acknowledge/resolve)
 * - Bulk validation operations
 * - Configuration management
 */

import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  Link2,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Settings,
  Search,
  ExternalLink,
  Bell,
  History,
  Zap,
  Shield,
  Trash2,
  Check,
  X,
  Play,
  Server,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getLinkHealthStats,
  getBrokenLinks,
  getDegradedLinks,
  checkSingleUrl,
  getUrlHistory,
  checkAllExternalResources,
  checkAllLessonResources,
  checkDigitalPlatforms,
  getOpenAlerts,
  acknowledgeAlert,
  resolveAlert,
  getLinkHealthConfig,
  updateLinkHealthConfig,
  cleanupOldData,
  getStatusColor,
  getSeverityColor,
  formatResponseTime,
  getSourceLabel,
  LINK_SOURCES,
  ALERT_SEVERITIES,
  type LinkHealthStats,
  type LinkHealthSummary,
  type LinkHealthCheck,
  type LinkHealthAlert,
  type LinkHealthConfig,
  type BulkCheckResponse,
  type PlatformStatus,
  type AlertSeverity,
} from "@/api/link-health-api"
import { useTranslation} from '@/i18n'
import ConfirmDialog from "@/components/ConfirmDialog"

type ViewMode = "overview" | "broken" | "degraded" | "alerts" | "history" | "config"

export default function AdminLinkHealthPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Loading states
  const [isLoading, setIsLoading] = useState(true)
  const [isRunningCheck, setIsRunningCheck] = useState(false)

  // Data states
  const [stats, setStats] = useState<LinkHealthStats | null>(null)
  const [brokenLinks, setBrokenLinks] = useState<LinkHealthSummary[]>([])
  const [degradedLinks, setDegradedLinks] = useState<LinkHealthSummary[]>([])
  const [alerts, setAlerts] = useState<LinkHealthAlert[]>([])
  const [config, setConfig] = useState<LinkHealthConfig | null>(null)
  const [urlHistory, setUrlHistory] = useState<LinkHealthCheck[]>([])
  const [platformStatus, setPlatformStatus] = useState<PlatformStatus | null>(null)

  // UI states
  const [viewMode, setViewMode] = useState<ViewMode>("overview")
  const [sourceFilter, setSourceFilter] = useState<string>("")
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "">("")
  const [searchUrl, setSearchUrl] = useState("")
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null)

  // Modal states
  const [showConfigModal, setShowConfigModal] = useState(false)
  const [showUrlCheckModal, setShowUrlCheckModal] = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState<LinkHealthAlert | null>(null)
  const [alertNotes, setAlertNotes] = useState("")

  // Config form state
  const [configForm, setConfigForm] = useState<Partial<LinkHealthConfig>>({})

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  // URL check state
  const [urlToCheck, setUrlToCheck] = useState("")
  const [checkResult, setCheckResult] = useState<LinkHealthCheck | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || !["staff", "admin", "super_admin"].includes(user.role))) {
      toast.error(t('toast.acquisitionManagement.staffAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const data = await getLinkHealthStats(token)
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  const fetchBrokenLinks = useCallback(async () => {
    if (!token) return
    try {
      const data = await getBrokenLinks(token, {
        ...(sourceFilter ? { source: sourceFilter } : {}),
        limit: 100,
      })
      setBrokenLinks(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token, sourceFilter])

  const fetchDegradedLinks = useCallback(async () => {
    if (!token) return
    try {
      const data = await getDegradedLinks(token, { limit: 100 })
      setDegradedLinks(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  const fetchAlerts = useCallback(async () => {
    if (!token) return
    try {
      const data = await getOpenAlerts(token, {
        ...(severityFilter ? { severity: severityFilter } : {}),
        limit: 100,
      })
      setAlerts(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token, severityFilter])

  const fetchConfig = useCallback(async () => {
    if (!token) return
    try {
      const data = await getLinkHealthConfig(token)
      setConfig(data)
      setConfigForm(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  const fetchUrlHistory = useCallback(async (url: string) => {
    if (!token) return
    try {
      const data = await getUrlHistory(token, url, { days: 30, limit: 50 })
      setUrlHistory(data)
      setSelectedUrl(url)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('admin.adminLinkHealth.failedToFetchUrlHistory'))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchAllData = useCallback(async () => {
    setIsLoading(true)
    await Promise.all([
      fetchStats(),
      fetchBrokenLinks(),
      fetchDegradedLinks(),
      fetchAlerts(),
    ])
    setIsLoading(false)
  }, [fetchStats, fetchBrokenLinks, fetchDegradedLinks, fetchAlerts])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchAllData()
    }
  }, [token, isAuthenticated, fetchAllData])

  useEffect(() => {
    if (token && viewMode === "config" && !config) {
      fetchConfig()
    }
  }, [token, viewMode, config, fetchConfig])

  useEffect(() => {
    if (token && sourceFilter !== undefined) {
      fetchBrokenLinks()
    }
  }, [token, sourceFilter, fetchBrokenLinks])

  useEffect(() => {
    if (token && severityFilter !== undefined) {
      fetchAlerts()
    }
  }, [token, severityFilter, fetchAlerts])

  const handleCheckUrl = async () => {
    if (!token || !urlToCheck) return
    setIsRunningCheck(true)
    try {
      const result = await checkSingleUrl(token, { url: urlToCheck })
      setCheckResult(result)
      toast.success(t('toast.adminLinkHealth.urlCheckCompleted'))
    } catch (_error: unknown) {
      toast.error(t('admin.adminLinkHealth.failedToCheckUrl'))
    } finally {
      setIsRunningCheck(false)
    }
  }

  const handleBulkCheck = async (type: "external" | "lesson" | "platforms") => {
    if (!token) return
    setIsRunningCheck(true)
    try {
      let result: BulkCheckResponse | PlatformStatus
      switch (type) {
        case "external":
          result = await checkAllExternalResources(token)
          toast.success(t('toast.adminLinkHealth.checkedTotalExternalResources', { total: (result as BulkCheckResponse).total }))
          break
        case "lesson":
          result = await checkAllLessonResources(token)
          toast.success(t('toast.adminLinkHealth.checkedTotalLessonResources', { total: (result as BulkCheckResponse).total }))
          break
        case "platforms":
          result = await checkDigitalPlatforms(token)
          setPlatformStatus(result as PlatformStatus)
          toast.success(t('admin.adminLinkHealth.digitalPlatformsCheckCompleted'))
          break
      }
      fetchAllData()
    } catch (_error: unknown) {
      toast.error(t('admin.adminLinkHealth.failedToRunBulkCheck'))
    } finally {
      setIsRunningCheck(false)
    }
  }

  const handleAcknowledgeAlert = async () => {
    if (!token || !selectedAlert) return
    try {
      await acknowledgeAlert(token, selectedAlert.id, alertNotes || undefined)
      toast.success(t('toast.adminLinkHealth.alertAcknowledged'))
      setShowAlertModal(false)
      setSelectedAlert(null)
      setAlertNotes("")
      fetchAlerts()
      fetchStats()
    } catch (_error: unknown) {
      toast.error(t('admin.adminLinkHealth.failedToAcknowledgeAlert'))
    }
  }

  const handleResolveAlert = async () => {
    if (!token || !selectedAlert) return
    try {
      await resolveAlert(token, selectedAlert.id, alertNotes || undefined)
      toast.success(t('toast.adminLinkHealth.alertResolved'))
      setShowAlertModal(false)
      setSelectedAlert(null)
      setAlertNotes("")
      fetchAlerts()
      fetchStats()
    } catch (_error: unknown) {
      toast.error(t('admin.adminLinkHealth.failedToResolveAlert'))
    }
  }

  const handleSaveConfig = async () => {
    if (!token) return
    try {
      const result = await updateLinkHealthConfig(token, configForm)
      setConfig(result.config)
      toast.success(t('toast.adminLinkHealth.configurationUpdated'))
      setShowConfigModal(false)
    } catch (_error: unknown) {
      toast.error(t('admin.adminLinkHealth.failedToUpdateConfiguration'))
    }
  }

  const handleCleanup = () => {
    if (!token) return
    setPendingAction(() => async () => {
      try {
        const result = await cleanupOldData(token)
        toast.success(t('toast.adminLinkHealth.cleanedUpDeletedchecksChecksAnd', { deletedchecks: result.deleted_checks, deletedsummaries: result.deleted_summaries }))
      } catch (_error: unknown) {
        toast.error(t('admin.adminLinkHealth.failedToCleanupOldData'))
      }
    })
    setConfirmOpen(true)
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "healthy":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "degraded":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />
      case "broken":
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-earth-600 dark:text-earth-300" />
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["staff", "admin", "super_admin"].includes(user.role)) {
    return <></>
  }

  const isAdmin = ["admin", "super_admin"].includes(user.role)

  return (
    <StaffLayout title="Link Health Monitoring">
      <div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Link Health Monitoring
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Monitor and validate external links across the system
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowUrlCheckModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
              >
                <Search className="w-4 h-4" />
                Check URL
              </button>
              <button
                onClick={fetchAllData}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "motion-safe:animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Stats Summary */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <Link2 className="w-4 h-4 text-earth-600" />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Monitored</span>
                </div>
                <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats.total_monitored.toLocaleString()}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Broken</span>
                </div>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {stats.by_status["broken"] || 0}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Degraded</span>
                </div>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.by_status["degraded"] || 0}
                </p>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <Bell className="w-4 h-4 text-orange-500" />
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Open Alerts</span>
                </div>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {stats.open_alerts}
                </p>
              </div>
            </div>
          )}

          {/* Uptime and Status by Source */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Average Uptime</h3>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-earth-200 dark:text-earth-700"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="none"
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className={stats.avg_uptime_percentage >= 95 ? "text-green-500" : stats.avg_uptime_percentage >= 80 ? "text-amber-500" : "text-red-500"}
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeDasharray={`${stats.avg_uptime_percentage}, 100`}
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.avg_uptime_percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {stats.avg_uptime_percentage >= 95 ? "All systems operating normally" :
                       stats.avg_uptime_percentage >= 80 ? "Some links have issues" :
                       "Multiple links require attention"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Links by Source</h3>
                <div className="space-y-2">
                  {Object.entries(stats.by_source).map(([source, count]) => (
                    <div key={source} className="flex items-center justify-between">
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {getSourceLabel(source)}
                      </span>
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit overflow-x-auto">
            {([
              { id: "overview", label: "Overview", icon: Link2 },
              { id: "broken", label: "Broken Links", icon: XCircle },
              { id: "degraded", label: "Degraded", icon: AlertTriangle },
              { id: "alerts", label: "Alerts", icon: Bell },
              { id: "history", label: "History", icon: History },
              ...(isAdmin ? [{ id: "config", label: "Config", icon: Settings }] : []),
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setViewMode(item.id as ViewMode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  viewMode === item.id
                    ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </div>

          {/* Content based on view mode */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : (
            <>
              {/* Overview Tab */}
              {viewMode === "overview" && (
                <div className="space-y-6">
                  {/* Quick Actions */}
                  {isAdmin && (
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Bulk Validation</h3>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleBulkCheck("external")}
                          disabled={isRunningCheck}
                          className="flex items-center gap-2 px-4 py-2 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-lg hover:bg-earth-200 dark:hover:bg-earth-800/50 transition-colors disabled:opacity-50"
                        >
                          <Play className="w-4 h-4" />
                          Check External Resources
                        </button>
                        <button
                          onClick={() => handleBulkCheck("lesson")}
                          disabled={isRunningCheck}
                          className="flex items-center gap-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors disabled:opacity-50"
                        >
                          <Play className="w-4 h-4" />
                          Check Lesson Resources
                        </button>
                        <button
                          onClick={() => handleBulkCheck("platforms")}
                          disabled={isRunningCheck}
                          className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors disabled:opacity-50"
                        >
                          <Server className="w-4 h-4" />
                          Check Digital Platforms
                        </button>
                      </div>
                      {isRunningCheck && (
                        <div className="mt-4 flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                          Running validation...
                        </div>
                      )}
                    </div>
                  )}

                  {/* Platform Status */}
                  {platformStatus && (
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Digital Platform Status</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {Object.entries(platformStatus.platforms).map(([platform, status]) => (
                          <div key={platform} className="flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(status.status)}
                              <span className="font-medium text-lsc-dark dark:text-lsc-cream capitalize">
                                {platform.replace(/_/g, " ")}
                              </span>
                            </div>
                            <span className={`text-sm px-2 py-0.5 rounded-full ${getStatusColor(status.status)}`}>
                              {status.response_time_ms ? formatResponseTime(status.response_time_ms) : status.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Broken Links */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Recent Broken Links</h3>
                      <button
                        onClick={() => setViewMode("broken")}
                        className="text-sm text-lsc-orange hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    {brokenLinks.length === 0 ? (
                      <div className="text-center py-8 text-lsc-dark/50 dark:text-lsc-cream/70">
                        <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-2" />
                        <p>{t('admin.adminLinkHealth.noBrokenLinksDetected')}</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {brokenLinks.slice(0, 5).map((link) => (
                          <div key={link.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <div className="flex-1 min-w-0 mr-4">
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={link.url}>
                                {link.url}
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                {link.last_error_message || `HTTP ${link.last_http_status}`}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                fetchUrlHistory(link.url)
                                setViewMode("history")
                              }}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-white dark:bg-earth-800 dark:hover:bg-earth-700 rounded-lg"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Open Alerts */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Open Alerts</h3>
                      <button
                        onClick={() => setViewMode("alerts")}
                        className="text-sm text-lsc-orange hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    {alerts.length === 0 ? (
                      <div className="text-center py-8 text-lsc-dark/50 dark:text-lsc-cream/70">
                        <Bell className="w-12 h-12 mx-auto text-green-500 mb-2" />
                        <p>No open alerts</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {alerts.slice(0, 5).map((alert) => (
                          <div
                            key={alert.id}
                            className={`flex items-center justify-between p-3 rounded-lg ${getSeverityColor(alert.severity)}`}
                          >
                            <div className="flex-1 min-w-0 mr-4">
                              <p className="text-sm font-medium truncate" title={alert.message}>{alert.message}</p>
                              <p className="text-xs opacity-70">
                                {new Date(alert.created_at).toLocaleString()}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                setSelectedAlert(alert)
                                setShowAlertModal(true)
                              }}
                              className="px-3 py-1 text-sm bg-white/50 dark:bg-black/20 rounded-lg hover:bg-white/80 dark:hover:bg-black/40"
                            >
                              Manage
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Broken Links Tab */}
              {viewMode === "broken" && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                    <div className="flex items-center gap-3">
                      <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                        className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      >
                        <option value="">All Sources</option>
                        {LINK_SOURCES.map((source) => (
                          <option key={source.value} value={source.value}>
                            {source.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {brokenLinks.length} broken links
                      </span>
                    </div>
                  </div>
                  {brokenLinks.length === 0 ? (
                    <div className="p-8 text-center">
                      <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('admin.adminLinkHealth.noBrokenLinksFound')}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-lsc-border dark:divide-earth-700">
                      {brokenLinks.map((link) => (
                        <div key={link.id} className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {getStatusIcon(link.current_status)}
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-orange truncate block"
                                >
                                  {link.url}
                                  <ExternalLink className="w-3 h-3 inline ml-1" />
                                </a>
                              </div>
                              <div className="flex flex-wrap gap-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                                  {getSourceLabel(link.source)}
                                </span>
                                {link.source_name && (
                                  <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                                    {link.source_name}
                                  </span>
                                )}
                                {link.last_http_status && (
                                  <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded">
                                    HTTP {link.last_http_status}
                                  </span>
                                )}
                                <span>
                                  {link.consecutive_failures} consecutive failures
                                </span>
                              </div>
                              {link.last_error_message && (
                                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                  {link.last_error_message}
                                </p>
                              )}
                            </div>
                            <button
                              onClick={() => {
                                fetchUrlHistory(link.url)
                                setViewMode("history")
                              }}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                              title="View history"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Degraded Links Tab */}
              {viewMode === "degraded" && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {degradedLinks.length} links with slow response times
                    </span>
                  </div>
                  {degradedLinks.length === 0 ? (
                    <div className="p-8 text-center">
                      <Zap className="w-12 h-12 mx-auto text-green-500 mb-4" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('admin.adminLinkHealth.allLinksRespondingQuickly')}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-lsc-border dark:divide-earth-700">
                      {degradedLinks.map((link) => (
                        <div key={link.id} className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {getStatusIcon(link.current_status)}
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-orange truncate block"
                                >
                                  {link.url}
                                  <ExternalLink className="w-3 h-3 inline ml-1" />
                                </a>
                              </div>
                              <div className="flex flex-wrap gap-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                                  {getSourceLabel(link.source)}
                                </span>
                                <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded">
                                  Avg: {formatResponseTime(link.avg_response_time_ms)}
                                </span>
                                <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded">
                                  Last: {formatResponseTime(link.last_response_time_ms)}
                                </span>
                                <span>
                                  Uptime: {link.uptime_percentage?.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                fetchUrlHistory(link.url)
                                setViewMode("history")
                              }}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                              title="View history"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Alerts Tab */}
              {viewMode === "alerts" && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                    <div className="flex items-center gap-3">
                      <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value as AlertSeverity | "")}
                        className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      >
                        <option value="">All Severities</option>
                        {ALERT_SEVERITIES.map((severity) => (
                          <option key={severity} value={severity}>
                            {severity.charAt(0).toUpperCase() + severity.slice(1)}
                          </option>
                        ))}
                      </select>
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {alerts.length} open alerts
                      </span>
                    </div>
                  </div>
                  {alerts.length === 0 ? (
                    <div className="p-8 text-center">
                      <Bell className="w-12 h-12 mx-auto text-green-500 mb-4" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No open alerts</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-lsc-border dark:divide-earth-700">
                      {alerts.map((alert) => (
                        <div key={alert.id} className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getSeverityColor(alert.severity)}`}>
                                  {alert.severity.toUpperCase()}
                                </span>
                                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                  alert.status === "active"
                                    ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                    : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                                }`}>
                                  {alert.status}
                                </span>
                              </div>
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                                {alert.message}
                              </p>
                              <div className="flex flex-wrap gap-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                <span>Type: {alert.alert_type}</span>
                                <span>Created: {new Date(alert.created_at).toLocaleString()}</span>
                                {alert.acknowledged_at && (
                                  <span>Acknowledged: {new Date(alert.acknowledged_at).toLocaleString()}</span>
                                )}
                              </div>
                              <a
                                href={alert.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-lsc-orange hover:underline truncate block mt-1"
                              >
                                {alert.url}
                              </a>
                            </div>
                            <button
                              onClick={() => {
                                setSelectedAlert(alert)
                                setAlertNotes("")
                                setShowAlertModal(true)
                              }}
                              className="px-3 py-1.5 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
                            >
                              Manage
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* History Tab */}
              {viewMode === "history" && (
                <div className="space-y-4">
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        value={searchUrl}
                        onChange={(e) => setSearchUrl(e.target.value)}
                        placeholder={t('admin.adminLinkHealth.enterUrlToViewHistory')}
                        className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      />
                      <button
                        onClick={() => {
                          if (searchUrl) fetchUrlHistory(searchUrl)
                        }}
                        className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
                      >
                        Search
                      </button>
                    </div>
                  </div>

                  {selectedUrl && (
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                          History for: <span className="text-lsc-orange break-all">{selectedUrl}</span>
                        </h3>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {urlHistory.length} checks in the last 30 days
                        </p>
                      </div>
                      {urlHistory.length === 0 ? (
                        <div className="p-8 text-center">
                          <History className="w-12 h-12 mx-auto text-earth-600 dark:text-earth-300 mb-4" />
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('admin.adminLinkHealth.noHistoryFoundForThis')}</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-lsc-border dark:divide-earth-700">
                          {urlHistory.map((check) => (
                            <div key={check.id} className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                  {getStatusIcon(check.status)}
                                  <div>
                                    <span className={`text-sm font-medium px-2 py-0.5 rounded ${getStatusColor(check.status)}`}>
                                      {check.status.toUpperCase()}
                                    </span>
                                    {check.http_status_code && (
                                      <span className="ml-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                        HTTP {check.http_status_code}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                  {new Date(check.checked_at).toLocaleString()}
                                </span>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                {check.response_time_ms !== null && (
                                  <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                                    {formatResponseTime(check.response_time_ms)}
                                  </span>
                                )}
                                {check.redirect_count > 0 && (
                                  <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                                    {check.redirect_count} redirect{check.redirect_count > 1 ? "s" : ""}
                                  </span>
                                )}
                                {check.ssl_valid !== null && (
                                  <span className={`px-2 py-0.5 rounded ${
                                    check.ssl_valid
                                      ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                                      : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                  }`}>
                                    SSL {check.ssl_valid ? "Valid" : "Invalid"}
                                  </span>
                                )}
                              </div>
                              {check.error_message && (
                                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                  {check.error_message}
                                </p>
                              )}
                              {check.final_url && check.final_url !== check.url && (
                                <p className="mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                  Redirected to: {check.final_url}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Config Tab */}
              {viewMode === "config" && isAdmin && config && (
                <div className="space-y-4">
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                        Monitoring Configuration
                      </h3>
                      <button
                        onClick={() => setShowConfigModal(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
                      >
                        <Settings className="w-4 h-4" />
                        Edit Config
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Monitoring Status</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.monitoring_enabled ? (
                            <span className="text-green-600 dark:text-green-400">Enabled</span>
                          ) : (
                            <span className="text-red-600 dark:text-red-400">Disabled</span>
                          )}
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Check Interval</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.default_check_interval_minutes} minutes
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Timeout</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.default_timeout_seconds} seconds
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Alert After Failures</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.alert_on_consecutive_failures}
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Degraded Threshold</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.degraded_response_time_ms}ms
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">History Retention</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.keep_history_days} days
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">SSL Check</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.ssl_check_enabled ? "Enabled" : "Disabled"}
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Max Redirects</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.max_redirects}
                        </p>
                      </div>
                      <div className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Concurrent Checks</p>
                        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
                          {config.max_concurrent_checks}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700">
                      <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Notification Settings</h4>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <span className={`px-3 py-1 rounded-full ${
                          config.notify_on_broken
                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                            : "bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                        }`}>
                          Notify on broken: {config.notify_on_broken ? "Yes" : "No"}
                        </span>
                        <span className={`px-3 py-1 rounded-full ${
                          config.notify_on_recovered
                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                            : "bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                        }`}>
                          Notify on recovery: {config.notify_on_recovered ? "Yes" : "No"}
                        </span>
                      </div>
                      {config.notification_emails.length > 0 && (
                        <div className="mt-3">
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Notification emails:</p>
                          <div className="flex flex-wrap gap-2">
                            {config.notification_emails.map((email) => (
                              <span key={email} className="px-2 py-1 bg-lsc-cream dark:bg-earth-700 rounded text-sm">
                                {email}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700">
                      <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Maintenance</h4>
                      <button
                        onClick={handleCleanup}
                        className="flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50"
                      >
                        <Trash2 className="w-4 h-4" />
                        Cleanup Old Data
                      </button>
                    </div>
                  </div>
      </div>
              )}
            </>
          )}

      {/* URL Check Modal */}
      {showUrlCheckModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Check Single URL</h3>
              <button onClick={() => { setShowUrlCheckModal(false); setCheckResult(null); setUrlToCheck(""); }} className="p-1">
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  URL to check
                </label>
                <input
                  type="url"
                  value={urlToCheck}
                  onChange={(e) => setUrlToCheck(e.target.value)}
                  placeholder={t('placeholder.adminLinkHealth.httpsexamplecom')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              {checkResult && (
                <div className={`p-4 rounded-lg ${getStatusColor(checkResult.status)}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {getStatusIcon(checkResult.status)}
                    <span className="font-medium">{checkResult.status.toUpperCase()}</span>
                    {checkResult.http_status_code && (
                      <span className="text-sm">HTTP {checkResult.http_status_code}</span>
                    )}
                  </div>
                  <div className="text-sm space-y-1">
                    {checkResult.response_time_ms !== null && (
                      <p>Response time: {formatResponseTime(checkResult.response_time_ms)}</p>
                    )}
                    {checkResult.redirect_count > 0 && (
                      <p>Redirects: {checkResult.redirect_count}</p>
                    )}
                    {checkResult.ssl_valid !== null && (
                      <p>SSL: {checkResult.ssl_valid ? "Valid" : "Invalid"}</p>
                    )}
                    {checkResult.error_message && (
                      <p className="text-red-600 dark:text-red-400">Error: {checkResult.error_message}</p>
                    )}
                    {checkResult.final_url && checkResult.final_url !== urlToCheck && (
                      <p>Final URL: {checkResult.final_url}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => { setShowUrlCheckModal(false); setCheckResult(null); setUrlToCheck(""); }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70"
              >
                Close
              </button>
              <button
                onClick={handleCheckUrl}
                disabled={!urlToCheck || isRunningCheck}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
              >
                {isRunningCheck ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Check
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alert Management Modal */}
      {showAlertModal && selectedAlert && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-lg w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Manage Alert</h3>
              <button onClick={() => { setShowAlertModal(false); setSelectedAlert(null); }} className="p-1">
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className={`p-3 rounded-lg ${getSeverityColor(selectedAlert.severity)}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{selectedAlert.severity.toUpperCase()}</span>
                  <span className="text-sm">- {selectedAlert.alert_type}</span>
                </div>
                <p className="text-sm">{selectedAlert.message}</p>
              </div>

              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <p>URL: <a href={selectedAlert.url} target="_blank" rel="noopener noreferrer" className="text-lsc-orange hover:underline">{selectedAlert.url}</a></p>
                <p>Created: {new Date(selectedAlert.created_at).toLocaleString()}</p>
                <p>Status: {selectedAlert.status}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={alertNotes}
                  onChange={(e) => setAlertNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  placeholder={t('admin.adminLinkHealth.addNotesAboutThisAlert')}
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => { setShowAlertModal(false); setSelectedAlert(null); }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70"
              >
                Cancel
              </button>
              {selectedAlert.status === "active" && (
                <button
                  onClick={handleAcknowledgeAlert}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                >
                  <Check className="w-4 h-4" />
                  Acknowledge
                </button>
              )}
              <button
                onClick={handleResolveAlert}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4" />
                Resolve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Config Edit Modal */}
      {showConfigModal && config && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full my-8">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Edit Configuration</h3>
              <button onClick={() => setShowConfigModal(false)} className="p-1">
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Check Interval (minutes)
                  </label>
                  <input
                    type="number"
                    value={configForm.default_check_interval_minutes || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { default_check_interval_minutes: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    value={configForm.default_timeout_seconds || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { default_timeout_seconds: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Max Redirects
                  </label>
                  <input
                    type="number"
                    value={configForm.max_redirects || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { max_redirects: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Alert After Failures
                  </label>
                  <input
                    type="number"
                    value={configForm.alert_on_consecutive_failures || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { alert_on_consecutive_failures: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Degraded Threshold (ms)
                  </label>
                  <input
                    type="number"
                    value={configForm.degraded_response_time_ms || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { degraded_response_time_ms: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    History Retention (days)
                  </label>
                  <input
                    type="number"
                    value={configForm.keep_history_days || ""}
                    onChange={(e) => setConfigForm({ ...configForm, ...(parseInt(e.target.value) ? { keep_history_days: parseInt(e.target.value) } : {}) })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.monitoring_enabled ?? config.monitoring_enabled}
                    onChange={(e) => setConfigForm({ ...configForm, monitoring_enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Enable Monitoring</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.ssl_check_enabled ?? config.ssl_check_enabled}
                    onChange={(e) => setConfigForm({ ...configForm, ssl_check_enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Enable SSL Check</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.notify_on_broken ?? config.notify_on_broken}
                    onChange={(e) => setConfigForm({ ...configForm, notify_on_broken: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">{t('admin.adminLinkHealth.notifyOnBrokenLinks')}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.notify_on_recovered ?? config.notify_on_recovered}
                    onChange={(e) => setConfigForm({ ...configForm, notify_on_recovered: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Notify on Recovery</span>
                </label>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button onClick={() => setShowConfigModal(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                Cancel
              </button>
              <button
                onClick={handleSaveConfig}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
              >
                <Shield className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Clean up old data?"
        message="This will delete old check history records."
        confirmText="Continue"
        confirmVariant="warning"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </StaffLayout>
  )
}
