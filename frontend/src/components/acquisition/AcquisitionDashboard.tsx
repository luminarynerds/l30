import { useState, useEffect } from "react"
import {
  Loader2,
  DollarSign,
  ShoppingCart,
  BookOpen,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Activity,
  Clock,
  CheckCircle,
  Package,
  FileText,
} from "lucide-react"
import toast from "react-hot-toast"
import { API_BASE } from "@/api/types"

interface DashboardSummary {
  total_budget_available: number
  active_orders: number
  pending_selections: number
  upcoming_releases: number
}

interface FundHealth {
  id: number
  name: string
  status: "ok" | "warning" | "critical"
  available: number
  allocated: number
  burn_rate: number
}

interface PipelineStage {
  stage: string
  count: number
}

interface BottleneckAlert {
  message: string
  severity: "warning" | "critical"
  count: number
  category: string
}

interface ActivityItem {
  id: number
  description: string
  timestamp: string
  type: string
}

interface DashboardData {
  summary: DashboardSummary
  fund_health: FundHealth[]
  pipeline: PipelineStage[]
  bottlenecks: BottleneckAlert[]
  recent_activity: ActivityItem[]
}

// Shape returned by the backend /acquisition/dashboard endpoint
interface ApiDashboardResponse {
  fund_summary: { total_allocated: number; total_spent: number; total_available: number; funds_with_warnings: number }
  selection_summary: { total_pending: number; total_approved: number; total_ordered: number }
  order_summary: { draft: number; pending_approval: number; approved: number; submitted: number; partially_received: number; received: number }
  vendor_summary: { total_active_vendors: number; top_vendors: { vendor_id: number; vendor_name: string; order_count: number }[] }
  release_summary: { upcoming_count: number; high_demand_count: number }
  bottlenecks: { type: string; description: string; count: number; severity: string }[]
  recent_activity: { action: string; description: string; timestamp: string; entity_type: string; entity_id: number | null }[]
}

function transformDashboardResponse(api: ApiDashboardResponse): DashboardData {
  const orderSummary = api.order_summary
  const activeOrders = orderSummary.pending_approval + orderSummary.approved + orderSummary.submitted + orderSummary.partially_received

  const pipeline: PipelineStage[] = [
    { stage: "selection", count: api.selection_summary.total_pending },
    { stage: "draft", count: orderSummary.draft },
    { stage: "pending", count: orderSummary.pending_approval },
    { stage: "approved", count: orderSummary.approved },
    { stage: "submitted", count: orderSummary.submitted },
    { stage: "received", count: orderSummary.received + orderSummary.partially_received },
  ].filter((s) => s.count > 0)

  return {
    summary: {
      total_budget_available: api.fund_summary.total_available,
      active_orders: activeOrders,
      pending_selections: api.selection_summary.total_pending,
      upcoming_releases: api.release_summary.upcoming_count,
    },
    fund_health: [],
    pipeline,
    bottlenecks: api.bottlenecks.map((b, i) => ({
      message: b.description,
      severity: (b.severity === "critical" ? "critical" : "warning") as "warning" | "critical",
      count: b.count,
      category: b.type.replace(/_/g, " "),
    })),
    recent_activity: api.recent_activity.map((a, i) => ({
      id: a.entity_id ?? i,
      description: a.description,
      timestamp: a.timestamp,
      type: a.entity_type === "purchase_order" ? "order" : a.action,
    })),
  }
}

interface Props {
  token: string
  formatMoney: (n: number) => string
  onNavigateTab: (tab: string) => void
}

