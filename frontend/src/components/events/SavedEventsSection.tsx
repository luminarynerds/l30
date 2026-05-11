/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * SavedEventsSection - Shows user's bookmarked/saved events
 * Displays events the user has saved for later viewing
 */
import { Bookmark, ChevronRight, ChevronDown, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Event } from '@/api/api'
import EventCard from './EventCard'

interface SavedEventsSectionProps {
  bookmarkedEventIds: number[]
  events: Event[]
  onToggleBookmark: (eventId: number) => void
  onViewEvent: (event: Event) => void
  onRegister: (event: Event) => void
  isRegistered: (eventId: number) => boolean
}

export default function SavedEventsSection({
  bookmarkedEventIds,
  events,
  onToggleBookmark,
  onViewEvent,
  onRegister,
  isRegistered,
}: SavedEventsSectionProps): React.ReactElement | null {
  const [isExpanded, setIsExpanded] = useState(true)

  // Filter to only show bookmarked events that still exist
  const savedEvents = events.filter(event => bookmarkedEventIds.includes(event.id))

  // Sort by date, putting upcoming events first
  const sortedEvents = [...savedEvents].sort((a, b) =>
    new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
  )

  // Separate past and upcoming
  const now = new Date()
  const upcomingEvents = sortedEvents.filter(e => new Date(e.start_time) > now)
  const pastEvents = sortedEvents.filter(e => new Date(e.start_time) <= now)

  if (savedEvents.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="saved-events-heading"
      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden"
    >
      {/* Header - clickable to expand/collapse */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
        aria-expanded={isExpanded}
        aria-controls="saved-events-content"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-xl">
            <Bookmark
              aria-hidden="true"
              className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light"
            />
          </div>
          <div className="text-left">
            <h2
              id="saved-events-heading"
              className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
            >
              Saved Events
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {savedEvents.length} event{savedEvents.length !== 1 ? 's' : ''} saved for later
            </p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronDown aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        ) : (
          <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        )}
      </button>

      {/* Content */}
      {isExpanded && (
        <div
          id="saved-events-content"
          className="px-4 sm:px-5 pb-4 sm:pb-5 space-y-4"
        >
          {/* Upcoming saved events */}
          {upcomingEvents.length > 0 && (
            <div className="space-y-3">
              {upcomingEvents.map(event => (
                <EventCard
                  key={event.id}
                  event={event}
                  onRegister={onRegister}
                  onClick={() => onViewEvent(event)}
                  isBookmarked={true}
                  onToggleBookmark={onToggleBookmark}
                  isRegistered={isRegistered(event.id)}
                />
              ))}
            </div>
          )}

          {/* Past saved events */}
          {pastEvents.length > 0 && (
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                  Past Events ({pastEvents.length})
                </h3>
                <button
                  onClick={() => pastEvents.forEach(e => onToggleBookmark(e.id))}
                  className="flex items-center gap-1 text-xs text-status-danger-600 dark:text-status-danger-400 hover:text-status-danger-700 dark:hover:text-status-danger-300"
                >
                  <Trash2 aria-hidden="true" className="w-3 h-3" />
                  Clear past
                </button>
              </div>
              <div className="space-y-2 opacity-60">
                {pastEvents.slice(0, 3).map(event => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-xl"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={event.title}>
                        {event.title}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {new Date(event.start_time).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <button
                      onClick={() => onToggleBookmark(event.id)}
                      className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-status-danger-600 dark:hover:text-status-danger-400 transition-colors"
                      aria-label={`Remove ${event.title} from saved`}
                    >
                      <Trash2 aria-hidden="true" className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {pastEvents.length > 3 && (
                  <p className="text-xs text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                    And {pastEvents.length - 3} more...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
