/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { getStaffDashboardStats, getStaffActivityFeed, StaffDashboardStats, ActivityItem } from "../api/api"
import { getEnhancedDashboardStats, type EnhancedDashboardStats } from "@/api/reports-api"
import toast from "react-hot-toast"
import { useTranslation } from "@/i18n"

const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000
const RUSH_ACTIVITY_THRESHOLD = 4

export function useStaffDashboardData({ token, isAuthenticated }: { token: string | null; isAuthenticated: boolean }) {
  const { t } = useTranslation()
  const [stats, setStats] = useState<StaffDashboardStats | null>(null)
  const [enhancedStats, setEnhancedStats] = useState<EnhancedDashboardStats | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingEnhanced, setIsLoadingEnhanced] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set())
  const [showEnhancedStats, setShowEnhancedStats] = useState(false)
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null)

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const [statsData, activityData] = await Promise.all([getStaffDashboardStats(token), getStaffActivityFeed(token, 10)])
      setStats(statsData)
      setActivity(activityData)
      setLastUpdated(new Date())
    } catch { toast.error(t('staffDashboard.failedToLoadDashboardData')) } finally { setIsLoading(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchEnhancedStats = useCallback(async () => {
    if (!token) return
    setIsLoadingEnhanced(true)
    try {
      const enhancedData = await getEnhancedDashboardStats(token)
      if (enhancedData) {
        setEnhancedStats(enhancedData)
        setShowEnhancedStats(true)
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    } finally {
      setIsLoadingEnhanced(false)
    }
  }, [token])

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchData()
      refreshTimerRef.current = setInterval(fetchData, AUTO_REFRESH_INTERVAL)
    }
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [isAuthenticated, token, fetchData])

  useEffect(() => {
    if (showEnhancedStats && token && isAuthenticated) {
      fetchEnhancedStats()
      const enhancedRefreshTimer = setInterval(fetchEnhancedStats, 30 * 1000)
      return () => clearInterval(enhancedRefreshTimer)
    }
  }, [showEnhancedStats, token, isAuthenticated, fetchEnhancedStats])

  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]))
  }, [])

  const formatLastUpdated = (date: Date | null) => {
    if (!date) return ""
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
    if (diff < 60) return "Just now"
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getActionableAlerts = () => {
    if (!stats) return []
    const alerts: { id: string; type: 'critical' | 'warning' | 'info'; title: string; message: string; action: string; path: string }[] = []

    const readyHolds = stats.ready_holds || 0
    if (readyHolds > 0 && !dismissedAlerts.has('ready-holds')) {
      alerts.push({
        id: 'ready-holds',
        type: readyHolds > 10 ? 'critical' : 'warning',
        title: `${readyHolds} Hold${readyHolds !== 1 ? 's' : ''} Ready for Pickup`,
        message: t('staffDashboard.itemsAreWaitingToBe'),
        action: 'Process Holds',
        path: '/staff/circulation?tab=holds'
      })
    }

    const overdueItems = stats.overdue_count || stats.overdue_items || 0
    if (overdueItems > 20 && !dismissedAlerts.has('critical-overdues')) {
      alerts.push({
        id: 'critical-overdues',
        type: 'critical',
        title: `${overdueItems} Overdue Items`,
        message: t('staffDashboard.highNumberOfOverdueItems'),
        action: 'View Overdues',
        path: '/staff/circulation?tab=overdues'
      })
    }

    const outstandingFines = Number(stats.outstanding_fines_total) || 0
    if (outstandingFines > 500 && !dismissedAlerts.has('high-fines')) {
      alerts.push({
        id: 'high-fines',
        type: 'warning',
        title: `$${outstandingFines.toFixed(2)} Outstanding Fines`,
        message: `${stats.patrons_with_fines || 0} patrons have unpaid fines.`,
        action: 'View Fines',
        path: '/staff/reports?tab=fines'
      })
    }

    const claimsPending = stats.claims_returned_pending || 0
    if (claimsPending > 0 && !dismissedAlerts.has('claims-pending')) {
      alerts.push({
        id: 'claims-pending',
        type: 'info',
        title: `${claimsPending} Claims Returned Pending`,
        message: t('staffDashboard.patronsHaveDisputedItemsMarked'),
        action: 'Review Claims',
        path: '/staff/lost-damaged?tab=claims'
      })
    }

    return alerts
  }

  const peakInsights = useMemo(() => {
    const hourlyDemand = new Map<number, number>()

    activity.forEach((entry) => {
      const hour = new Date(entry.timestamp).getHours()
      hourlyDemand.set(hour, (hourlyDemand.get(hour) || 0) + 1)
    })

    const rankedHours = Array.from(hourlyDemand.entries())
      .map(([hour, demand]) => ({ hour, demand }))
      .sort((a, b) => b.demand - a.demand)

    const predictedPeakHours = rankedHours.slice(0, 2)
    const nowHour = new Date().getHours()
    const nextHour = (nowHour + 1) % 24
    const peakHourSet = new Set(predictedPeakHours.map((slot) => slot.hour))
    const demandPressure = (stats?.checkouts_today || 0) + (stats?.returns_today || 0) + (stats?.ready_holds || 0)

    const isPeakNow = peakHourSet.has(nowHour) || (rankedHours[0]?.demand || 0) >= RUSH_ACTIVITY_THRESHOLD || demandPressure >= 200
    const incomingRush = peakHourSet.has(nextHour)

    const suggestedDemandPrep = [
      `${stats?.ready_holds || 0} hold shelf pulls`,
      `${stats?.returns_today || 0} return bins to stage`,
      `${Math.max(stats?.pending_holds || 0, stats?.active_holds || 0)} pending requests`
    ]

    return {
      predictedPeakHours,
      incomingRush,
      isPeakNow,
      suggestedDemandPrep,
      postRushRecoveryMinutes: isPeakNow ? Math.min(30, 10 + Math.floor((stats?.checkouts_today || 0) / 10)) : 10,
      survivedRush: !isPeakNow && (rankedHours[0]?.demand || 0) >= RUSH_ACTIVITY_THRESHOLD
    }
  }, [activity, stats])

  return {
    stats,
    enhancedStats,
    activity,
    isLoading,
    isLoadingEnhanced,
    lastUpdated,
    showEnhancedStats,
    setShowEnhancedStats,
    fetchData,
    fetchEnhancedStats,
    dismissAlert,
    formatLastUpdated,
    getActionableAlerts,
    peakInsights,
  }
}
