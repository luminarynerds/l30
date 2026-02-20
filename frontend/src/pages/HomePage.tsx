import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { searchCatalog } from '@/api/catalog-api'
import api from '@/api/client'
import {
  BookOpen, Calendar, Monitor, Briefcase,
  CreditCard, Target,
  Cpu, Building2, Scale, Users, Laptop, MessageCircle, Bookmark, Globe, Package, Sparkles
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import InfoCard from '../components/InfoCard'
import HomePageSection from '../components/HomePageSection'
import HomePageCard from '../components/HomePageCard'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { HOMEPAGE_SECTIONS, shouldRenderSection } from '@/config/homepage-config'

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

  // Sunday: 1 PM - 5 PM
  if (day === 0) {
    return hour >= 13 && hour < 17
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
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const { shouldShowPatronOnboarding } = useOnboarding()

  // Redirect to onboarding if first login / never completed
  useEffect(() => {
    if (shouldShowPatronOnboarding) {
      navigate('/onboarding/welcome', { replace: true })
    }
  }, [shouldShowPatronOnboarding, navigate])

  // Fetch personalized onboarding status for authenticated patrons
  const { data: onboardingStatus } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get('/api/v1/patrons/me/onboarding-status'),
    enabled: isAuthenticated && !!user?.onboarding_completed_at,
  })

  // Primary quick links (6 main services - most used/discoverable)
  // Note: Business Services, Book Clubs moved to Resource Centers for clarity
  const quickLinks = [
    {
      icon: BookOpen,
      titleKey: 'home.quickLinks.browseCatalog.title',
      descKey: 'home.quickLinks.browseCatalog.description',
      link: '/catalog',
    },
    {
      icon: Calendar,
      titleKey: 'home.quickLinks.eventsPrograms.title',
      descKey: 'home.quickLinks.eventsPrograms.description',
      link: '/events',
    },
    {
      icon: Bookmark,
      titleKey: 'home.quickLinks.readingPrograms.title',
      descKey: 'home.quickLinks.readingPrograms.description',
      link: '/programs',
    },
    {
      icon: MessageCircle,
      titleKey: 'home.quickLinks.askLibrarian.title',
      descKey: 'home.quickLinks.askLibrarian.description',
      link: '/ask-librarian',
    },
    {
      icon: Monitor,
      titleKey: 'home.quickLinks.digitalResources.title',
      descKey: 'home.quickLinks.digitalResources.description',
      link: '/digital',
    },
    {
      icon: Cpu,
      titleKey: 'home.quickLinks.makerspace.title',
      descKey: 'home.quickLinks.makerspace.description',
      link: '/makerspace',
    },
  ]

  const resourceCenters = [
    {
      icon: Building2,
      titleKey: 'home.resourceCenters.business.title',
      descKey: 'home.resourceCenters.business.description',
      link: '/business',
      bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
    },
    {
      icon: Scale,
      titleKey: 'home.resourceCenters.legal.title',
      descKey: 'home.resourceCenters.legal.description',
      link: '/legal',
      bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
    },
    {
      icon: Laptop,
      titleKey: 'home.resourceCenters.tech.title',
      descKey: 'home.resourceCenters.tech.description',
      link: '/tech',
      bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
    },
    {
      icon: Globe,
      titleKey: 'home.resourceCenters.community.title',
      descKey: 'home.resourceCenters.community.description',
      link: '/community',
      bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
    },
  ]

  // Fetch upcoming events for homepage
  const { data: eventsData } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 1 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 1 })
  })

  // Fetch recently added catalog items
  const { data: recentItems } = useQuery({
    queryKey: ['catalog', { is_new: true, per_page: 3 }],
    queryFn: () => searchCatalog({ is_new: true, per_page: 3 })
  })

  const upcomingEvent = eventsData?.data?.[0]

  return (
    <div className="space-y-12">
      {/* Hero + Search - Primary entry point */}
      <HeroSection
        onSearch={(query) => {
          navigate(`/catalog?q=${encodeURIComponent(query)}`)
        }}
      />

      {/* Personalized welcome for onboarded patrons */}
      {isAuthenticated && user?.onboarding_completed_at && (
        <section className="bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl p-6 border border-lsc-orange/20 dark:border-lsc-orange/10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
              Welcome back, {user.first_name}
            </h2>
            <Link
              to="/account/preferences"
              className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded px-2 py-1"
            >
              Customize →
            </Link>
          </div>

          {/* Personalization items grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Genre shortcuts */}
            {onboardingStatus?.preferred_genres?.slice(0, 3).map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${encodeURIComponent(genre)}`}
                className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
              >
                <BookOpen className="w-4 h-4 text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                  {GENRE_LABELS[genre] || genre}
                </span>
              </Link>
            ))}

            {/* Reading goal */}
            {onboardingStatus?.reading_goal && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-lsc-orange/20">
                <Target className="w-4 h-4 text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                  Goal: {onboardingStatus.reading_goal === 'casual' ? '1-2' : onboardingStatus.reading_goal === 'regular' ? '3-4' : '5+'}/month
                </span>
              </div>
            )}

            {/* Home branch */}
            {onboardingStatus?.home_branch_name && (
              <Link
                to="/branches"
                className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
              >
                <Building2 className="w-4 h-4 text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <span className="text-sm text-lsc-dark dark:text-lsc-cream truncate">{onboardingStatus.home_branch_name}</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Hours & Location - Modern Heritage Cards */}
      <section className="grid md:grid-cols-2 gap-6">
        <InfoCard type="hours" isOpen={isLibraryOpen()} />
        <InfoCard type="location" />
      </section>

      {/* Quick Links - Primary discovery section */}
      <HomePageSection sectionKey="quickLinks" showViewAll={false}>
        {quickLinks.map((item) => (
          <HomePageCard
            key={item.titleKey}
            cardType="browse"
            icon={item.icon}
            title={t(item.titleKey)}
            description={t(item.descKey)}
            href={item.link}
          />
        ))}
      </HomePageSection>

      {/* Library of Things - Non-book lending program */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-orange/30 dark:border-lsc-orange/20 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
              {t('home.nonBookLending.title')}
            </h2>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mt-2 max-w-3xl">
              {t('home.nonBookLending.description')}
            </p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-lsc-orange hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded"
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            {t('home.nonBookLending.browseAction')}
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20 p-4 border border-lsc-orange/20 dark:border-lsc-orange/10">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('home.nonBookLending.categoriesTitle')}</h3>
            <ul className="space-y-2 text-sm text-lsc-dark/90 dark:text-lsc-cream/90">
              <li>• {t('home.nonBookLending.categories.cakePans')}</li>
              <li>• {t('home.nonBookLending.categories.tools')}</li>
              <li>• {t('home.nonBookLending.categories.games')}</li>
              <li>• {t('home.nonBookLending.categories.instruments')}</li>
            </ul>
          </div>

          <div className="rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20 p-4 border border-lsc-orange/20 dark:border-lsc-orange/10">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('home.nonBookLending.programTitle')}</h3>
            <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-lsc-dark/90 dark:text-lsc-cream/90">
              <li>• {t('home.nonBookLending.features.conditionTracking')}</li>
              <li>• {t('home.nonBookLending.features.specialAgreements')}</li>
              <li>• {t('home.nonBookLending.features.cleaningMaintenance')}</li>
              <li>• {t('home.nonBookLending.features.tutorialLinks')}</li>
              <li>• {t('home.nonBookLending.features.replacementCost')}</li>
              <li>• {t('home.nonBookLending.features.longerLoanPeriods')}</li>
              <li>• {t('home.nonBookLending.features.specialHoldShelf')}</li>
              <li>• {t('home.nonBookLending.features.usageStats')}</li>
              <li>• {t('home.nonBookLending.features.newItemSuggestions')}</li>
              <li>• {t('home.nonBookLending.features.expansionWishlist')}</li>
            </ul>
          </div>
        </div>

        <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
          <Sparkles className="h-4 w-4 text-lsc-orange" aria-hidden="true" />
          {t('home.nonBookLending.tagline')}
        </div>
      </section>

      {/* Discovery Section - What's happening now (repositioned higher for prominence) */}
      <section className="grid md:grid-cols-2 gap-6">
        {/* Upcoming Event - Hero card styling */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border-2 border-lsc-orange dark:border-lsc-orange shadow-md hover:shadow-lg motion-safe:transition-all">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            {t('home.featured.comingUp')}
          </h2>
          {upcomingEvent ? (
            <div className="flex gap-4">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 bg-lsc-orange/10 dark:bg-lsc-orange/10 rounded-xl flex flex-col items-center justify-center border border-lsc-orange/30">
                  <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                    {new Date(upcomingEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-bold text-lsc-orange dark:text-lsc-orange-light">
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
                  {upcomingEvent.location && `• ${upcomingEvent.location}`}
                </p>
                <Link to="/events" className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-2 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
                  {t('home.featured.seeAllEvents')} →
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              {t('home.featured.noEventsScheduled')} <Link to="/events" className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">{t('home.featured.viewAllEvents')}</Link>
            </p>
          )}
        </div>

        {/* New in Catalog */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            {t('home.featured.justAdded')}
          </h2>
          <div className="space-y-3">
            {recentItems?.items?.slice(0, 3).map((item) => (
              <Link key={item.id} to={`/catalog/${item.id}`} className="flex items-center gap-3 group">
                <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                  <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm truncate group-hover:text-lsc-orange motion-safe:transition-colors">{item.title}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">{item.author || item.artist || ''}</p>
                </div>
              </Link>
            ))}
            {(!recentItems?.items || recentItems.items.length === 0) && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('home.featured.browseFullCatalog')}
              </p>
            )}
          </div>
          <Link to="/catalog?is_new=true" className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-4 inline-flex items-center gap-1 font-medium motion-safe:transition-colors">
            {t('home.featured.browseFullCatalog')} →
          </Link>
        </div>
      </section>

      {/* Resource Centers - Specialty collections with visual distinction */}
      <HomePageSection
        sectionKey="resourceCenters"
        backgroundColor={HOMEPAGE_SECTIONS.resourceCenters.backgroundColor}
      >
        {resourceCenters.map((item) => (
          <HomePageCard
            key={item.titleKey}
            cardType="specialty"
            icon={item.icon}
            title={t(item.titleKey)}
            description={t(item.descKey)}
            href={item.link}
          />
        ))}
      </HomePageSection>

    </div>
  )
}
