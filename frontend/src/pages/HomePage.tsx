import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { searchCatalog } from '@/api/catalog-api'
import { getAnnouncements } from '@/api/announcements-api'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types';
import {
  BookOpen, Calendar, Monitor,
  CreditCard, Heart, Baby, BookMarked,
  Cpu, Building2, MessageCircle, Bookmark, Globe, Package, PenTool,
  ClipboardList, RefreshCw, AlertCircle, Info, X,
  ArrowRight, GraduationCap, Gavel, Phone,
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { useEssentialsMode } from '@/contexts/EssentialsModeContext'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { usePageTitle } from '@/hooks/usePageTitle'

// Lazy load below-fold components to reduce initial bundle size
const InfoCard = lazy(() => import('../components/InfoCard'))
const CommunityPulse = lazy(() => import('@/components/CommunityPulse'))
const EssentialsHomePage = lazy(() => import('@/components/EssentialsHomePage'))

// Genre labels for personalization display
const GENRE_LABELS: Record<string, string> = {
  fiction: 'Fiction',
  mystery: 'Mystery & Thriller',
  'sci-fi': 'Sci-Fi & Fantasy',
  romance: 'Romance',
  biography: 'Biography & Memoir',
  history: 'History',
  children: "Children's",
  art: 'Art & Design',
  travel: 'Travel & Culture',
  science: 'Science & Nature',
  adventure: 'Action & Adventure',
  music: 'Music & Film',
}

// Check if library is currently open based on hours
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

interface OnboardingStatus {
  preferred_genres?: string[]
  reading_goal?: string
  home_branch_name?: string
}

export default function HomePage(): React.ReactElement {
  usePageTitle('')
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const { shouldShowPatronOnboarding } = useOnboarding()
  const { isEssentialsMode } = useEssentialsMode()

  // Redirect to onboarding if first login / never completed
  useEffect(() => {
    if (!isEssentialsMode && shouldShowPatronOnboarding) {
      navigate('/onboarding/welcome', { replace: true })
    }
  }, [isEssentialsMode, shouldShowPatronOnboarding, navigate])

  // Fetch personalized onboarding status for authenticated patrons
  const { data: onboardingStatus } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get(`${API_BASE}/patrons/me/onboarding-status`),
    enabled: !isEssentialsMode && isAuthenticated && !!user?.onboarding_completed_at,
  })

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

  // Fetch active announcements for banner
  const { data: announcementsData } = useQuery({
    queryKey: ['announcements', { status: 'published', per_page: 3 }],
    queryFn: () => getAnnouncements({ status: 'published', per_page: 3 }),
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
  const intentsRef = useScrollReveal<HTMLDivElement>()
  const thingsRef = useScrollReveal<HTMLDivElement>()
  const lifelineRef = useScrollReveal<HTMLElement>()
  const discoveryRef = useScrollReveal<HTMLElement>()
  const closingRef = useScrollReveal<HTMLElement>()

  // Return essentials mode homepage if enabled
  if (isEssentialsMode) {
    return <Suspense fallback={null}><EssentialsHomePage /></Suspense>
  }

  // Intent-based service groups — organized by what people are trying to do
  const intentGroups = [
    {
      key: 'readDiscover',
      titleKey: 'home.intents.readDiscover.title',
      items: [
        { icon: BookOpen, titleKey: 'home.quickLinks.browseCatalog.title', descKey: 'home.quickLinks.browseCatalog.description', link: '/catalog' },
        { icon: Monitor, titleKey: 'home.quickLinks.digitalResources.title', descKey: 'home.quickLinks.digitalResources.description', link: '/digital' },
        { icon: Bookmark, titleKey: 'home.quickLinks.readingPrograms.title', descKey: 'home.quickLinks.readingPrograms.description', link: '/programs' },
        { icon: BookMarked, titleKey: 'home.quickLinks.bookClubs.title', descKey: 'home.quickLinks.bookClubs.description', link: '/book-clubs' },
        { icon: PenTool, titleKey: 'home.quickLinks.indieAuthors.title', descKey: 'home.quickLinks.indieAuthors.description', link: '/indie' },
      ],
    },
    {
      key: 'learnCreate',
      titleKey: 'home.intents.learnCreate.title',
      items: [
        { icon: Calendar, titleKey: 'home.quickLinks.eventsPrograms.title', descKey: 'home.quickLinks.eventsPrograms.description', link: '/events' },
        { icon: Cpu, titleKey: 'home.quickLinks.makerspace.title', descKey: 'home.quickLinks.makerspace.description', link: '/makerspace' },
        { icon: Baby, titleKey: 'home.quickLinks.kidsAndTeens.title', descKey: 'home.quickLinks.kidsAndTeens.description', link: '/youth' },
        { icon: GraduationCap, titleKey: 'home.intents.learnCreate.techHelp.title', descKey: 'home.intents.learnCreate.techHelp.description', link: '/tech' },
      ],
    },
    {
      key: 'getHelp',
      titleKey: 'home.intents.getHelp.title',
      items: [
        { icon: Gavel, titleKey: 'home.resourceCenters.legal.title', descKey: 'home.resourceCenters.legal.description', link: '/legal' },
        { icon: Building2, titleKey: 'home.resourceCenters.business.title', descKey: 'home.resourceCenters.business.description', link: '/business' },
        { icon: Globe, titleKey: 'home.resourceCenters.community.title', descKey: 'home.resourceCenters.community.description', link: '/community' },
        { icon: MessageCircle, titleKey: 'home.quickLinks.askLibrarian.title', descKey: 'home.quickLinks.askLibrarian.description', link: '/ask-librarian' },
      ],
    },
  ]

  const upcomingEvent = eventsData?.data?.[0]

  const dismissAnnouncement = (id: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const updated = [...dismissedIds, id]
    setDismissedIds(updated)
    localStorage.setItem('dismissed-announcements', JSON.stringify(updated))
  }

  const activeAnnouncements = announcementsData?.items?.filter(
    (a) => !a.expires_at || new Date(a.expires_at) > new Date()
  )?.filter((a) => !dismissedIds.includes(a.id))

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
                  announcement.priority === 'urgent' || announcement.priority === 'high'
                    ? 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
                    : announcement.category === 'closure'
                      ? 'bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800'
                      : 'bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700'
                }`}
              >
                {announcement.priority === 'urgent' || announcement.priority === 'high' ? (
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                ) : (
                  <Info className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-semibold text-earth-900 dark:text-earth-50">
                    {announcement.title}
                  </span>
                  {announcement.summary && (
                    <span className="text-sm text-earth-600 dark:text-earth-300 ml-2">
                      — {announcement.summary}
                    </span>
                  )}
                </div>
                <button
                  onClick={(e) => dismissAnnouncement(announcement.id, e)}
                  className="flex-shrink-0 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 motion-safe:transition-colors"
                  aria-label={`Dismiss ${announcement.title}`}
                >
                  <X className="w-4 h-4 text-brand-dark/60 dark:text-brand-cream/60" aria-hidden="true" />
                </button>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Personalized welcome + account quick actions for logged-in patrons */}
      {isAuthenticated && user?.onboarding_completed_at && (
        <section className="bg-brand-cream/50 dark:bg-brand-surface/20 rounded-xl p-4 md:p-6 border border-brand-accent/20 dark:border-brand-accent/10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-serif font-bold text-base md:text-lg text-brand-dark dark:text-brand-cream">
              {t('home.welcome.greeting', { name: user.first_name })}
            </h2>
            <Link
              to="/account/preferences"
              className="text-xs text-sage-800 dark:text-brand-accent-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded px-2 py-1"
            >
              {t('home.welcome.customize')} →
            </Link>
          </div>

          {/* Account quick actions + personalization grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* My Holds */}
            <Link
              to="/account?tab=holds"
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-brand-accent dark:hover:border-brand-accent motion-safe:transition-all"
            >
              <ClipboardList className="w-4 h-4 text-sage-700 dark:text-brand-accent flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                {t('home.welcome.myHolds')}
              </span>
            </Link>

            {/* Renew Items */}
            <Link
              to="/account?tab=checkouts"
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-brand-accent dark:hover:border-brand-accent motion-safe:transition-all"
            >
              <RefreshCw className="w-4 h-4 text-sage-700 dark:text-brand-accent flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                {t('home.welcome.renewItems')}
              </span>
            </Link>

            {/* Genre shortcuts */}
            {onboardingStatus?.preferred_genres?.slice(0, 2).map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${encodeURIComponent(genre)}`}
                className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-brand-accent dark:hover:border-brand-accent motion-safe:transition-all"
              >
                <BookOpen className="w-4 h-4 text-sage-700 dark:text-brand-accent flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate">
                  {GENRE_LABELS[genre] || genre}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Community Pulse - Live activity mosaic */}
      <Suspense fallback={null}>
        <CommunityPulse {...(upcomingEvent ? { upcomingEvent: { id: upcomingEvent.id, title: upcomingEvent.title, start_time: upcomingEvent.start_time, ...(upcomingEvent.location != null ? { location: upcomingEvent.location } : {}) } } : {})} />
      </Suspense>

      {/* Hours & Location - Modern Heritage Cards */}
      <Suspense fallback={null}>
        <section className="grid md:grid-cols-2 gap-6">
          <InfoCard type="hours" isOpen={isLibraryOpen()} />
          <InfoCard type="location" />
        </section>
      </Suspense>

      {/* Section break — editorial divider */}
      <div className="l30-separator" aria-hidden="true" />

      {/* Intent-based service discovery */}
      <section>
        <div className="mb-6 md:mb-10">
          <h2 className="font-serif text-2xl md:text-3xl text-brand-dark dark:text-brand-cream">
            {t('home.quickLinks.title')}
          </h2>
          <p className="text-sm md:text-base text-earth-600 dark:text-earth-400 mt-2">
            {t('home.quickLinks.subtitle')}
          </p>
        </div>

        {/* Get Your Card — standalone CTA */}
        <Link
          to="/card-application"
          className="flex items-center justify-between gap-4 p-4 md:p-6 mb-8 rounded-2xl bg-brand-accent/90 hover:bg-brand-accent text-brand-dark dark:text-brand-cream transition-all duration-300 shadow-glow-rose group"
        >
          <div className="flex items-center gap-4">
            <CreditCard className="w-6 h-6 flex-shrink-0" aria-hidden="true" />
            <div>
              <span className="font-serif text-lg md:text-xl">{t('home.quickLinks.libraryCard.title')}</span>
              <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm mt-0.5">{t('home.quickLinks.libraryCard.description')}</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 flex-shrink-0 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
        </Link>

        {/* Grouped intent sections — scroll-reveal with staggered cards */}
        <div ref={intentsRef} className="space-y-8 md:space-y-12">
          {intentGroups.map((group) => (
            <div key={group.key}>
              <h3 className="font-mono text-xs tracking-[0.15em] uppercase text-earth-500 dark:text-earth-500 mb-4">
                {t(group.titleKey)}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {group.items.map((item) => (
                  <Link
                    key={item.titleKey}
                    to={item.link}
                    className="card-lift group flex flex-col p-5 rounded-xl bg-white dark:bg-earth-800/40 border border-earth-200 dark:border-earth-700/30 hover:border-sage-400 dark:hover:border-brand-accent/40 hover:bg-earth-50 dark:hover:bg-earth-800/70 transition-all duration-300"
                  >
                    <item.icon className="w-5 h-5 text-sage-700 dark:text-brand-accent mb-3" aria-hidden="true" />
                    <span className="font-serif text-sm md:text-base text-brand-dark dark:text-brand-cream group-hover:text-sage-600 dark:group-hover:text-brand-accent transition-colors duration-300">
                      {t(item.titleKey)}
                    </span>
                    <span className="text-sm text-earth-600 dark:text-earth-400 mt-1.5 line-clamp-2">
                      {t(item.descKey)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Not sure where to start + quiet lifeline */}
      <section ref={lifelineRef} className="grid md:grid-cols-2 gap-4 scroll-reveal">
        {/* Not sure where to start */}
        <Link
          to="/ask-librarian"
          className="flex items-center gap-4 p-5 rounded-xl bg-brand-cream/50 dark:bg-brand-surface/20 border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent motion-safe:transition-all group"
        >
          <MessageCircle className="w-6 h-6 text-sage-800 dark:text-brand-accent-light flex-shrink-0" aria-hidden="true" />
          <div>
            <span className="font-serif font-semibold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent motion-safe:transition-colors">
              {t('home.notSure.title')}
            </span>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-0.5">
              {t('home.notSure.description')}
            </p>
          </div>
        </Link>

        {/* Quiet lifeline */}
        <div className="flex items-center gap-4 p-5 rounded-xl bg-earth-50 dark:bg-earth-800 border border-earth-200 dark:border-earth-700">
          <Phone className="w-5 h-5 text-earth-500 dark:text-earth-400 flex-shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <p className="text-brand-dark/80 dark:text-brand-cream/80">
              {t('home.lifeline.text')}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
              <a href="tel:211" className="text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent motion-safe:transition-colors font-medium">
                211
              </a>
              <a href="tel:988" className="text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent motion-safe:transition-colors font-medium">
                988 Crisis Line
              </a>
              <Link to="/community" className="text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent motion-safe:transition-colors font-medium">
                {t('home.lifeline.moreHelp')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Library of Things - Compact summary card */}
      <section ref={thingsRef} className="card-lift bg-brand-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-brand-accent/30 dark:border-brand-accent/20 shadow-sm scroll-reveal">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-brand-accent/10 dark:bg-brand-accent/10 flex items-center justify-center flex-shrink-0">
              <Package className="h-6 w-6 text-sage-800 dark:text-brand-accent-light" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg md:text-xl text-brand-dark dark:text-brand-cream">
                {t('home.nonBookLending.title')}
              </h2>
              <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 mt-1 max-w-2xl">
                {t('home.nonBookLending.description')}
              </p>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-2">
                {t('home.nonBookLending.categories.cakePans')} · {t('home.nonBookLending.categories.tools')} · {t('home.nonBookLending.categories.games')} · {t('home.nonBookLending.categories.instruments')}
              </p>
            </div>
          </div>
          <Link
            to="/catalog?type=non-book"
            className="inline-flex items-center gap-2 text-sm font-semibold text-sage-800 dark:text-brand-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded whitespace-nowrap"
          >
            {t('home.nonBookLending.browseAction')} →
          </Link>
        </div>
      </section>

      {/* Discovery Section - What's happening now */}
      <section ref={discoveryRef} className={`grid ${upcomingEvent ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-6 scroll-reveal`}>
        {/* Upcoming Event - Hero card styling (hidden when no events) */}
        {upcomingEvent && (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border-2 border-brand-accent dark:border-brand-accent shadow-md hover:shadow-lg motion-safe:transition-all">
            <h2 className="font-serif font-bold text-base md:text-lg text-brand-dark dark:text-brand-cream mb-4">
              {t('home.featured.comingUp')}
            </h2>
            <div className="flex gap-4">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 bg-brand-accent/10 dark:bg-brand-accent/10 rounded-xl flex flex-col items-center justify-center border border-brand-accent/30">
                  <span className="text-xs text-sage-800 dark:text-brand-accent-light font-medium">
                    {new Date(upcomingEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-bold text-sage-800 dark:text-brand-accent-light">
                    {new Date(upcomingEvent.start_time).getDate()}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent">
                  {upcomingEvent.title}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                  {new Date(upcomingEvent.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  {upcomingEvent.location && ` · ${upcomingEvent.location}`}
                </p>
                <Link to="/events" className="text-sm text-sage-800 dark:text-brand-accent-light hover:text-brand-accent/80 mt-2 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
                  {t('home.featured.seeAllEvents')} →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* New in Catalog */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 md:p-6 border border-brand-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-base md:text-lg text-brand-dark dark:text-brand-cream mb-4">
            {t('home.featured.justAdded')}
          </h2>
          <div className="space-y-3">
            {recentItems?.items?.slice(0, 3).map((item) => (
              <Link key={item.id} to={`/catalog/${item.id}`} className="flex items-center gap-3 group">
                <div className="w-8 h-10 bg-brand-cream dark:bg-brand-surface rounded flex items-center justify-center border border-brand-border dark:border-earth-700">
                  <BookOpen aria-hidden="true" className="w-4 h-4 text-sage-800 dark:text-brand-accent-light" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-brand-dark dark:text-brand-cream text-sm truncate group-hover:text-brand-accent motion-safe:transition-colors">{item.title}</p>
                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80">{item.author || item.artist || item.director || ''}</p>
                </div>
              </Link>
            ))}
            {(!recentItems?.items || recentItems.items.length === 0) && (
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                {t('home.featured.browseFullCatalog')}
              </p>
            )}
          </div>
          <Link to="/catalog?is_new=true" className="text-sm text-sage-800 dark:text-brand-accent-light hover:text-brand-accent/80 mt-4 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
            {t('home.featured.browseFullCatalog')} →
          </Link>
        </div>
      </section>

      {/* Bottom — the feeling you leave with */}
      <section ref={closingRef} className="text-center py-4 scroll-reveal">
        <p className="font-serif text-xl md:text-2xl font-bold text-gradient-warm max-w-2xl mx-auto leading-snug">
          {t('home.closing.statement')}
        </p>
        <p className="text-xs text-brand-dark/40 dark:text-brand-cream/40 mt-1 italic">
          — John Ciardi
        </p>
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-3 max-w-lg mx-auto">
          {t('home.closing.subtext')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
          <Link
            to="/about"
            className="text-sm text-sage-800 dark:text-brand-accent-light font-medium hover:underline"
          >
            {t('home.about.learnMore')} →
          </Link>
          <Link
            to="/donate"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-accent text-white text-sm font-semibold hover:bg-brand-dark motion-safe:transition-colors"
          >
            <Heart className="w-4 h-4" aria-hidden="true" />
            {t('home.support.donateButton')}
          </Link>
          <Link
            to="/board/meetings"
            className="text-sm text-brand-dark/50 dark:text-brand-cream/50 font-medium hover:text-brand-accent motion-safe:transition-colors"
          >
            {t('home.about.boardMeetings')} →
          </Link>
        </div>
      </section>

    </div>
  )
}