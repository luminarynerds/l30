import { useState, useEffect } from 'react'
import { TrendingUp, Clock, BarChart3, Zap, Users, Package, Loader2 } from 'lucide-react'
interface EnhancedDashboardStats {
  checkouts_today: number
  returns_today: number
  total_transactions_today: number
  active_checkouts: number
  ready_holds: number
  pending_holds: number
  items_on_hold_shelf: number
  total_items_on_hold: number
  busiest_hour: number
  busiest_hour_activity: number
  hourly_breakdown: Array<{ hour: number; checkouts: number; returns: number; total_activity: number }>
  comparison: {
    checkouts_today: number
    returns_today: number
    percent_change_from_last_week: number
    percent_change_from_last_year: number
  }
  trending_items: Array<{ item_id: number; title: string; checkout_count: number }>
  total_patrons: number
  active_patrons_30d: number
  overdue_count: number
}

interface EnhancedStatsPanelProps {
  stats: EnhancedDashboardStats | null
  isLoading: boolean
}

export function EnhancedStatsPanel({ stats, isLoading }: EnhancedStatsPanelProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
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
    if (percent > 0) return 'text-green-600 dark:text-green-400'
    if (percent < 0) return 'text-red-600 dark:text-red-400'
    return 'text-earth-600 dark:text-earth-300'
  }

  return (
    <div className="space-y-6">
      {/* Today's Activity Summary */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-lsc-orange" />
          Today's Activity
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.checkouts_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Checkouts</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.returns_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Returns</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats.total_transactions_today}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Activity</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.active_checkouts}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Items Out</p>
          </div>
        </div>
      </div>

      {/* Hold Queue Status */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-lsc-orange" />
          Hold Queue Status
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.ready_holds}</p>
            <p className="text-sm text-amber-700 dark:text-amber-300">Ready for Pickup</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.pending_holds}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pending Queue</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.items_on_hold_shelf}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">On Hold Shelf</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_items_on_hold}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total with Holds</p>
          </div>
        </div>
      </div>

      {/* Busiest Hour & Hourly Breakdown */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-lsc-orange" />
          Busiest Hour Analysis
        </h3>
        <div className="mb-6 p-4 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mb-1">Busiest Time</p>
          <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">
            {(() => { const d = new Date(); d.setUTCHours(stats.busiest_hour, 0, 0, 0); const h = d.getHours(); return `${String(h).padStart(2, '0')}:00 - ${String(h).padStart(2, '0')}:59`; })()}
          </p>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mt-1">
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
                    className="w-full bg-lsc-orange dark:bg-lsc-orange-light rounded-t opacity-75 hover:opacity-100 transition-opacity min-h-1"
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
          <BarChart3 className="w-5 h-5 text-lsc-orange" />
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
            <TrendingUp className="w-5 h-5 text-lsc-orange" />
            Trending Now
          </h3>
          <div className="space-y-3">
            {stats.trending_items.slice(0, 5).map((item: { item_id: number; title: string; checkout_count: number }, idx: number) => (
              <div key={item.item_id} className="p-4 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-lsc-orange dark:text-lsc-orange-light bg-lsc-orange/20 px-2 py-1 rounded">
                        #{idx + 1}
                      </span>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate">
                      {item.author || 'Unknown Author'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{item.checkouts_today}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Checkouts</p>
                  </div>
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-orange dark:text-lsc-orange-light">{item.holds_current}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Holds</p>
                  </div>
                  <div className="text-center p-2 bg-lsc-white/50 dark:bg-lsc-brown/30 rounded">
                    <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      {Math.round(item.trend_score)}
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Trend Score</p>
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
          <Users className="w-5 h-5 text-lsc-orange" />
          System Health
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_patrons}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Patrons</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.active_patrons_30d}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Active (30d)</p>
          </div>
          <div className={`rounded-lg p-4 ${stats.overdue_count > 20 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-lsc-cream dark:bg-lsc-brown/50'}`}>
            <p className={`text-2xl font-bold ${stats.overdue_count > 20 ? 'text-red-600 dark:text-red-400' : 'text-lsc-dark dark:text-lsc-cream'}`}>
              {stats.overdue_count}
            </p>
            <p className={`text-sm ${stats.overdue_count > 20 ? 'text-red-600 dark:text-red-400' : 'text-lsc-dark/70 dark:text-lsc-cream/80'}`}>
              Overdue Items
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
