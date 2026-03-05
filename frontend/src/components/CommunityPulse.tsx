/**
 * CommunityPulse — Live Activity Mosaic
 *
 * An asymmetric bento-grid of live aggregate library stats:
 * checkouts today, next event, popular item, reading challenge,
 * library status, and active browsers.
 */

import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  Calendar,
  BookOpen,
  Wifi,
  Users,
  Trophy,
  Clock,
} from 'lucide-react'
import api from '@/api/client'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PopularItem {
  title: string
  author: string
  holds: number
  id: number
}

interface ReadingChallenge {
  current: number
  goal: number
}

interface UpcomingEvent {
  id: number
  title: string
  start_time: string
  location?: string
}

interface CommunityPulseData {
  checkouts_today: number
  active_browsers: number
  popular_item: PopularItem
  reading_challenge: ReadingChallenge
  next_event?: UpcomingEvent | null
}

export interface CommunityPulseProps {
  upcomingEvent?: UpcomingEvent | null
}

// ---------------------------------------------------------------------------
// Fallback data
// ---------------------------------------------------------------------------

const FALLBACK_DATA: CommunityPulseData = {
  checkouts_today: 0,
  active_browsers: 0,
  popular_item: {
    title: 'The Thursday Murder Club',
    author: 'Richard Osman',
    holds: 8,
    id: 1,
  },
  reading_challenge: { current: 0, goal: 5000 },
}

// ---------------------------------------------------------------------------
// Utility: isLibraryOpen
// ---------------------------------------------------------------------------

function isLibraryOpen(): boolean {
  const now = new Date()
  const day = now.getDay()
  const hour = now.getHours()
  if (day === 0) return hour >= 13 && hour < 17
  if (day === 5 || day === 6) return hour >= 10 && hour < 18
  return hour >= 9 && hour < 20
}

function getTodayHours(): string {
  const day = new Date().getDay()
  if (day === 0) return '1:00 PM - 5:00 PM'
  if (day === 5 || day === 6) return '10:00 AM - 6:00 PM'
  return '9:00 AM - 8:00 PM'
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  return prefersReduced
}

function useAnimatedCounter(target: number, duration = 1500) {
  const prefersReduced = usePrefersReducedMotion()
  const [displayValue, setDisplayValue] = useState(prefersReduced ? target : 0)
  const ref = useRef<HTMLDivElement>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    if (prefersReduced) {
      setDisplayValue(target)
      return
    }

    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry && entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true
          observer.disconnect()

          let start: number | null = null
          const step = (timestamp: number) => {
            if (start === null) start = timestamp
            const elapsed = timestamp - start
            const progress = Math.min(elapsed / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 4)
            setDisplayValue(Math.round(eased * target))
            if (progress < 1) requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }
      },
      { threshold: 0.3 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [target, duration, prefersReduced])

  useEffect(() => {
    if (hasAnimated.current || prefersReduced) {
      setDisplayValue(target)
    }
  }, [target, prefersReduced])

  return { ref, displayValue }
}

function formatCountdown(startTime: string): string | null {
  const diff = new Date(startTime).getTime() - Date.now()
  if (diff <= 0) return null
  const totalMinutes = Math.floor(diff / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 24) return `in ${Math.floor(hours / 24)}d ${hours % 24}h`
  if (hours > 0) return `in ${hours}h ${minutes}m`
  return `in ${minutes}m`
}

