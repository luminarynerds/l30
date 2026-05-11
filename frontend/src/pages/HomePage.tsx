/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { getBlogPosts } from '@/services/blog-api'
import BlogCard from '@/components/BlogCard'
import { searchCatalog, getNewArrivals } from '@/api/catalog-api'
import { getAnnouncements } from '@/api/announcements-api'
import { getIsOpen, getLibraryHours } from '@/api/domains/content/homepage-content-api'
import { listBranches, formatBranchAddress } from '@/api/branch-api'
import {
  BookOpen, Heart, Search as SearchIcon, HelpCircle,
  AlertCircle, Info, X,
  ArrowRight, Phone, Calendar, Clock, MapPin, Newspaper,
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import CommunityHeartbeat from '@/components/CommunityHeartbeat'
import SectionDivider from '@/components/SectionDivider'
import Skeleton from '@/components/Skeleton'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { useEssentialsMode } from '@/contexts/EssentialsModeContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { useBrandingContext } from '@/contexts/BrandingContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { statusColor, statusLabel, FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import { FORMAT_ICONS } from '@/pages/catalog/components/CatalogListCard'
import { libraryCardsCategory, borrowingCategory } from '@/data/faq'

// Lazy load below-fold components to reduce initial bundle size
const EssentialsHomePage = lazy(() => import('@/components/EssentialsHomePage'))
const ActionGrid = lazy(() => import('@/components/ActionGrid'))




function getCategoryBorderColor(category: string | null | undefined): string {
  const c = (category || '').toLowerCase()
  if (/story|children|kids|youth/.test(c))
    return 'border-l-sage-400 dark:border-l-sage-300'
  if (/adult|book.?club/.test(c))
    return 'border-l-brand-400 dark:border-l-brand-300'
  if (/tech|maker|digital/.test(c))
    return 'border-l-lsc-blue dark:border-l-lsc-blue-light'
  if (/music|art|craft/.test(c))
    return 'border-l-lsc-orange dark:border-l-lsc-orange-light'
  return 'border-l-earth-300 dark:border-l-earth-200'
}

function formatTo12Hour(time: string): string {
  const parts = time.split(':').map(Number)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

const LIBRARY_QUOTES = [
  { text: "Nah, who gave yall a whole building full of free books?\nThat is wild.", author: "Druski" },


  { text: "The library is the worst group of people ever assembled in history. They're mean, conniving, rude, and extremely well-read, which makes them dangerous.", author: "Leslie Knope" },
  { text: "I've been to this library before. I spent a lot of time here as a kid, hiding from bullies. You know what's a good book? Everything by Roald Dahl.", author: "Andy Dwyer" },
  { text: "I am not a bookworm. I am a book dragon.", author: "Matilda Wormwood" },
  { text: "A room without books is like a body without a soul.", author: "The Doctor" },
  { text: "When you read a book as a child, it becomes a part of your identity in a way that no other reading in your whole life does.", author: "Meg Ryan, You've Got Mail" },
  { text: "I declare after all there is no enjoyment like reading! How much sooner one tires of any thing than of a book!", author: "Caroline Bingley, Pride and Prejudice" },
  { text: "So many books, so little time.", author: "Frank Zappa" },
  { text: "I love libraries. They're very accepting places.", author: "J.K. Rowling" },
]

export default function HomePage(): React.ReactElement {
  usePageTitle('')
  const [quoteIndex] = useState(() => Math.floor(Math.random() * LIBRARY_QUOTES.length))
  const [eventFilter, setEventFilter] = useState("all")
  const navigate = useNavigate()
  const { t, language } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { shouldShowPatronOnboarding } = useOnboarding()
  const { isEssentialsMode } = useEssentialsMode()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { setupComplete } = useBrandingContext()

  // Redirect to setup wizard if setup not complete
  useEffect(() => {
    if (!setupComplete) {
      navigate('/welcome', { replace: true })
    }
  }, [setupComplete, navigate])

  // Redirect to onboarding if first login / never completed
  useEffect(() => {
    if (!isEssentialsMode && shouldShowPatronOnboarding) {
      navigate('/onboarding/welcome', { replace: true })
    }
  }, [isEssentialsMode, shouldShowPatronOnboarding, navigate])



  // Fetch upcoming events for homepage
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 6 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 6 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  // Fetch recently added catalog items
  const { data: recentItems, isLoading: recentItemsLoading } = useQuery({
    queryKey: ['new-arrivals', { limit: 3 }],
    queryFn: () => getNewArrivals({ limit: 3 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })


  // Fetch latest blog posts for homepage
  const { data: blogPostsData, isLoading: blogLoading } = useQuery({
    queryKey: ['blog', 'posts', { page: 1, per_page: 3 }],
    queryFn: () => getBlogPosts({ page: 1, per_page: 3 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  // Fetch real-time library open status (replaces hardcoded isLibraryOpen)
  const { data: openStatus } = useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    staleTime: 300_000,
    refetchInterval: 300_000,
    enabled: !isEssentialsMode,
  })

  // Fetch main branch for contact info (Visit Us card)
  const { data: branches, isLoading: branchesLoading } = useQuery({
    queryKey: ['branches-main'],
    queryFn: () => listBranches({ active_only: true }),
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })
  const mainBranch = branches?.find((b) => b.branch_type === 'main') ?? branches?.[0]

  // Fetch weekly hours for today's schedule
  const { data: libraryHours } = useQuery({
    queryKey: ['library-hours-weekly'],
    queryFn: getLibraryHours,
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })

  // Fetch published announcements for banner
  const { data: announcementsData } = useQuery({
    queryKey: ['announcements-homepage'],
    queryFn: () => getAnnouncements({ active_only: true, homepage_only: true, per_page: 5 }),
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })

  // Dismissed announcement IDs (must be before any early return - Rules of Hooks)
  const [dismissedIds, setDismissedIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dismissed-announcements') || '[]')
    } catch { return [] }
  })

  // Scroll-reveal refs for Greenshift-inspired animations
  // IMPORTANT: All hooks must be called before any early return (Rules of Hooks)


  // Return essentials mode homepage if enabled
  if (isEssentialsMode) {
    return (
      <Suspense fallback={<Skeleton variant="card" className="h-screen w-full" />}>
        <EssentialsHomePage />
      </Suspense>
    )
  }

  // Derive today's hours label from weekly schedule
  const todayHoursLabel = (() => {
    if (!libraryHours?.weekly) return null
    const dayIndex = new Date().getDay()
    const today = libraryHours.weekly.find((d) => d.day_of_week === dayIndex)
    if (!today || today.is_closed) return t('home.visitUs.closedToday')
    if (!today.open_time || !today.close_time) return null
    return `${t('home.visitUs.today')}: ${formatTo12Hour(today.open_time)} \u2013 ${formatTo12Hour(today.close_time)}`
  })()

  const upcomingEvent = eventsData?.data?.[0]

  const dismissAnnouncement = (id: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const updated = [...dismissedIds, id]
    setDismissedIds(updated)
    localStorage.setItem('dismissed-announcements', JSON.stringify(updated))
  }

  const activeAnnouncements = announcementsData?.items?.filter(
    (a) => !a.ends_at || new Date(a.ends_at) > new Date()
  )?.filter((a) => {
    // Defense in depth: exclude staff-only announcements on public homepage
    if (a.target_audience === 'staff' && !isAuthenticated) return false
    return true
  })?.filter((a) => !dismissedIds.includes(a.id))

  const eventCategories = eventsData?.data
    ? ['all', ...new Set(eventsData.data.map(e => e.category).filter(Boolean))]
    : ['all']

  return (
    <div className="space-y-8 md:space-y-14">
      {/* Hero + Search - Primary entry point */}
      <HeroSection
        onSearch={(query) => {
          navigate(`/catalog?q=${encodeURIComponent(query)}`)
        }}
      />

      {/* Announcements banner - closures, alerts, seasonal programs */}
      {activeAnnouncements && activeAnnouncements.length > 0 && (
        <section aria-label={t('home.announcements.label')}>
          <div className="space-y-2">
            {activeAnnouncements.map((announcement) => (
              <Link
                key={announcement.id}
                to={`/announcements#announcement-${announcement.id}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg motion-safe:transition-colors text-lsc-dark dark:text-lsc-cream no-underline ${
                  announcement.priority === 'urgent' || announcement.priority === 'important'
                    ? 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
                    : 'bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700'
                }`}
              >
                {announcement.priority === 'urgent' || announcement.priority === 'important' ? (
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                ) : (
                  <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    {announcement.title}
                  </span>
                </div>
                <button
                  onClick={(e) => dismissAnnouncement(announcement.id, e)}
                  className="flex-shrink-0 p-1 rounded-full hover:bg-black/10 dark:hover:bg-lsc-white/10 motion-safe:transition-colors"
                  aria-label={`Dismiss ${announcement.title}`}
                >
                  <X className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" aria-hidden="true" />
                </button>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Parent Mentors featured highlight */}
      {isFeatureEnabled('community_features_enabled') && (
        <Link
          to="/parent-mentors"
          className="flex items-center gap-4 p-5 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-orange/30 dark:border-lsc-orange/20 hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-colors group"
        >
          <div className="w-12 h-12 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center flex-shrink-0">
            <Heart className="w-6 h-6 text-lsc-orange" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
              {t('home.parentMentors.headline')}
            </p>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">
              {t('home.parentMentors.subtext')}
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-earth-600 group-hover:text-lsc-orange motion-safe:group-hover:translate-x-0.5 motion-safe:transition-all flex-shrink-0" aria-hidden="true" />
        </Link>
      )}

      {/* Community Heartbeat - slim status line */}
      <CommunityHeartbeat
        openStatus={openStatus ?? null}
        {...(upcomingEvent ? { upcomingEvent: {
          id: upcomingEvent.id,
          title: upcomingEvent.title,
          start_time: upcomingEvent.start_time,
        } } : {})}
      />

      {isFeatureEnabled('front_desk_enabled') && <SectionDivider />}

      {isFeatureEnabled('front_desk_enabled') && (<>
      {/* Visit Us — compact contact card */}
      {branchesLoading && (
        <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
          <Skeleton variant="text" className="w-32 h-5 mb-3" />
          <div className="space-y-2.5">
            <Skeleton variant="text" className="w-48 h-4" />
            <Skeleton variant="text" className="w-40 h-4" />
            <Skeleton variant="text" className="w-36 h-4" />
          </div>
        </section>
      )}
      {mainBranch && (
        <section
          aria-label={t('home.visitUs.title')}
          className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
        >
          <h2 className="font-serif text-base font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            {t('home.visitUs.title')}
          </h2>
          <div className="space-y-2.5">
            {/* Open/Closed status with today's hours */}
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 mt-0.5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <span className="inline-flex items-center gap-1.5">
                  {openStatus?.is_open ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-forest-500 motion-safe:animate-pulse" aria-hidden="true" />
                      <span className="font-medium text-forest-800 dark:text-forest-400">
                        {openStatus.closes_at
                          ? t('home.heartbeat.openUntil', { time: formatTo12Hour(openStatus.closes_at) })
                          : t('home.heartbeat.open')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        {openStatus?.opens_at
                          ? t('home.heartbeat.opensAt', { time: formatTo12Hour(openStatus.opens_at) })
                          : t('home.heartbeat.closed')}
                      </span>
                    </>
                  )}
                </span>
                {todayHoursLabel && (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60 mt-0.5">{todayHoursLabel}</p>
                )}
              </div>
            </div>

            {/* Address */}
            {mainBranch.address_line1 && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatBranchAddress(mainBranch))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors"
                >
                  {formatBranchAddress(mainBranch)}
                </a>
              </div>
            )}

            {/* Phone */}
            {mainBranch.phone && (
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 mt-0.5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${mainBranch.phone.replace(/[^\d+]/g, '')}`}
                  className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors"
                >
                  {mainBranch.phone}
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      </>)}

      {isFeatureEnabled('events_enabled') && <SectionDivider />}

      {isFeatureEnabled('events_enabled') && (<>
      {/* What's Happening This Week — upcoming events grid */}
      {eventsLoading && (
        <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Skeleton variant="avatar" size="sm" className="!w-5 !h-5 !rounded" />
            <Skeleton variant="text" className="w-48 h-6" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} variant="card" className="h-24" />
            ))}
          </div>
        </section>
      )}
      {!eventsLoading && (
        <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              <h2 className="font-serif text-lg md:text-xl text-lsc-dark dark:text-lsc-cream">
                {t('home.whatsHappening.title')}
              </h2>
            </div>
            <Link
              to="/events"
              className="text-sm text-sage-800 dark:text-lsc-orange-light hover:text-lsc-orange/80 inline-flex items-center gap-1 font-medium transition-colors"
            >
              {t('home.whatsHappening.viewAll')} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          {eventCategories.length > 2 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {eventCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEventFilter(cat)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
                    eventFilter === cat
                      ? 'bg-lsc-orange text-white border-lsc-orange'
                      : 'bg-lsc-cream/50 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 border-lsc-border dark:border-earth-600 hover:border-lsc-orange'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          )}
          {eventsData?.data && eventsData.data.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {eventsData.data
              .filter(event => eventFilter === 'all' || event.category === eventFilter)
              .slice(0, 6)
              .map((event) => {
              const eventDate = new Date(event.start_time)
              return (
                <Link
                  key={event.id}
                  to={`/events/detail/${event.id}`}
                  className={`group flex gap-3 p-3 rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-border/50 dark:border-earth-700/50 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors no-underline border-l-4 ${getCategoryBorderColor(event.category)}`}
                >
                  {/* Date badge */}
                  <div className="flex-shrink-0 w-12 h-12 bg-lsc-white dark:bg-earth-700 rounded-lg flex flex-col items-center justify-center">
                    <span className="text-[10px] leading-tight font-medium text-lsc-orange dark:text-lsc-orange-light uppercase">
                      {eventDate.toLocaleDateString(language, { month: 'short' })}
                    </span>
                    <span className="text-base font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
                      {eventDate.getDate()}
                    </span>
                  </div>
                  {/* Event info */}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream line-clamp-2 group-hover:text-lsc-orange transition-colors" title={event.title}>
                      {event.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                      <span className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {eventDate.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' })}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          <span className="truncate max-w-[7.5rem]" title={event.location}>{event.location}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      {event.category && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-earth-300">
                          {event.category}
                        </span>
                      )}
                      {event.registration_required && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium">
                          {event.spots_remaining != null && event.spots_remaining <= 5
                            ? t('home.whatsHappening.spotsLeft', { count: event.spots_remaining })
                            : t('home.whatsHappening.registrationRequired')}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
          ) : (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-center py-6">
              {t('home.featured.noEventsScheduled')}
            </p>
          )}
        </section>
      )}

      </>)}


      {/* What Can You Do Here? — compact action grid */}
      <Suspense fallback={<Skeleton variant="card" className="h-48 w-full" />}>
        <ActionGrid />
      </Suspense>

      <SectionDivider />
      {/* Quick Answers — FAQ quick-access */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          <h2 className="font-serif text-lg md:text-xl text-lsc-dark dark:text-lsc-cream">
            {t('home.quickAnswers.title')}
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          {[
            ...libraryCardsCategory.items.slice(0, 1),
            ...borrowingCategory.items.slice(0, 1),
            ...libraryCardsCategory.items.slice(5, 6),
            ...borrowingCategory.items.slice(1, 2),
          ].filter(Boolean).map((faq, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-border/50 dark:border-earth-700/50"
            >
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {faq!.question}
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                {faq!.quickAnswer}
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              const query = formData.get('faqSearch') as string
              if (query?.trim()) {
                navigate(`/help?q=${encodeURIComponent(query.trim())}`)
              } else {
                navigate('/help')
              }
            }}
            className="flex-1 relative"
          >
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600" aria-hidden="true" />
            <input
              type="search"
              name="faqSearch"
              aria-label={t('home.quickAnswers.searchPlaceholder')}
              placeholder={t('home.quickAnswers.searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </form>
          <Link
            to="/help"
            className="text-sm font-medium text-sage-800 dark:text-lsc-orange-light hover:underline whitespace-nowrap"
          >
            {t('home.quickAnswers.helpCenterLink')} →
          </Link>
        </div>
      </section>

      {isFeatureEnabled('front_desk_enabled') && (<>
      <SectionDivider />
      {/* Quiet lifeline — crisis resources */}
      <section>
        <div className="relative rounded-xl bg-earth-50 dark:bg-earth-800 border border-lsc-border dark:border-earth-700 overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-earth-300 dark:bg-earth-600" aria-hidden="true" />
          <div className="p-5 pl-6">
            <p className="text-sm font-medium text-lsc-dark/90 dark:text-lsc-cream/90 mb-3">
              {t('home.lifeline.text')}
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="tel:211" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-orange hover:text-lsc-orange motion-safe:transition-colors min-h-[44px]">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                211
              </a>
              <a href="tel:988" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-orange hover:text-lsc-orange motion-safe:transition-colors min-h-[44px]">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                988 Crisis Line
              </a>
              <Link to="/community" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-600 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-orange hover:text-lsc-orange motion-safe:transition-colors min-h-[44px]">
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                {t('home.lifeline.moreHelp')}
              </Link>
            </div>
          </div>
        </div>
      </section>
      </>)}

      {isFeatureEnabled('collection_management_enabled') && (recentItemsLoading || (recentItems?.items && recentItems.items.length > 0)) && (<>
      <SectionDivider />
      <section >
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream">
                {t('home.featured.justAdded')}
              </h2>
            </div>
            <Link to="/catalog" className="text-sm text-sage-800 dark:text-lsc-orange-light hover:text-lsc-orange/80 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
              {t('home.featured.browseFullCatalog')} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentItemsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col items-center gap-3">
                  <Skeleton variant="card" className="!w-24 !h-32 !rounded-lg" />
                  <Skeleton variant="text" className="w-3/4 h-4" />
                  <Skeleton variant="text" className="w-1/2 h-3" />
                </div>
              ))}
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recentItems?.items?.slice(0, 3).map((item) => {
              const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0]
              const coverSrc = primaryImage?.image_url || item.cover_url
              return (
              <Link key={item.id} to={`/catalog/${item.id}`} className="group flex flex-col items-center text-center p-3 rounded-lg hover:bg-lsc-cream/40 dark:hover:bg-lsc-brown/30 motion-safe:transition-colors">
                <div className="w-20 h-28 md:w-24 md:h-32 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex-shrink-0 flex items-center justify-center border border-lsc-border dark:border-earth-700 overflow-hidden shadow-sm mb-3">
                  {coverSrc ? (
                    <img
                      src={coverSrc}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover rounded-lg"
                      onError={(e) => {
                        const img = e.currentTarget
                        img.style.display = 'none'
                        const fallback = img.nextElementSibling as HTMLElement | null
                        if (fallback) fallback.style.display = ''
                      }}
                    />
                  ) : null}
                  <BookOpen
                    aria-hidden="true"
                    className="w-6 h-6 text-sage-800 dark:text-lsc-orange-light"
                    style={coverSrc ? { display: 'none' } : undefined}
                  />
                </div>
                <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm line-clamp-2 group-hover:text-lsc-orange motion-safe:transition-colors">{item.title}</p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">{item.author || item.artist || item.director || ''}</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="flex items-center gap-1 text-[11px] text-lsc-dark/60 dark:text-lsc-cream/50">
                    {FORMAT_ICONS[item.item_type] || FORMAT_ICONS.other}
                    {FORMAT_LABELS[item.item_type] || item.item_type}
                  </span>
                  <span className="text-lsc-dark/30 dark:text-lsc-cream/30">{'·'}</span>
                  <span className={`text-[11px] font-medium ${statusColor(item.status) === 'green' ? 'text-green-600 dark:text-green-400' : statusColor(item.status) === 'blue' ? 'text-blue-500 dark:text-blue-400' : 'text-amber-500 dark:text-amber-400'}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
              </Link>)
            })}
            {(!recentItems?.items || recentItems.items.length === 0) && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 col-span-3 text-center py-4">
                {t('home.featured.noRecentItems')}
              </p>
            )}
          </div>
          )}
        </div>
      </section>
      </>)}

      {isFeatureEnabled('community_features_enabled') && (<>
      <SectionDivider />
      <section>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream">
                {t('home.blog.title')}
              </h2>
            </div>
            <Link to="/blog" className="text-sm text-sage-800 dark:text-lsc-orange-light hover:text-lsc-orange/80 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
              {t('home.blog.viewAll')} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          {blogLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-lsc-cream dark:bg-earth-700 rounded-2xl h-48 motion-safe:animate-pulse" />
              ))}
            </div>
          ) : blogPostsData && blogPostsData.items?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blogPostsData.items.slice(0, 3).map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 text-center py-6">
              {t('home.blog.noPosts')}
            </p>
          )}
        </div>
      </section>
      </>)}


      {/* Bottom — the feeling you leave with */}
      <section >
        <div className="relative rounded-xl bg-gradient-to-b from-lsc-cream/40 via-transparent to-transparent dark:from-lsc-brown/30 dark:via-transparent dark:to-transparent py-10 px-6">
          <div className="text-center max-w-2xl mx-auto">
            <blockquote>
              <p className="font-serif text-lg sm:text-xl md:text-2xl font-bold text-gradient-warm leading-snug whitespace-pre-line">
                "{LIBRARY_QUOTES[quoteIndex]?.text}"
              </p>
              <footer className="mt-2">
                <cite className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 not-italic">
                  {LIBRARY_QUOTES[quoteIndex]?.author}
                </cite>
              </footer>
            </blockquote>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-6 max-w-lg mx-auto">
              {t('home.closing.subtext')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-14">
            <Link
              to="/about"
              className="text-sm text-sage-800 dark:text-lsc-orange-light font-medium hover:underline"
            >
              {t('home.about.learnMore')} →
            </Link>
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lsc-orange text-white text-sm font-semibold hover:bg-lsc-dark motion-safe:transition-colors"
            >
              <Heart className="w-4 h-4" aria-hidden="true" />
              {t('home.support.donateButton')}
            </Link>
            {isFeatureEnabled('board_features_enabled') && (
              <Link
                to="/board/meetings"
                className="text-sm text-lsc-dark/70 dark:text-lsc-cream/50 font-medium hover:text-lsc-orange motion-safe:transition-colors"
              >
                {t('home.about.boardMeetings')} →
              </Link>
            )}
          </div>
        </div>
      </section>

    </div>
  )
}
