import { Calendar, Clock, Star, UserPlus } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { getCategoryColorClasses, getCategoryDisplayName } from '@/pages/events/utils/eventCategoryColors'
import { formatTime } from '@/pages/events/utils/formatters'
import type { Event } from '@/api/api'

export default function FeaturedEventsSection({
  events,
  onEventClick,
  onRegister,
}: {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement | null {
  const { t } = useTranslation()
  const featuredEvents = events.filter((e) => e.is_featured)

  if (featuredEvents.length === 0) return null

  return (
    <section className="mb-8" aria-label={t('events.featuredEvents')}>
      <div className="bg-gradient-to-r from-brand-accent/10 via-amber-50 to-brand-accent/10 dark:from-brand-accent/20 dark:via-earth-800 dark:to-brand-accent/20 rounded-xl p-6 border-2 border-brand-accent/30 dark:border-brand-accent/40">
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-6 h-6 text-brand-accent fill-brand-accent" aria-hidden="true" />
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            {t('events.featuredEvents')}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featuredEvents.map((event) => (
            <div
              key={event.id}
              className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-md hover:shadow-lg transition-all cursor-pointer border-l-4 border-brand-accent"
              onClick={() => onEventClick(event)}
              tabIndex={0}
              onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
              role="article"
              aria-label={t('events.featuredEventLabel', { title: event.title })}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-brand-accent text-white">
                      <Star className="w-3 h-3" aria-hidden="true" />
                      {t('events.featured')}
                    </span>
                    {event.category && (
                      <span className={`text-xs px-2 py-0.5 rounded ${getCategoryColorClasses(event.category)}`}>
                        {getCategoryDisplayName(event.category)}
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2 line-clamp-2">
                    {event.title}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                    <span className="flex items-center gap-1">
                      <Calendar aria-hidden="true" className="w-3.5 h-3.5" />
                      {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock aria-hidden="true" className="w-3.5 h-3.5" />
                      {formatTime(event.start_time)}
                    </span>
                  </div>
                  {event.description && (
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2 line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>
              </div>
              {event.registration_required && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onRegister(event)
                  }}
                  className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-brand-accent hover:bg-brand-accent/90 text-white transition-colors"
                >
                  <UserPlus aria-hidden="true" className="w-4 h-4" />
                  {event.spots_remaining === 0 ? t('events.waitlist') : t('events.register')}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
