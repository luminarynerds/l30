import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Share2,
  Settings,
  RefreshCw,
  Loader2,
  Save,
  Globe,
  Mail,
  Link2,
  BarChart3,
  Copy,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation} from '@/i18n'

interface SocialSharingConfig {
  sharing_enabled: boolean
  share_buttons_enabled: boolean
  default_message_template?: string
  bluesky_handle?: string
  mastodon_handle?: string
  pinterest_enabled: boolean
  bluesky_enabled: boolean
  mastodon_enabled: boolean
  email_enabled: boolean
  copy_link_enabled: boolean
  share_counts_enabled: boolean
  og_default_image?: string
  utm_tracking_enabled: boolean
  utm_source?: string
  utm_medium?: string
}

interface SharingStats {
  total_shares_today: number
  total_shares_week: number
  total_shares_month: number
  shares_by_platform: Record<string, number>
  most_shared_items: Array<{
    item_id: number
    item_title: string
    share_count: number
  }>
}

export default function AdminSocialSharingPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [config, setConfig] = useState<SocialSharingConfig | null>(null)
  const [stats, setStats] = useState<SharingStats | null>(null)
  const [viewMode, setViewMode] = useState<"config" | "stats">("config")

  useEffect(() => {
    if (!authLoading && (!user || !["admin", "super_admin"].includes(user.role))) {
      toast.error(t('toast.adminAPIStatus.adminAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchConfig = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/sharing/config`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch config")
      const data = await response.json()
      setConfig(data)
    } catch (_error: unknown) {
      toast.error(t('admin.adminSocialSharing.failedToLoadSocialSharing'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/sharing/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchConfig()
      fetchStats()
    }
  }, [token, isAuthenticated, fetchConfig, fetchStats])

  const handleSaveConfig = async () => {
    if (!token || !config) return
    setIsSaving(true)
    try {
      const response = await fetch(`${API_BASE}/sharing/config`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(config),
      })
      if (!response.ok) throw new Error("Failed to save config")
      toast.success(t('toast.adminSMSSettings.configurationSaved'))
    } catch (_error: unknown) {
      toast.error(t('admin.adminSocialSharing.failedToSaveConfiguration'))
    } finally {
      setIsSaving(false)
    }
  }

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "bluesky":
        return <Globe className="w-4 h-4" />
      case "mastodon":
        return <Globe className="w-4 h-4" />
      case "email":
        return <Mail className="w-4 h-4" />
      case "copy_link":
        return <Copy className="w-4 h-4" />
      default:
        return <Share2 className="w-4 h-4" />
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["admin", "super_admin"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="Social Sharing Settings">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Social Sharing Settings
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Configure social media sharing options and tracking
              </p>
            </div>
            <button
              onClick={() => {
                fetchConfig()
                fetchStats()
              }}
              className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["config", "stats"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                  viewMode === mode
                    ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                }`}
              >
                {mode === "config" && <Settings className="w-4 h-4" />}
                {mode === "stats" && <BarChart3 className="w-4 h-4" />}
                {mode}
              </button>
            ))}
          </div>

          {viewMode === "config" && (
            <>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : config ? (
                <div className="space-y-6">
                  {/* General Settings */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      General Settings
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            Social Sharing Enabled
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Enable or disable all social sharing features
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.sharing_enabled}
                            onChange={(e) => setConfig({ ...config, sharing_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-lsc-orange rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-lsc-orange"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            Show Share Buttons
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Display share buttons on catalog items and events
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.share_buttons_enabled}
                            onChange={(e) => setConfig({ ...config, share_buttons_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-lsc-orange rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-lsc-orange"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            Show Share Counts
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Display the number of times content has been shared
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.share_counts_enabled}
                            onChange={(e) => setConfig({ ...config, share_counts_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-lsc-orange rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-lsc-orange"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Platform Settings */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Platform Settings
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                          Bluesky Handle
                        </label>
                        <div className="flex">
                          <span className="px-3 py-2 bg-lsc-cream dark:bg-earth-700 border border-r-0 border-lsc-border dark:border-earth-700 rounded-l-lg text-lsc-dark/70 dark:text-lsc-cream/70">
                            @
                          </span>
                          <input
                            type="text"
                            value={config.bluesky_handle || ""}
                            onChange={(e) => setConfig({ ...config, bluesky_handle: e.target.value })}
                            placeholder={t('placeholder.adminSocialSharing.yourlibrarybskysocial')}
                            className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-r-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                          Mastodon Handle
                        </label>
                        <div className="flex">
                          <span className="px-3 py-2 bg-lsc-cream dark:bg-earth-700 border border-r-0 border-lsc-border dark:border-earth-700 rounded-l-lg text-lsc-dark/70 dark:text-lsc-cream/70">
                            @
                          </span>
                          <input
                            type="text"
                            value={config.mastodon_handle || ""}
                            onChange={(e) => setConfig({ ...config, mastodon_handle: e.target.value })}
                            placeholder={t('placeholder.adminSocialSharing.yourlibrarymastodonsocial')}
                            className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-r-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="bluesky"
                            checked={config.bluesky_enabled}
                            onChange={(e) => setConfig({ ...config, bluesky_enabled: e.target.checked })}
                            className="w-4 h-4 text-lsc-orange bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                          />
                          <label htmlFor="bluesky" className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                            <Globe className="w-4 h-4" />
                            Bluesky
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="mastodon"
                            checked={config.mastodon_enabled}
                            onChange={(e) => setConfig({ ...config, mastodon_enabled: e.target.checked })}
                            className="w-4 h-4 text-lsc-orange bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                          />
                          <label htmlFor="mastodon" className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                            <Globe className="w-4 h-4" />
                            Mastodon
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="pinterest"
                            checked={config.pinterest_enabled}
                            onChange={(e) => setConfig({ ...config, pinterest_enabled: e.target.checked })}
                            className="w-4 h-4 text-lsc-orange bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                          />
                          <label htmlFor="pinterest" className="text-sm text-lsc-dark dark:text-lsc-cream">
                            Pinterest
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="email_share"
                            checked={config.email_enabled}
                            onChange={(e) => setConfig({ ...config, email_enabled: e.target.checked })}
                            className="w-4 h-4 text-lsc-orange bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                          />
                          <label htmlFor="email_share" className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                            <Mail className="w-4 h-4" />
                            Email
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="copy_link"
                            checked={config.copy_link_enabled}
                            onChange={(e) => setConfig({ ...config, copy_link_enabled: e.target.checked })}
                            className="w-4 h-4 text-lsc-orange bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                          />
                          <label htmlFor="copy_link" className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                            <Link2 className="w-4 h-4" />
                            Copy Link
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* UTM Tracking */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      UTM Tracking
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            Enable UTM Tracking
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Add UTM parameters to shared links
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.utm_tracking_enabled}
                            onChange={(e) => setConfig({ ...config, utm_tracking_enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-earth-200 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-lsc-orange rounded-full peer dark:bg-earth-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-earth-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-earth-500 peer-checked:bg-lsc-orange"></div>
                        </label>
                      </div>

                      {config.utm_tracking_enabled && (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                              UTM Source
                            </label>
                            <input
                              type="text"
                              value={config.utm_source || ""}
                              onChange={(e) => setConfig({ ...config, utm_source: e.target.value })}
                              placeholder={t('placeholder.adminSocialSharing.librarycatalog')}
                              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                              UTM Medium
                            </label>
                            <input
                              type="text"
                              value={config.utm_medium || ""}
                              onChange={(e) => setConfig({ ...config, utm_medium: e.target.value })}
                              placeholder={t('placeholder.adminSocialSharing.social')}
                              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700 flex justify-end">
                      <button
                        onClick={handleSaveConfig}
                        disabled={isSaving}
                        className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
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
                <div className="space-y-6">
                  {/* Summary Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Share2 className="w-4 h-4" />
                        <span className="text-xs uppercase">Today</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.total_shares_today}
                      </p>
                    </div>
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Share2 className="w-4 h-4" />
                        <span className="text-xs uppercase">This Week</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.total_shares_week}
                      </p>
                    </div>
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Share2 className="w-4 h-4" />
                        <span className="text-xs uppercase">This Month</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.total_shares_month}
                      </p>
                    </div>
                  </div>

                  {/* Shares by Platform */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Shares by Platform
                    </h3>
                    <div className="space-y-3">
                      {Object.entries(stats.shares_by_platform).map(([platform, count]) => (
                        <div key={platform} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getPlatformIcon(platform)}
                            <span className="text-lsc-dark dark:text-lsc-cream capitalize">
                              {platform.replace("_", " ")}
                            </span>
                          </div>
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Most Shared Items */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Most Shared Items
                    </h3>
                    {stats.most_shared_items.length === 0 ? (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminSocialSharing.noSharedItemsYet')}</p>
                    ) : (
                      <div className="space-y-3">
                        {stats.most_shared_items.map((item, index) => (
                          <div key={item.item_id} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 flex items-center justify-center rounded-full bg-lsc-cream dark:bg-earth-700 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                {index + 1}
                              </span>
                              <span className="text-lsc-dark dark:text-lsc-cream">
                                {item.item_title}
                              </span>
                            </div>
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {item.share_count} shares
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                </div>
              )}
            </>
          )}
    </StaffLayout>
  )
}