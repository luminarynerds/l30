import { Calendar, Clock, MapPin, Users } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { formatTime, formatFullDate } from '@/pages/events/utils/formatters'
import type { Event } from '@/api/api'

export default function QuickViewPopover({ event, isVisible }: { event: Event; isVisible: boolean }): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div
      role="tooltip"
      className={`absolute left-full top-0 ml-4 z-50 w-80 bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg border border-brand-border dark:border-earth-700 p-4 hidden lg:block pointer-events-none transition-opacity duration-150 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
    >
      {/* Event Image in Popover */}
      {event.image_url && (
        <div className="mb-3 rounded-lg overflow-hidden">
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full h-32 object-cover"
          />
        </div>
      )}

      <h4 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
        {event.title}
      </h4>

      <div className="space-y-1.5 text-sm text-brand-dark/70 dark:text-brand-cream/80">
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
        <p className="mt-3 text-sm text-brand-dark/70 dark:text-brand-cream/70 line-clamp-3">
          {event.description}
        </p>
      )}

      <p className="mt-3 text-xs text-brand-accent dark:text-brand-accent-light font-medium">
        {t('events.clickToViewDetails')}
      </p>
    </div>
  )
}
