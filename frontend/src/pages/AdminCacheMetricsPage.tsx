import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Database,
  RefreshCw,
  Loader2,
  Trash2,
  Zap,
  Shield,
  TrendingUp,
  BookOpen,
  Search,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Info,
} from "lucide-react"
import toast from "react-hot-toast"

interface CacheMetricsData {
  cache_hits: number
  cache_misses: number
  total_requests: number
  hit_rate_percent: number
  ttl_seconds?: number
}

interface CacheStats {
  permissions: CacheMetricsData
  recommendations: CacheMetricsData
  trending: CacheMetricsData
}

interface CacheClearResponse {
  status: string
  message: string
  caches_cleared: string[]
  keys_deleted: number
}

interface CacheTypeConfig {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  prefix: string
  color: string
}

const CACHE_TYPES: CacheTypeConfig[] = [
  {
    id: "catalog",
    name: "Catalog Search",
    description: "Search results and catalog queries (Redis)",
    icon: <Search className="w-5 h-5" />,
    prefix: "catalog",
    color: "blue",
  },
  {
    id: "recommendations",
    name: "Recommendations",
    description: "Ebook recommendations (Redis + in-memory)",
    icon: <BookOpen className="w-5 h-5" />,
    prefix: "recommendations",
    color: "purple",
  },
  {
    id: "trending",
    name: "Trending",
    description: "Trending ebooks cache (Redis + in-memory)",
    icon: <TrendingUp className="w-5 h-5" />,
    prefix: "trending",
    color: "orange",
  },
  {
    id: "permissions",
    name: "Permissions",
    description: "Role permissions and settings (in-memory)",
    icon: <Shield className="w-5 h-5" />,
    prefix: "permissions",
    color: "green",
  },
]

