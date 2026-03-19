import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Calendar, Clock, MapPin } from 'lucide-react'
import { getEvents } from '@/api/api'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'

export default function UpcomingEventCard(): React.ReactElement | null {
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { data } = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => getEvents({ per_page: 1 }),
  })

  const nextEvent = data?.data?.[0]

  if (!nextEvent || !isFeatureEnabled('events_enabled')) {
    return null
  }

  const eventDate = new Date(nextEvent.start_time)
  const month = eventDate.toLocaleDateString('en-US', { month: 'short' })
  const day = eventDate.getDate()
  const time = eventDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <Link
      to="/events"
      className="block max-w-7xl mx-auto px-4 mb-8 group"
    >
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 sm:p-6 shadow-sm hover:shadow-lg transition-all duration-300 hover:scale-[1.01]">
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Date Badge */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-lsc-orange dark:bg-lsc-orange-light rounded-xl flex flex-col items-center justify-center text-white">
              <span className="text-xs font-medium uppercase">{month}</span>
              <span className="text-2xl sm:text-3xl font-bold leading-none">{day}</span>
            </div>
          </div>

          {/* Event Info */}
          <div className="flex-1 min-w-0">
            <h3 className="font-serif font-bold text-lg sm:text-xl text-lsc-dark dark:text-lsc-cream mb-1 sm:mb-2 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange transition-colors line-clamp-2">
              {nextEvent.title}
            </h3>
            <div className="flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              <span className="flex items-center gap-1">
                <Clock aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {time}
              </span>
              {nextEvent.location && (
                <span className="flex items-center gap-1">
                  <MapPin aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="truncate max-w-[100px] sm:max-w-none">{nextEvent.location}</span>
                </span>
              )}
              {nextEvent.audience && (
                <span className="flex items-center gap-1">
                  <Calendar aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  {nextEvent.audience}
                </span>
              )}
            </div>
          </div>

          {/* Arrow indicator */}
          <div className="hidden sm:block flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-lsc-dark/30 flex items-center justify-center text-lsc-orange dark:text-lsc-orange-light group-hover:bg-lsc-cream dark:group-hover:bg-lsc-dark/50 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
