import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  MessageSquare,
  Settings,
  RefreshCw,
  Loader2,
  Save,
  CheckCircle,
  AlertTriangle,
  TestTube2,
  BarChart3,
  Phone,
  Clock,
  Send,
  Bell,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface SMSConfig {
  provider: string
  provider_enabled: boolean
  from_number?: string
  account_sid?: string
  auth_token_set: boolean
  rate_limit_per_hour: number
  rate_limit_per_day: number
  opt_in_required: boolean
  allow_marketing: boolean
  quiet_hours_start?: string
  quiet_hours_end?: string
  templates_enabled: boolean
}

interface SMSStats {
  messages_sent_today: number
  messages_sent_this_month: number
  delivery_rate_percent: number
  opt_in_count: number
  opt_out_count: number
}

interface SMSTemplate {
  id: number
  name: string
  template_type: string
  content: string
  is_active: boolean
}

export default function AdminSMSSettingsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [config, setConfig] = useState<SMSConfig | null>(null)
  const [stats, setStats] = useState<SMSStats | null>(null)
  const [templates, setTemplates] = useState<SMSTemplate[]>([])
  const [testNumber, setTestNumber] = useState("")
  const [viewMode, setViewMode] = useState<"config" | "templates" | "stats">("config")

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
      const response = await fetch(`${API_BASE}/sms/config`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch config")
      const data = await response.json()
      setConfig(data)
    } catch (error: unknown) {
      toast.error(t('admin.adminSMSSettings.failedToLoadSmsConfiguration'))
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/sms/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  const fetchTemplates = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/sms/templates`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch templates")
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchConfig()
      fetchStats()
      fetchTemplates()
    }
  }, [token, isAuthenticated, fetchConfig, fetchStats, fetchTemplates])

  const handleSaveConfig = async () => {
    if (!token || !config) return
    setIsSaving(true)
    try {
      const response = await fetch(`${API_BASE}/sms/config`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider_enabled: config.provider_enabled,
          rate_limit_per_hour: config.rate_limit_per_hour,
          rate_limit_per_day: config.rate_limit_per_day,
          opt_in_required: config.opt_in_required,
          allow_marketing: config.allow_marketing,
          quiet_hours_start: config.quiet_hours_start,
          quiet_hours_end: config.quiet_hours_end,
        }),
      })
      if (!response.ok) throw new Error("Failed to save config")
      toast.success("Configuration saved")
    } catch (error: unknown) {
      toast.error(t('admin.adminSMSSettings.failedToSaveConfiguration'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestSMS = async () => {
    if (!token || !testNumber) {
      toast.error(t('admin.adminSMSSettings.pleaseEnterAPhoneNumber'))
      return
    }
    try {
      const response = await fetch(`${API_BASE}/sms/test`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: testNumber }),
      })
      if (!response.ok) throw new Error("Failed to send test SMS")
      toast.success("Test SMS sent")
    } catch (error: unknown) {
      toast.error(t('admin.adminSMSSettings.failedToSendTestSms'))
    }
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
    <StaffLayout title="SMS Configuration">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                SMS Configuration
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Configure SMS notifications and messaging settings
              </p>
            </div>
            <button
              onClick={() => {
                fetchConfig()
                fetchStats()
                fetchTemplates()
              }}
              className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["config", "templates", "stats"] as const).map((mode) => (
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
                {mode === "templates" && <MessageSquare className="w-4 h-4" />}
                {mode === "stats" && <BarChart3 className="w-4 h-4" />}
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
                  {/* Provider Status */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Provider Status
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between p-4 bg-brand-cream/50 dark:bg-earth-700 rounded-lg">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Provider: {config.provider || "Not configured"}
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            From: {config.from_number || "Not set"}
                          </p>
                        </div>
                        <div className={`flex items-center gap-2 ${config.provider_enabled ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                          {config.provider_enabled ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                          <span className="text-sm font-medium">
                            {config.provider_enabled ? "Enabled" : "Disabled"}
                          </span>
                        </div>
                      </div>
                      <div className="p-4 bg-brand-cream/50 dark:bg-earth-700 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Phone className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
                          <span className="font-medium text-brand-dark dark:text-brand-cream">Test SMS</span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="tel"
                            value={testNumber}
                            onChange={(e) => setTestNumber(e.target.value)}
                            placeholder="+1234567890"
                            className="flex-1 px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                          <button
                            onClick={handleTestSMS}
                            className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
                          >
                            <TestTube2 className="w-4 h-4" />
                            Test
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Settings */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">
                      Settings
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            SMS Enabled
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Enable or disable SMS notifications
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.provider_enabled}
                            onChange={(e) => setConfig({ ...config, provider_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Opt-In Required
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Require patrons to opt-in before receiving SMS
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.opt_in_required}
                            onChange={(e) => setConfig({ ...config, opt_in_required: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            Marketing Messages
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            Allow marketing and promotional messages
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.allow_marketing}
                            onChange={(e) => setConfig({ ...config, allow_marketing: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-brand-accent"></div>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Rate Limit (per hour)
                          </label>
                          <input
                            type="number"
                            value={config.rate_limit_per_hour}
                            onChange={(e) => setConfig({ ...config, rate_limit_per_hour: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Rate Limit (per day)
                          </label>
                          <input
                            type="number"
                            value={config.rate_limit_per_day}
                            onChange={(e) => setConfig({ ...config, rate_limit_per_day: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Quiet Hours Start
                          </label>
                          <input
                            type="time"
                            value={config.quiet_hours_start || ""}
                            onChange={(e) => setConfig({ ...config, quiet_hours_start: e.target.value })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                            Quiet Hours End
                          </label>
                          <input
                            type="time"
                            value={config.quiet_hours_end || ""}
                            onChange={(e) => setConfig({ ...config, quiet_hours_end: e.target.value })}
                            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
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
                        {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Configuration
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {viewMode === "templates" && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  SMS Templates
                </h3>
              </div>
              {templates.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageSquare className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">No templates configured</p>
                </div>
              ) : (
                <div className="divide-y divide-brand-border dark:divide-earth-700">
                  {templates.map((template) => (
                    <div key={template.id} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-brand-dark dark:text-brand-cream">
                            {template.name}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300">
                            {template.template_type}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                          template.is_active
                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                            : "bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                        }`}>
                          {template.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 bg-brand-cream/50 dark:bg-earth-700 p-2 rounded">
                        {template.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === "stats" && (
            <>
              {stats ? (
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <Send className="w-4 h-4" />
                      <span className="text-xs uppercase">Sent Today</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      {stats.messages_sent_today}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <BarChart3 className="w-4 h-4" />
                      <span className="text-xs uppercase">This Month</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      {stats.messages_sent_this_month}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-xs uppercase">Delivery Rate</span>
                    </div>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {stats.delivery_rate_percent.toFixed(1)}%
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <Bell className="w-4 h-4" />
                      <span className="text-xs uppercase">Opted In</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      {stats.opt_in_count}
                    </p>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-xs uppercase">Opted Out</span>
                    </div>
                    <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                      {stats.opt_out_count}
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
    </StaffLayout>
  )
}