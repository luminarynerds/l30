import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Globe,
  Settings,
  RefreshCw,
  Loader2,
  Save,
  CheckCircle,
  AlertTriangle,
  TestTube2,
  BarChart3,
  Wifi,
  WifiOff,
  Clock,
  FileText,
  AlertCircle,
  Copy,
  ExternalLink,
  Trash2,
  RotateCcw,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

// ==================== Types ====================

interface WebhookConfig {
  enabled: boolean
  endpoint_url: string
  secret_configured: boolean
  signature_verification: boolean
  retry_enabled: boolean
  retry_max_attempts: number
  retry_delay_seconds: number
  event_types_enabled: string[]
  created_at?: string
  updated_at?: string
}

interface WebhookHealth {
  ok: boolean
  overdrive_enabled: boolean
  webhook_configured: boolean
  last_received?: string
  last_processed?: string
  error_rate_24h?: number
}

interface WebhookEvent {
  id: number
  event_type: string
  payload_preview?: string
  signature_valid: boolean
  processed: boolean
  processed_at?: string
  error?: string
  retry_count: number
  created_at: string
}

interface WebhookStats {
  events_received_24h: number
  events_processed_24h: number
  events_failed_24h: number
  avg_processing_time_ms: number
  event_type_breakdown: Record<string, number>
}

const formatEventTypeLabel = (eventType: string) =>
  eventType
    .split(".")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ")

// ==================== Component ====================

export default function AdminOverDriveWebhooksPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [config, setConfig] = useState<WebhookConfig | null>(null)
  const [health, setHealth] = useState<WebhookHealth | null>(null)
  const [events, setEvents] = useState<WebhookEvent[]>([])
  const [stats, setStats] = useState<WebhookStats | null>(null)
  const [viewMode, setViewMode] = useState<"config" | "logs" | "stats">("config")
  const [newSecret, setNewSecret] = useState("")
  const [eventFilter, setEventFilter] = useState<"all" | "processed" | "failed" | "pending">("all")
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedEventId, setExpandedEventId] = useState<number | null>(null)

  const availableEventTypes = useMemo(() => {
    const configured = config?.event_types_enabled || []
    const fromEvents = events.map((event) => event.event_type)
    const fromStats = stats ? Object.keys(stats.event_type_breakdown) : []

    return Array.from(new Set([...configured, ...fromEvents, ...fromStats]))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .map((eventType) => ({
        id: eventType,
        label: formatEventTypeLabel(eventType),
      }))
  }, [config?.event_types_enabled, events, stats])

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role))) {
      toast.error("Admin access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchConfig = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/config`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch config")
      const data = await response.json()
      setConfig(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      // Set default config if not found
      setConfig({
        enabled: false,
        endpoint_url: `${window.location.origin}${API_BASE}/webhooks/overdrive/notify`,
        secret_configured: false,
        signature_verification: true,
        retry_enabled: true,
        retry_max_attempts: 3,
        retry_delay_seconds: 60,
        event_types_enabled: [],
      })
    }
  }, [token])

  const fetchHealth = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/webhooks/overdrive/health`)
      if (!response.ok) throw new Error("Failed to fetch health")
      const data = await response.json()
      setHealth(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      setHealth({ ok: false, overdrive_enabled: false, webhook_configured: false })
    }
  }, [])

  const fetchEvents = useCallback(async () => {
    if (!token) return
    try {
      const params = new URLSearchParams({ limit: "50" })
      if (eventFilter !== "all") {
        params.append("status", eventFilter)
      }
      if (eventTypeFilter) {
        params.append("event_type", eventTypeFilter)
      }
      const response = await fetch(`${API_BASE}/overdrive-webhooks/events?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch events")
      const data = await response.json()
      setEvents(data.events || [])
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      setEvents([])
    }
  }, [token, eventFilter, eventTypeFilter])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      setStats({
        events_received_24h: 0,
        events_processed_24h: 0,
        events_failed_24h: 0,
        avg_processing_time_ms: 0,
        event_type_breakdown: {},
      })
    }
  }, [token])

  const loadData = useCallback(async () => {
    setIsLoading(true)
    await Promise.all([fetchConfig(), fetchHealth(), fetchStats()])
    if (viewMode === "logs") {
      await fetchEvents()
    }
    setIsLoading(false)
  }, [fetchConfig, fetchHealth, fetchStats, fetchEvents, viewMode])

  useEffect(() => {
    if (token && isAuthenticated) {
      loadData()
    }
  }, [token, isAuthenticated, loadData])

  useEffect(() => {
    if (viewMode === "logs" && token) {
      fetchEvents()
    }
  }, [viewMode, eventFilter, eventTypeFilter, token, fetchEvents])

  const handleSaveConfig = async () => {
    if (!token || !config) return
    setIsSaving(true)
    try {
      const payload: Record<string, unknown> = {
        enabled: config.enabled,
        signature_verification: config.signature_verification,
        retry_enabled: config.retry_enabled,
        retry_max_attempts: config.retry_max_attempts,
        retry_delay_seconds: config.retry_delay_seconds,
        event_types_enabled: config.event_types_enabled,
      }
      if (newSecret) {
        payload.webhook_secret = newSecret
      }

      const response = await fetch(`${API_BASE}/overdrive-webhooks/config`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error("Failed to save config")
      toast.success("Webhook configuration saved")
      setNewSecret("")
      fetchConfig()
      fetchHealth()
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveWebhooks.failedToSaveConfiguration'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestWebhook = async () => {
    if (!token) return
    setIsTesting(true)
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/test`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Test failed")
      const data = await response.json()
      if (data.success) {
        toast.success(t('admin.adminOverDriveWebhooks.testWebhookSentSuccessfully'))
      } else {
        toast.error(data.message || "Webhook test failed")
      }
      fetchEvents()
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveWebhooks.failedToSendTestWebhook'))
    } finally {
      setIsTesting(false)
    }
  }

  const handleRetryEvent = async (eventId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/events/${eventId}/retry`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Retry failed")
      toast.success(t('admin.adminOverDriveWebhooks.eventQueuedForRetry'))
      fetchEvents()
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveWebhooks.failedToRetryEvent'))
    }
  }

  const handleDeleteEvent = async (eventId: number) => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/events/${eventId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Delete failed")
      toast.success("Event deleted")
      fetchEvents()
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveWebhooks.failedToDeleteEvent'))
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  const toggleEventType = (eventType: string) => {
    if (!config) return
    const current = config.event_types_enabled || []
    const updated = current.includes(eventType)
      ? current.filter((t) => t !== eventType)
      : [...current, eventType]
    setConfig({ ...config, event_types_enabled: updated })
  }

  const filteredEvents = events.filter((event) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        event.event_type.toLowerCase().includes(query) ||
        event.payload_preview?.toLowerCase().includes(query) ||
        event.error?.toLowerCase().includes(query)
      )
    }
    return true
  })

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="OverDrive Webhooks">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                OverDrive Webhooks
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage webhook configuration and monitor incoming events
              </p>
            </div>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "motion-safe:animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* Health Status Banner */}
          {health && (
            <div
              className={`p-4 rounded-xl ${
                health.ok && health.webhook_configured
                  ? "bg-green-100 dark:bg-green-900/30"
                  : "bg-amber-100 dark:bg-amber-900/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {health.ok && health.webhook_configured ? (
                    <Wifi className="w-5 h-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <WifiOff className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">
                      Webhook Status:{" "}
                      {health.ok && health.webhook_configured ? "Active" : "Not Configured"}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      OverDrive: {health.overdrive_enabled ? "Enabled" : "Disabled"} | Webhook
                      Secret: {health.webhook_configured ? "Configured" : "Not Set"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleTestWebhook}
                  disabled={isTesting || !config?.enabled}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
                >
                  {isTesting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <TestTube2 className="w-4 h-4" />
                  )}
                  Test Webhook
                </button>
              </div>
            </div>
          )}

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["config", "logs", "stats"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                  viewMode === mode
                    ? "bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                {mode === "config" && <Settings className="w-4 h-4" />}
                {mode === "logs" && <FileText className="w-4 h-4" />}
                {mode === "stats" && <BarChart3 className="w-4 h-4" />}
                {mode === "config" ? "Configuration" : mode === "logs" ? "Event Logs" : "Statistics"}
              </button>
            ))}
          </div>

          {/* Configuration View */}
          {viewMode === "config" && (
            <>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : config ? (
                <div className="space-y-6">
                  {/* Webhook Endpoint */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Webhook Endpoint
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                          Endpoint URL (provide this to OverDrive)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={config.endpoint_url}
                            readOnly
                            className="flex-1 px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-cream/50 dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                          <button
                            onClick={() => copyToClipboard(config.endpoint_url)}
                            className="flex items-center gap-2 px-3 py-2 text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <a
                            href="https://developer.overdrive.com/apis/webhooks"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3 py-2 text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                        <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
                          Configure this URL in your OverDrive developer dashboard
                        </p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Webhooks Enabled
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Accept incoming webhook notifications from OverDrive
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.enabled}
                            onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Security Settings */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Security Settings
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                          Webhook Secret {config.secret_configured && "(configured)"}
                        </label>
                        <input
                          type="password"
                          value={newSecret}
                          onChange={(e) => setNewSecret(e.target.value)}
                          placeholder={
                            config.secret_configured
                              ? "Enter new secret to change"
                              : "Enter shared secret from OverDrive"
                          }
                          className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                        />
                        <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
                          Used to verify webhook signatures (HMAC-SHA256)
                        </p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Signature Verification
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Require valid HMAC signature on incoming webhooks
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.signature_verification}
                            onChange={(e) =>
                              setConfig({ ...config, signature_verification: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Event Types */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Enabled Event Types
                    </h3>
                    {availableEventTypes.length === 0 ? (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        No event types detected yet. Event types will appear automatically as webhook
                        activity is received.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {availableEventTypes.map((eventType) => (
                          <div
                            key={eventType.id}
                            className="flex items-center justify-between p-3 bg-brand-cream/50 dark:bg-earth-700 rounded-lg"
                          >
                            <div>
                              <p className="font-medium text-brand-dark dark:text-brand-cream">
                                {eventType.label}
                              </p>
                              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                                {eventType.id}
                              </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.event_types_enabled?.includes(eventType.id) || false}
                                onChange={() => toggleEventType(eventType.id)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                            </label>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Retry Settings */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Retry Settings
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Automatic Retry
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Retry failed webhook processing
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.retry_enabled}
                            onChange={(e) =>
                              setConfig({ ...config, retry_enabled: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Max Retry Attempts
                          </label>
                          <input
                            type="number"
                            value={config.retry_max_attempts}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                retry_max_attempts: parseInt(e.target.value) || 3,
                              })
                            }
                            min={1}
                            max={10}
                            disabled={!config.retry_enabled}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Retry Delay (seconds)
                          </label>
                          <input
                            type="number"
                            value={config.retry_delay_seconds}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                retry_delay_seconds: parseInt(e.target.value) || 60,
                              })
                            }
                            min={10}
                            max={3600}
                            disabled={!config.retry_enabled}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream disabled:opacity-50"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-700 flex justify-end">
                      <button
                        onClick={handleSaveConfig}
                        disabled={isSaving}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        Save Configuration
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* Event Logs View */}
          {viewMode === "logs" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search events..."
                        aria-label="Search events"
                        className="w-full pl-10 pr-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={eventFilter}
                      onChange={(e) => setEventFilter(e.target.value as typeof eventFilter)}
                      className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                    >
                      <option value="all">All Status</option>
                      <option value="processed">Processed</option>
                      <option value="failed">Failed</option>
                      <option value="pending">Pending</option>
                    </select>
                    <select
                      value={eventTypeFilter}
                      onChange={(e) => setEventTypeFilter(e.target.value)}
                      className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                    >
                      <option value="">All Types</option>
                      {availableEventTypes.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Events List */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    Webhook Events
                  </h3>
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    {filteredEvents.length} events
                  </span>
                </div>
                {filteredEvents.length === 0 ? (
                  <div className="p-8 text-center">
                    <Globe className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminOverDriveWebhooks.noWebhookEventsFound')}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-brand-border dark:divide-earth-700">
                    {filteredEvents.map((event) => (
                      <div key={event.id} className="p-4">
                        <div
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() =>
                            setExpandedEventId(expandedEventId === event.id ? null : event.id)
                          } tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() =>
                            setExpandedEventId(expandedEventId === event.id ? null : event.id))(); } }}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-2 h-2 rounded-full ${
                                event.processed
                                  ? "bg-green-500"
                                  : event.error
                                  ? "bg-red-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-brand-dark dark:text-brand-cream">
                                  {event.event_type}
                                </span>
                                {!event.signature_valid && (
                                  <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                                    Invalid Signature
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                                {formatDate(event.created_at)}
                                {event.retry_count > 0 && ` | ${event.retry_count} retries`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                event.processed
                                  ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                                  : event.error
                                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                  : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                              }`}
                            >
                              {event.processed ? "Processed" : event.error ? "Failed" : "Pending"}
                            </span>
                            {expandedEventId === event.id ? (
                              <ChevronUp className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
                            )}
                          </div>
                        </div>

                        {expandedEventId === event.id && (
                          <div className="mt-3 pt-3 border-t border-brand-border dark:border-earth-700 space-y-3">
                            {event.payload_preview && (
                              <div>
                                <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                                  Payload Preview
                                </p>
                                <pre className="text-xs bg-brand-cream/50 dark:bg-earth-700 p-2 rounded overflow-x-auto text-brand-dark dark:text-brand-cream">
                                  {event.payload_preview}
                                </pre>
                              </div>
                            )}
                            {event.error && (
                              <div>
                                <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">
                                  Error
                                </p>
                                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded">
                                  {event.error}
                                </p>
                              </div>
                            )}
                            {event.processed_at && (
                              <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                                Processed at: {formatDate(event.processed_at)}
                              </p>
                            )}
                            <div className="flex gap-2">
                              {!event.processed && (
                                <button
                                  onClick={() => handleRetryEvent(event.id)}
                                  className="flex items-center gap-1 px-2 py-1 text-xs text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Retry
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteEvent(event.id)}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Statistics View */}
          {viewMode === "stats" && (
            <>
              {stats ? (
                <div className="space-y-6">
                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        <Globe className="w-4 h-4" />
                        <span className="text-xs uppercase">Received (24h)</span>
                      </div>
                      <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                        {stats.events_received_24h}
                      </p>
                    </div>
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-xs uppercase">Processed (24h)</span>
                      </div>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {stats.events_processed_24h}
                      </p>
                    </div>
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs uppercase">Failed (24h)</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {stats.events_failed_24h}
                      </p>
                    </div>
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs uppercase">Avg Processing</span>
                      </div>
                      <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                        {stats.avg_processing_time_ms}ms
                      </p>
                    </div>
                  </div>

                  {/* Event Type Breakdown */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Event Type Breakdown (24h)
                    </h3>
                    {Object.keys(stats.event_type_breakdown).length === 0 ? (
                      <p className="text-brand-dark/70 dark:text-brand-cream/70 text-center py-4">
                        No events in the last 24 hours
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(stats.event_type_breakdown).map(([type, count]) => {
                          const total = stats.events_received_24h || 1
                          const percentage = ((count / total) * 100).toFixed(1)
                          return (
                            <div key={type}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                                  {type}
                                </span>
                                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                                  {count} ({percentage}%)
                                </span>
                              </div>
                              <div className="w-full bg-brand-cream dark:bg-earth-700 rounded-full h-2">
                                <div
                                  className="bg-brand-accent h-2 rounded-full transition-all"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Success Rate */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Success Rate
                    </h3>
                    <div className="flex items-center gap-6">
                      <div className="relative w-24 h-24">
                        <svg className="w-24 h-24 transform -rotate-90">
                          <circle
                            cx="48"
                            cy="48"
                            r="40"
                            stroke="currentColor"
                            strokeWidth="8"
                            fill="none"
                            className="text-brand-cream dark:text-earth-700"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r="40"
                            stroke="currentColor"
                            strokeWidth="8"
                            fill="none"
                            strokeDasharray={`${
                              stats.events_received_24h > 0
                                ? ((stats.events_processed_24h / stats.events_received_24h) * 251.2).toFixed(
                                    0
                                  )
                                : 0
                            } 251.2`}
                            className="text-green-500"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-bold text-brand-dark dark:text-brand-cream">
                            {stats.events_received_24h > 0
                              ? ((stats.events_processed_24h / stats.events_received_24h) * 100).toFixed(0)
                              : 0}
                            %
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-brand-dark dark:text-brand-cream font-medium">
                          {stats.events_processed_24h} of {stats.events_received_24h} events processed
                          successfully
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          {stats.events_failed_24h} failed in the last 24 hours
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              )}
            </>
          )}
    </StaffLayout>
  )
}