function useCountdown(startTime: string | undefined): string | null {
  const [countdown, setCountdown] = useState<string | null>(() =>
    startTime ? formatCountdown(startTime) : null,
  )

  useEffect(() => {
    if (!startTime) { setCountdown(null); return }
    setCountdown(formatCountdown(startTime))
    const interval = setInterval(() => setCountdown(formatCountdown(startTime)), 60000)
    return () => clearInterval(interval)
  }, [startTime])

  return countdown
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function TileSkeleton({ className }: { className?: string }) {
  return (
    <div className={clsx('rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 p-5', className)} role="status" aria-label="Loading">
      <div className="space-y-3">
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700 rounded h-4 w-20" />
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700 rounded h-8 w-16" />
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700 rounded h-4 w-32" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const TILE_BASE = 'rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 p-5 motion-safe:transition-shadow motion-safe:hover:shadow-soft-md'

const NOISE_BG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`

// ---------------------------------------------------------------------------
// Tiles
// ---------------------------------------------------------------------------

function CheckoutTile({ count, prefersReduced }: { count: number; prefersReduced: boolean }) {
  const { ref, displayValue } = useAnimatedCounter(count)
  const { t } = useTranslation()

  const numberColor =
    count < 20 ? 'text-sage-600 dark:text-sage-400'
    : count <= 50 ? 'text-amber-500 dark:text-amber-400'
    : 'text-lsc-orange dark:text-lsc-orange-light'

  return (
    <div ref={ref} className={clsx(TILE_BASE, 'relative overflow-hidden')} style={{ gridArea: 'checkout' }}>
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true" style={{ backgroundImage: NOISE_BG, opacity: 0.03 }} />
      <div className="relative z-10">
        <div className={clsx('text-5xl sm:text-6xl font-bold tabular-nums', numberColor, !prefersReduced && 'community-pulse-glow')} aria-live="polite">
          {displayValue.toLocaleString()}
        </div>
        <p className="mt-2 text-sm text-earth-600 dark:text-earth-300">
          {t('home.communityPulse.checkedOutToday') ?? 'items checked out today'}
        </p>
      </div>
    </div>
  )
}

function EventTile({ event }: { event?: UpcomingEvent | null | undefined }) {
  const countdown = useCountdown(event?.start_time)
  const { t } = useTranslation()

  return (
    <div className={TILE_BASE} style={{ gridArea: 'event' }}>
      <div className="flex items-start gap-3">
        <Calendar className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          {event && countdown ? (
            <>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">{event.title}</p>
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{countdown}</p>
              {event.location && <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{event.location}</p>}
              <Link to="/events" className="inline-block mt-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded">
                {t('home.communityPulse.viewEvents') ?? 'View all events'} &rarr;
              </Link>
            </>
          ) : (
            <>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('home.communityPulse.noUpcoming') ?? 'Check our calendar'}</p>
              <Link to="/events" className="inline-block mt-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded">
                {t('home.communityPulse.viewEvents') ?? 'View all events'} &rarr;
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function PopularTile({ item }: { item: PopularItem }) {
  const { t } = useTranslation()
  return (
    <div className={TILE_BASE} style={{ gridArea: 'popular' }}>
      <div className="flex items-start gap-3">
        <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-earth-600 dark:text-earth-300 mb-1">
            {t('home.communityPulse.popularThisWeek') ?? 'Popular this week'}
          </p>
          <Link to={`/catalog/${item.id}`} className="block group">
            <p className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream truncate group-hover:text-lsc-orange motion-safe:transition-colors">{item.title}</p>
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{item.author}</p>
          </Link>
          <span className="inline-block mt-2 text-xs font-medium bg-lsc-cream dark:bg-earth-700 text-earth-600 dark:text-earth-300 px-2 py-0.5 rounded-full">
            {item.holds} {t('home.communityPulse.holds') ?? 'holds'}
          </span>
        </div>
      </div>
    </div>
  )
}

function ReadingChallengeTile({ challenge }: { challenge: ReadingChallenge }) {
  const { t } = useTranslation()
  const pct = Math.min(Math.round((challenge.current / challenge.goal) * 100), 100)

  return (
    <div className={TILE_BASE} style={{ gridArea: 'reading' }}>
      <div className="flex items-start gap-3">
        <Trophy className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-earth-600 dark:text-earth-300 mb-2">
            {t('home.communityPulse.readingChallenge') ?? 'Reading Challenge'}
          </p>
          <div className="w-full h-3 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden" role="progressbar" aria-valuenow={challenge.current} aria-valuemin={0} aria-valuemax={challenge.goal}>
            <div className="h-full rounded-full bg-gradient-to-r from-sage-600 to-forest-500 motion-safe:transition-all motion-safe:duration-700" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xs text-earth-600 dark:text-earth-300">{challenge.current.toLocaleString()} / {challenge.goal.toLocaleString()} {t('home.communityPulse.books') ?? 'books'}</span>
            <span className="text-xs font-semibold text-sage-600 dark:text-sage-400">{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusTile({ prefersReduced }: { prefersReduced: boolean }) {
  const { t } = useTranslation()
  const open = isLibraryOpen()
  const hours = getTodayHours()

  return (
    <div className={TILE_BASE} style={{ gridArea: 'status' }}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5 flex flex-col items-center gap-2">
          <Wifi className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
          <Clock className="w-4 h-4 text-earth-500 dark:text-earth-300" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          {open ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/30 px-2.5 py-1 rounded-full">
              <span className={clsx('w-2 h-2 rounded-full bg-green-600 dark:bg-green-400', !prefersReduced && 'motion-safe:animate-pulse')} aria-hidden="true" />
              {t('home.hours.openNow') ?? 'Open Now'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-red-400" aria-hidden="true" />
              {t('home.hours.closed') ?? 'Closed'}
            </span>
          )}
          <p className="text-xs text-earth-600 dark:text-earth-300 mt-2">{t('home.communityPulse.todayHours') ?? "Today's hours"}</p>
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{hours}</p>
        </div>
      </div>
    </div>
  )
}

function BrowsersTile({ count, prefersReduced }: { count: number; prefersReduced: boolean }) {
  const { t } = useTranslation()
  return (
    <div className={TILE_BASE} style={{ gridArea: 'weather' }}>
      <div className="flex items-start gap-3">
        <Users className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-earth-600 dark:text-earth-300 mb-1">
            {t('home.communityPulse.activeBrowsers') ?? 'Active Browsers'}
          </p>
          <div className="flex items-center gap-2">
            <span className={clsx('w-2 h-2 rounded-full bg-green-500', !prefersReduced && 'motion-safe:animate-pulse')} aria-hidden="true" />
            <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">~{count}</span>
            <span className="text-sm text-earth-600 dark:text-earth-300">{t('home.communityPulse.peopleBrowsing') ?? 'people browsing'}</span>
          </div>
          <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">{t('home.communityPulse.approximateCount') ?? 'approximate count'}</p>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function CommunityPulse({ upcomingEvent: externalEvent }: CommunityPulseProps): React.ReactElement {
  const prefersReduced = usePrefersReducedMotion()
  const { t } = useTranslation()

  const { data: pulseData, isLoading } = useQuery<CommunityPulseData | null>({
    queryKey: ['community-pulse'],
    queryFn: () => api.get(`${API_BASE}/stats/community-pulse`).catch((error) => {
      logger.error('Failed to fetch community pulse data:', error)
      return null
    }) as Promise<CommunityPulseData | null>,
    refetchInterval: 60000,
  })

  const stats: CommunityPulseData = useMemo(() => pulseData ?? FALLBACK_DATA, [pulseData])
  const nextEvent = externalEvent !== undefined ? externalEvent : stats.next_event
  const hasEvent = !!nextEvent
  const gridClassName = hasEvent ? 'community-pulse-grid' : 'community-pulse-grid community-pulse-grid--no-event'

  if (isLoading) {
    return (
      <section aria-label={t('home.communityPulse.label') ?? 'Community Pulse'}>
        <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
          {t('home.communityPulse.title') ?? 'Community Pulse'}
        </h2>
        <div className="community-pulse-grid">
          <TileSkeleton className="[grid-area:checkout]" />
          <TileSkeleton className="[grid-area:event]" />
          <TileSkeleton className="[grid-area:popular]" />
          <TileSkeleton className="[grid-area:reading]" />
          <TileSkeleton className="[grid-area:weather]" />
          <TileSkeleton className="[grid-area:status]" />
        </div>
      </section>
    )
  }

  return (
    <section aria-label={t('home.communityPulse.label') ?? 'Community Pulse'}>
      <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
        {t('home.communityPulse.title') ?? 'Community Pulse'}
      </h2>

      <div className={gridClassName}>
        <CheckoutTile count={stats.checkouts_today} prefersReduced={prefersReduced} />
        {hasEvent && <EventTile event={nextEvent} />}
        <PopularTile item={stats.popular_item} />
        <ReadingChallengeTile challenge={stats.reading_challenge} />
        <BrowsersTile count={stats.active_browsers} prefersReduced={prefersReduced} />
        <StatusTile prefersReduced={prefersReduced} />
      </div>

      <style>{`
        .community-pulse-grid {
          display: grid;
          gap: 1rem;
          grid-template-columns: 1fr;
          grid-template-areas:
            "checkout"
            "event"
            "popular"
            "reading"
            "weather"
            "status";
        }
        .community-pulse-grid--no-event {
          grid-template-areas:
            "checkout"
            "popular"
            "reading"
            "weather"
            "status";
        }
        @media (min-width: 640px) {
          .community-pulse-grid {
            grid-template-columns: 1fr 1fr;
            grid-template-areas:
              "checkout checkout"
              "event    event"
              "popular  reading"
              "weather  status";
          }
          .community-pulse-grid--no-event {
            grid-template-areas:
              "checkout checkout"
              "popular  reading"
              "weather  status";
          }
        }
        @media (min-width: 1024px) {
          .community-pulse-grid {
            grid-template-columns: 1fr 1fr 1fr 1fr;
            grid-template-areas:
              "checkout checkout event   event"
              "popular  reading  weather status";
          }
          .community-pulse-grid--no-event {
            grid-template-areas:
              "checkout checkout popular popular"
              "reading  reading  weather status";
          }
        }
        @media (prefers-reduced-motion: no-preference) {
          .community-pulse-glow {
            animation: pulse-glow 3s ease-in-out infinite;
          }
        }
        @keyframes pulse-glow {
          0%, 100% { text-shadow: 0 0 0 rgba(124,101,69,0); }
          50% { text-shadow: 0 0 20px rgba(124,101,69,0.05); }
        }
      `}</style>
    </section>
  )
}