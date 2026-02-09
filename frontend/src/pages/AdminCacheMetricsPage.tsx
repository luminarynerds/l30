import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Database,
  RefreshCw,
  Loader2,
  Trash2,
  BarChart3,
  Clock,
  Zap,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Layers,
  Search,
  BookOpen,
  Shield,
} from "lucide-react"
import toast from "react-hot-toast"

// Interface for individual service cache metrics
interface ServiceCacheMetrics {
  cache_hits: number
  cache_misses: number
  total_requests: number
  hit_rate_percent: number
  ttl_seconds?: number
  by_prefix?: Record<string, {
    hits: number
    misses: number
    total: number
    hit_rate_percent: number
  }>
}

// Interface for the full cache metrics response
interface CacheMetricsResponse {
  catalog: ServiceCacheMetrics
  permissions: ServiceCacheMetrics
  recommendations: ServiceCacheMetrics
  trending: ServiceCacheMetrics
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
  const [stats, setStats] = useState<CacheMetricsResponse | null>(null)
  const [viewMode, setViewMode] = useState<"overview" | "catalog" | "services">("overview")
  const [clearingCache, setClearingCache] = useState<string | null>(null)
  const [resetMetrics, setResetMetrics] = useState(false)
  const [lastClearResult, setLastClearResult] = useState<CacheClearResponse | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role))) {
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

  const getTotalStats = (): { hits: number; misses: number; total: number; hitRate: number } => {
    if (!stats) return { hits: 0, misses: 0, total: 0, hitRate: 0 }

    const services = [stats.catalog, stats.permissions, stats.recommendations, stats.trending]
    const hits = services.reduce((sum, s) => sum + (s?.cache_hits || 0), 0)
    const misses = services.reduce((sum, s) => sum + (s?.cache_misses || 0), 0)
    const total = hits + misses
    const hitRate = total > 0 ? (hits / total) * 100 : 0

    return { hits, misses, total, hitRate }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role)) {
    return <></>
  }

  const totalStats = getTotalStats()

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
                Monitor cache hit/miss ratios across all services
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

          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            {(["overview", "catalog", "services"] as const).map((mode) => (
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
                {mode === "catalog" && <Database className="w-4 h-4" />}
                {mode === "services" && <Layers className="w-4 h-4" />}
                {mode}
              </button>
            ))}
          </div>

          {/* Reset Metrics Toggle */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={resetMetrics}
                onChange={(e) => setResetMetrics(e.target.checked)}
                className="w-4 h-4 rounded border-earth-300 text-lsc-orange focus:ring-lsc-orange"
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
              {viewMode === "overview" && (
                <>
                  {/* Overall Metrics */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Zap className="w-4 h-4" />
                        <span className="text-xs uppercase">Overall Hit Rate</span>
                      </div>
                      <p className={`text-2xl font-bold ${getHitRateColor(totalStats.hitRate)}`}>
                        {totalStats.hitRate.toFixed(1)}%
                      </p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        Across all services
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-xs uppercase">Cache Hits</span>
                      </div>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {totalStats.hits.toLocaleString()}
                      </p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        Served from cache
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <XCircle className="w-4 h-4 text-red-500" />
                        <span className="text-xs uppercase">Cache Misses</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {totalStats.misses.toLocaleString()}
                      </p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        Fetched from database
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <BarChart3 className="w-4 h-4" />
                        <span className="text-xs uppercase">Total Requests</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {totalStats.total.toLocaleString()}
                      </p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        Since last restart
                      </p>
                    </div>
                  </div>

                  {/* Service Comparison */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Cache Performance by Service
                    </h3>
                    <div className="space-y-4">
                      {[
                        { name: "Catalog", data: stats.catalog, description: "Search, books, materials" },
                        { name: "Permissions", data: stats.permissions, description: "User authorization" },
                        { name: "Recommendations", data: stats.recommendations, description: "Book recommendations" },
                        { name: "Trending", data: stats.trending, description: "Popular items" },
                      ].map((service) => (
                        <div key={service.name} className="p-4 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {service.name}
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                                {service.description}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-lg font-bold ${getHitRateColor(service.data?.hit_rate_percent || 0)}`}>
                                {(service.data?.hit_rate_percent || 0).toFixed(1)}%
                              </p>
                              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                                {(service.data?.total_requests || 0).toLocaleString()} requests
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-lsc-cream dark:bg-earth-600 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${getHitRateBgColor(service.data?.hit_rate_percent || 0)}`}
                                style={{ width: `${service.data?.hit_rate_percent || 0}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                            <span className="text-green-600 dark:text-green-400">
                              {(service.data?.cache_hits || 0).toLocaleString()} hits
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                              {(service.data?.cache_misses || 0).toLocaleString()} misses
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {viewMode === "catalog" && (
                <div className="space-y-6">
                  {/* Catalog Cache Summary */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Zap className="w-4 h-4" />
                        <span className="text-xs uppercase">Catalog Hit Rate</span>
                      </div>
                      <p className={`text-2xl font-bold ${getHitRateColor(stats.catalog?.hit_rate_percent || 0)}`}>
                        {(stats.catalog?.hit_rate_percent || 0).toFixed(1)}%
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-xs uppercase">Hits</span>
                      </div>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {(stats.catalog?.cache_hits || 0).toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <XCircle className="w-4 h-4 text-red-500" />
                        <span className="text-xs uppercase">Misses</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {(stats.catalog?.cache_misses || 0).toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs uppercase">TTL</span>
                      </div>
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {Math.floor((stats.catalog?.ttl_seconds || 300) / 60)}m
                      </p>
                    </div>
                  </div>

                  {/* Catalog Cache by Prefix */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Catalog Cache by Endpoint
                    </h3>
                    {!stats.catalog?.by_prefix || Object.keys(stats.catalog.by_prefix).length === 0 ? (
                      <div className="text-center py-8">
                        <Database className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No cache data yet</p>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                          Metrics will appear after catalog requests are made
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(stats.catalog.by_prefix)
                          .sort((a, b) => b[1].total - a[1].total)
                          .map(([prefix, data]) => (
                          <div key={prefix} className="p-4 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <p className="font-mono text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                  {prefix}
                                </p>
                                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                                  {data.total.toLocaleString()} total requests
                                </p>
                              </div>
                              <div className="text-right">
                                <p className={`text-lg font-bold ${getHitRateColor(data.hit_rate_percent)}`}>
                                  {data.hit_rate_percent.toFixed(1)}%
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-lsc-cream dark:bg-earth-600 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${getHitRateBgColor(data.hit_rate_percent)}`}
                                  style={{ width: `${data.hit_rate_percent}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-2 text-xs">
                              <span className="text-green-600 dark:text-green-400">
                                {data.hits.toLocaleString()} hits
                              </span>
                              <span className="text-red-600 dark:text-red-400">
                                {data.misses.toLocaleString()} misses
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Cache Health Indicators */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                      Cache Health Analysis
                    </h3>
                    <div className="space-y-3">
                      {(stats.catalog?.hit_rate_percent || 0) >= 70 ? (
                        <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-green-800 dark:text-green-300">
                              Good cache performance
                            </p>
                            <p className="text-sm text-green-700 dark:text-green-400">
                              Frequently accessed catalog items are being served from cache effectively.
                            </p>
                          </div>
                          <button
                            onClick={() => handleClearCache("catalog")}
                            disabled={clearingCache !== null}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {clearingCache === "catalog" ? (
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                            Clear
                          </button>
                        </div>
                      ) : (stats.catalog?.hit_rate_percent || 0) >= 40 ? (
                        <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                          <TrendingDown className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-amber-800 dark:text-amber-300">
                              Moderate cache performance
                            </p>
                            <p className="text-sm text-amber-700 dark:text-amber-400">
                              Consider if TTL is too short or if cache is being invalidated too frequently.
                            </p>
                          </div>
                        </div>
                      ) : (stats.catalog?.total_requests || 0) > 0 ? (
                        <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-red-800 dark:text-red-300">
                              Low cache performance
                            </p>
                            <p className="text-sm text-red-700 dark:text-red-400">
                              Most requests are hitting the database. Review cache invalidation patterns.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3 p-3 bg-earth-50 dark:bg-earth-900/20 rounded-lg">
                          <Database className="w-5 h-5 text-earth-600 dark:text-earth-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-earth-800 dark:text-earth-300">
                              No data yet
                            </p>
                            <p className="text-sm text-earth-700 dark:text-earth-400">
                              Cache metrics will appear after catalog requests are made.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === "services" && (
                <div className="grid gap-6 md:grid-cols-2">
                  {[
                    { name: "Catalog", data: stats.catalog, icon: Database, description: "Search, books, materials, individual items" },
                    { name: "Permissions", data: stats.permissions, icon: CheckCircle, description: "User authorization and role checks" },
                    { name: "Recommendations", data: stats.recommendations, icon: TrendingUp, description: "Book recommendations engine" },
                    { name: "Trending", data: stats.trending, icon: Zap, description: "Popular and trending items" },
                  ].map((service) => (
                    <div key={service.name} className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-lg">
                          <service.icon className="w-5 h-5 text-lsc-orange" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {service.name}
                          </h3>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                            {service.description}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Hit Rate</span>
                            <span className={`font-bold ${getHitRateColor(service.data?.hit_rate_percent || 0)}`}>
                              {(service.data?.hit_rate_percent || 0).toFixed(1)}%
                            </span>
                          </div>
                          <div className="bg-lsc-cream dark:bg-earth-600 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${getHitRateBgColor(service.data?.hit_rate_percent || 0)}`}
                              style={{ width: `${service.data?.hit_rate_percent || 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="p-2 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                            <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                              {(service.data?.total_requests || 0).toLocaleString()}
                            </p>
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Total</p>
                          </div>
                          <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <p className="text-lg font-bold text-green-600 dark:text-green-400">
                              {(service.data?.cache_hits || 0).toLocaleString()}
                            </p>
                            <p className="text-xs text-green-700 dark:text-green-400">Hits</p>
                          </div>
                          <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <p className="text-lg font-bold text-red-600 dark:text-red-400">
                              {(service.data?.cache_misses || 0).toLocaleString()}
                            </p>
                            <p className="text-xs text-red-700 dark:text-red-400">Misses</p>
                          </div>
                        </div>

                        {service.data?.ttl_seconds && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Cache TTL</span>
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {Math.floor(service.data.ttl_seconds / 60)} minutes
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
