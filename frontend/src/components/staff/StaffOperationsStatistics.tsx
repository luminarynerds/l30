import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { API_BASE } from '@/api/types';
import {
  BarChart3,
  TrendingUp,
  Users,
  BookOpen,
  Clock,
  AlertCircle,
  Loader2,
  RefreshCw,
  Calendar,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface StatCard {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: { value: number; isPositive: boolean }
  color: "orange" | "blue" | "green" | "red"
}

interface StaffStatistics {
  total_checkouts_today: number
  total_checkouts_this_month: number
  new_registrations_today: number
  new_registrations_this_month: number
  items_in_transit: number
  items_checked_out: number
  holds_queue_size: number
  overdue_items: number
  patrons_with_fines: number
  total_fine_amount: number
  items_expiring_holds: number
  duplicate_patrons_detected: number
}

interface StaffOperationsStatisticsProps {
  onRefresh?: () => void
  autoRefresh?: boolean
  refreshInterval?: number
}

const colorClasses = {
  orange: "bg-gradient-to-br from-brand-accent/10 to-brand-accent/5 border-brand-accent/20",
  blue: "bg-gradient-to-br from-blue-50 to-blue-25 dark:from-blue-900/20 dark:to-blue-800/10 border-earth-200 dark:border-earth-600",
  green: "bg-gradient-to-br from-green-50 to-green-25 dark:from-green-900/20 dark:to-green-800/10 border-green-200 dark:border-green-700",
  red: "bg-gradient-to-br from-red-50 to-red-25 dark:from-red-900/20 dark:to-red-800/10 border-red-200 dark:border-red-700",
}

const textColors = {
  orange: "text-brand-accent",
  blue: "text-brand-accent dark:text-brand-accent-light",
  green: "text-green-700 dark:text-green-400",
  red: "text-red-700 dark:text-red-400",
}

export default function StaffOperationsStatistics({
  onRefresh,
  autoRefresh = false,
  refreshInterval = 5 * 60 * 1000, // 5 minutes
}: StaffOperationsStatisticsProps) {
  const { t } = useTranslation()
  const [stats, setStats] = useState<StaffStatistics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  // Fetch statistics
  const fetchStatistics = useCallback(async () => {
    setIsLoading(true)
    try {
      // Mock data for demonstration - replace with actual API call
      const response = await fetch(`${API_BASE}/staff/statistics/dashboard`)
      if (!response.ok) throw new Error("Failed to fetch statistics")
      const data = await response.json()
      setStats(data)
      setLastRefresh(new Date())
      onRefresh?.()
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('components.staff.staffOperationsStatistics.failedToLoadStatistics'))
      // Set mock data for demonstration
      setStats({
        total_checkouts_today: 142,
        total_checkouts_this_month: 3847,
        new_registrations_today: 8,
        new_registrations_this_month: 234,
        items_in_transit: 23,
        items_checked_out: 5643,
        holds_queue_size: 187,
        overdue_items: 42,
        patrons_with_fines: 156,
        total_fine_amount: 2847.50,
        items_expiring_holds: 12,
        duplicate_patrons_detected: 3,
      })
    } finally {
      setIsLoading(false)
    }
  }, [onRefresh])

  // Initial fetch
  useEffect(() => {
    fetchStatistics()
  }, [fetchStatistics])

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      fetchStatistics()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, fetchStatistics])

  if (isLoading && !stats) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!stats) return null

  const statCards: StatCard[] = [
    {
      title: "Checkouts Today",
      value: stats.total_checkouts_today,
      icon: <BookOpen className="w-5 h-5" />,
      trend: { value: 12, isPositive: true },
      color: "orange",
    },
    {
      title: "New Registrations",
      value: stats.new_registrations_today,
      icon: <Users className="w-5 h-5" />,
      trend: { value: 5, isPositive: true },
      color: "blue",
    },
    {
      title: "Items in Transit",
      value: stats.items_in_transit,
      icon: <TrendingUp className="w-5 h-5" />,
      color: "green",
    },
    {
      title: "Holds in Queue",
      value: stats.holds_queue_size,
      icon: <Clock className="w-5 h-5" />,
      color: "blue",
    },
    {
      title: "Overdue Items",
      value: stats.overdue_items,
      icon: <AlertCircle className="w-5 h-5" />,
      color: "red",
      trend: { value: 8, isPositive: false },
    },
    {
      title: "Patrons with Fines",
      value: stats.patrons_with_fines,
      icon: <BarChart3 className="w-5 h-5" />,
      color: "red",
    },
    {
      title: "Total Fines Owed",
      value: `$${(stats.total_fine_amount ?? 0).toFixed(2)}`,
      icon: <BarChart3 className="w-5 h-5" />,
      color: "orange",
    },
    {
      title: "Holds Expiring Soon",
      value: stats.items_expiring_holds,
      icon: <AlertCircle className="w-5 h-5" />,
      color: "red",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Operations at a Glance
          </h2>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={() => fetchStatistics()}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <div
            key={index}
            className={`p-6 rounded-xl border transition-colors ${colorClasses[card.color]}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  {card.title}
                </p>
                <p className={`text-3xl font-bold ${textColors[card.color]}`}>
                  {card.value}
                </p>
                {card.trend && (
                  <p
                    className={`text-xs mt-2 ${
                      card.trend.isPositive
                        ? "text-green-600 dark:text-green-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {card.trend.isPositive ? "↑" : "↓"} {card.trend.value}% vs
                    yesterday
                  </p>
                )}
              </div>
              <div className={`p-3 rounded-lg ${colorClasses[card.color]}`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Overview */}
        <div className="lg:col-span-2 bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">
            This Month
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-brand-border dark:border-earth-700">
              <span className="text-brand-dark/70 dark:text-brand-cream/70">
                Total Checkouts
              </span>
              <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                {stats.total_checkouts_this_month?.toLocaleString() || '0'}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-brand-border dark:border-earth-700">
              <span className="text-brand-dark/70 dark:text-brand-cream/70">
                New Registrations
              </span>
              <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                {stats.new_registrations_this_month}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-brand-dark/70 dark:text-brand-cream/70">
                Currently Checked Out
              </span>
              <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                {stats.items_checked_out?.toLocaleString() || '0'}
              </span>
            </div>
          </div>
        </div>

        {/* Alerts & Actions */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            Attention Needed
          </h3>
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700">
              <p className="text-sm font-medium text-red-900 dark:text-red-100">
                {stats.overdue_items} items overdue
              </p>
              <p className="text-xs text-red-700 dark:text-red-300">
                Follow up with patrons
              </p>
            </div>
            <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700">
              <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
                {stats.items_expiring_holds} holds expiring
              </p>
              <p className="text-xs text-orange-700 dark:text-orange-300">
                Notify patrons soon
              </p>
            </div>
            {stats.duplicate_patrons_detected > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700">
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                  {stats.duplicate_patrons_detected} possible duplicates
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Review patron records
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}