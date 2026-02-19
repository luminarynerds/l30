import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { searchCatalog } from '@/api/catalog-api'
import api from '@/api/client'
import {
  BookOpen, Calendar, Monitor, Briefcase,
  CreditCard, ArrowRight, Target,
  Cpu, Building2, Scale, Users, Laptop, MessageCircle, Handshake
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import InfoCard from '../components/InfoCard'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '@/i18n/I18nContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'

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

const GENRE_LABELS: Record<string, string> = {
  fiction: 'Fiction', mystery: 'Mystery & Thriller', 'sci-fi': 'Sci-Fi & Fantasy',
  romance: 'Romance', biography: 'Biography & Memoir', history: 'History',
  children: "Children's", art: 'Art & Design', travel: 'Travel & Culture',
  science: 'Science & Nature', adventure: 'Action & Adventure', music: 'Music & Film',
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
      icon: BookOpen,
      titleKey: 'home.quickLinks.readingPrograms.title',
      descKey: 'home.quickLinks.readingPrograms.description',
      link: '/programs',
    },
    {
      icon: Monitor,
      titleKey: 'home.quickLinks.digitalResources.title',
      descKey: 'home.quickLinks.digitalResources.description',
      link: '/digital',
    },
    {
      icon: MessageCircle,
      titleKey: 'home.quickLinks.askLibrarian.title',
      descKey: 'home.quickLinks.askLibrarian.description',
      link: '/ask-librarian',
    },
    {
      icon: Cpu,
      titleKey: 'home.quickLinks.makerspace.title',
      descKey: 'home.quickLinks.makerspace.description',
      link: '/makerspace',
    },
    {
      icon: Briefcase,
      titleKey: 'home.quickLinks.businessServices.title',
      descKey: 'home.quickLinks.businessServices.description',
      link: '/business',
    },
    {
      icon: CreditCard,
      titleKey: 'home.quickLinks.libraryCard.title',
      descKey: 'home.quickLinks.libraryCard.description',
      link: '/account',
    },
    {
      icon: Handshake,
      titleKey: 'home.quickLinks.careers.title',
      descKey: 'home.quickLinks.careers.description',
      link: '/careers',
    },
    {
      icon: Users,
      titleKey: 'home.quickLinks.bookClubs.title',
      descKey: 'home.quickLinks.bookClubs.description',
      link: '/book-clubs',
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
      icon: Users,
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
    <div className="space-y-10">
      {/* Welcome Section - Modern Heritage Hero */}
      <HeroSection
        onSearch={(query) => {
          navigate(`/catalog?q=${encodeURIComponent(query)}`)
        }}
      />

      {/* Personalized welcome for onboarded patrons */}
      {isAuthenticated && user?.onboarding_completed_at && (
        <section className="bg-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-3">
            Welcome back, {user.first_name}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {onboardingStatus?.preferred_genres?.slice(0, 3).map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${encodeURIComponent(genre)}`}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/10 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {GENRE_LABELS[genre] || genre}
                </span>
              </Link>
            ))}
            {onboardingStatus?.reading_goal && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-lsc-cream dark:bg-lsc-brown">
                <Target className="w-4 h-4 text-sage-600" aria-hidden="true" />
                <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                  Goal: {onboardingStatus.reading_goal === 'casual' ? '1-2' : onboardingStatus.reading_goal === 'regular' ? '3-4' : '5+'}/month
                </span>
              </div>
            )}
            {onboardingStatus?.home_branch_name && (
              <Link
                to="/branches"
                className="flex items-center gap-2 p-2.5 rounded-lg bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-orange/10 transition-colors"
              >
                <Building2 className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                <span className="text-sm text-lsc-dark dark:text-lsc-cream">{onboardingStatus.home_branch_name}</span>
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

      {/* Quick Links */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('home.quickLinks.title')}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((item) => (
            <Link
              key={item.titleKey}
              to={item.link}
              className="group flex items-center gap-4 bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange"
            >
              <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
                <item.icon aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
                  {t(item.titleKey)}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate">
                  {t(item.descKey)}
                </p>
              </div>
              <ArrowRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/40 group-hover:text-lsc-orange transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* Resource Centers */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-2">
          {t('home.resourceCenters.title')}
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          {t('home.resourceCenters.subtitle')}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {resourceCenters.map((item) => (
            <Link
              key={item.titleKey}
              to={item.link}
              className="group bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-all border border-lsc-border hover:border-lsc-orange dark:border-earth-700 dark:hover:border-lsc-orange"
            >
              <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center mb-4', item.bgColor)}>
                <item.icon aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors mb-1">
                {t(item.titleKey)}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t(item.descKey)}
              </p>
              <div className="mt-3 flex items-center gap-1 text-sm text-lsc-orange dark:text-lsc-orange-light font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                {t('home.resourceCenters.learnMore')} <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / What's New */}
      <section className="grid md:grid-cols-2 gap-6">
        {/* Upcoming Event */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            {t('home.featured.comingUp')}
          </h2>
          {upcomingEvent ? (
            <div className="flex gap-4">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex flex-col items-center justify-center border border-lsc-border dark:border-earth-700">
                  <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                    {new Date(upcomingEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                    {new Date(upcomingEvent.start_time).getDate()}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {upcomingEvent.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  {new Date(upcomingEvent.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  {upcomingEvent.location && `• ${upcomingEvent.location}`}
                </p>
                <Link to="/events" className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-2 inline-flex items-center gap-1 underline decoration-lsc-orange/30 hover:decoration-lsc-orange transition-colors">
                  {t('home.featured.seeAllEvents')} <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              {t('home.featured.noEventsScheduled')} <Link to="/events" className="text-lsc-orange dark:text-lsc-orange-light hover:underline">{t('home.featured.viewAllEvents')}</Link>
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
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm truncate group-hover:text-lsc-orange transition-colors">{item.title}</p>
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
          <Link to="/catalog?is_new=true" className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 mt-4 inline-flex items-center gap-1 underline decoration-lsc-orange/30 hover:decoration-lsc-orange transition-colors">
            {t('home.featured.browseFullCatalog')} <ArrowRight aria-hidden="true" className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}
