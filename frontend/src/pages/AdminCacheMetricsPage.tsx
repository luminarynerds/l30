import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Database,
  HardDrive,
  RefreshCw,
  Loader2,
  Trash2,
  BarChart3,
  Clock,
  Activity,
  Zap,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
} from "lucide-react"
import toast from "react-hot-toast"

interface CacheMetrics {
  hit_rate_percent: number
  miss_rate_percent: number
  total_requests: number
  hits: number
  misses: number
  evictions: number
  memory_used_mb: number
  memory_limit_mb: number
  keys_count: number
  avg_ttl_seconds: number
  uptime_seconds: number
}

interface CacheEntry {
  key: string
  size_bytes: number
  ttl_seconds: number
  hits: number
  created_at: string
  expires_at: string
}

interface CacheStats {
  current: CacheMetrics
  by_prefix: Record<string, {
    keys: number
    memory_mb: number
    hit_rate: number
  }>
  top_keys: CacheEntry[]
  history_24h: Array<{
    timestamp: string
    hit_rate: number
    memory_percent: number
  }>
}

export default function AdminCacheMetricsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<CacheStats | null>(null)
  const [viewMode, setViewMode] = useState<"overview" | "keys" | "history">("overview")
  const [clearingCache, setClearingCache] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && !["ADMIN", "SUPER_ADMIN"].includes(user.role)))) {
      toast.error("Admin access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchStats = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch("/api/v1/staff/cache/metrics", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch cache metrics")
      const data = await response.json()
      setStats(data)
    } catch (error) {
      toast.error("Failed to load cache metrics")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchStats()
    }
  }, [token, isAuthenticated, fetchStats])

  const handleClearCache = async (prefix?: string) => {
    if (!token) return
    if (!confirm(prefix ? `Clear all cache keys with prefix "${prefix}"?` : "Clear entire cache? This cannot be undone.")) return

    setClearingCache(true)
    try {
      const url = prefix
        ? `/api/v1/staff/cache/clear?prefix=${encodeURIComponent(prefix)}`
        : "/api/v1/staff/cache/clear"
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to clear cache")
      toast.success(prefix ? `Cache cleared for prefix: ${prefix}` : "Cache cleared")
      fetchStats()
    } catch (error) {
      toast.error("Failed to clear cache")
    } finally {
      setClearingCache(false)
    }
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
    return `${Math.floor(seconds / 86400)}d`
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated || !user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return <></>
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="cache" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Cache Metrics
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Monitor and manage application cache performance
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchStats}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => handleClearCache()}
                disabled={clearingCache}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {clearingCache ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Clear All
              </button>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["overview", "keys", "history"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors capitalize ${
                  viewMode === mode
                    ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                }`}
              >
                {mode === "overview" && <BarChart3 className="w-4 h-4" />}
                {mode === "keys" && <Database className="w-4 h-4" />}
                {mode === "history" && <Activity className="w-4 h-4" />}
                {mode}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : stats ? (
            <>
              {viewMode === "overview" && (
                <>
                  {/* Key Metrics */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Zap className="w-4 h-4" />
                        <span className="text-xs uppercase">Hit Rate</span>
                      </div>
                      <p className={`text-2xl font-bold ${
                        stats.current.hit_rate_percent >= 90
                          ? "text-green-600 dark:text-green-400"
                          : stats.current.hit_rate_percent >= 70
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-red-600 dark:text-red-400"
                      }`}>
                        {stats.current.hit_rate_percent.toFixed(1)}%
                      </p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        {stats.current.hits.toLocaleString()} hits / {stats.current.total_requests.toLocaleString()} requests
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <HardDrive className="w-4 h-4" />
                        <span className="text-xs uppercase">Memory Usage</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.current.memory_used_mb.toFixed(1)} MB
                      </p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        of {stats.current.memory_limit_mb} MB ({((stats.current.memory_used_mb / stats.current.memory_limit_mb) * 100).toFixed(1)}%)
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Database className="w-4 h-4" />
                        <span className="text-xs uppercase">Keys</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {stats.current.keys_count.toLocaleString()}
                      </p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        {stats.current.evictions.toLocaleString()} evictions
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs uppercase">Avg TTL</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {formatDuration(stats.current.avg_ttl_seconds)}
                      </p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        Uptime: {formatDuration(stats.current.uptime_seconds)}
                      </p>
                    </div>
                  </div>

                  {/* Cache by Prefix */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Cache by Prefix
                    </h3>
                    {Object.keys(stats.by_prefix).length === 0 ? (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No cache data available</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(stats.by_prefix).map(([prefix, data]) => (
                          <div key={prefix} className="flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {prefix}
                              </p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                {data.keys.toLocaleString()} keys | {data.memory_mb.toFixed(2)} MB | {data.hit_rate.toFixed(1)}% hit rate
                              </p>
                            </div>
                            <button
                              onClick={() => handleClearCache(prefix)}
                              disabled={clearingCache}
                              className="px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                            >
                              Clear
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {viewMode === "keys" && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                      Top Cache Keys
                    </h3>
                  </div>
                  {stats.top_keys.length === 0 ? (
                    <div className="p-8 text-center">
                      <Database className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No cache keys found</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-lsc-border dark:divide-earth-700">
                      {stats.top_keys.map((entry, index) => (
                        <div key={entry.key} className="p-4 flex items-center justify-between">
                          <div>
                            <p className="font-mono text-sm text-lsc-dark dark:text-lsc-cream truncate max-w-md">
                              {entry.key}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                              <span>{formatBytes(entry.size_bytes)}</span>
                              <span>TTL: {formatDuration(entry.ttl_seconds)}</span>
                              <span>{entry.hits} hits</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              Expires: {new Date(entry.expires_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {viewMode === "history" && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                    Cache Performance (24h)
                  </h3>
                  {stats.history_24h.length === 0 ? (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No historical data available</p>
                  ) : (
                    <div className="space-y-2">
                      {stats.history_24h.slice(-12).map((point, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 w-20">
                            {new Date(point.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-lsc-cream dark:bg-earth-700 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${
                                    point.hit_rate >= 90
                                      ? "bg-green-500"
                                      : point.hit_rate >= 70
                                      ? "bg-amber-500"
                                      : "bg-red-500"
                                  }`}
                                  style={{ width: `${point.hit_rate}%` }}
                                />
                              </div>
                              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 w-12">
                                {point.hit_rate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                          <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 w-16 text-right">
                            {point.memory_percent.toFixed(0)}% mem
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </section>
      </div>
    </div>
  )
}