export default function AcquisitionDashboard({ token, formatMoney, onNavigateTab }: Props) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboard()
  }, [token])

  const fetchDashboard = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/acquisition/dashboard`, {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Failed to fetch dashboard" }))
        throw new Error(err.detail || "Failed to fetch dashboard")
      }
      const json: ApiDashboardResponse = await res.json()
      setData(transformDashboardResponse(json))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard")
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (ts: string): string => {
    const date = new Date(ts)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return "Just now"
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "critical":
        return {
          dot: "bg-red-500",
          bg: "bg-red-50 dark:bg-red-900/10",
          border: "border-red-200 dark:border-red-800",
          text: "text-red-700 dark:text-red-300",
        }
      case "warning":
        return {
          dot: "bg-amber-500",
          bg: "bg-amber-50 dark:bg-amber-900/10",
          border: "border-amber-200 dark:border-amber-800",
          text: "text-amber-700 dark:text-amber-300",
        }
      default:
        return {
          dot: "bg-green-500",
          bg: "bg-white dark:bg-earth-800",
          border: "border-lsc-border dark:border-earth-700",
          text: "text-green-700 dark:text-green-300",
        }
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "order":
        return <ShoppingCart className="w-3.5 h-3.5" />
      case "selection":
        return <BookOpen className="w-3.5 h-3.5" />
      case "fund":
        return <DollarSign className="w-3.5 h-3.5" />
      case "approval":
        return <CheckCircle className="w-3.5 h-3.5" />
      case "receiving":
        return <Package className="w-3.5 h-3.5" />
      default:
        return <Activity className="w-3.5 h-3.5" />
    }
  }

  const pipelineStageConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    selection: {
      label: "Selection",
      color: "bg-earth-200 dark:bg-earth-600",
      icon: <BookOpen className="w-4 h-4" />,
    },
    draft: {
      label: "Draft",
      color: "bg-earth-300 dark:bg-earth-500",
      icon: <FileText className="w-4 h-4" />,
    },
    pending: {
      label: "Pending",
      color: "bg-amber-400 dark:bg-amber-600",
      icon: <Clock className="w-4 h-4" />,
    },
    approved: {
      label: "Approved",
      color: "bg-lsc-orange",
      icon: <CheckCircle className="w-4 h-4" />,
    },
    submitted: {
      label: "Submitted",
      color: "bg-purple-400 dark:bg-purple-600",
      icon: <ArrowRight className="w-4 h-4" />,
    },
    received: {
      label: "Received",
      color: "bg-green-400 dark:bg-green-600",
      icon: <Package className="w-4 h-4" />,
    },
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-lsc-dark/50 dark:text-lsc-cream/50">
        <Activity className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p>Unable to load dashboard data.</p>
        <button
          onClick={fetchDashboard}
          className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  const summaryCards = [
    {
      label: "Total Budget Available",
      value: formatMoney(data.summary.total_budget_available),
      icon: <DollarSign className="w-5 h-5" />,
      color: "text-green-600 dark:text-green-400",
      onClick: () => onNavigateTab("funds"),
    },
    {
      label: "Active Orders",
      value: String(data.summary.active_orders),
      icon: <ShoppingCart className="w-5 h-5" />,
      color: "text-lsc-orange",
      onClick: () => onNavigateTab("orders"),
    },
    {
      label: "Pending Selections",
      value: String(data.summary.pending_selections),
      icon: <BookOpen className="w-5 h-5" />,
      color: "text-purple-600 dark:text-purple-400",
      onClick: () => onNavigateTab("selection"),
    },
    {
      label: "Upcoming Releases",
      value: String(data.summary.upcoming_releases),
      icon: <Calendar className="w-5 h-5" />,
      color: "text-amber-600 dark:text-amber-400",
      onClick: () => onNavigateTab("releases"),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <button
            key={card.label}
            onClick={card.onClick}
            className="text-left border border-lsc-border dark:border-earth-700 rounded-xl p-4 bg-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-700/50 transition-colors group"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className={card.color}>{card.icon}</span>
              <span className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide">
                {card.label}
              </span>
            </div>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {card.value}
            </p>
            <span className="text-xs text-lsc-orange opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 mt-1">
              View details <ArrowRight className="w-3 h-3" />
            </span>
          </button>
        ))}
      </div>

      {/* Fund Health */}
      {data.fund_health.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
            Fund Health
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.fund_health.map((fund) => {
              const colors = getStatusColor(fund.status)
              const burnPct = Math.min(fund.burn_rate * 100, 100)

              return (
                <div
                  key={fund.id}
                  className={`border rounded-xl p-3 ${colors.border} ${colors.bg}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                      {fund.name}
                    </span>
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${colors.dot}`} />
                  </div>
                  <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                    {formatMoney(fund.available)}
                  </p>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mb-2">
                    of {formatMoney(fund.allocated)} allocated
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-earth-100 dark:bg-earth-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          fund.status === "critical"
                            ? "bg-red-500"
                            : fund.status === "warning"
                              ? "bg-amber-500"
                              : "bg-green-500"
                        }`}
                        style={{ width: `${burnPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                      {Math.round(burnPct)}%
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Order Pipeline */}
      {data.pipeline.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
            Order Pipeline
          </h4>
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {data.pipeline.map((stage, index) => {
              const config = pipelineStageConfig[stage.stage] || {
                label: stage.stage.charAt(0).toUpperCase() + stage.stage.slice(1),
                color: "bg-earth-300 dark:bg-earth-500",
                icon: <Package className="w-4 h-4" />,
              }

              return (
                <div key={stage.stage} className="flex items-center gap-1 flex-shrink-0">
                  <div className="flex flex-col items-center gap-1.5 min-w-[80px]">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-white ${config.color}`}
                    >
                      <span className="text-lg font-bold">{stage.count}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                      {config.icon}
                      <span>{config.label}</span>
                    </div>
                  </div>
                  {index < data.pipeline.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-lsc-dark/20 dark:text-lsc-cream/20 flex-shrink-0 mx-1" />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Bottleneck Alerts */}
      {data.bottlenecks.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
            Bottleneck Alerts
          </h4>
          <div className="space-y-2">
            {data.bottlenecks.map((alert, index) => {
              const isCritical = alert.severity === "critical"
              return (
                <div
                  key={index}
                  className={`flex items-start gap-3 p-3 rounded-xl border ${
                    isCritical
                      ? "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10"
                      : "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/10"
                  }`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                      isCritical ? "text-red-500" : "text-amber-500"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                      {alert.message}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${
                          isCritical
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                        }`}
                      >
                        {alert.count} affected
                      </span>
                      <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 capitalize">
                        {alert.category}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      {data.recent_activity.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
            Recent Activity
          </h4>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border/50 dark:divide-earth-700/50 bg-white dark:bg-earth-800">
            {data.recent_activity.map((item) => (
              <div key={item.id} className="flex items-start gap-3 p-3">
                <span className="mt-0.5 text-lsc-orange">{getActivityIcon(item.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                    {item.description}
                  </p>
                  <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40 mt-0.5">
                    {formatTimestamp(item.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