export default function AdminCacheMetricsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<CacheStats | null>(null)
  const [clearingCache, setClearingCache] = useState<string | null>(null)
  const [lastClearResult, setLastClearResult] = useState<CacheClearResponse | null>(null)
  const [resetMetrics, setResetMetrics] = useState(false)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && !["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role)))) {
      toast.error("Staff access required")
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

    const confirmMessage = prefix
      ? `Clear ${prefix} cache? This will force data to be reloaded from the database.`
      : "Clear ALL caches? This will temporarily increase database load."

    if (!confirm(confirmMessage)) return

    setClearingCache(prefix || "all")
    setLastClearResult(null)

    try {
      const params = new URLSearchParams()
      if (prefix) params.append("prefix", prefix)
      if (resetMetrics) params.append("reset_metrics", "true")

      const url = `/api/v1/staff/cache/clear${params.toString() ? `?${params.toString()}` : ""}`

      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to clear cache")

      const result: CacheClearResponse = await response.json()
      setLastClearResult(result)

      toast.success(result.message)
      fetchStats()
    } catch (error) {
      toast.error("Failed to clear cache")
    } finally {
      setClearingCache(null)
    }
  }

  const getHitRateColor = (rate: number): string => {
    if (rate >= 80) return "text-green-600 dark:text-green-400"
    if (rate >= 50) return "text-amber-600 dark:text-amber-400"
    return "text-red-600 dark:text-red-400"
  }

  const getHitRateBgColor = (rate: number): string => {
    if (rate >= 80) return "bg-green-500"
    if (rate >= 50) return "bg-amber-500"
    return "bg-red-500"
  }

  const getCacheStats = (cacheId: string): CacheMetricsData | null => {
    if (!stats) return null
    switch (cacheId) {
      case "permissions":
        return stats.permissions
      case "recommendations":
        return stats.recommendations
      case "trending":
        return stats.trending
      default:
        return null
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated || !user || !["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role)) {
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
                Cache Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Monitor cache performance and clear caches for troubleshooting
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchStats}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "motion-safe:animate-spin" : ""}`} />
                Refresh
              </button>
              <button
                onClick={() => handleClearCache()}
                disabled={clearingCache !== null}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {clearingCache === "all" ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Clear All Caches
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
            <div className="flex gap-3">
              <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-200">
                <p className="font-medium mb-1">When to clear caches:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-300">
                  <li>After bulk data imports or updates</li>
                  <li>When troubleshooting stale data issues</li>
                  <li>After permission or role configuration changes</li>
                  <li>When recommendation or trending data seems incorrect</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Reset Metrics Toggle */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={resetMetrics}
                onChange={(e) => setResetMetrics(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-lsc-orange focus:ring-lsc-orange"
              />
              <div>
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  Reset metrics when clearing
                </span>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                  Also reset hit/miss counters to start fresh statistics
                </p>
              </div>
            </label>
          </div>

          {/* Last Clear Result */}
          {lastClearResult && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-green-800 dark:text-green-200">
                    {lastClearResult.message}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {lastClearResult.caches_cleared.map((cache) => (
                      <span
                        key={cache}
                        className="px-2 py-1 text-xs bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-300 rounded"
                      >
                        {cache}
                      </span>
                    ))}
                  </div>
                  {lastClearResult.keys_deleted > 0 && (
                    <p className="mt-2 text-sm text-green-700 dark:text-green-300">
                      {lastClearResult.keys_deleted} Redis keys deleted
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : (
            <>
              {/* Cache Types Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CACHE_TYPES.map((cacheType) => {
                  const cacheStats = getCacheStats(cacheType.id)
                  const isClearing = clearingCache === cacheType.prefix

                  return (
                    <div
                      key={cacheType.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden"
                    >
                      <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg bg-${cacheType.color}-100 dark:bg-${cacheType.color}-900/30 text-${cacheType.color}-600 dark:text-${cacheType.color}-400`}>
                              {cacheType.icon}
                            </div>
                            <div>
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                                {cacheType.name}
                              </h3>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                                {cacheType.description}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleClearCache(cacheType.prefix)}
                            disabled={clearingCache !== null}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {isClearing ? (
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                            Clear
                          </button>
                        </div>
                      </div>

                      {cacheStats ? (
                        <div className="p-4 space-y-3">
                          {/* Hit Rate */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                Hit Rate
                              </span>
                              <span className={`text-sm font-bold ${getHitRateColor(cacheStats.hit_rate_percent)}`}>
                                {cacheStats.hit_rate_percent.toFixed(1)}%
                              </span>
                            </div>
                            <div className="h-2 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${getHitRateBgColor(cacheStats.hit_rate_percent)} transition-all`}
                                style={{ width: `${Math.min(100, cacheStats.hit_rate_percent)}%` }}
                              />
                            </div>
                          </div>

                          {/* Stats Grid */}
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                              <p className="text-lg font-bold text-green-600 dark:text-green-400">
                                {cacheStats.cache_hits.toLocaleString()}
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Hits</p>
                            </div>
                            <div className="p-2 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                              <p className="text-lg font-bold text-red-600 dark:text-red-400">
                                {cacheStats.cache_misses.toLocaleString()}
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Misses</p>
                            </div>
                            <div className="p-2 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                              <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                                {cacheStats.total_requests.toLocaleString()}
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Total</p>
                            </div>
                          </div>

                          {/* TTL if available */}
                          {cacheStats.ttl_seconds && (
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 text-center">
                              TTL: {Math.floor(cacheStats.ttl_seconds / 60)} minutes
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-lsc-dark/50 dark:text-lsc-cream/50">
                          <Database className="w-8 h-8 mx-auto mb-2 opacity-30" />
                          <p className="text-sm">No metrics available</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Overall Summary */}
              {stats && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-lsc-orange" />
                    Overall Cache Performance
                  </h3>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Total Hits */}
                    <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {(
                          stats.permissions.cache_hits +
                          stats.recommendations.cache_hits +
                          stats.trending.cache_hits
                        ).toLocaleString()}
                      </p>
                      <p className="text-sm text-green-700 dark:text-green-300">Total Hits</p>
                    </div>

                    {/* Total Misses */}
                    <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-xl">
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {(
                          stats.permissions.cache_misses +
                          stats.recommendations.cache_misses +
                          stats.trending.cache_misses
                        ).toLocaleString()}
                      </p>
                      <p className="text-sm text-red-700 dark:text-red-300">Total Misses</p>
                    </div>

                    {/* Total Requests */}
                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {(
                          stats.permissions.total_requests +
                          stats.recommendations.total_requests +
                          stats.trending.total_requests
                        ).toLocaleString()}
                      </p>
                      <p className="text-sm text-blue-700 dark:text-blue-300">Total Requests</p>
                    </div>

                    {/* Average Hit Rate */}
                    <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                      {(() => {
                        const totalHits = stats.permissions.cache_hits + stats.recommendations.cache_hits + stats.trending.cache_hits
                        const totalRequests = stats.permissions.total_requests + stats.recommendations.total_requests + stats.trending.total_requests
                        const avgRate = totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0
                        return (
                          <>
                            <p className={`text-2xl font-bold ${getHitRateColor(avgRate)}`}>
                              {avgRate.toFixed(1)}%
                            </p>
                            <p className="text-sm text-purple-700 dark:text-purple-300">Avg Hit Rate</p>
                          </>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Warning for Low Hit Rates */}
              {stats && (
                stats.permissions.hit_rate_percent < 50 ||
                stats.recommendations.hit_rate_percent < 50 ||
                stats.trending.hit_rate_percent < 50
              ) && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                  <div className="flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-800 dark:text-amber-200">
                      <p className="font-medium mb-1">Low cache hit rate detected</p>
                      <p className="text-amber-700 dark:text-amber-300">
                        One or more caches have a hit rate below 50%. This may indicate cache configuration issues
                        or that caches are being cleared too frequently. Consider investigating if this persists.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
