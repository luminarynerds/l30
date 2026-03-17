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
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border-2 border-dashed border-brand-accent/30 dark:border-brand-accent/40 overflow-hidden">
      {/* Series Header */}
      <div className="bg-gradient-to-r from-brand-accent/5 to-amber-50/50 dark:from-brand-accent/10 dark:to-earth-700/50 px-5 py-3 border-b border-brand-border dark:border-earth-500">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-brand-accent" aria-hidden="true" />
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
              {group.series_name}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-accent/20 text-brand-accent dark:bg-brand-accent/30 dark:text-brand-accent-light">
              {t('events.eventsInSeries', { count: group.events.length })}
            </span>
          </div>
          {group.events.length > 2 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-brand-accent hover:text-brand-accent/80 font-medium"
            >
              {isExpanded ? t('events.showLess') : t('events.showAll', { count: group.events.length })}
            </button>
          )}
        </div>
      </div>

      {/* Series Events */}
      <div className="divide-y divide-brand-border/50 dark:divide-earth-600/50">
        {displayedEvents.map((event) => (
          <div
            key={event.id}
            className="flex items-center gap-4 p-4 hover:bg-brand-cream/50 dark:hover:bg-earth-700/30 cursor-pointer transition-colors"
            onClick={() => onEventClick(event)}
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
            role="article"
          >
            <div className="w-12 h-12 flex-shrink-0 bg-brand-cream dark:bg-earth-700 rounded-lg flex flex-col items-center justify-center">
              <span className="text-xs text-brand-accent dark:text-brand-accent-light font-medium">
                {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg font-bold text-brand-dark dark:text-brand-cream">
                {new Date(event.start_time).getDate()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-brand-dark dark:text-brand-cream line-clamp-1">
                {event.title}
              </h4>
              <div className="flex items-center gap-3 text-xs text-brand-dark/70 dark:text-brand-cream/70">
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
                className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-accent text-white hover:bg-brand-accent/90"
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
