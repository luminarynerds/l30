/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  Home,
  Calendar,
  Clock,
  MapPin,
  User,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import {
  getMyHomeVisits,
  type ParentHomeVisit,
  type HomeVisitStatus,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import { parseDate } from '@/utils/format-utils'

function formatDate(d: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  return parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

const STATUS_CONFIG: Record<HomeVisitStatus, { color: string; icon: React.ReactNode }> = {
  scheduled: {
    color: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
    icon: <Calendar className="w-3.5 h-3.5" />,
  },
  confirmed: {
    color: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    icon: <CheckCircle className="w-3.5 h-3.5" />,
  },
  completed: {
    color: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
    icon: <CheckCircle className="w-3.5 h-3.5" />,
  },
  cancelled: {
    color: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
  rescheduled: {
    color: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
    icon: <RefreshCw className="w-3.5 h-3.5" />,
  },
}

const PURPOSE_LABELS: Record<string, string> = {
  intake: 'Intake Visit',
  resource_delivery: 'Resource Delivery',
  check_in: 'Check-in',
  service_enrollment: 'Service Enrollment',
  follow_up: 'Follow-up',
}

export default function ParentHomeVisitsPage() {
  const { t } = useTranslation()

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-home-visits'],
    queryFn: () => getMyHomeVisits({ limit: 50 }),
  })

  if (error) {
    Sentry.captureException(error)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" />
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('Failed to load home visits')}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 px-4 py-2 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 rounded-lg text-sm"
          >
            {t('Retry')}
          </button>
        </div>
      </div>
    )
  }

  const visits = data?.visits ?? []

  // Separate upcoming and past visits
  const now = new Date().toISOString().split('T')[0] ?? ''
  const upcomingVisits = visits.filter(
    (v: ParentHomeVisit) => v.scheduled_date >= now && v.status !== 'completed' && v.status !== 'cancelled'
  )
  const pastVisits = visits.filter(
    (v: ParentHomeVisit) => v.scheduled_date < now || v.status === 'completed' || v.status === 'cancelled'
  )

  return (
    <AdminShell title="Parent Home Visits">
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('Home Visits')}
          </h1>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('View your scheduled and past home visits.')}
          </p>
        </div>
        <button
          onClick={() => {
            refetch()
            toast.success(t('Refreshed'))
          }}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          {t('Refresh')}
        </button>
      </div>

      {visits.length === 0 ? (
        <div className="text-center py-12">
          <Home className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/60">{t('No home visits scheduled')}</p>
        </div>
      ) : (
        <>
          {/* Upcoming Visits */}
          {upcomingVisits.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                {t('Upcoming Visits')}
              </h2>
              <div className="space-y-3">
                {upcomingVisits.map((visit: ParentHomeVisit) => {
                  const config = STATUS_CONFIG[visit.status]
                  return (
                    <div
                      key={visit.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                            {t(PURPOSE_LABELS[visit.purpose] ?? visit.purpose)}
                          </h3>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${config.color}`}>
                            {config.icon}
                            {visit.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
                          {formatDate(visit.scheduled_date)}
                        </div>
                        {visit.scheduled_time && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
                            {visit.scheduled_time}
                            {visit.duration_minutes ? ` (${visit.duration_minutes} min)` : ''}
                          </div>
                        )}
                        {visit.visitor_name && (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
                            {visit.visitor_name}
                          </div>
                        )}
                        {visit.address && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
                            {visit.address}
                          </div>
                        )}
                      </div>

                      {visit.notes && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-3 italic">
                          {visit.notes}
                        </p>
                      )}

                      {visit.rescheduled_to && (
                        <p className="text-xs text-status-warning-600 dark:text-status-warning-400 mt-2">
                          {t('Rescheduled to')}: {formatDate(visit.rescheduled_to)}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Past Visits */}
          {pastVisits.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                {t('Past Visits')}
              </h2>
              <div className="space-y-3">
                {pastVisits.map((visit: ParentHomeVisit) => {
                  const config = STATUS_CONFIG[visit.status]
                  return (
                    <div
                      key={visit.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-4 opacity-80"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {t(PURPOSE_LABELS[visit.purpose] ?? visit.purpose)}
                            </h3>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                              {formatDate(visit.scheduled_date)}
                              {visit.visitor_name ? ` - ${visit.visitor_name}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
                          {config.icon}
                          {visit.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {visit.outcomes && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                          <span className="font-medium">{t('Outcomes')}:</span> {visit.outcomes}
                        </p>
                      )}
                      {visit.resources_delivered && visit.resources_delivered.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {visit.resources_delivered.map((r, i) => (
                            <span key={i} className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                              {r}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
    </AdminShell>
  )
}
