/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api-client"
import { useAuth } from "@/contexts/AuthContext"
import {
  ArrowUp,
  ArrowDown,
  Minus,
  BookOpen,
  BookCheck,
  RefreshCw,
  AlertTriangle,
  Clock,
  TrendingUp,
  Loader2,
} from "lucide-react"

// ==================== Types ====================

interface DailyStats {
  checkouts_today: number
  returns_today: number
  active_checkouts: number
  overdue_count: number
}

interface PopularItem {
  catalog_item_id: number
  title: string
  author: string
  checkout_count: number
}

interface PopularItemsResponse {
  period_days: number
  items: PopularItem[]
}

interface OverdueItem {
  checkout_id: number
  days_overdue: number
  item_title: string | null
}

interface OverdueResponse {
  items: OverdueItem[]
  total: number
}

// ==================== API Fetchers ====================

async function fetchDailyStats(token: string): Promise<DailyStats> {
  return fetchApi<DailyStats>("/reports/circulation/daily", { token })
}

async function fetchWeekComparison(token: string): Promise<DailyStats> {
  const now = new Date()
  const weekAgo = new Date(now)
  weekAgo.setDate(weekAgo.getDate() - 7)
  const twoWeeksAgo = new Date(now)
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)

  const fmt = (d: Date) => d.toISOString().split("T")[0]

  const thisWeek = await fetchApi<DailyStats>("/reports/circulation/daily", {
    token,
    params: { start_date: fmt(weekAgo), end_date: fmt(now) },
  })
  const lastWeek = await fetchApi<DailyStats>("/reports/circulation/daily", {
    token,
    params: { start_date: fmt(twoWeeksAgo), end_date: fmt(weekAgo) },
  })

  return {
    checkouts_today: thisWeek.checkouts_today - lastWeek.checkouts_today,
    returns_today: thisWeek.returns_today - lastWeek.returns_today,
    active_checkouts: thisWeek.active_checkouts - lastWeek.active_checkouts,
    overdue_count: thisWeek.overdue_count - lastWeek.overdue_count,
  }
}

async function fetchPopularItems(token: string): Promise<PopularItemsResponse> {
  return fetchApi<PopularItemsResponse>("/reports/circulation/popular", {
    token,
    params: { days: "7", limit: "5" },
  })
}

async function fetchOverdueItems(token: string): Promise<OverdueResponse> {
  return fetchApi<OverdueResponse>("/reports/circulation/overdue", {
    token,
    params: { per_page: "100" },
  })
}

// ==================== Helpers ====================

function TrendIndicator({ value }: { value: number }) {
  if (value > 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-status-success-600 dark:text-status-success-400">
        <ArrowUp className="w-3 h-3" />+{value}
      </span>
    )
  if (value < 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-status-danger-500 dark:text-status-danger-400">
        <ArrowDown className="w-3 h-3" />{value}
      </span>
    )
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
      <Minus className="w-3 h-3" />0
    </span>
  )
}

function OverdueBar({
  label,
  count,
  max,
}: {
  label: string
  count: number
  max: number
}) {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 text-right text-lsc-dark/70 dark:text-lsc-cream/70 shrink-0">
        {label}
      </span>
      <div className="flex-1 h-5 bg-lsc-cream dark:bg-earth-700 rounded overflow-hidden">
        <div
          className="h-full bg-lsc-rose/80 dark:bg-lsc-rose rounded transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-right font-medium text-lsc-dark dark:text-lsc-cream tabular-nums">
        {count}
      </span>
    </div>
  )
}

// ==================== StatCard ====================

function StatCard({
  icon: Icon,
  label,
  value,
  diff,
  warn,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  diff?: number
  warn?: boolean
}) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-3 md:p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <Icon
          className={`w-4 h-4 ${warn ? "text-status-danger-500 dark:text-status-danger-400" : "text-lsc-rose"}`}
        />
        <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
          {label}
        </span>
      </div>
      <div className="flex items-end gap-2">
        <span
          className={`text-2xl font-semibold tabular-nums ${
            warn
              ? "text-status-danger-600 dark:text-status-danger-400"
              : "text-lsc-dark dark:text-lsc-cream"
          }`}
        >
          {value}
        </span>
        {diff !== undefined && <TrendIndicator value={diff} />}
      </div>
      {diff !== undefined && (
        <p className="text-[10px] text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
          vs last week
        </p>
      )}
    </div>
  )
}

// ==================== Main Component ====================

