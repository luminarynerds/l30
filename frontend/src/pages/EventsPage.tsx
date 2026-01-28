import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar, MapPin, List, Users, Clock, Loader2, UserPlus } from 'lucide-react'
import { getEvents, type Event, type EventFilters as Filters } from '@/services/api'
import RegistrationModal from '@/components/RegistrationModal'
import EventDetailModal from '@/components/EventDetailModal'
import EventFilters from '@/components/EventFilters'
import EventCalendarView from '@/components/EventCalendarView'
import { EventCardSkeletonList } from '@/components/skeletons/EventCardSkeleton'


type ViewMode = 'list' | 'calendar'

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function EventCard({ event, onRegister, onClick }: { event: Event; onRegister: (event: Event) => void; onClick: () => void }): React.ReactElement {
  const spotsInfo = event.max_attendees !== null
    ? event.spots_remaining === 0
      ? 'Full (you can join the waitlist)'
      : `${event.spots_remaining} of ${event.max_attendees} spots available`
    : null

  return (
    <div
      className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow cursor-pointer"
      onClick={onClick}
    >
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Top row: Date badge + Content */}
        <div className="flex gap-4 flex-1 min-w-0">
          <div className="text-center flex-shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-lsc-cream dark:bg-earth-800 rounded-2xl flex flex-col items-center justify-center">
              <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg sm:text-xl font-bold text-lsc-orange dark:text-lsc-cream">
                {new Date(event.start_time).getDate()}
              </span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-serif font-semibold text-base sm:text-lg text-lsc-dark dark:text-lsc-cream">
              {event.title}
            </h3>
            <div className="flex flex-wrap gap-2 sm:gap-3 mt-2 text-xs sm:text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
              <span className="flex items-center gap-1">
                <Clock aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {formatTime(event.start_time)}
              </span>
              {event.location && (
                <span className="flex items-center gap-1">
                  <MapPin aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="truncate max-w-[120px] sm:max-w-none">{event.location}</span>
                </span>
              )}
              {event.audience && (
                <span className="flex items-center gap-1">
                  <Users aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  {event.audience}
                </span>
              )}
            </div>
            {event.description && (
              <p className="text-xs sm:text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 line-clamp-2">
                {event.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {event.category && (
                <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-lsc-border rounded">
                  {event.category}
                </span>
              )}
              {spotsInfo && (
                <span className={`text-xs px-2 py-1 rounded ${
                  event.spots_remaining === 0
                    ? 'bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light'
                    : 'bg-lsc-cream dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                }`}>
                  {spotsInfo}
                </span>
              )}
              {event.registration_count > 0 && (
                <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">
                  {event.registration_count} registered
                </span>
              )}
            </div>
          </div>
        </div>
        {/* Register button - full width on mobile, inline on desktop */}
        {event.registration_required && (
          <div className="flex-shrink-0 sm:self-start">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRegister(event)
              }}
              className={`flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] rounded-2xl text-sm font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all touch-manipulation ${
                event.spots_remaining === 0
                  ? 'bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-dark/30 dark:hover:bg-lsc-dark/50 text-lsc-orange dark:text-lsc-orange-light border-2 border-lsc-orange'
                  : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
              }`}
            >
              <UserPlus aria-hidden="true" className="w-4 h-4" />
              {event.spots_remaining === 0 ? 'Waitlist' : 'Register'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function EventsPage(): React.ReactElement {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [detailEvent, setDetailEvent] = useState<Event | null>(null)
  const [filters, setFilters] = useState<Filters>({})
  const [viewMode, setViewMode] = useState<ViewMode>('list')

  const { data, isLoading, error } = useQuery({
    queryKey: ['events', filters],
    queryFn: () => getEvents(filters),
  })

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Events & Programs
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Upcoming events at Little Schitt Creek Regional Library
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <EventFilters filters={filters} onChange={setFilters} />

        <div className="flex gap-2 self-start sm:self-auto" role="group" aria-label="View mode">
          <button
            onClick={() => setViewMode('list')}
            className={'flex items-center gap-2 px-3 sm:px-4 py-2 min-h-[44px] rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation ' + (viewMode === 'list' ? 'bg-lsc-orange text-white font-semibold' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown')}
            aria-pressed={viewMode === 'list'}
          >
            <List className="w-4 h-4" />
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={'flex items-center gap-2 px-3 sm:px-4 py-2 min-h-[44px] rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation ' + (viewMode === 'calendar' ? 'bg-lsc-orange text-white font-semibold' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown')}
            aria-pressed={viewMode === 'calendar'}
          >
            <Calendar className="w-4 h-4" />
            Calendar
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Loading events...</p>
          <EventCardSkeletonList count={5} />
        </div>
      )}

      {error && (
        <div className="text-center text-red-500 dark:text-red-400 py-12">
          <p className="mb-2">Unable to load events right now.</p>
          <p className="text-sm">Please refresh the page or try again in a few minutes. If the problem continues, call (613) 555-1234.</p>
        </div>
      )}

      {!isLoading && data && data.items.length > 0 && (
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
          {viewMode === 'list' && (
            <div className="space-y-4">
              {data.items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onRegister={setSelectedEvent}
                  onClick={() => setDetailEvent(event)}
                />
              ))}
            </div>
          )}

          {viewMode === 'calendar' && (
            <EventCalendarView
              events={data.items}
              onEventClick={setDetailEvent}
              onRegister={setSelectedEvent}
            />
          )}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/80">
          <Calendar aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>No events found matching your filters.</p>
          <button
            onClick={() => setFilters({})}
            className="mt-4 text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium"
          >
            Clear filters
          </button>
        </div>
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onRegister={(event) => {
            setDetailEvent(null)
            setSelectedEvent(event)
          }}
        />
      )}

      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}
