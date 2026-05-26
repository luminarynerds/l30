/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Users,
  Calendar,
  Baby,
  UsersRound,
  ClipboardList,
  Home,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getDashboard,
  type ParentOnboardingDashboard,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { useAuth } from '../contexts/AuthContext'
import { bucketUpNext } from './upNextRail/bucketUpNext'
import UpNextRail from './upNextRail/UpNextRail'

const ADMIN_TITLE = 'Parent Onboarding'

function StatCard({
  label,
  value,
  icon,
  color = 'text-lsc-dark dark:text-lsc-cream',
  urgent = false,
  urgentLabel,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  color?: string
  urgent?: boolean
  urgentLabel?: string
}) {
  // When urgent, provide a screen-reader-only prefix so the count isn't
  // communicated by colour alone (WCAG 1.4.1 Use of Color).
  const ariaLabel = urgent && urgentLabel ? urgentLabel : undefined
  return (
    <div
      className={`bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border ${
        urgent
          ? 'border-status-danger-400 dark:border-status-danger-500 border-2'
          : 'border-lsc-border dark:border-earth-700'
      }`}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="p-2 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">{icon}</div>
        {urgent && (
          <AlertTriangle
            aria-hidden="true"
            className="w-4 h-4 text-status-danger-500"
          />
        )}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{label}</p>
    </div>
  )
}

export default function ParentOnboardingDashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  const {
    data: dashboard,
    isLoading,
    error,
    refetch,
  } = useQuery<ParentOnboardingDashboard>({
    queryKey: ['parent-onboarding-dashboard'],
    queryFn: getDashboard,
  })

  if (error) {
    Sentry.captureException(error)
  }

  // Up Next bucketing: memoised on dashboard payload + signed-in coordinator
  // id so re-renders without new data don't re-sort and steal screen-reader focus.
  // `now` is captured once per render and passed in; the rail itself does not
  // tick, so a manual Refresh re-evaluates "today".
  const buckets = useMemo(() => {
    if (!dashboard || !user) return { overdue: [], today: [], thisWeek: [] }
    return bucketUpNext(dashboard, { currentUserId: user.id, now: new Date() })
  }, [dashboard, user])

  if (isLoading) {
    return (
      <AdminShell title={ADMIN_TITLE}>
        <div
          className="flex items-center justify-center min-h-[60vh]"
          role="status"
          aria-live="polite"
          aria-label={t('parentOnboarding.dashboard.loadingAriaLabel', 'Loading parent onboarding dashboard')}
        >
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" aria-hidden="true" />
          <span className="sr-only">{t('parentOnboarding.dashboard.loadingAriaLabel', 'Loading parent onboarding dashboard')}</span>
        </div>
      </AdminShell>
    )
  }

  if (error || !dashboard) {
    return (
      <AdminShell title={ADMIN_TITLE}>
        <div className="max-w-4xl mx-auto p-6">
          <div
            role="alert"
            className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center"
          >
            <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" aria-hidden="true" />
            <p className="text-status-danger-700 dark:text-status-danger-300">{t('parentOnboarding.dashboard.failedToLoadData', 'Failed to load dashboard data')}</p>
            <button
              onClick={() => refetch()}
              className="mt-3 px-4 py-2 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 rounded-lg text-sm hover:bg-status-danger-200 dark:hover:bg-status-danger-900/50"
            >
              {t('common.retry', 'Retry')}
            </button>
          </div>
        </div>
      </AdminShell>
    )
  }

  const handleRefresh = async () => {
    try {
      const result = await refetch()
      if (result.error) {
        toast.error(t('parentOnboarding.dashboard.refreshFailed', 'Failed to refresh dashboard'))
      } else {
        toast.success(t('parentOnboarding.dashboard.refreshSuccess', 'Dashboard refreshed'))
      }
    } catch {
      toast.error(t('parentOnboarding.dashboard.refreshFailed', 'Failed to refresh dashboard'))
    }
  }

  return (
    <AdminShell title={ADMIN_TITLE}>
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('parentOnboarding.dashboard.title', 'Parent Onboarding Dashboard')}
            </h1>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('parentOnboarding.dashboard.subtitle', 'Overview of parent onboarding services and activities')}
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            {t('common.refresh', 'Refresh')}
          </button>
        </div>

        {/* Stats Grid: aria-live so screen readers hear updated counts after refresh */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4"
          aria-live="polite"
          aria-label={t('parentOnboarding.dashboard.statisticsAriaLabel', 'Dashboard statistics')}
        >
          <StatCard
            label={t('parentOnboarding.dashboard.activeFamilies', 'Active Families')}
            value={dashboard.active_families}
            icon={<Users className="w-5 h-5 text-lsc-rose" aria-hidden="true" />}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.upcomingSessions', 'Upcoming Sessions')}
            value={dashboard.upcoming_sessions}
            icon={<Calendar className="w-5 h-5 text-status-info-500" aria-hidden="true" />}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.overdueCheckIns', 'Overdue Check-ins')}
            value={dashboard.overdue_check_ins}
            icon={<AlertTriangle className="w-5 h-5 text-status-danger-500" aria-hidden="true" />}
            {...(dashboard.overdue_check_ins > 0 && {
              color: 'text-status-danger-600 dark:text-status-danger-400',
              urgent: true,
              urgentLabel: `${t('parentOnboarding.dashboard.overdueCheckIns', 'Overdue Check-ins')}: ${dashboard.overdue_check_ins} - ${t('common.urgent', 'urgent')}`,
            })}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.activeChildcareLabel', 'Active Childcare')}
            value={dashboard.active_childcare_sessions}
            icon={<Baby className="w-5 h-5 text-pink-500" aria-hidden="true" />}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.activeGroupsLabel', 'Active Groups')}
            value={dashboard.active_connection_groups}
            icon={<UsersRound className="w-5 h-5 text-category-500" aria-hidden="true" />}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.pendingEnrollments', 'Pending Enrollments')}
            value={dashboard.pending_enrollments}
            icon={<ClipboardList className="w-5 h-5 text-status-warning-500" aria-hidden="true" />}
          />
          <StatCard
            label={t('parentOnboarding.dashboard.upcomingVisitsLabel', 'Upcoming Visits')}
            value={dashboard.upcoming_home_visits}
            icon={<Home className="w-5 h-5 text-teal-500" aria-hidden="true" />}
          />
        </div>

        {/* Up Next rail: replaces the previous Recent Sessions / Overdue Check-ins /
            Upcoming Home Visits panels. Date-bucketed, coordinator-scoped. See spec
            2026-05-18-l30-parent-onboarding-dashboard-up-next-rail.md. */}
        <UpNextRail buckets={buckets} t={t} />
      </div>
    </AdminShell>
  )
}
