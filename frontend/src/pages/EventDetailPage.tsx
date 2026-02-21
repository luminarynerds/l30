import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'
import type { Event } from '@/api/events-api'
import EventDetailModal from '@/components/EventDetailModal'

async function getEventById(eventId: number): Promise<Event> {
  return fetchApi<Event>(`/events/${eventId}`)
}

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()

  const {
    data: event,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => getEventById(Number(eventId)),
    enabled: !!eventId && !isNaN(Number(eventId)),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse text-lsc-blue dark:text-lsc-gold text-lg">
          Loading event...
        </div>
      </div>
    )
  }

  if (isError || !event) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-red-600 dark:text-red-400 text-lg">Event not found.</p>
        <button
          onClick={() => navigate('/events')}
          className="px-4 py-2 rounded-lg bg-lsc-blue text-white hover:bg-lsc-blue/90 transition-colors"
        >
          Back to Events
        </button>
      </div>
    )
  }

  return (
    <EventDetailModal
      event={event}
      onClose={() => navigate('/events')}
      onRegister={() => navigate('/events')}
      onEventClick={(clickedEvent) => navigate(`/events/detail/${clickedEvent.id}`)}
    />
  )
}
