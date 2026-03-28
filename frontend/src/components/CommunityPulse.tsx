/**
 * CommunityPulse — Living Library Activity
 *
 * An editorial-style activity section showing live library stats,
 * upcoming events, popular items, and reading challenge progress.
 * Designed for the L/30 Nordic Cultural Institution aesthetic.
 */

import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  Calendar,
  BookOpen,
  Users,
  Trophy,
  ArrowRight,
} from 'lucide-react'
import api from '@/lib/api-client'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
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
  openStatus?: { is_open: boolean; opens_at: string | null; closes_at: string | null } | null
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
  if (day === 0) return hour >= 9 && hour < 20
  if (day === 5 || day === 6) return hour >= 10 && hour < 18
  return hour >= 9 && hour < 20
}

function getTodayHours(): string {
  const day = new Date().getDay()
  if (day === 0) return '9:00 AM \u2013 8:00 PM'
  if (day === 5 || day === 6) return '10:00 AM \u2013 6:00 PM'
  return '9:00 AM \u2013 8:00 PM'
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
    <div className={clsx('rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-earth-100 dark:bg-earth-800/30 p-6', className)} role="status" aria-label="Loading">
      <div className="space-y-3">
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700/50 rounded h-3 w-20" />
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700/50 rounded h-8 w-16" />
        <div className="animate-pulse bg-earth-200 dark:bg-earth-700/50 rounded h-3 w-32" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function CommunityPulse({ upcomingEvent: externalEvent, openStatus }: CommunityPulseProps): React.ReactElement {
  const prefersReduced = usePrefersReducedMotion()
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const eventsEnabled = isFeatureEnabled('events_enabled')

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
  const countdown = useCountdown(nextEvent?.start_time)
  const { ref: counterRef, displayValue } = useAnimatedCounter(stats.checkouts_today)
  const open = openStatus?.is_open ?? isLibraryOpen()
  const hours = getTodayHours()
  const pct = stats.reading_challenge?.goal
    ? Math.min(Math.round((stats.reading_challenge.current / stats.reading_challenge.goal) * 100), 100)
    : 0

  if (isLoading) {
    return (
      <section aria-label={t('home.communityPulse.label') ?? 'Community Pulse'}>
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-serif text-xl md:text-2xl text-lsc-dark dark:text-lsc-cream">
            {t('home.communityPulse.title') ?? 'Community Pulse'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TileSkeleton />
          <TileSkeleton />
          <TileSkeleton />
        </div>
      </section>
    )
  }

  return (
    <section aria-label={t('home.communityPulse.label') ?? 'Community Pulse'}>
      {/* Section header */}
      <div className="flex items-baseline justify-between mb-6 md:mb-8">
        <div>
          <p className="font-mono text-xs tracking-[0.15em] uppercase text-earth-500 mb-2">
            {t('home.communityPulse.label') ?? 'Right now'}
          </p>
          <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
            {t('home.communityPulse.title') ?? 'Community Pulse'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {open ? (
            <span className="inline-flex items-center gap-2 text-sm text-forest-500">
              <span className={clsx('w-2 h-2 rounded-full bg-forest-500', !prefersReduced && 'motion-safe:animate-pulse')} aria-hidden="true" />
              {openStatus?.closes_at ? t('home.hours.openUntil', { time: openStatus.closes_at }) : (t('home.hours.openNow') ?? 'Open now')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
              {openStatus?.opens_at ? t('home.hours.opensAt', { time: openStatus.opens_at }) : (t('home.hours.closed') ?? 'Closed')}
            </span>
          )}
          <span className="text-sm text-earth-500 ml-1">&middot; {hours}</span>
        </div>
      </div>

      {/* Main grid — asymmetric editorial layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">

        {/* Big number — checkouts today */}
        <div
          ref={counterRef}
          className="md:col-span-4 relative rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-white dark:bg-earth-800/20 p-8 overflow-hidden group"
        >
          <div className="relative z-10">
            <div className="font-serif text-5xl md:text-7xl lg:text-8xl text-sage-600 dark:text-lsc-orange tabular-nums leading-none" aria-live="polite">
              {displayValue.toLocaleString()}
            </div>
            <p className="mt-4 text-sm text-earth-600 dark:text-earth-400">
              {t('home.communityPulse.checkedOutToday') ?? 'items checked out today'}
            </p>
            <p className="mt-1 text-xs text-earth-400 dark:text-earth-500">
              {t('home.communityPulse.libraryWide') ?? 'across the whole library'}
            </p>
          </div>
          {/* Subtle decorative gradient */}
          <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-lsc-orange/5 rounded-full blur-3xl" aria-hidden="true" />
        </div>

        {/* Right column — stacked info */}
        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* Next event */}
          {eventsEnabled && (nextEvent && countdown ? (
            <div className="rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-white dark:bg-earth-800/20 p-6 hover:border-lsc-orange/30 transition-all duration-300">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-sage-600 dark:text-lsc-orange" aria-hidden="true" />
                <span className="font-mono text-xs tracking-wider uppercase text-earth-500">
                  {t('home.featured.comingUp') ?? 'Coming up'}
                </span>
              </div>
              <p className="font-serif text-lg text-lsc-dark dark:text-lsc-cream">{nextEvent.title}</p>
              <p className="text-sm text-earth-600 dark:text-earth-400 mt-1.5">{countdown}</p>
              {nextEvent.location && (
                <p className="text-xs text-earth-500 mt-0.5">{nextEvent.location}</p>
              )}
              <Link to="/events" className="inline-flex items-center gap-1.5 mt-4 text-sm text-sage-600 dark:text-lsc-orange hover:text-sage-600 dark:text-lsc-orange-light transition-colors duration-300">
                {t('home.communityPulse.viewEvents') ?? 'View all events'}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-white dark:bg-earth-800/20 p-6">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-sage-600 dark:text-lsc-orange" aria-hidden="true" />
                <span className="font-mono text-xs tracking-wider uppercase text-earth-500">Events</span>
              </div>
              <p className="font-serif text-lg text-lsc-dark dark:text-lsc-cream">{t('home.communityPulse.noUpcoming') ?? 'Check our calendar'}</p>
              <Link to="/events" className="inline-flex items-center gap-1.5 mt-4 text-sm text-sage-600 dark:text-lsc-orange hover:text-sage-600 dark:text-lsc-orange-light transition-colors duration-300">
                {t('home.communityPulse.viewEvents') ?? 'View all events'}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ))}

          {/* Popular this week */}
          {stats.popular_item && (
          <div className="rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-white dark:bg-earth-800/20 p-6 hover:border-lsc-orange/30 transition-all duration-300">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-sage-600 dark:text-lsc-orange" aria-hidden="true" />
              <span className="font-mono text-xs tracking-wider uppercase text-earth-500">
                {t('home.communityPulse.popularThisWeek') ?? 'Popular this week'}
              </span>
            </div>
            <Link to={`/catalog/${stats.popular_item.id}`} className="block group">
              <p className="font-serif text-lg text-lsc-dark dark:text-lsc-cream group-hover:text-sage-600 dark:text-lsc-orange transition-colors duration-300">
                {stats.popular_item.title}
              </p>
              <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">{stats.popular_item.author}</p>
            </Link>
            <span className="inline-block mt-3 text-xs font-medium text-sage-600 dark:text-lsc-orange/80 bg-lsc-orange/10 px-2.5 py-1 rounded-lg">
              {stats.popular_item.holds} {t('home.communityPulse.holds') ?? 'holds'}
            </span>
          </div>
          )}

          {/* Reading challenge — spans full width of right column */}
          {stats.reading_challenge && (
          <div className="sm:col-span-2 rounded-2xl border border-earth-200 dark:border-earth-700/30 bg-white dark:bg-earth-800/20 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-sage-600 dark:text-lsc-orange" aria-hidden="true" />
                <span className="font-mono text-xs tracking-wider uppercase text-earth-500">
                  {isAuthenticated
                    ? (t('home.communityPulse.yourReadingChallenge') ?? 'Your Reading Challenge')
                    : (t('home.communityPulse.readingChallenge') ?? 'Reading Challenge')}
                </span>
              </div>
              <span className="font-mono text-sm font-medium text-sage-600 dark:text-lsc-orange">{pct}%</span>
            </div>
            <div className="w-full h-2 bg-earth-200 dark:bg-earth-700/50 rounded-full overflow-hidden" role="progressbar" aria-valuenow={stats.reading_challenge.current} aria-valuemin={0} aria-valuemax={stats.reading_challenge.goal}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-lsc-orange/80 to-forest-500 motion-safe:transition-all motion-safe:duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-sm text-earth-600 dark:text-earth-400">
                {stats.reading_challenge.current.toLocaleString()} / {stats.reading_challenge.goal.toLocaleString()} {t('home.communityPulse.books') ?? 'books'}
              </span>
              <div className="flex items-center gap-3 text-xs text-earth-500">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  ~{stats.active_browsers} {t('home.communityPulse.peopleBrowsing') ?? 'browsing'}
                </span>
              </div>
            </div>
          </div>
          )}

        </div>
      </div>
    </section>
  )
}