export function CirculationAnalyticsTab(): React.ReactElement {
  const { token } = useAuth()

  const daily = useQuery({
    queryKey: ["circ-analytics", "daily"],
    queryFn: () => fetchDailyStats(token!),
    enabled: !!token,
    refetchInterval: 60_000,
    staleTime: 30_000,
  })

  const weekDiff = useQuery({
    queryKey: ["circ-analytics", "week-diff"],
    queryFn: () => fetchWeekComparison(token!),
    enabled: !!token,
    staleTime: 120_000,
  })

  const popular = useQuery({
    queryKey: ["circ-analytics", "popular-7d"],
    queryFn: () => fetchPopularItems(token!),
    enabled: !!token,
    staleTime: 120_000,
  })

  const overdue = useQuery({
    queryKey: ["circ-analytics", "overdue"],
    queryFn: () => fetchOverdueItems(token!),
    enabled: !!token,
    staleTime: 60_000,
  })

  // Persistent live region: survives the loading/error/loaded swap below so
  // screen readers get one announcement instead of a torn-down node.
  const dailyStatusRegion = (
    <div role="status" aria-live="polite" className="sr-only">
      {daily.isLoading
        ? 'Loading circulation analytics…'
        : daily.isError
          ? 'Failed to load analytics. Try refreshing.'
          : 'Circulation analytics loaded'}
    </div>
  )

  if (daily.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        {dailyStatusRegion}
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" aria-hidden="true" />
      </div>
    )
  }

  if (daily.isError) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm text-center">
        {dailyStatusRegion}
        <AlertTriangle className="w-6 h-6 text-lsc-rose mx-auto mb-2" aria-hidden="true" />
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Failed to load analytics. Try refreshing.
        </p>
      </div>
    )
  }

  const stats = daily.data!
  const diff = weekDiff.data

  // Bucket overdue items by days
  const buckets = { "1-3d": 0, "4-7d": 0, "8-14d": 0, "15+d": 0 }
  if (overdue.data?.items) {
    for (const item of overdue.data.items) {
      if (item.days_overdue <= 3) buckets["1-3d"]++
      else if (item.days_overdue <= 7) buckets["4-7d"]++
      else if (item.days_overdue <= 14) buckets["8-14d"]++
      else buckets["15+d"]++
    }
  }
  const maxBucket = Math.max(...Object.values(buckets), 1)

  return (
    <div className="space-y-4">
      {dailyStatusRegion}
      {/* Today's Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          icon={BookOpen}
          label="Checkouts Today"
          value={stats.checkouts_today}
          diff={diff?.checkouts_today}
        />
        <StatCard
          icon={BookCheck}
          label="Check-ins Today"
          value={stats.returns_today}
          diff={diff?.returns_today}
        />
        <StatCard
          icon={RefreshCw}
          label="Active Checkouts"
          value={stats.active_checkouts}
          diff={diff?.active_checkouts}
        />
        <StatCard
          icon={AlertTriangle}
          label="Overdue"
          value={stats.overdue_count}
          diff={diff?.overdue_count}
          warn={stats.overdue_count > 0}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Popular Items This Week */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-lsc-rose" />
            <h3 className="font-serif text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
              Top Items This Week
            </h3>
          </div>
          <div role="status" aria-live="polite" className="sr-only">
            {popular.isLoading
              ? 'Loading top items…'
              : !popular.data?.items?.length
                ? 'No checkouts this week'
                : `${popular.data.items.length} top items loaded`}
          </div>
          {popular.isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-4 h-4 motion-safe:animate-spin text-lsc-rose" aria-hidden="true" />
            </div>
          ) : !popular.data?.items?.length ? (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">
              No checkouts this week
            </p>
          ) : (
            <ol className="space-y-1.5">
              {popular.data.items.map((item, i) => (
                <li
                  key={item.catalog_item_id}
                  className="flex items-start gap-2 text-sm"
                >
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-lsc-cream dark:bg-earth-700 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium text-lsc-dark dark:text-lsc-cream">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      {item.author}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-lsc-rose tabular-nums shrink-0">
                    {item.checkout_count}x
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Overdue Breakdown */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-lsc-rose" />
            <h3 className="font-serif text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
              Overdue Breakdown
            </h3>
            {overdue.data && (
              <span className="ml-auto text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                {overdue.data.total} total
              </span>
            )}
          </div>
          <div role="status" aria-live="polite" className="sr-only">
            {overdue.isLoading
              ? 'Loading overdue breakdown…'
              : overdue.data?.total === 0
                ? 'No overdue items'
                : `${overdue.data?.total ?? 0} overdue items`}
          </div>
          {overdue.isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-4 h-4 motion-safe:animate-spin text-lsc-rose" aria-hidden="true" />
            </div>
          ) : overdue.data?.total === 0 ? (
            <p className="text-sm text-status-success-600 dark:text-status-success-400 text-center py-4">
              No overdue items
            </p>
          ) : (
            <div className="space-y-2">
              <OverdueBar label="1-3 days" count={buckets["1-3d"]} max={maxBucket} />
              <OverdueBar label="4-7 days" count={buckets["4-7d"]} max={maxBucket} />
              <OverdueBar label="8-14 days" count={buckets["8-14d"]} max={maxBucket} />
              <OverdueBar label="15+ days" count={buckets["15+d"]} max={maxBucket} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
