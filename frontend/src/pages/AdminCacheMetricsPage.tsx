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

export default function AdminCacheMetricsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<CacheMetricsResponse | null>(null)
  const [viewMode, setViewMode] = useState<"overview" | "catalog" | "services">("overview")
  const [clearingCache, setClearingCache] = useState(false)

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

  if (!isAuthenticated || !user || !["ADMIN", "SUPER_ADMIN", "STAFF"].includes(user.role)) {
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
                Cache Metrics
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Monitor cache hit/miss ratios across all services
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

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : stats ? (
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
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                              <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                                {service.description}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-lg font-bold ${getHitRateColor(service.data?.hit_rate_percent || 0)}`}>
                                {(service.data?.hit_rate_percent || 0).toFixed(1)}%
                              </p>
                              <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                          <div className="flex items-center justify-between mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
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
                                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                        <div className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-900/20 rounded-lg">
                          <Database className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-gray-800 dark:text-gray-300">
                              No data yet
                            </p>
                            <p className="text-sm text-gray-700 dark:text-gray-400">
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
                          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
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
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Total</p>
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
                            <span className="text-lsc-dark/50 dark:text-lsc-cream/50">Cache TTL</span>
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
          ) : null}
        </section>
      </div>
    </div>
  )
}
