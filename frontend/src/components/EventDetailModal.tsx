import { useId } from 'react'
import FocusTrap from 'focus-trap-react'
import { X, Calendar, MapPin, Users, Download, UserPlus } from 'lucide-react'
import type { Event } from '@/services/api'

interface EventDetailModalProps {
  event: Event
  onClose: () => void
  onRegister: (event: Event) => void
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function EventDetailModal({ event, onClose, onRegister }: EventDetailModalProps): React.ReactElement {
  const titleId = useId()
  const spotsInfo = event.max_attendees !== null
    ? event.spots_remaining === 0
      ? 'Event is full - Waitlist available'
      : `${event.spots_remaining} of ${event.max_attendees} spots remaining`
    : 'Unlimited capacity'

  const canRegister = event.registration_required
  const isFull = event.spots_remaining === 0

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={handleBackdropClick}
      >
        <div className="bg-lsc-cream dark:bg-lsc-dark rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-gradient-to-r from-lsc-orange to-lsc-orange p-6 rounded-t-2xl">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h2 id={titleId} className="text-2xl font-serif font-bold text-white mb-2">
                  {event.title}
                </h2>
              <div className="flex flex-wrap gap-2">
                {event.category && (
                  <span className="text-xs px-3 py-1 bg-white/20 text-white rounded-full">
                    {event.category}
                  </span>
                )}
                {event.audience && (
                  <span className="text-xs px-3 py-1 bg-white/20 text-white rounded-full">
                    {event.audience}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              aria-label="Close"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Date & Time */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
              <div>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {formatDate(event.start_time)}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {formatTime(event.start_time)}
                  {event.end_time && ` - ${formatTime(event.end_time)}`}
                </p>
              </div>
            </div>

            {/* Location */}
            {event.location && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
                <div>
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Location</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{event.location}</p>
                  {event.is_virtual && (
                    <span className="inline-block mt-1 text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                      Virtual Event
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Capacity */}
            {event.max_attendees !== null && (
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
                <div>
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Capacity</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{spotsInfo}</p>
                  {event.registration_count > 0 && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                      {event.registration_count} {event.registration_count === 1 ? 'person' : 'people'} registered
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          {event.description && (
            <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">About This Event</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 whitespace-pre-wrap">
                {event.description}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 border-t border-lsc-border dark:border-earth-700 pt-6">
            {canRegister && (
              <button
                onClick={() => onRegister(event)}
                className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-medium transition-colors ${
                  isFull
                    ? 'bg-lsc-cream hover:bg-lsc-cream/90 dark:bg-lsc-dark/30 dark:hover:bg-lsc-dark/50 text-lsc-orange dark:text-lsc-orange-light'
                    : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                }`}
              >
                <UserPlus className="w-5 h-5" />
                {isFull ? 'Join Waitlist' : 'Register for Event'}
              </button>
            )}

            <button
              className="flex items-center gap-2 px-6 py-3 rounded-2xl font-medium bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-brown dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-lsc-cream transition-colors"
              title="Download calendar file"
            >
              <Download className="w-5 h-5" />
              Add to Calendar
            </button>
          </div>
        </div>
      </div>
    </div>
    </FocusTrap>
  )
}
