/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * HappeningNowSection
 * Compact display of live platform activity: live AMAs, upcoming events,
 * recent updates, new releases, and active reader count.
 * Used on the Indie Discover page after the hero banner.
 */
import { Link } from 'react-router-dom'
import {
  Radio,
  Calendar,
  BookOpen,
  Megaphone,
  Users,
} from 'lucide-react'
import type {
  HappeningNowResponse,
  AuthorUpdateResponse,
} from '@/api/indie-engagement-api'
import { generateSlug } from '@/api/indie-catalog-api'
import { t } from '@/i18n'

interface HappeningNowSectionProps {
  data: HappeningNowResponse
}

function formatEventDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTimeAgo(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diffMin = Math.floor((now - then) / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  return `${diffDays}d ago`
}

export default function HappeningNowSection({
  data,
}: HappeningNowSectionProps): React.ReactElement | null {
  const hasContent =
    data.live_amas.length > 0 ||
    data.events.length > 0 ||
    data.recent_updates.length > 0 ||
    data.new_releases.length > 0 ||
    data.active_readers > 0

  if (!hasContent) return null

  return (
    <section role="region" aria-label={t('aria.indie.happeningNow')} aria-live="polite">
      <div className="flex items-center gap-2 mb-4">
        <Radio className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Happening Now
        </h2>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Live AMA indicator */}
        {data.live_amas.length > 0 && (
          <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="relative flex h-3 w-3" aria-hidden="true">
                <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-status-danger-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-status-danger-500" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-status-danger-600 dark:text-status-danger-400">
                Live
              </span>
              <span className="sr-only">Live event in progress</span>
            </div>
            {data.live_amas.map((ama) => (
              <Link
                key={ama.id}
                to={`/events/${ama.event_id}`}
                className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose transition-colors"
              >
                Join the live AMA session
              </Link>
            ))}
          </div>
        )}

        {/* Upcoming events */}
        {data.events.length > 0 && (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                Upcoming Events
              </h3>
            </div>
            <ul className="space-y-2">
              {data.events.slice(0, 3).map((event) => (
                <li key={event.id}>
                  <Link
                    to={`/events/${event.id}`}
                    className="flex items-start gap-2 text-sm hover:text-lsc-rose transition-colors"
                  >
                    <span className="text-xs font-mono text-lsc-rose whitespace-nowrap mt-0.5">
                      {formatEventDate(event.start_time)}
                    </span>
                    <span className="text-lsc-dark dark:text-lsc-cream line-clamp-1" title={event.title}>
                      {event.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Active readers count */}
        {data.active_readers > 0 && (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <Users className="w-6 h-6 text-lsc-rose mb-2" aria-hidden="true" />
            <span
              className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream"
              aria-label={`${data.active_readers} books being read right now`}
            >
              {data.active_readers}
            </span>
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
              books being read right now
            </span>
          </div>
        )}

        {/* Recent author updates */}
        {data.recent_updates.length > 0 && (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Megaphone className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                Author Updates
              </h3>
            </div>
            <ul className="space-y-2">
              {data.recent_updates.slice(0, 3).map((update: AuthorUpdateResponse) => (
                <li key={update.id} className="flex items-start gap-2">
                  {update.author.profile_image_url ? (
                    <img
                      src={update.author.profile_image_url}
                      alt={`${update.author.pen_name}'s profile photo`}
                      className="w-6 h-6 rounded-full object-cover flex-shrink-0 mt-0.5"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-lsc-rose/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <BookOpen className="w-3 h-3 text-lsc-rose" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate" title={update.author.pen_name}>
                      {update.author.pen_name}
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 line-clamp-1" title={update.title || update.body.slice(0, 60)}>
                      {update.title || update.body.slice(0, 60)}
                    </p>
                    {update.published_at && (
                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                        {formatTimeAgo(update.published_at)}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* New releases */}
        {data.new_releases.length > 0 && data.live_amas.length === 0 && (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                New This Week
              </h3>
            </div>
            <ul className="space-y-2">
              {data.new_releases.slice(0, 3).map((book) => (
                <li key={book.id}>
                  <Link
                    to={`/indie/book/${book.slug || generateSlug(book.title, book.id)}`}
                    className="flex items-center gap-2 text-sm hover:text-lsc-rose transition-colors"
                  >
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={`Cover of ${book.title}`}
                        className="w-8 h-11 rounded object-cover flex-shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    ) : (
                      <div className="w-8 h-11 rounded bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-4 h-4 text-lsc-rose/40" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-lsc-dark dark:text-lsc-cream line-clamp-1" title={book.title}>
                        {book.title}
                      </p>
                      {book.author_name && (
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 truncate">
                          {book.author_name}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
