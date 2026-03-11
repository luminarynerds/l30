import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'
import type { Event } from '@/api/events-api'
import EventDetailModal from '@/components/EventDetailModal'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

async function getEventById(eventId: number): Promise<Event> {
  const { t } = useTranslation()
  return fetchApi<Event>(`/events/${eventId}`)
}

export default function EventDetailPage() {
  const { t } = useTranslation()
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()

  const handleRegister = async (evt: Event) => {
    try {
      await fetchApi(`/events/${evt.id}/register`, { method: 'POST' })
      toast.success(t('eventDetail.successfullyRegisteredForThisEvent'))
    } catch {
      toast.error(t('eventDetail.couldNotRegisterPleaseTry'))
    }
  }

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
        <div className="animate-pulse text-lsc-orange dark:text-lsc-cream text-lg">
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
          className="px-4 py-2 rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 transition-colors"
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
      onRegister={handleRegister}
      onEventClick={(clickedEvent) => navigate(`/events/detail/${clickedEvent.id}`)}
    />
  )
}
