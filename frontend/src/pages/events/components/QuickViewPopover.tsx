import { Calendar, Clock, MapPin, Users } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { formatTime, formatFullDate } from '@/pages/events/utils/formatters'
import type { Event } from '@/api/api'

export default function QuickViewPopover({ event, isVisible }: { event: Event; isVisible: boolean }): React.ReactElement | null {
  const { t } = useTranslation()
  if (!isVisible) return null

  return (
    <div
      role="tooltip"
      className="absolute left-full top-0 ml-4 z-50 w-80 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 p-4 hidden lg:block pointer-events-none"
      style={{ opacity: isVisible ? 1 : 0, transition: 'opacity 150ms ease-in-out' }}
    >
      {/* Event Image in Popover */}
      {event.image_url && (
        <div className="mb-3 rounded-lg overflow-hidden">
          <img
            src={event.image_url}
            alt={`Image for ${event.title}`}
            className="w-full h-32 object-cover"
          />
        </div>
      )}

      <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        {event.title}
      </h4>

      <div className="space-y-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        <p className="flex items-center gap-2">
          <Calendar aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
          {formatFullDate(event.start_time)}
        </p>
        <p className="flex items-center gap-2">
          <Clock aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
          {formatTime(event.start_time)}
          {event.end_time && ` - ${formatTime(event.end_time)}`}
        </p>
        {event.location && (
          <p className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
            {event.location}
          </p>
        )}
        {event.max_attendees !== null && (
          <p className="flex items-center gap-2">
            <Users aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
            {event.spots_remaining === 0
              ? t('events.eventIsFull')
              : t('events.spotsOfTotal', { remaining: event.spots_remaining, total: event.max_attendees })}
          </p>
        )}
      </div>

      {event.description && (
        <p className="mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-3">
          {event.description}
        </p>
      )}

      <p className="mt-3 text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
        {t('events.clickToViewDetails')}
      </p>
    </div>
  )
}
