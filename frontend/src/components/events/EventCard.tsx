/**
 * EventCard - Displays a single event with bookmark functionality
 * Used in the main events list and personalized sections
 */
import { Clock, MapPin, Users, UserPlus, Bookmark } from 'lucide-react'
import type { Event } from '@/api/api'

interface EventCardProps {
  event: Event
  onRegister: (event: Event) => void
  onClick: () => void
  isBookmarked?: boolean
  onToggleBookmark?: (eventId: number) => void
  isRegistered?: boolean
  showBookmark?: boolean
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function EventCard({
  event,
  onRegister,
  onClick,
  isBookmarked = false,
  onToggleBookmark,
  isRegistered = false,
  showBookmark = true,
}: EventCardProps): React.ReactElement {
  const spotsInfo = event.max_attendees !== null
    ? event.spots_remaining === 0
      ? 'Full (you can join the waitlist)'
      : `${event.spots_remaining} of ${event.max_attendees} spots available`
    : null

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleBookmark?.(event.id)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  return (
    <div
      className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow cursor-pointer relative group focus-within:ring-2 focus-within:ring-brand-accent"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${event.title}`}
    >
      {/* Bookmark button */}
      {showBookmark && onToggleBookmark && (
        <button
          onClick={handleBookmarkClick}
          className={`absolute top-3 right-3 p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent ${
            isBookmarked
              ? 'bg-brand-accent/20 text-brand-accent hover:bg-brand-accent/30'
              : 'bg-brand-cream/80 dark:bg-earth-700/80 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700'
          }`}
          aria-label={isBookmarked ? `Remove ${event.title} from saved events` : `Save ${event.title} for later`}
          aria-pressed={isBookmarked}
        >
          <Bookmark
            aria-hidden="true"
            className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
          />
        </button>
      )}

      <div className="flex flex-col sm:flex-row gap-4">
        {/* Top row: Date badge + Content */}
        <div className="flex gap-4 flex-1 min-w-0">
          <div className="text-center flex-shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-brand-cream dark:bg-earth-800 rounded-xl flex flex-col items-center justify-center">
              <span className="text-xs text-brand-accent dark:text-brand-accent-light font-medium">
                {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg sm:text-xl font-bold text-brand-accent dark:text-brand-cream">
                {new Date(event.start_time).getDate()}
              </span>
            </div>
          </div>
          <div className="flex-1 min-w-0 pr-8">
            <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-dark dark:text-brand-cream line-clamp-2">
              {event.title}
            </h3>
            <div className="flex flex-wrap gap-2 sm:gap-3 mt-2 text-xs sm:text-sm text-brand-dark/70 dark:text-brand-cream/80">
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
              <p className="text-xs sm:text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2 line-clamp-2">
                {event.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {event.category && (
                <span className="text-xs px-2 py-1 bg-brand-cream dark:bg-brand-dark text-brand-accent dark:text-earth-300 rounded">
                  {event.category}
                </span>
              )}
              {spotsInfo && (
                <span className={`text-xs px-2 py-1 rounded ${
                  event.spots_remaining === 0
                    ? 'bg-brand-cream dark:bg-brand-dark/30 text-brand-accent dark:text-brand-accent-light'
                    : 'bg-brand-cream dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light'
                }`}>
                  {spotsInfo}
                </span>
              )}
              {event.registration_count > 0 && (
                <span className="text-xs text-brand-dark/70 dark:text-brand-cream/80">
                  {event.registration_count} registered
                </span>
              )}
              {isRegistered && (
                <span className="text-xs px-2 py-1 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-medium">
                  You're registered
                </span>
              )}
            </div>
          </div>
        </div>
        {/* Register button - full width on mobile, inline on desktop */}
        {event.registration_required && !isRegistered && (
          <div className="flex-shrink-0 sm:self-start">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRegister(event)
              }}
              className={`flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] rounded-xl text-sm font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all touch-manipulation ${
                event.spots_remaining === 0
                  ? 'bg-brand-cream hover:bg-brand-border dark:bg-brand-dark/30 dark:hover:bg-brand-dark/50 text-brand-accent dark:text-brand-accent-light border-2 border-brand-accent'
                  : 'bg-brand-accent hover:bg-brand-accent/90 text-white'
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
