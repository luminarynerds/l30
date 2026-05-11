/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from '@sentry/browser'
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Shield, AlertTriangle, CheckCircle2, Clock, BookOpen, RefreshCw } from 'lucide-react'
import { getPanicAlertStats, type PanicAlertStats } from '@/api/domains/services/panic-alert-api'

const formatResponseTime = (minutes: number | null): string => {
  if (minutes === null || Number.isNaN(minutes)) return '—'
  if (minutes < 1) return `${Math.round(minutes * 60)}s`
  if (minutes < 60) return `${minutes.toFixed(1)} min`
  const hours = Math.floor(minutes / 60)
  const remaining = Math.round(minutes % 60)
  return `${hours}h ${remaining}m`
}

const formatPercent = (value: number | null): string => {
  if (value === null || Number.isNaN(value)) return '—'
  return `${value.toFixed(1)}%`
}

export default function PanicAlertTracking(): React.ReactElement {
  const [stats, setStats] = useState<PanicAlertStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await getPanicAlertStats()
      setStats(data)
    } catch (err) {
      Sentry.captureException(err)
      setError(err instanceof Error ? err.message : 'Failed to load panic alert stats')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  if (isLoading && !stats) {
    return (
      <div className="flex items-center justify-center py-8">
        <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light motion-safe:animate-breathe" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800">
        <div className="flex items-center gap-2 text-status-danger-700 dark:text-status-danger-300">
          <AlertTriangle aria-hidden="true" className="w-5 h-5" />
          <span className="text-sm">{error}</span>
        </div>
        <button
          onClick={fetchStats}
          className="px-3 py-1.5 text-sm font-medium text-status-danger-700 dark:text-status-danger-300 hover:bg-status-danger-100 dark:hover:bg-status-danger-900/40 rounded-lg"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!stats) return <></>

  const hasActive = stats.active_alerts > 0
  const topBranch = stats.alerts_by_branch[0] as { branch_id?: number | string; count?: number } | undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Last 30 days</p>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
            aria-label="Refresh panic alert stats"
          >
            <RefreshCw aria-hidden="true" className={`w-3.5 h-3.5 ${isLoading ? 'motion-safe:animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/staff/panic-alerts"
            className="px-3 py-1.5 text-xs font-medium bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg transition-colors"
          >
            View all
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link
          to="/staff/panic-alerts?status=active"
          className={`rounded-xl p-4 border transition-colors ${
            hasActive
              ? 'bg-status-danger-50 dark:bg-status-danger-900/20 border-status-danger-200 dark:border-status-danger-800 hover:bg-status-danger-100 dark:hover:bg-status-danger-900/30'
              : 'bg-lsc-cream dark:bg-earth-900 border-lsc-border dark:border-earth-700'
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle
              aria-hidden="true"
              className={`w-4 h-4 ${hasActive ? 'text-status-danger-600 dark:text-status-danger-400' : 'text-lsc-dark/70 dark:text-lsc-cream/60'}`}
            />
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Active</p>
          </div>
          <p className={`text-3xl font-bold ${hasActive ? 'text-status-danger-700 dark:text-status-danger-300' : 'text-lsc-dark dark:text-lsc-cream'}`}>
            {stats.active_alerts}
          </p>
        </Link>

        <div className="rounded-xl p-4 bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-2">
            <Shield aria-hidden="true" className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" />
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Total triggered</p>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.total_alerts}</p>
        </div>

        <div className="rounded-xl p-4 bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-2">
            <Clock aria-hidden="true" className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" />
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Avg response</p>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {formatResponseTime(stats.average_response_time_minutes)}
          </p>
        </div>

        <div className="rounded-xl p-4 bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-lsc-green" />
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Resolved</p>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.resolved_alerts}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
        <div className="p-3 rounded-lg bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Acknowledged</p>
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{stats.acknowledged_alerts}</p>
        </div>
        <div className="p-3 rounded-lg bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Cancelled (false alarm)</p>
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {stats.cancelled_alerts} <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/60">({formatPercent(stats.false_alert_rate)})</span>
          </p>
        </div>
        <div className="p-3 rounded-lg bg-lsc-cream dark:bg-earth-900 border border-lsc-border dark:border-earth-700">
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Top branch</p>
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {topBranch?.branch_id !== undefined && topBranch?.branch_id !== 'unknown'
              ? `Branch ${topBranch.branch_id} (${topBranch.count})`
              : '—'}
          </p>
        </div>
      </div>
    </div>
  )
}
