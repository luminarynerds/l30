import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Activity,
  Server,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Database,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface MonitoredEndpoint {
  name: string
  path: string
  method: string
  status: "online" | "offline" | "unknown" | "error"
  response_time_ms: number | null
  error: string | null
  last_checked: string | null
}

interface EndpointsSummary {
  total_endpoints: number
  online: number
  offline: number
  unknown: number
  database_status: string
}

interface EndpointsResponse {
  timestamp: string
  summary: EndpointsSummary
  endpoints: MonitoredEndpoint[]
}

interface APIStatusSummary {
  status: string
  database: string
  timestamp: string
  monitored_endpoints: number
}

export default function AdminAPIStatusPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [endpoints, setEndpoints] = useState<MonitoredEndpoint[]>([])
  const [endpointsSummary, setEndpointsSummary] = useState<EndpointsSummary | null>(null)
  const [summary, setSummary] = useState<APIStatusSummary | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role))) {
      toast.error("Admin access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchEndpoints = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api-status/endpoints`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch endpoints")
      const data: EndpointsResponse = await response.json()
      setEndpoints(data.endpoints || [])
      setEndpointsSummary(data.summary || null)
    } catch (error: unknown) {
      toast.error(t('admin.adminAPIStatus.failedToLoadApiServices'))
    } finally {
      setIsLoading(false)
    }
  }, [token, t])

  const fetchSummary = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE}/api-status/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch summary")
      const data: APIStatusSummary = await response.json()
      setSummary(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchEndpoints()
      fetchSummary()
    }
  }, [token, isAuthenticated, fetchEndpoints, fetchSummary])

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "online":
      case "operational":
        return "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30"
      case "degraded":
        return "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30"
      case "offline":
      case "error":
      case "outage":
        return "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30"
      case "maintenance":
        return "text-brand-accent dark:text-brand-accent-light bg-earth-100 dark:bg-earth-800/30"
      default:
        return "text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "online":
      case "operational":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "degraded":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />
      case "offline":
      case "error":
      case "outage":
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-earth-500" />
    }
  }

  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET":
        return "text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20"
      case "POST":
        return "text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20"
      case "PUT":
        return "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20"
      case "DELETE":
        return "text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20"
      default:
        return "text-earth-700 dark:text-earth-400 bg-earth-50 dark:bg-earth-900/20"
    }
  }

  const overallStatus = summary?.status || (endpointsSummary
    ? (endpointsSummary.offline > 0 ? "degraded" : "operational")
    : "unknown")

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
    <StaffLayout title="API Status Management">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                API Status Management
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Monitor API endpoint health and system status
              </p>
            </div>
            <button
              onClick={() => {
                fetchEndpoints()
                fetchSummary()
              }}
              className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Overall Summary */}
          <div className={`p-4 rounded-xl ${
            overallStatus === "operational"
              ? "bg-green-100 dark:bg-green-900/30"
              : overallStatus === "degraded"
              ? "bg-amber-100 dark:bg-amber-900/30"
              : "bg-red-100 dark:bg-red-900/30"
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon(overallStatus)}
                <div>
                  <p className="font-semibold text-brand-dark dark:text-brand-cream capitalize">
                    System Status: {overallStatus}
                  </p>
                  {endpointsSummary && (
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      {endpointsSummary.online} online, {endpointsSummary.offline} offline, {endpointsSummary.unknown} unknown of {endpointsSummary.total_endpoints} endpoints
                    </p>
                  )}
                </div>
              </div>
              {summary && (
                <div className="flex items-center gap-2 text-sm text-brand-dark/60 dark:text-brand-cream/60">
                  <Database className="w-4 h-4" />
                  <span>DB: {summary.database}</span>
                </div>
              )}
            </div>
          </div>

          {/* Endpoints List */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center gap-2">
              <Server className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
              <h2 className="font-semibold text-brand-dark dark:text-brand-cream">
                Monitored Endpoints
              </h2>
              {endpointsSummary && (
                <span className="text-sm text-brand-dark/60 dark:text-brand-cream/60 ml-auto">
                  {endpointsSummary.total_endpoints} total
                </span>
              )}
            </div>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : endpoints.length === 0 ? (
              <div className="p-8 text-center">
                <Activity className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                <p className="text-brand-dark/70 dark:text-brand-cream/80">No monitored endpoints found</p>
              </div>
            ) : (
              <div className="divide-y divide-brand-border dark:divide-earth-700">
                {endpoints.map((endpoint, index) => (
                  <div key={index} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {getStatusIcon(endpoint.status)}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-brand-dark dark:text-brand-cream">
                            {endpoint.name}
                          </span>
                          <span className={`px-1.5 py-0.5 text-xs font-mono font-medium rounded ${getMethodColor(endpoint.method)}`}>
                            {endpoint.method}
                          </span>
                        </div>
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 font-mono">
                          {endpoint.path}
                        </p>
                        {endpoint.error && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            {endpoint.error}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {endpoint.response_time_ms != null && (
                        <span className="text-xs text-brand-dark/60 dark:text-brand-cream/60">
                          {endpoint.response_time_ms}ms
                        </span>
                      )}
                      <span className={`px-2 py-1 text-xs font-medium rounded-lg ${getStatusColor(endpoint.status)}`}>
                        {endpoint.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timestamp */}
          {summary && (
            <p className="text-xs text-center text-brand-dark/50 dark:text-brand-cream/50">
              Last checked: {new Date(summary.timestamp).toLocaleString()}
            </p>
          )}
    </StaffLayout>
  )
}
