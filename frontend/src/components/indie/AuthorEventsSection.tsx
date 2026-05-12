/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Calendar, ChevronRight } from 'lucide-react'
import { getAuthorEvents, type AuthorEvent } from '@/api/indie-engagement-api'

interface AuthorEventsSectionProps {
  authorId: number
  authorName: string
}

function formatEventDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function AuthorEventsSection({ authorId, authorName: _authorName }: AuthorEventsSectionProps) {
  const { data: events } = useQuery({
    queryKey: ['indie-author-events', authorId],
    queryFn: () => getAuthorEvents(authorId),
    staleTime: 120_000,
  })

  if (!events || events.length === 0) return null

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Calendar className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
          Upcoming Events
        </h2>
        <Link
          to="/events"
          className="flex items-center gap-1 text-sm text-lsc-rose hover:underline"
        >
          All events <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
      <div className="space-y-3">
        {events.map((event: AuthorEvent) => (
          <Link
            key={event.id}
            to={`/events/${event.id}`}
            className="block bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{event.title}</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
                  {formatEventDate(event.start_time)}
                </p>
              </div>
              {event.category && (
                <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-earth-700 text-earth-600 dark:text-earth-400 rounded">
                  {event.category}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
