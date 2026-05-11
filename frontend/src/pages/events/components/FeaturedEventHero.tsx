/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { Calendar, MapPin, Star, UserPlus } from 'lucide-react'
import type { Event } from '@/api/api'
import { useTranslation } from '@/i18n/I18nContext'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
import { formatTime } from '@/pages/events/utils/formatters'
import { getCategoryColorClasses, getCategoryDisplayName } from '@/pages/events/utils/eventCategoryColors'
import ShareButton from '@/components/ShareButton'

interface FeaturedEventHeroProps {
  event: Event
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
  isRegistered?: boolean
}

function getTimeUntilLabel(startTime: string): string | null {
  const now = new Date()
  const start = new Date(startTime)
  const diffMs = start.getTime() - now.getTime()
  if (diffMs <= 0) return null

  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMinutes < 60) return `In ${diffMinutes} minute${diffMinutes === 1 ? '' : 's'}`
  if (diffHours < 24) return `In ${diffHours} hour${diffHours === 1 ? '' : 's'}`
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays < 7) return `In ${diffDays} days`
  if (diffDays < 14) return 'Next week'
  return `In ${diffDays} days`
}

export default function FeaturedEventHero({
  event,
  onEventClick,
  onRegister,
  isRegistered = false,
}: FeaturedEventHeroProps): React.ReactElement {
  const { t } = useTranslation()
  const { shouldHideFOMO } = useNeurodivergentUX()
  const { settings } = useAccessibility()

  const timeUntil = useMemo(() => getTimeUntilLabel(event.start_time), [event.start_time])

  const formattedDate = useMemo(() => {
    const date = new Date(event.start_time)
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }, [event.start_time])

  const isFull = event.spots_remaining === 0

  return (
    <section
      aria-label={t('events.featuredEventLabel', { title: event.title })}
      className="relative mb-8 overflow-hidden rounded-xl bg-earth-800 dark:bg-earth-900"
    >
      {/* Background image with low opacity + gradient overlay */}
      {event.image_url && (
        <div className="absolute inset-0" aria-hidden="true">
          <img
            src={event.image_url}
            alt=""
            className="h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-earth-900/95 via-earth-900/80 to-earth-900/60" />
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 flex flex-col gap-4 p-6 md:p-8 lg:p-10">
        {/* Top row: badges + time-until */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Featured badge (hidden in quiet mode) */}
          {!settings.quietMode && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lsc-rose px-3 py-1 text-xs font-bold text-white">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {t('events.featured')}
            </span>
          )}

          {/* Category badge */}
          {event.category && (
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${getCategoryColorClasses(event.category)}`}>
              {getCategoryDisplayName(event.category)}
            </span>
          )}

          {/* Time-until label (hidden when noFOMO) */}
          {!shouldHideFOMO && timeUntil && (
            <span className="text-sm font-medium text-cream-200">
              {timeUntil}
            </span>
          )}
        </div>

        {/* Title */}
        <h2
          className="max-w-2xl cursor-pointer text-2xl font-serif font-bold text-cream-50 md:text-3xl"
          onClick={() => onEventClick(event)}
          onKeyDown={(e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onEventClick(event)
            }
          }}
          tabIndex={0}
          role="button"
        >
          {event.title}
        </h2>

        {/* Date / Time / Location */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-cream-200">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-cream-300" aria-hidden="true" />
            {formattedDate} at {formatTime(event.start_time)}
          </span>
          {event.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cream-300" aria-hidden="true" />
              {event.location}
            </span>
          )}
        </div>

        {/* Description */}
        {event.description && (
          <p className="max-w-2xl text-sm leading-relaxed text-cream-300 line-clamp-2" title={event.description}>
            {event.description}
          </p>
        )}

        {/* Capacity info (hidden when noFOMO) */}
        {!shouldHideFOMO && event.spots_remaining !== null && event.registration_required && (
          <p className="text-sm font-medium text-cream-200">
            {isFull
              ? t('events.waitlistAvailable')
              : t('events.spotsLeft', { count: event.spots_remaining })}
          </p>
        )}

        {/* Actions row */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {/* Register / Waitlist CTA */}
          {event.registration_required && !isRegistered && (
            <button
              onClick={() => onRegister(event)}
              aria-label={isFull ? t('events.waitlistFor', { title: event.title }) : t('events.registerFor', { title: event.title })}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-earth-800 ${
                isFull
                  ? 'bg-cream-50/10 hover:bg-cream-50/20 text-cream-100 border-2 border-lsc-rose focus:ring-lsc-rose'
                  : 'bg-lsc-rose hover:bg-lsc-rose/90 text-white focus:ring-lsc-rose'
              }`}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {isFull ? t('events.waitlist') : t('events.registerNow')}
            </button>
          )}

          {/* Already registered indicator (hidden when noFOMO) */}
          {!settings.noFOMO && isRegistered && (
            <span className="inline-flex items-center gap-2 rounded-xl bg-status-success-700/30 border border-status-success-500/40 px-5 py-2.5 text-sm font-semibold text-status-success-300">
              {t('events.registered')}
            </span>
          )}

          {/* Learn more button */}
          <button
            onClick={() => onEventClick(event)}
            className="inline-flex items-center gap-2 rounded-xl border border-cream-300/30 px-5 py-2.5 text-sm font-medium text-cream-200 hover:bg-cream-50/10 dark:hover:bg-earth-700/50 transition-colors focus:outline-none focus:ring-2 focus:ring-cream-300/50 focus:ring-offset-2 focus:ring-offset-earth-800"
          >
            {t('events.learnMore')}
          </button>

          {/* Share button */}
          <ShareButton
            resourceType="event"
            resourceId={event.id}
            title={event.title}
            {...(event.description ? { description: event.description } : {})}
            {...(event.image_url ? { imageUrl: event.image_url } : {})}
            date={event.start_time}
            variant="compact"
          />
        </div>
      </div>
    </section>
  )
}
