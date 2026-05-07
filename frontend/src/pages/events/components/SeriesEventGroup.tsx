/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Clock, MapPin, Repeat } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { formatTime } from '@/pages/events/utils/formatters'
import type { Event } from '@/api/api'
import type { SeriesGroup } from '@/pages/events/utils/eventsPageUtils'

export default function SeriesEventGroup({
  group,
  onEventClick,
  onRegister,
}: {
  group: SeriesGroup
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const displayedEvents = isExpanded ? group.events : group.events.slice(0, 2)

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border-2 border-dashed border-lsc-orange/30 dark:border-lsc-orange/40 overflow-hidden">
      {/* Series Header */}
      <div className="bg-gradient-to-r from-lsc-orange/5 to-amber-50/50 dark:from-lsc-orange/10 dark:to-earth-700/50 px-5 py-3 border-b border-lsc-border dark:border-earth-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {group.series_name}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/20 text-lsc-orange dark:bg-lsc-orange/30 dark:text-lsc-orange-light">
              {t('events.eventsInSeries', { count: group.events.length })}
            </span>
          </div>
          {group.events.length > 2 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
            >
              {isExpanded ? t('events.showLess') : t('events.showAll', { count: group.events.length })}
            </button>
          )}
        </div>
      </div>

      {/* Series Events */}
      <div className="divide-y divide-lsc-border/50 dark:divide-earth-600/50">
        {displayedEvents.map((event) => (
          <div
            key={event.id}
            className="flex items-center gap-4 p-4 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/30 cursor-pointer transition-colors"
            onClick={() => onEventClick(event)}
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
            role="article"
          >
            <div className="w-12 h-12 flex-shrink-0 bg-lsc-cream dark:bg-earth-700 rounded-lg flex flex-col items-center justify-center">
              <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                {new Date(event.start_time).getDate()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream line-clamp-1" title={event.title}>
                {event.title}
              </h4>
              <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                <span className="flex items-center gap-1">
                  <Clock aria-hidden="true" className="w-3 h-3" />
                  {formatTime(event.start_time)}
                </span>
                {event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin aria-hidden="true" className="w-3 h-3" />
                    {event.location}
                  </span>
                )}
              </div>
            </div>
            {event.registration_required && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onRegister(event)
                }}
                className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-lsc-orange text-white hover:bg-lsc-orange/90"
              >
                {event.spots_remaining === 0 ? t('events.waitlist') : t('events.register')}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
