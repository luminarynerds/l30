/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Users,
  Calendar,
  Heart,
  Baby,
  UsersRound,
  ClipboardList,
  Home,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Clock,
  ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getDashboard,
  type ParentOnboardingDashboard,
  type ParentOnboardingSession,
  type CareCoordinatorAssignment,
  type ParentHomeVisit,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { parseDate } from '@/utils/format-utils'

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

function StatusBadge({ status, t }: { status: string; t: (k: string, fallback?: string) => string }) {
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  const colors: Record<string, string> = {
    scheduled: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
    in_progress: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    completed: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
    cancelled: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
    no_show: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
    confirmed: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    rescheduled: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
  }
  const human = status.replace(/_/g, ' ')
  return (
    <span
      className={`${base} ${colors[status] ?? 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300'}`}
      aria-label={`${t('common.status', 'Status')}: ${human}`}
    >
      {human}
    </span>
  )
}

function RiskPill({ level, t }: { level: string; t: (k: string, fallback?: string) => string }) {
  // Risk level needs a non-colour signal (icon for high) plus an explicit
  // accessible name so screen readers announce the urgency, not just "high".
  const isHigh = level === 'high'
  const isMedium = level === 'medium'
  const tone = isHigh
    ? 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300 border border-status-danger-300 dark:border-status-danger-700'
    : isMedium
    ? 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
    : 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
  const urgencySuffix = isHigh ? ` - ${t('common.urgent', 'urgent')}` : ''
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${tone}`}
      aria-label={`${t('common.riskLevel', 'Risk level')}: ${level}${urgencySuffix}`}
    >
      {isHigh && <AlertTriangle aria-hidden="true" className="w-3 h-3" />}
      {level}
    </span>
  )
}

function formatDate(d: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function ParentOnboardingDashboardPage() {
  const { t } = useTranslation()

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

        {/* Recent Sessions & Overdue Assignments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Sessions */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('parentOnboarding.dashboard.recentSessions', 'Recent Sessions')}
              </h2>
              <Calendar className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/50" aria-hidden="true" />
            </div>
            {dashboard.recent_sessions.length === 0 ? (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-center py-6">
                {t('parentOnboarding.dashboard.noRecentSessions', 'No recent sessions')}
              </p>
            ) : (
              <div className="space-y-3">
                {dashboard.recent_sessions.map((session: ParentOnboardingSession) => (
                  <Link
                    key={session.id}
                    to={`/staff/parent-onboarding/sessions/${session.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700/50 transition-colors group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={session.patron_name ?? `Patron #${session.patron_id}`}>
                        {session.patron_name ?? `Patron #${session.patron_id}`}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                          {formatDate(session.scheduled_date)}
                        </span>
                        <StatusBadge status={session.status} t={t} />
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Overdue Check-ins */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('parentOnboarding.dashboard.overdueCheckIns', 'Overdue Check-ins')}
              </h2>
              <Clock className="w-5 h-5 text-status-danger-400" aria-hidden="true" />
            </div>
            {dashboard.overdue_assignments.length === 0 ? (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-center py-6">
                {t('parentOnboarding.dashboard.noOverdueCheckIns', 'No overdue check-ins')}
              </p>
            ) : (
              <div className="space-y-3">
                {dashboard.overdue_assignments.map((assignment: CareCoordinatorAssignment) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-status-danger-50 dark:bg-status-danger-900/10 border border-status-danger-100 dark:border-status-danger-900/20"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={assignment.patron_name ?? `Patron #${assignment.patron_id}`}>
                        {assignment.patron_name ?? `Patron #${assignment.patron_id}`}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-status-danger-600 dark:text-status-danger-400">
                          {t('common.due', 'Due')}: {assignment.next_check_in_due ? formatDate(assignment.next_check_in_due) : t('common.na', 'N/A')}
                        </span>
                        <RiskPill level={assignment.risk_level} t={t} />
                      </div>
                    </div>
                    <Heart className="w-4 h-4 text-status-danger-400" aria-hidden="true" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Home Visits */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('parentOnboarding.dashboard.upcomingHomeVisitsSection', 'Upcoming Home Visits')}
            </h2>
            <Home className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/50" aria-hidden="true" />
          </div>
          {dashboard.upcoming_visits.length === 0 ? (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-center py-6">
              {t('parentOnboarding.dashboard.noUpcomingHomeVisits', 'No upcoming home visits')}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {dashboard.upcoming_visits.map((visit: ParentHomeVisit) => (
                <div
                  key={visit.id}
                  className="p-3 rounded-lg border border-lsc-border dark:border-earth-700 hover:border-lsc-rose/30 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                      {visit.patron_name ?? `Patron #${visit.patron_id}`}
                    </span>
                    <StatusBadge status={visit.status} t={t} />
                  </div>
                  <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
                    <p>{formatDate(visit.scheduled_date)}{visit.scheduled_time ? ` at ${visit.scheduled_time}` : ''}</p>
                    <p className="capitalize">{visit.purpose.replace(/_/g, ' ')}</p>
                    {visit.visitor_name && <p>{t('common.visitor', 'Visitor')}: {visit.visitor_name}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  )
}
