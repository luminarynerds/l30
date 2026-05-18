/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { getBlogPosts } from '@/services/blog-api'
import { getAnnouncements } from '@/api/announcements-api'
import { getIsOpen, getLibraryHours } from '@/api/domains/content/homepage-content-api'
import { listBranches } from '@/api/branch-api'
import { getLibrarySchemaOrg } from '@/api/domains/catalog/linked-data-api'
import { getHomePage } from '@/api/home'
import { useAuth } from '@/contexts/AuthContext'
import { ArrowRight, Heart } from 'lucide-react'

import HeroSection from '../components/HeroSection'
import LibraryPulse from '@/components/LibraryPulse'
import TodayStrip from '@/components/home/TodayStrip'
import SectionDivider from '@/components/SectionDivider'
import Skeleton from '@/components/Skeleton'

import { useTranslation } from '@/i18n/I18nContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { useEssentialsMode } from '@/contexts/EssentialsModeContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { useBrandingContext } from '@/contexts/BrandingContext'
import { usePageTitle } from '@/hooks/usePageTitle'

// Lazy load below-fold components to reduce initial bundle size
const EssentialsHomePage = lazy(() => import('@/components/EssentialsHomePage'))
const ActionGrid = lazy(() => import('@/components/ActionGrid'))
const ComputerLabStatus = lazy(() => import('@/components/ComputerLabStatus'))
const BlogCard = lazy(() => import('@/components/BlogCard'))
const HeroPick = lazy(() => import('@/components/home/HeroPick'))
const TopicalShelf = lazy(() => import('@/components/home/TopicalShelf'))
const UpcomingProgramsStrip = lazy(() => import('@/components/UpcomingProgramsStrip'))

type Quote = { text: string; author: string }

const LIBRARY_QUOTES_BY_LANG: Record<string, Quote[]> = {
  en: [
    { text: "Nah, who gave yall a whole building full of free books?\nThat is wild.", author: "Druski" },
    { text: "The library is the worst group of people ever assembled in history. They're mean, conniving, rude, and extremely well-read, which makes them dangerous.", author: "Leslie Knope" },
    { text: "I've been to this library before. I spent a lot of time here as a kid, hiding from bullies. You know what's a good book? Everything by Roald Dahl.", author: "Andy Dwyer" },
    { text: "I am not a bookworm. I am a book dragon.", author: "Matilda Wormwood" },
    { text: "A room without books is like a body without a soul.", author: "The Doctor" },
    { text: "When you read a book as a child, it becomes a part of your identity in a way that no other reading in your whole life does.", author: "Meg Ryan, You've Got Mail" },
    { text: "I declare after all there is no enjoyment like reading! How much sooner one tires of any thing than of a book!", author: "Caroline Bingley, Pride and Prejudice" },
    { text: "So many books, so little time.", author: "Frank Zappa" },
    { text: "I love libraries. They're very accepting places.", author: "J.K. Rowling" },
  ],
  es: [
    { text: "Siempre imaginé que el Paraíso sería algún tipo de biblioteca.", author: "Jorge Luis Borges" },
    { text: "El libro es la fuerza, es el valor, es el poder, es el alimento; antorcha del pensamiento y manantial del amor.", author: "Federico García Lorca" },
    { text: "El que lee mucho y anda mucho, ve mucho y sabe mucho.", author: "Miguel de Cervantes, Don Quijote" },
    { text: "Los libros son espejos: sólo se ve en ellos lo que uno ya lleva dentro.", author: "Carlos Ruiz Zafón, La Sombra del Viento" },
    { text: "Yo no estudio para escribir, ni menos para enseñar, sino sólo por ver si con estudiar ignoro menos.", author: "Sor Juana Inés de la Cruz" },
  ],
  fr: [
    { text: "Lire, c'est boire et manger. L'esprit qui ne lit pas maigrit comme le corps qui ne mange pas.", author: "Victor Hugo" },
    { text: "La lecture est au seuil de la vie spirituelle ; elle peut nous y introduire : elle ne la constitue pas.", author: "Marcel Proust, Sur la lecture" },
    { text: "L'étude a été pour moi le souverain remède contre les dégoûts de la vie, n'ayant jamais eu de chagrin qu'une heure de lecture n'ait dissipé.", author: "Montesquieu, Mes Pensées" },
    { text: "J'ai commencé ma vie comme je la finirai sans doute : au milieu des livres.", author: "Jean-Paul Sartre, Les Mots" },
    { text: "Fonder des bibliothèques, c'est encore construire des greniers publics, amasser des réserves contre un hiver de l'esprit.", author: "Marguerite Yourcenar, Mémoires d'Hadrien" },
  ],
}

