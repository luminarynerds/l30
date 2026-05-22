/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Zap, Calendar } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { isToday, isThisWeek } from '@/pages/events/utils/eventsPageUtils'
import { formatTime } from '@/pages/events/utils/formatters'
import type { Event } from '@/api/api'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

export default function HappeningNowSection({
  events,
  onEventClick,
  onRegister,
}: {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement | null {
  const { t } = useTranslation()
  const { settings } = useAccessibility()
  const todayEvents = events.filter((e) => isToday(e.start_time)).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  const thisWeekEvents = events.filter((e) => isThisWeek(e.start_time) && !isToday(e.start_time)).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())

  if (todayEvents.length === 0 && thisWeekEvents.length === 0) return null

  return (
    <section className="mb-8 space-y-4" aria-label={t('events.upcomingEvents')}>
      {/* Today's Events */}
      {todayEvents.length > 0 && (
        <div className={`rounded-xl p-4 border ${settings.quietMode ? "bg-lsc-cream dark:bg-earth-800 border-lsc-border dark:border-earth-700" : "bg-gradient-to-r from-red-50 via-orange-50 to-status-warning-50 dark:from-red-900/20 dark:via-orange-900/20 dark:to-status-warning-900/20 border-status-danger-200 dark:border-status-danger-800/50"}`}>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-5 h-5 text-status-danger-500 dark:text-status-danger-400" aria-hidden="true" />
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('events.happeningToday')}
            </h2>
            {!settings.noFOMO && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-status-danger-700 text-white">
                {t('events.eventCount', { count: todayEvents.length })}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {todayEvents.map((event) => (
              <article
                key={event.id}
                className="flex-1 min-w-[250px] max-w-md bg-lsc-white dark:bg-earth-800 rounded-xl p-3 shadow-sm hover:shadow-md transition-all"
                aria-label={t('events.eventLabel', { title: event.title })}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-12 flex-shrink-0 bg-status-danger-100 dark:bg-status-danger-900/40 rounded-lg flex items-center justify-center">
                    <span className="text-xs font-bold text-status-danger-800 dark:text-status-danger-400 text-center leading-tight">
                      {formatTime(event.start_time)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream" title={event.title}>
                      <button
                        type="button"
                        onClick={() => onEventClick(event)}
                        className="w-full text-left line-clamp-1 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose rounded-sm"
                      >
                        {event.title}
                      </button>
                    </h3>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      {formatTime(event.start_time)} {event.location && `at ${event.location}`}
                    </p>
                    {event.registration_required && event.spots_remaining !== null && (
                      <span className={`text-xs ${settings.noUrgentLanguage ? 'text-lsc-dark/70 dark:text-lsc-cream/70' : event.spots_remaining === 0 ? 'text-status-danger-500' : 'text-status-success-600 dark:text-status-success-400'}`}>
                        {event.spots_remaining === 0 ? t('events.waitlistAvailable') : t('events.spotsLeft', { count: event.spots_remaining })}
                      </span>
                    )}
                  </div>
                  {event.registration_required && (
                    <button
                      onClick={() => onRegister(event)}
                      className="flex-shrink-0 px-2 py-1 rounded-lg text-xs font-medium bg-lsc-rose text-white hover:bg-lsc-rose/90"
                    >
                      {t('events.register')}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* This Week Events */}
      {thisWeekEvents.length > 0 && (
        <div className={`rounded-xl p-4 border ${settings.quietMode ? "bg-lsc-cream dark:bg-earth-800 border-lsc-border dark:border-earth-700" : "bg-gradient-to-r from-blue-50 via-lsc-rose/10 to-category-50 dark:from-blue-900/20 dark:via-lsc-rose/20 dark:to-category-900/20 border-lsc-border dark:border-earth-700/50"}`}>
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-5 h-5 text-earth-600 dark:text-lsc-rose-light" aria-hidden="true" />
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('events.thisWeek')}
            </h2>
            {!settings.noFOMO && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cream-100 text-earth-700 dark:bg-earth-700 dark:text-cream-100">
                {t('events.eventCount', { count: thisWeekEvents.length })}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {thisWeekEvents.slice(0, 6).map((event) => (
              <article
                key={event.id}
                className="flex items-center gap-2 bg-lsc-white dark:bg-earth-800 rounded-lg px-3 py-2 shadow-sm hover:shadow-md transition-all"
                aria-label={t('events.eventLabel', { title: event.title })}
              >
                <div className="text-center">
                  <div className="text-xs text-lsc-rose dark:text-lsc-rose-light font-medium">
                    {new Date(event.start_time).toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">
                    {new Date(event.start_time).getDate()}
                  </div>
                </div>
                <div className="border-l border-lsc-border dark:border-earth-700 pl-2">
                  <h3 className="font-medium text-xs text-lsc-dark dark:text-lsc-cream max-w-[150px]" title={event.title}>
                    <button
                      type="button"
                      onClick={() => onEventClick(event)}
                      className="w-full text-left line-clamp-1 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose rounded-sm"
                    >
                      {event.title}
                    </button>
                  </h3>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatTime(event.start_time)}
                  </p>
                </div>
              </article>
            ))}
            {!settings.noFOMO && thisWeekEvents.length > 6 && (
              <div className="flex items-center px-3 py-2 text-sm text-lsc-rose dark:text-lsc-rose-light font-medium">
                {t('events.more', { count: thisWeekEvents.length - 6 })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
