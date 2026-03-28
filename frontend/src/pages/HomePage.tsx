import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { searchCatalog } from '@/api/catalog-api'
import { getAnnouncements } from '@/api/announcements-api'
import { getActiveQuickLinks, getIsOpen } from '@/api/domains/content/homepage-content-api'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types';
import {
  BookOpen, Calendar, Monitor,
  CreditCard, Heart, Baby, BookMarked, Search as SearchIcon, HelpCircle,
  Cpu, Building2, MessageCircle, Bookmark, Globe, Package, PenTool,
  ClipboardList, RefreshCw, AlertCircle, Info, X,
  ArrowRight, GraduationCap, Gavel, Phone, Users, Printer, Wifi, Compass,
  MapPin, Clock, Coffee, Music, Palette, Shield, Truck, Utensils, Link as LinkIcon,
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

// Lucide icon name → component map for API-driven quick links
const ICON_MAP: Record<string, React.ComponentType<any>> = {
  'printer': Printer, 'compass': Compass, 'credit-card': CreditCard, 'wifi': Wifi,
  'calendar': Calendar, 'heart': Heart, 'message-circle': MessageCircle,
  'help-circle': HelpCircle, 'book-open': BookOpen, 'search': SearchIcon,
  'phone': Phone, 'users': Users, 'baby': Baby, 'building-2': Building2,
  'gavel': Gavel, 'graduation-cap': GraduationCap, 'globe': Globe,
  'package': Package, 'pen-tool': PenTool, 'monitor': Monitor, 'cpu': Cpu,
  'map-pin': MapPin, 'clock': Clock, 'coffee': Coffee, 'music': Music,
  'palette': Palette, 'bookmark': Bookmark, 'shield': Shield, 'truck': Truck,
  'utensils': Utensils, 'link': LinkIcon, 'book-marked': BookMarked,
  'clipboard-list': ClipboardList, 'arrow-right': ArrowRight,
}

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
  const { isFeatureEnabled } = useOrganizationFeatures()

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

  // Fetch staff-managed quick links for "I Need Help With..." section
  const { data: quickLinks } = useQuery({
    queryKey: ['homepage-quick-links'],
    queryFn: getActiveQuickLinks,
    staleTime: 5 * 60_000,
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
        ...(isFeatureEnabled('reading_programs_enabled') ? [{ icon: Bookmark, titleKey: 'home.quickLinks.readingPrograms.title', descKey: 'home.quickLinks.readingPrograms.description', link: '/programs' }] : []),
        ...(isFeatureEnabled('community_features_enabled') ? [{ icon: BookMarked, titleKey: 'home.quickLinks.bookClubs.title', descKey: 'home.quickLinks.bookClubs.description', link: '/book-clubs' }] : []),
        ...(isFeatureEnabled('indie_platform_enabled') ? [{ icon: PenTool, titleKey: 'home.quickLinks.indieAuthors.title', descKey: 'home.quickLinks.indieAuthors.description', link: '/indie' }] : []),
      ],
    },
    {
      key: 'learnCreate',
      titleKey: 'home.intents.learnCreate.title',
      items: [
        ...(isFeatureEnabled('events_enabled') ? [{ icon: Calendar, titleKey: 'home.quickLinks.eventsPrograms.title', descKey: 'home.quickLinks.eventsPrograms.description', link: '/events' }] : []),
        ...(isFeatureEnabled('makerspace_enabled') ? [{ icon: Cpu, titleKey: 'home.quickLinks.makerspace.title', descKey: 'home.quickLinks.makerspace.description', link: '/makerspace' }] : []),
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
        ...(isFeatureEnabled('community_features_enabled') ? [{ icon: Users, titleKey: 'home.quickLinks.parentMentors.title', descKey: 'home.quickLinks.parentMentors.description', link: '/parent-mentors' }] : []),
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

      {/* Personalized welcome + account quick actions for logged-in patrons */}
      {isAuthenticated && user?.onboarding_completed_at && (
        <section className="bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl p-4 md:p-6 border border-lsc-orange/20 dark:border-lsc-orange/10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream">
              {t('home.welcome.greeting', { name: user.first_name })}
            </h2>
            <Link
              to="/account/preferences"
              className="text-xs text-sage-800 dark:text-lsc-orange-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded px-2 py-1"
            >
              {t('home.welcome.customize')} →
            </Link>
          </div>

          {/* Account quick actions + personalization grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* My Holds */}
            <Link
              to="/account?tab=holds"
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
            >
              <ClipboardList className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {t('home.welcome.myHolds')}
              </span>
            </Link>

            {/* Renew Items */}
            <Link
              to="/account?tab=checkouts"
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
            >
              <RefreshCw className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {t('home.welcome.renewItems')}
              </span>
            </Link>

            {/* Genre shortcuts */}
            {onboardingStatus?.preferred_genres?.slice(0, 2).map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${encodeURIComponent(genre)}`}
                className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
              >
                <BookOpen className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                  {GENRE_LABELS[genre] || genre}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* I Need Help With... Quick Links (staff-managed via API) */}
      {quickLinks && quickLinks.length > 0 && (
        <section className="scroll-reveal">
          <h2 className="font-serif text-xl md:text-2xl text-lsc-dark dark:text-lsc-cream mb-4">
            I Need Help With...
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {quickLinks.map((link) => {
              const Icon = ICON_MAP[link.icon] || LinkIcon
              return (
                <Link
                  key={link.id}
                  to={link.url}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-white dark:bg-earth-800/40 border border-earth-200 dark:border-earth-700/30 hover:border-lsc-orange dark:hover:border-lsc-orange/40 hover:bg-lsc-orange/5 dark:hover:bg-earth-800/70 transition-all text-sm font-medium text-lsc-dark dark:text-lsc-cream group"
                >
                  <Icon className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
                  <span className="group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">{link.label}</span>
                </Link>
              )
            })}
          </div>
        </section>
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

      {/* Section break — editorial divider */}
      <div className="l30-separator" aria-hidden="true" />

      {/* Intent-based service discovery */}
      <section>
        <div className="mb-6 md:mb-10">
          <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
            {t('home.quickLinks.title')}
          </h2>
          <p className="text-sm md:text-base text-earth-600 dark:text-earth-400 mt-2">
            {t('home.quickLinks.subtitle')}
          </p>
        </div>

        {/* Get Started + Place a Hold — dual CTA */}
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {/* Get Started as a New Patron */}
          <Link
            to="/get-started"
            className="flex items-center justify-between gap-4 p-4 md:p-6 rounded-2xl bg-lsc-orange/90 hover:bg-lsc-orange text-white transition-all duration-300 shadow-glow-rose group"
          >
            <div className="flex items-center gap-4">
              <CreditCard className="w-6 h-6 flex-shrink-0" aria-hidden="true" />
              <div>
                <span className="font-serif text-lg md:text-xl">{t('home.quickLinks.getStarted.title')}</span>
                <p className="text-white/80 text-sm mt-0.5">{t('home.quickLinks.getStarted.description')}</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 flex-shrink-0 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
          </Link>

          {/* Place a Hold */}
          <div className="flex flex-col justify-center p-4 md:p-6 rounded-2xl bg-sage-50 dark:bg-sage-900/20 border border-sage-200 dark:border-sage-700">
            <div className="flex items-center gap-3 mb-2">
              <BookMarked className="w-5 h-5 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <span className="font-serif text-lg text-lsc-dark dark:text-lsc-cream">{t('home.placeHold.title')}</span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('home.placeHold.description')}
            </p>
            <div className="flex flex-wrap gap-2">
              {isAuthenticated ? (
                <>
                  <Link to="/account?tab=holds" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-sage-100 dark:bg-sage-800/30 text-sage-800 dark:text-lsc-orange hover:bg-sage-200 dark:hover:bg-sage-800/50 transition-colors">
                    {t('home.placeHold.myHolds')}
                  </Link>
                  <Link to="/catalog" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-sage-100 dark:bg-sage-800/30 text-sage-800 dark:text-lsc-orange hover:bg-sage-200 dark:hover:bg-sage-800/50 transition-colors">
                    {t('home.placeHold.browseCatalog')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/catalog" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-sage-100 dark:bg-sage-800/30 text-sage-800 dark:text-lsc-orange hover:bg-sage-200 dark:hover:bg-sage-800/50 transition-colors">
                    {t('home.placeHold.browseCatalog')}
                  </Link>
                  <Link to="/guides/placing-holds" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-sage-700 dark:text-lsc-orange-light hover:underline">
                    {t('home.placeHold.learnHow')} →
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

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
                    className="card-lift group flex flex-col p-5 rounded-xl bg-white dark:bg-earth-800/40 border border-earth-200 dark:border-earth-700/30 hover:border-sage-400 dark:hover:border-lsc-orange/40 hover:bg-earth-50 dark:hover:bg-earth-800/70 transition-all duration-300"
                  >
                    <item.icon className="w-5 h-5 text-sage-700 dark:text-lsc-orange mb-3" aria-hidden="true" />
                    <span className="font-serif text-sm md:text-base text-lsc-dark dark:text-lsc-cream group-hover:text-sage-600 dark:group-hover:text-lsc-orange transition-colors duration-300">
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

      {/* Not sure where to start — general help */}
      <Link
        to="/ask-librarian"
        className="flex items-center gap-4 p-5 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all group scroll-reveal"
      >
        <MessageCircle className="w-6 h-6 text-sage-800 dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
        <div>
          <span className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange motion-safe:transition-colors">
            {t('home.notSure.title')}
          </span>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
            {t('home.notSure.description')}
          </p>
        </div>
      </Link>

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