export default function HomePage(): React.ReactElement {
  usePageTitle('')
  const navigate = useNavigate()
  const { t, language } = useTranslation()
  const libraryQuotes: Quote[] = LIBRARY_QUOTES_BY_LANG[language] ?? LIBRARY_QUOTES_BY_LANG.en!
  const [quoteIndex] = useState(() => Math.floor(Math.random() * libraryQuotes.length))
  const { shouldShowPatronOnboarding } = useOnboarding()
  const { isEssentialsMode } = useEssentialsMode()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { setupComplete } = useBrandingContext()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'director'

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

  // --- Data Fetching ---

  const { data: eventsData } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 6 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 6 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  const { data: blogPostsData } = useQuery({
    queryKey: ['blog', 'posts', { page: 1, per_page: 3 }],
    queryFn: () => getBlogPosts({ page: 1, per_page: 3 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  const { data: openStatus } = useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    staleTime: 300_000,
    refetchInterval: 300_000,
    enabled: !isEssentialsMode,
  })

  const { data: branches } = useQuery({
    queryKey: ['branches-main'],
    queryFn: () => listBranches({ active_only: true }),
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })
  const mainBranch = branches?.find((b) => b.branch_type === 'main') ?? branches?.[0]

  const { data: libraryHours } = useQuery({
    queryKey: ['library-hours-weekly'],
    queryFn: getLibraryHours,
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })

  const { data: homePageData, isLoading: homePageLoading, isError: homePageError } = useQuery({
    queryKey: ['home-page'],
    queryFn: getHomePage,
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  const { data: announcementsData } = useQuery({
    queryKey: ['announcements-homepage'],
    queryFn: () => getAnnouncements({ active_only: true, homepage_only: true, per_page: 5 }),
    staleTime: 300_000,
    enabled: !isEssentialsMode,
  })

  const { data: libraryJsonLd } = useQuery({
    queryKey: ['library-jsonld'],
    queryFn: async () => {
      try {
        return await getLibrarySchemaOrg()
      } catch {
        return null
      }
    },
    staleTime: 86_400_000,
    enabled: !isEssentialsMode,
  })

  // --- Derived State ---

  const todayHoursLabel = (() => {
    if (!libraryHours?.weekly) return null
    const dayIndex = new Date().getDay()
    const today = libraryHours.weekly.find((d) => d.day_of_week === dayIndex)
    if (!today || today.is_closed) return t('home.visitUs.closedToday')
    return null
  })()

  if (isEssentialsMode) {
    return (
      <Suspense fallback={<Skeleton variant="card" className="h-screen w-full" />}>
        <EssentialsHomePage />
      </Suspense>
    )
  }

  return (
    <div className="space-y-16 md:space-y-20">
      {libraryJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(libraryJsonLd) }}
        />
      )}
      <HeroSection onSearch={(q) => navigate(`/catalog?q=${encodeURIComponent(q)}`)} />

      <TodayStrip
        openStatus={openStatus ?? null}
        events={eventsData?.data ?? null}
        todayHoursLabel={todayHoursLabel}
      />

      <section
        aria-label={t('home.aria.shelvesSection', 'Curated reading and recommendations')}
        className="max-w-6xl mx-auto px-6 space-y-12"
      >
        {homePageLoading && (
          <div className="space-y-12" aria-busy="true" aria-live="polite">
            <Skeleton variant="card" className="h-72 w-full" />
            <Skeleton variant="card" className="h-56 w-full" />
            <Skeleton variant="card" className="h-56 w-full" />
            <Skeleton variant="card" className="h-56 w-full" />
          </div>
        )}
        {homePageError && !homePageLoading && (
          <div role="alert" className="rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800/40 p-8 text-center">
            <p className="text-base text-earth-700 dark:text-earth-300">
              {t('home.shelves.error', 'We could not load the home page right now. Please try again.')}
            </p>
          </div>
        )}
        {!homePageLoading && !homePageError && homePageData && (() => {
          const hero = homePageData.hero
          const shelves = homePageData.shelves ?? []
          const config = homePageData.config
          const hasContent = Boolean(hero) || shelves.length > 0
          if (!hasContent) {
            return (
              <div className="rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800/40 p-12 text-center space-y-4">
                <p className="text-base text-earth-700 dark:text-earth-300">
                  {config?.empty_state_message ?? t('home.shelves.empty', 'Our shelves are being prepared. Check back soon.')}
                </p>
                {isAdmin && (
                  <Link
                    to="/staff/home-page"
                    className="inline-flex items-center gap-2 text-sm font-bold text-sage-600 dark:text-lsc-rose hover:text-sage-700 transition-colors"
                  >
                    {t('home.shelves.adminSetupCta', 'Set up your home page')}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )
          }
          return (
            <>
              {hero && (
                <Suspense fallback={<Skeleton variant="card" className="h-72 w-full" />}>
                  <HeroPick hero={hero} />
                </Suspense>
              )}
              {shelves.map((shelf) => (
                <Suspense key={shelf.id} fallback={<Skeleton variant="card" className="h-56 w-full" />}>
                  <TopicalShelf shelf={shelf} />
                </Suspense>
              ))}
              {config?.picks_link_label && config?.picks_link_href && (
                <div className="text-center pt-2">
                  <Link
                    to={config.picks_link_href}
                    className="group inline-flex items-center gap-2 text-sm font-bold text-sage-600 dark:text-lsc-rose hover:text-sage-700 transition-colors"
                  >
                    {config.picks_link_label}
                    <ArrowRight className="w-4 h-4 motion-safe:group-hover:translate-x-1 motion-safe:transition-transform" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </>
          )
        })()}
      </section>

      <Suspense fallback={null}>
        <UpcomingProgramsStrip events={eventsData?.data ?? null} />
      </Suspense>

      <section aria-label={t('home.aria.servicesSection', 'Library services')} className="max-w-6xl mx-auto px-6 motion-safe:animate-hero-fade-up-2">
        <Suspense fallback={<Skeleton variant="card" className="h-48 w-full" />}>
          <ActionGrid />
        </Suspense>
      </section>

      <section aria-label={t('home.aria.computerLabSection', 'Computer lab availability')} className="max-w-6xl mx-auto px-6 motion-safe:animate-hero-fade-up-3">
        <Suspense fallback={null}>
          <ComputerLabStatus />
        </Suspense>
      </section>

      <section aria-label={t('home.aria.statusSection', 'Library status and announcements')} className="max-w-6xl mx-auto px-6 motion-safe:animate-hero-fade-up-3">
        <LibraryPulse 
          openStatus={openStatus ?? null}
          mainBranch={mainBranch ?? null}
          todayHoursLabel={todayHoursLabel}
          announcements={announcementsData?.items ?? null}
          upcomingEvent={eventsData?.data?.[0] ?? null}
        />
      </section>

      {isFeatureEnabled('community_features_enabled') && (
        <section className="max-w-6xl mx-auto px-6 space-y-12 motion-safe:animate-hero-fade-up-3">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-4">
              <h2 className="font-serif text-3xl md:text-4xl text-lsc-dark dark:text-lsc-cream leading-tight">
                {t('home.blog.title')}
              </h2>
              <p className="text-lg text-earth-600 dark:text-earth-400">
                {t('home.blog.subtitle', 'Voices from the stacks — stories, updates, and community highlights.')}
              </p>
            </div>
            <Link to="/blog" className="group inline-flex items-center gap-2 text-sm font-bold text-sage-600 dark:text-lsc-rose hover:text-sage-700 transition-colors">
              {t('home.blog.viewAll')} 
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <Suspense fallback={<div className="grid grid-cols-1 md:grid-cols-3 gap-8"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              {/* Featured Post - Large */}
              {blogPostsData?.items?.[0] && (
                <div className="md:col-span-8 motion-safe:hover:scale-[1.01] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                  <BlogCard post={blogPostsData.items[0]} />
                </div>
              )}
              {/* Secondary Posts - Stacked */}
              <div className="md:col-span-4 flex flex-col gap-4 justify-center">
                {blogPostsData?.items?.slice(1, 3).map(post => (
                  <BlogCard key={post.id} post={post} variant="compact" />
                ))}
              </div>
            </div>
          </Suspense>
        </section>
      )}

      <div className="max-w-4xl mx-auto px-6">
        <SectionDivider />
      </div>

      <section className="py-24 md:py-32 text-center max-w-3xl mx-auto px-6 space-y-16 motion-safe:animate-hero-fade-up-3">
        <blockquote className="space-y-10">
          <p className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-gradient-warm leading-snug italic tracking-tight pb-3">
            "{libraryQuotes[quoteIndex]?.text}"
          </p>
          <cite className="block text-sm text-earth-700 dark:text-earth-300 font-mono uppercase tracking-[0.2em] not-italic">
            - {libraryQuotes[quoteIndex]?.author}
          </cite>
        </blockquote>
        
        <div className="flex flex-col items-center gap-6">
          <p className="text-sm text-earth-700 dark:text-earth-300 max-w-md text-center">
            {t('footer.donateMessage')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border-2 border-lsc-rose/40 hover:border-lsc-rose hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 text-lsc-rose transition-colors font-semibold text-sm motion-safe:hover:scale-105 motion-safe:transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2"
            >
              <Heart className="w-4 h-4" aria-hidden="true" />
              {t('home.support.donateButton')}
            </Link>
            <Link to="/about" className="group inline-flex items-center gap-2 text-sm font-bold text-earth-600 dark:text-earth-300 hover:text-lsc-rose transition-colors">
              {t('home.about.learnMore')} 
              <ArrowRight className="w-4 h-4 motion-safe:group-hover:translate-x-1 motion-safe:transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
