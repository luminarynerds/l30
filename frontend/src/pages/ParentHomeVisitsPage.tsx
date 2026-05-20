/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  Home,
  Calendar,
  Clock,
  MapPin,
  User,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react'
import {
  getMyHomeVisits,
  homeVisitSafetyCheckin,
  homeVisitSafetyCheckout,
  listEligibleSafetyBuddies,
  updateHomeVisit,
  type ParentHomeVisit,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import { parseDate } from '@/utils/format-utils'
import { getStatusConfig, todayLocalYMD } from './parentHomeVisitsHelpers'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'

function formatDate(d: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  return parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

const PURPOSE_LABELS: Record<string, string> = {
  intake: 'Intake Visit',
  resource_delivery: 'Resource Delivery',
  check_in: 'Check-in',
  service_enrollment: 'Service Enrollment',
  follow_up: 'Follow-up',
}

// Computes whether a visit is currently overdue on safety check-out
// independent of the backend `safety_overdue_flagged_at` stamp -- this
// lets the UI flag a visit as overdue immediately, even before the
// next scheduler tick has run.
function isSafetyOverdue(visit: ParentHomeVisit, now: Date = new Date()): boolean {
  if (!visit.safety_checkin_at) return false
  if (visit.safety_checkout_at) return false
  if (!visit.safety_checkout_due_at) return false
  return new Date(visit.safety_checkout_due_at).getTime() < now.getTime()
}

// Buttons + status line for the lone-worker safety mechanic. Gated by
// `home_visit_safety_enabled`; renders nothing when the flag is off.
// Kept inline (rather than a separate file) because it is tightly
// coupled to the visit-card layout and has no reuse outside this page.
export function HomeVisitSafetyPanel({
  visit,
  onUpdated,
}: {
  visit: ParentHomeVisit
  onUpdated?: () => void
}) {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const queryClient = useQueryClient()
  const [duration, setDuration] = useState<number>(60)

  const enabled = isFeatureEnabled('home_visit_safety_enabled')

  // Lazy-load the eligible-buddy list only when the flag is on AND the
  // visit has not been checked in yet (buddy choice is locked at
  // check-in time). `enabled` gates both flag-off and post-checkin so
  // we don't burn a request when neither case needs the list.
  const buddyListQuery = useQuery({
    queryKey: ['eligible-safety-buddies'],
    queryFn: listEligibleSafetyBuddies,
    enabled: enabled && !visit.safety_checkin_at,
    staleTime: 60_000,
  })

  const buddyAssignMutation = useMutation({
    mutationFn: (newBuddyId: number | null) =>
      updateHomeVisit(visit.id, { safety_buddy_user_id: newBuddyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-home-visits'] })
      toast.success(t('Safety buddy updated'))
      onUpdated?.()
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Could not update safety buddy'))
    },
  })

  const checkinMutation = useMutation({
    mutationFn: () => homeVisitSafetyCheckin(visit.id, duration),
    onSuccess: (resp) => {
      if (resp.buddy_warning) {
        toast(resp.buddy_warning, { icon: '⚠', duration: 6000 })
      } else {
        toast.success(t('Safe arrival recorded'))
      }
      queryClient.invalidateQueries({ queryKey: ['my-home-visits'] })
      onUpdated?.()
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Could not record check-in'))
    },
  })

  const checkoutMutation = useMutation({
    mutationFn: () => homeVisitSafetyCheckout(visit.id),
    onSuccess: () => {
      toast.success(t('Safe departure recorded'))
      queryClient.invalidateQueries({ queryKey: ['my-home-visits'] })
      onUpdated?.()
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Could not record check-out'))
    },
  })

  if (!enabled) return null

  const checkedIn = !!visit.safety_checkin_at
  const checkedOut = !!visit.safety_checkout_at
  const overdue = isSafetyOverdue(visit)
  const buddies = buddyListQuery.data ?? []

  return (
    <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
      {!checkedIn && (
        <label className="flex items-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
          <span>{t('Safety buddy')}</span>
          <select
            value={visit.safety_buddy_user_id ?? ''}
            onChange={(e) => {
              const v = e.target.value
              buddyAssignMutation.mutate(v === '' ? null : Number(v))
            }}
            disabled={buddyAssignMutation.isPending || buddyListQuery.isLoading}
            className="px-2 py-1 border border-lsc-border dark:border-earth-600 rounded text-sm bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            aria-label={t('Assign a safety buddy for this visit')}
          >
            <option value="">{t('— no buddy assigned —')}</option>
            {buddies.map((b) => (
              <option key={b.id} value={b.id}>{b.full_name}</option>
            ))}
          </select>
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!checkedIn && (
          <>
            <label className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              <span>{t('Expected duration (min)')}</span>
              <input
                type="number"
                min={5}
                max={480}
                value={duration}
                onChange={(e) => setDuration(Math.max(5, Math.min(480, Number(e.target.value) || 60)))}
                className="w-16 px-2 py-1 border border-lsc-border dark:border-earth-600 rounded text-sm bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                aria-label={t('Expected visit duration in minutes')}
              />
            </label>
            <button
              type="button"
              onClick={() => checkinMutation.mutate()}
              disabled={checkinMutation.isPending}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg bg-status-success-600 text-white hover:bg-status-success-700 disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {t('Mark Safe Arrival')}
            </button>
          </>
        )}
        {checkedIn && !checkedOut && (
          <button
            type="button"
            onClick={() => checkoutMutation.mutate()}
            disabled={checkoutMutation.isPending}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg bg-status-info-600 text-white hover:bg-status-info-700 disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            {t('Mark Safe Departure')}
          </button>
        )}
        {checkedIn && (
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('Arrived')}: {new Date(visit.safety_checkin_at as string).toLocaleTimeString()}
            {checkedOut && (
              <> · {t('Departed')}: {new Date(visit.safety_checkout_at as string).toLocaleTimeString()}</>
            )}
          </span>
        )}
        {overdue && (
          <span
            role="status"
            aria-label={t('Safety check-out overdue')}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/40 dark:text-status-danger-200"
          >
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('Check-out overdue')}</span>
          </span>
        )}
      </div>
    </div>
  )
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
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('parentOnboarding.homeVisits.failedToLoad', 'Failed to load home visits')}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 px-4 py-2 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 rounded-lg text-sm"
          >
            {t('common.retry', 'Retry')}
          </button>
        </div>
      </div>
    )
  }

  const visits = data?.visits ?? []

  // `scheduled_date` is a bare YYYY-MM-DD column representing the local
  // calendar day. Compare against today in the viewer's local tz, not UTC,
  // so a 5pm Pacific page load doesn't push tomorrow into "Past".
  const today = todayLocalYMD()
  const upcomingVisits = visits.filter(
    (v: ParentHomeVisit) => v.scheduled_date >= today && v.status !== 'completed' && v.status !== 'cancelled'
  )
  const pastVisits = visits.filter(
    (v: ParentHomeVisit) => v.scheduled_date < today || v.status === 'completed' || v.status === 'cancelled'
  )

  return (
    <AdminShell title="Parent Home Visits">
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('parentOnboarding.homeVisits.title', 'Home Visits')}
          </h1>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('parentOnboarding.homeVisits.listSubtitle', 'View your scheduled and past home visits.')}
          </p>
        </div>
        <button
          onClick={() => {
            refetch()
            toast.success(t('parentOnboarding.homeVisits.refreshedToast', 'Refreshed'))
          }}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          {t('common.refresh', 'Refresh')}
        </button>
      </div>

      {visits.length === 0 ? (
        <div className="text-center py-12">
          <Home className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/60">{t('parentOnboarding.homeVisits.noVisitsScheduled', 'No home visits scheduled')}</p>
        </div>
      ) : (
        <>
          {/* Upcoming Visits */}
          {upcomingVisits.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                {t('parentOnboarding.dashboard.upcomingVisitsLabel', 'Upcoming Visits')}
              </h2>
              <div className="space-y-3">
                {upcomingVisits.map((visit: ParentHomeVisit) => {
                  const config = getStatusConfig(visit.status)
                  const statusLabel = t(`home_visit.status.${visit.status}`)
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
                          <span
                            role="status"
                            aria-label={statusLabel}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${config.color}`}
                          >
                            {config.icon}
                            <span aria-hidden="true" className="font-mono text-[0.85em] leading-none">{config.monoCue}</span>
                            <span>{statusLabel}</span>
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
                          {t('parentOnboarding.homeVisits.rescheduledTo', 'Rescheduled to')}: {formatDate(visit.rescheduled_to)}
                        </p>
                      )}

                      <HomeVisitSafetyPanel visit={visit} />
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
                {t('parentOnboarding.homeVisits.pastVisits', 'Past Visits')}
              </h2>
              <div className="space-y-3">
                {pastVisits.map((visit: ParentHomeVisit) => {
                  const config = getStatusConfig(visit.status)
                  const statusLabel = t(`home_visit.status.${visit.status}`)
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
                        <span
                          role="status"
                          aria-label={statusLabel}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}
                        >
                          {config.icon}
                          <span aria-hidden="true" className="font-mono text-[0.85em] leading-none">{config.monoCue}</span>
                          <span>{statusLabel}</span>
                        </span>
                      </div>
                      {visit.outcomes && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                          <span className="font-medium">{t('parentOnboarding.homeVisits.outcomes', 'Outcomes')}:</span> {visit.outcomes}
                        </p>
                      )}
                      {visit.resources_delivered && visit.resources_delivered.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {visit.resources_delivered.map((r, i) => (
                            // `resources_delivered` is a `string[]` payload
                            // without per-row stable IDs. Pair the resource
                            // text with visit.id so React doesn't re-key on
                            // index alone if the array is reordered.
                            <span
                              key={`${visit.id}-${r}-${i}`}
                              className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
                            >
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
