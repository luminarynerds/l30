import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { searchCatalog } from '@/api/catalog-api'
import { getAnnouncements } from '@/api/announcements-api'
import { getIsOpen } from '@/api/domains/content/homepage-content-api'
import {
  BookOpen, Heart, Search as SearchIcon, HelpCircle,
  Package, AlertCircle, Info, X,
  ArrowRight, Phone,
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { useEssentialsMode } from '@/contexts/EssentialsModeContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { usePageTitle } from '@/hooks/usePageTitle'
import { libraryCardsCategory, borrowingCategory } from '@/data/faq'

// Lazy load below-fold components to reduce initial bundle size
const InfoCard = lazy(() => import('../components/InfoCard'))
const CommunityPulse = lazy(() => import('@/components/CommunityPulse'))
const EssentialsHomePage = lazy(() => import('@/components/EssentialsHomePage'))
const ActionGrid = lazy(() => import('@/components/ActionGrid'))


// Check if library is currently open based on hours (fallback when API unavailable)
function isLibraryOpen(): boolean {
  const now = new Date()
  const day = now.getDay() // 0 = Sunday, 1 = Monday, etc.
  const hour = now.getHours()

  // Sunday: 9 AM - 8 PM (updated March 2026)
  if (day === 0) {
    return hour >= 9 && hour < 20
  }
  // Friday-Saturday: 10 AM - 6 PM
  if (day === 5 || day === 6) {
    return hour >= 10 && hour < 18
  }
  // Monday-Thursday: 9 AM - 8 PM
  return hour >= 9 && hour < 20
}


export default function HomePage(): React.ReactElement {
  usePageTitle('')
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { shouldShowPatronOnboarding } = useOnboarding()
  const { isEssentialsMode } = useEssentialsMode()
  const { isFeatureEnabled } = useOrganizationFeatures()

  // Redirect to onboarding if first login / never completed
  useEffect(() => {
    if (!isEssentialsMode && shouldShowPatronOnboarding) {
      navigate('/onboarding/welcome', { replace: true })
    }
  }, [isEssentialsMode, shouldShowPatronOnboarding, navigate])

  // Fetch upcoming events for homepage
  const { data: eventsData } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 1 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 1 }),
    enabled: !isEssentialsMode,
  })

  // Fetch recently added catalog items
  const { data: recentItems } = useQuery({
    queryKey: ['catalog', { is_new: true, per_page: 3 }],
    queryFn: () => searchCatalog({ is_new: true, per_page: 3 }),
    enabled: !isEssentialsMode,
  })

  // Fetch real-time library open status (replaces hardcoded isLibraryOpen)
  const { data: openStatus } = useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    staleTime: 60_000,
    refetchInterval: 60_000,
    enabled: !isEssentialsMode,
  })

  // Fetch published announcements for banner
  const { data: announcementsData } = useQuery({
    queryKey: ['announcements-homepage'],
    queryFn: () => getAnnouncements({ active_only: true, homepage_only: true, per_page: 5 }),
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
  const thingsRef = useScrollReveal<HTMLDivElement>()
  const lifelineRef = useScrollReveal<HTMLElement>()
  const discoveryRef = useScrollReveal<HTMLElement>()
  const closingRef = useScrollReveal<HTMLElement>()

  // Return essentials mode homepage if enabled
  if (isEssentialsMode) {
    return <Suspense fallback={null}><EssentialsHomePage /></Suspense>
  }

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

  return (
    <div className="space-y-12 md:space-y-20">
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
                to="/announcements"
                className={`flex items-center gap-3 px-4 py-3 rounded-lg motion-safe:transition-colors text-earth-900 dark:text-earth-50 no-underline ${
                  announcement.priority === 'urgent' || announcement.priority === 'important'
                    ? 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
                    : 'bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700'
                }`}
              >
                {announcement.priority === 'urgent' || announcement.priority === 'important' ? (
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                ) : (
                  <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-semibold text-earth-900 dark:text-earth-50">
                    {announcement.title}
                  </span>
                </div>
                <button
                  onClick={(e) => dismissAnnouncement(announcement.id, e)}
                  className="flex-shrink-0 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 motion-safe:transition-colors"
                  aria-label={`Dismiss ${announcement.title}`}
                >
                  <X className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60" aria-hidden="true" />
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
          className="flex items-center gap-4 p-5 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-orange/30 dark:border-lsc-orange/20 hover:border-lsc-orange dark:hover:border-lsc-orange transition-all group"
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
          <ArrowRight className="w-5 h-5 text-earth-400 group-hover:text-lsc-orange group-hover:translate-x-0.5 transition-all flex-shrink-0" aria-hidden="true" />
        </Link>
      )}


      {/* Community Pulse - Live activity mosaic */}
      <Suspense fallback={null}>
        <CommunityPulse {...(upcomingEvent ? { upcomingEvent: { id: upcomingEvent.id, title: upcomingEvent.title, start_time: upcomingEvent.start_time, ...(upcomingEvent.location != null ? { location: upcomingEvent.location } : {}) } } : {})} openStatus={openStatus ?? null} />
      </Suspense>

      {/* Hours & Location - Modern Heritage Cards */}
      <Suspense fallback={null}>
        <section className="grid md:grid-cols-2 gap-6">
          <InfoCard type="hours" isOpen={openStatus?.is_open ?? isLibraryOpen()} opensAt={openStatus?.opens_at} closesAt={openStatus?.closes_at} />
          <InfoCard type="location" />
        </section>
      </Suspense>

      {/* Library of Things - Compact summary card (elevated for visibility) */}
      <section ref={thingsRef} className="card-lift bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-orange/30 dark:border-lsc-orange/20 shadow-sm scroll-reveal">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/10 flex items-center justify-center flex-shrink-0">
              <Package className="h-6 w-6 text-sage-800 dark:text-lsc-orange-light" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg md:text-xl text-lsc-dark dark:text-lsc-cream">
                {t('home.nonBookLending.title')}
              </h2>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mt-1 max-w-2xl">
                {t('home.nonBookLending.description')}
              </p>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-2">
                {t('home.nonBookLending.categories.cakePans')} · {t('home.nonBookLending.categories.tools')} · {t('home.nonBookLending.categories.games')} · {t('home.nonBookLending.categories.instruments')}
              </p>
            </div>
          </div>
          <Link
            to="/catalog?type=non-book"
            className="inline-flex items-center gap-2 text-sm font-semibold text-sage-800 dark:text-lsc-orange hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded whitespace-nowrap"
          >
            {t('home.nonBookLending.browseAction')} →
          </Link>
        </div>
      </section>

      {/* What Can You Do Here? — compact action grid */}
      <Suspense fallback={null}>
        <ActionGrid />
      </Suspense>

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
            libraryCardsCategory.items[0],
            borrowingCategory.items[0],
            libraryCardsCategory.items[5],
            borrowingCategory.items[1],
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
                navigate(`/faq?q=${encodeURIComponent(query.trim())}`)
              } else {
                navigate('/faq')
              }
            }}
            className="flex-1 relative"
          >
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-400" aria-hidden="true" />
            <input
              type="search"
              name="faqSearch"
              placeholder={t('home.quickAnswers.searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </form>
          <Link
            to="/faq"
            className="text-sm font-medium text-sage-800 dark:text-lsc-orange-light hover:underline whitespace-nowrap"
          >
            {t('home.quickAnswers.seeAll')} →
          </Link>
        </div>
      </section>

      {/* Quiet lifeline — crisis resources (visually distinct from general help) */}
      <section ref={lifelineRef} className="scroll-reveal">
        <div className="flex items-center gap-4 p-5 rounded-xl bg-earth-50 dark:bg-earth-800 border border-earth-200 dark:border-earth-700">
          <Phone className="w-5 h-5 text-earth-500 dark:text-earth-400 flex-shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <p className="text-lsc-dark/80 dark:text-lsc-cream/80">
              {t('home.lifeline.text')}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
              <a href="tel:211" className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange motion-safe:transition-colors font-medium">
                211
              </a>
              <a href="tel:988" className="inline-flex items-center justify-center min-h-[44px] text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange motion-safe:transition-colors font-medium">
                988 Crisis Line
              </a>
              <Link to="/community" className="text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange motion-safe:transition-colors font-medium">
                {t('home.lifeline.moreHelp')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery Section - What's happening now */}
      <section ref={discoveryRef} className={`grid ${upcomingEvent ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-6 scroll-reveal`}>
        {/* Upcoming Event - Hero card styling (hidden when no events) */}
        {upcomingEvent && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border-2 border-lsc-orange dark:border-lsc-orange shadow-md hover:shadow-lg motion-safe:transition-all">
            <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream mb-4">
              {t('home.featured.comingUp')}
            </h2>
            <div className="flex gap-4">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 bg-lsc-orange/10 dark:bg-lsc-orange/10 rounded-xl flex flex-col items-center justify-center border border-lsc-orange/30">
                  <span className="text-xs text-sage-800 dark:text-lsc-orange-light font-medium">
                    {new Date(upcomingEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-bold text-sage-800 dark:text-lsc-orange-light">
                    {new Date(upcomingEvent.start_time).getDate()}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange">
                  {upcomingEvent.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  {new Date(upcomingEvent.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  {upcomingEvent.location && ` · ${upcomingEvent.location}`}
                </p>
                <Link to="/events" className="text-sm text-sage-800 dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-2 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
                  {t('home.featured.seeAllEvents')} →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* New in Catalog */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            {t('home.featured.justAdded')}
          </h2>
          <div className="space-y-3">
            {recentItems?.items?.slice(0, 3).map((item) => (
              <Link key={item.id} to={`/catalog/${item.id}`} className="flex items-center gap-3 group">
                <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                  <BookOpen aria-hidden="true" className="w-4 h-4 text-sage-800 dark:text-lsc-orange-light" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm truncate group-hover:text-lsc-orange motion-safe:transition-colors">{item.title}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">{item.author || item.artist || item.director || ''}</p>
                </div>
              </Link>
            ))}
            {(!recentItems?.items || recentItems.items.length === 0) && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('home.featured.browseFullCatalog')}
              </p>
            )}
          </div>
          <Link to="/catalog?is_new=true" className="text-sm text-sage-800 dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-4 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
            {t('home.featured.browseFullCatalog')} →
          </Link>
        </div>
      </section>

      {/* Bottom — the feeling you leave with */}
      <section ref={closingRef} className="text-center py-4 scroll-reveal">
        <p className="font-serif text-xl md:text-2xl font-bold text-gradient-warm max-w-2xl mx-auto leading-snug">
          {t('home.closing.statement')}
        </p>
        <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40 mt-1 italic">
          — John Ciardi
        </p>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-3 max-w-lg mx-auto">
          {t('home.closing.subtext')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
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
              className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 font-medium hover:text-lsc-orange motion-safe:transition-colors"
            >
              {t('home.about.boardMeetings')} →
            </Link>
          )}
        </div>
      </section>

    </div>
  )
}