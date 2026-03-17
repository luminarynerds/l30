import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  BookOpen,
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
  Globe,
  Key,
  Database,
  Clock,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface OverDriveConfig {
  library_id: string
  client_key?: string
  client_secret_set: boolean
  website_id?: string
  ils_name?: string
  is_enabled: boolean
  auto_sync_enabled: boolean
  sync_interval_hours: number
  webhook_url?: string
  webhook_enabled: boolean
  last_sync?: string
  last_sync_status?: string
}

interface OverDriveStats {
  total_titles: number
  available_titles: number
  checked_out: number
  holds_waiting: number
  last_sync_titles_added: number
  last_sync_titles_removed: number
}

interface WebhookEvent {
  id: number
  event_type: string
  payload_preview?: string
  processed: boolean
  processed_at?: string
  error?: string
  created_at: string
}

export default function AdminOverDriveSettingsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [config, setConfig] = useState<OverDriveConfig | null>(null)
  const [stats, setStats] = useState<OverDriveStats | null>(null)
  const [webhookEvents, setWebhookEvents] = useState<WebhookEvent[]>([])
  const [viewMode, setViewMode] = useState<"config" | "stats" | "webhooks">("config")
  const [newClientSecret, setNewClientSecret] = useState("")

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role))) {
      toast.error("Admin access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchConfig = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/overdrive/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch config")
      const data = await response.json()
      setConfig(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveSettings.failedToLoadOverdriveConfiguration'))
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  const fetchWebhookEvents = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/overdrive-webhooks/events?limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch webhook events")
      const data = await response.json()
      setWebhookEvents(data.events || [])
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchConfig()
      fetchStats()
      fetchWebhookEvents()
    }
  }, [token, isAuthenticated, fetchConfig, fetchStats, fetchWebhookEvents])

  const handleSaveConfig = async () => {
    if (!token || !config) return
    setIsSaving(true)
    try {
      const payload: Record<string, unknown> = {
        library_id: config.library_id,
        client_key: config.client_key,
        website_id: config.website_id,
        ils_name: config.ils_name,
        is_enabled: config.is_enabled,
        auto_sync_enabled: config.auto_sync_enabled,
        sync_interval_hours: config.sync_interval_hours,
        webhook_enabled: config.webhook_enabled,
      }
      if (newClientSecret) {
        payload.client_secret = newClientSecret
      }

      const response = await fetch(`${API_BASE}/overdrive/settings`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error("Failed to save config")
      toast.success("Configuration saved")
      setNewClientSecret("")
      fetchConfig()
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveSettings.failedToSaveConfiguration'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestConnection = async () => {
    if (!token) return
    setIsTesting(true)
    try {
      const response = await fetch(`${API_BASE}/overdrive/test-connection`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Connection test failed")
      const data = await response.json()
      if (data.success) {
        toast.success("Connection successful!")
      } else {
        toast.error(data.message || "Connection failed")
      }
    } catch (error: unknown) {
      toast.error("Connection test failed")
    } finally {
      setIsTesting(false)
    }
  }

  const handleTriggerSync = async () => {
    if (!token) return
    setIsSyncing(true)
    try {
      const response = await fetch(`${API_BASE}/overdrive/sync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Sync failed")
      toast.success(t('admin.adminOverDriveSettings.syncStartedThisMayTake'))
      setTimeout(fetchStats, 5000)
    } catch (error: unknown) {
      toast.error(t('admin.adminOverDriveSettings.failedToStartSync'))
    } finally {
      setIsSyncing(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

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
    <StaffLayout title="OverDrive Settings">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                OverDrive Settings
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Configure OverDrive digital content integration
              </p>
            </div>
            <button
              onClick={() => {
                fetchConfig()
                fetchStats()
                fetchWebhookEvents()
              }}
              className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["config", "stats", "webhooks"] as const).map((mode) => (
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
                {mode === "stats" && <BarChart3 className="w-4 h-4" />}
                {mode === "webhooks" && <Globe className="w-4 h-4" />}
                {mode}
              </button>
            ))}
          </div>

          {viewMode === "config" && (
            <>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : config ? (
                <div className="space-y-6">
                  {/* Connection Status */}
                  <div className={`p-4 rounded-xl ${
                    config.is_enabled
                      ? "bg-green-100 dark:bg-green-900/30"
                      : "bg-earth-100 dark:bg-earth-700"
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {config.is_enabled ? (
                          <Wifi className="w-5 h-5 text-green-600 dark:text-green-400" />
                        ) : (
                          <WifiOff className="w-5 h-5 text-earth-600 dark:text-earth-300" />
                        )}
                        <div>
                          <p className="font-semibold text-brand-dark dark:text-brand-cream">
                            OverDrive Integration: {config.is_enabled ? "Enabled" : "Disabled"}
                          </p>
                          {config.last_sync && (
                            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                              Last sync: {formatDate(config.last_sync)} - {config.last_sync_status}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleTestConnection}
                          disabled={isTesting}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm text-brand-accent hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-lg disabled:opacity-50"
                        >
                          {isTesting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <TestTube2 className="w-4 h-4" />}
                          Test
                        </button>
                        <button
                          onClick={handleTriggerSync}
                          disabled={isSyncing || !config.is_enabled}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
                        >
                          {isSyncing ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                          Sync Now
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Configuration Form */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      API Configuration
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Integration Enabled
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.is_enabled}
                            onChange={(e) => setConfig({ ...config, is_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Library ID
                          </label>
                          <input
                            type="text"
                            value={config.library_id || ""}
                            onChange={(e) => setConfig({ ...config, library_id: e.target.value })}
                            placeholder={t('admin.adminOverDriveSettings.yourOverdriveLibraryId')}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Website ID
                          </label>
                          <input
                            type="text"
                            value={config.website_id || ""}
                            onChange={(e) => setConfig({ ...config, website_id: e.target.value })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Client Key
                          </label>
                          <input
                            type="text"
                            value={config.client_key || ""}
                            onChange={(e) => setConfig({ ...config, client_key: e.target.value })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Client Secret {config.client_secret_set && "(set)"}
                          </label>
                          <input
                            type="password"
                            value={newClientSecret}
                            onChange={(e) => setNewClientSecret(e.target.value)}
                            placeholder={config.client_secret_set ? "Enter new secret to change" : "Enter client secret"}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                          ILS Name
                        </label>
                        <input
                          type="text"
                          value={config.ils_name || ""}
                          onChange={(e) => setConfig({ ...config, ils_name: e.target.value })}
                          placeholder="Your ILS identifier"
                          className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sync Settings */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Sync Settings
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Auto Sync Enabled
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Automatically sync catalog with OverDrive
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.auto_sync_enabled}
                            onChange={(e) => setConfig({ ...config, auto_sync_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                          Sync Interval (hours)
                        </label>
                        <input
                          type="number"
                          value={config.sync_interval_hours}
                          onChange={(e) => setConfig({ ...config, sync_interval_hours: parseInt(e.target.value) || 24 })}
                          min={1}
                          max={168}
                          className="w-32 px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Webhooks Enabled
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Receive real-time updates from OverDrive
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.webhook_enabled}
                            onChange={(e) => setConfig({ ...config, webhook_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-700 flex justify-end">
                      <button
                        onClick={handleSaveConfig}
                        disabled={isSaving}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
                      >
                        {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Configuration
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {viewMode === "stats" && (
            <>
              {stats ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <BookOpen className="w-4 h-4" />
                      <span className="text-xs uppercase">Total Titles</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      {stats.total_titles.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-xs uppercase">Available</span>
                    </div>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {stats.available_titles.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <Database className="w-4 h-4" />
                      <span className="text-xs uppercase">Checked Out</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                      {stats.checked_out.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs uppercase">Holds Waiting</span>
                    </div>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                      {stats.holds_waiting.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <RefreshCw className="w-4 h-4" />
                      <span className="text-xs uppercase">Last Sync Added</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      +{stats.last_sync_titles_added.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <RefreshCw className="w-4 h-4" />
                      <span className="text-xs uppercase">Last Sync Removed</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      -{stats.last_sync_titles_removed.toLocaleString()}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              )}
            </>
          )}

          {viewMode === "webhooks" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Recent Webhook Events
                </h3>
              </div>
              {webhookEvents.length === 0 ? (
                <div className="p-8 text-center">
                  <Globe className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminOverDriveSettings.noWebhookEventsYet')}</p>
                </div>
              ) : (
                <div className="divide-y divide-brand-border dark:divide-earth-700">
                  {webhookEvents.map((event) => (
                    <div key={event.id} className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {event.event_type}
                        </span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                          event.processed
                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                            : event.error
                            ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                            : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                        }`}>
                          {event.processed ? "Processed" : event.error ? "Error" : "Pending"}
                        </span>
                      </div>
                      <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                        {formatDate(event.created_at)}
                        {event.processed_at && ` - Processed: ${formatDate(event.processed_at)}`}
                      </p>
                      {event.error && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{event.error}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
    </StaffLayout>
  )
}