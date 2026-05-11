/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { TrendingUp, Clock, BarChart3, Zap, Users, Package, Loader2 } from 'lucide-react'
import type { EnhancedDashboardStats, ItemTrend } from '@/api/reports-api'

interface EnhancedStatsPanelProps {
  stats: EnhancedDashboardStats | null
  isLoading: boolean
}

export function EnhancedStatsPanel({ stats, isLoading }: EnhancedStatsPanelProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (!stats) return null

  // Format percent change for display
  const formatPercent = (percent: number) => {
    if (percent > 0) return `+${percent.toFixed(1)}%`
    return `${percent.toFixed(1)}%`
  }

  const getChangeColor = (percent: number) => {
    if (percent > 0) return 'text-status-success-600 dark:text-status-success-400'
    if (percent < 0) return 'text-status-danger-600 dark:text-status-danger-400'
    return 'text-lsc-dark/70 dark:text-lsc-cream/70'
  }

  return (
    <div className="space-y-6">
      {/* Today's Activity Summary */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-lsc-rose" />
          Today's Activity
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.checkouts_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Checkouts</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.returns_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Returns</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-rose dark:text-lsc-rose-light">{stats.total_transactions_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Activity</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.active_checkouts}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Items Out</p>
          </div>
        </div>
      </div>

      {/* Hold Queue Status */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-lsc-rose" />
          Hold Queue Status
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4">
            <p className="text-2xl font-bold text-status-warning-600 dark:text-status-warning-400">{stats.ready_holds}</p>
            <p className="text-sm text-status-warning-700 dark:text-status-warning-300">Ready for Pickup</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.pending_holds}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Pending Queue</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.items_on_hold_shelf}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">On Hold Shelf</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_items_on_hold}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total with Holds</p>
          </div>
        </div>
      </div>

      {/* Busiest Hour & Hourly Breakdown */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-lsc-rose" />
          Busiest Hour Analysis
        </h3>
        <div className="mb-6 p-4 bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg">
          <p className="text-sm text-lsc-rose dark:text-lsc-rose-light mb-1">Busiest Time</p>
          <p className="text-2xl font-bold text-lsc-rose dark:text-lsc-rose-light">
            {(() => { const d = new Date(); d.setUTCHours(stats.busiest_hour, 0, 0, 0); const h = d.getHours(); return `${String(h).padStart(2, '0')}:00 - ${String(h).padStart(2, '0')}:59`; })()}
          </p>
          <p className="text-sm text-lsc-rose dark:text-lsc-rose-light mt-1">
            {stats.busiest_hour_activity} transactions during peak hour
          </p>
        </div>

        {/* Hourly Activity Chart */}
        <div>
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">Activity by Hour</p>
          <div className="grid grid-cols-12 gap-1">
            {stats.hourly_breakdown.map((hour: { hour: number; checkouts: number; returns: number; total_activity: number }) => {
              const maxActivity = Math.max(...stats.hourly_breakdown.map((h: { total_activity: number }) => h.total_activity), 1)
              const height = (hour.total_activity / maxActivity) * 100
              return (
                <div
                  key={hour.hour}
                  title={`${hour.hour}:00 - ${hour.checkouts} checkouts, ${hour.returns} returns`}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className="w-full bg-lsc-rose dark:bg-lsc-rose-light rounded-t opacity-75 hover:opacity-100 transition-opacity min-h-1"
                    style={{ height: `${Math.max(height, 2)}px` }}
                  />
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 leading-tight">{hour.hour}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Historical Comparison */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-lsc-rose" />
          Comparison to Previous Periods
        </h3>
        <div className="space-y-4">
          {/* Last Week Comparison */}
          <div className="border-b border-lsc-dark/10 dark:border-lsc-cream/10 pb-4 last:border-0">
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">vs. Same Day Last Week</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Checkouts</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    {stats.comparison.checkouts_today}
                  </p>
                  <p className={`text-sm font-medium ${getChangeColor(stats.comparison.percent_change_from_last_week)}`}>
                    {formatPercent(stats.comparison.percent_change_from_last_week)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Returns</p>
                <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  {stats.comparison.returns_today}
                </p>
              </div>
            </div>
          </div>

          {/* Last Year Comparison */}
          <div>
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">vs. Same Day Last Year</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Checkouts</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    {stats.comparison.checkouts_today}
                  </p>
                  <p className={`text-sm font-medium ${getChangeColor(stats.comparison.percent_change_from_last_year)}`}>
                    {formatPercent(stats.comparison.percent_change_from_last_year)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Returns</p>
                <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  {stats.comparison.returns_today}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trending Items */}
      {stats.trending_items.length > 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lsc-rose" />
            Trending Now
          </h3>
          <div className="space-y-3">
            {stats.trending_items.slice(0, 5).map((item: ItemTrend, idx: number) => (
              <div key={item.item_id} className="p-4 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-lsc-rose dark:text-lsc-rose-light bg-lsc-rose/20 px-2 py-1 rounded">
                        #{idx + 1}
                      </span>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={item.title}>{item.title}</p>
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={item.author || 'Unknown Author'}>
                      {item.author || 'Unknown Author'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{item.checkouts_today}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Checkouts</p>
                  </div>
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-rose dark:text-lsc-rose-light">{item.holds_current}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Holds</p>
                  </div>
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      {Math.round(item.trend_score)}
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Trend Score</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Health */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-lsc-rose" />
          System Health
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_patrons}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Patrons</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.active_patrons_30d}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active (30d)</p>
          </div>
          <div className={`rounded-lg p-4 ${stats.overdue_count > 20 ? 'bg-status-danger-50 dark:bg-status-danger-900/20' : 'bg-lsc-cream dark:bg-lsc-brown/50'}`}>
            <p className={`text-2xl font-bold ${stats.overdue_count > 20 ? 'text-status-danger-600 dark:text-status-danger-400' : 'text-lsc-dark dark:text-lsc-cream'}`}>
              {stats.overdue_count}
            </p>
            <p className={`text-sm ${stats.overdue_count > 20 ? 'text-status-danger-600 dark:text-status-danger-400' : 'text-lsc-dark/70 dark:text-lsc-cream/70'}`}>
              Overdue Items
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
