/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import { getBlogPosts } from '@/services/blog-api'
import { getNewArrivals } from '@/api/catalog-api'
import { getAnnouncements } from '@/api/announcements-api'
import { getIsOpen, getLibraryHours } from '@/api/domains/content/homepage-content-api'
import { listBranches } from '@/api/branch-api'
import { Heart } from 'lucide-react'

import HeroSection from '../components/HeroSection'
import LibraryPulse from '@/components/LibraryPulse'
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
const BlogCard = lazy(() => import('@/components/BlogCard'))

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
  const navigate = useNavigate()
  const { t } = useTranslation()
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

  // --- Data Fetching ---

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 6 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 6 }),
    staleTime: 120_000,
    enabled: !isEssentialsMode,
  })

  const { data: blogPostsData, isLoading: blogLoading } = useQuery({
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

  const { data: announcementsData } = useQuery({
    queryKey: ['announcements-homepage'],
    queryFn: () => getAnnouncements({ active_only: true, homepage_only: true, per_page: 5 }),
    staleTime: 300_000,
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
    <div className="space-y-16 md:space-y-24">
      <HeroSection onSearch={(q) => navigate(`/catalog?q=${encodeURIComponent(q)}`)} />

      <LibraryPulse 
        openStatus={openStatus ?? null}
        mainBranch={mainBranch}
        todayHoursLabel={todayHoursLabel}
        announcements={announcementsData?.items ?? null}
        upcomingEvent={eventsData?.data?.[0]}
      />

      <Suspense fallback={<Skeleton variant="card" className="h-48 w-full" />}>
        <ActionGrid />
      </Suspense>

      <SectionDivider />

      {isFeatureEnabled('community_features_enabled') && (
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">{t('home.blog.title')}</h2>
            <Link to="/blog" className="text-sm font-semibold text-sage-600 dark:text-lsc-orange hover:underline">{t('home.blog.viewAll')} →</Link>
          </div>
          <Suspense fallback={<div className="grid grid-cols-1 md:grid-cols-3 gap-6"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogPostsData?.items?.slice(0, 3).map(post => <BlogCard key={post.id} post={post} />)}
            </div>
          </Suspense>
        </section>
      )}

      <section className="py-16 text-center max-w-2xl mx-auto space-y-12">
        <blockquote className="space-y-4">
          <p className="font-serif text-2xl md:text-3xl font-bold text-gradient-warm leading-tight italic">
            "{LIBRARY_QUOTES[quoteIndex]?.text}"
          </p>
          <cite className="text-sm text-earth-500 font-mono uppercase tracking-widest not-italic">
            — {LIBRARY_QUOTES[quoteIndex]?.author}
          </cite>
        </blockquote>
        
        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link to="/donate" className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-lsc-orange text-white font-bold hover:scale-105 transition-transform">
            <Heart className="w-4 h-4" /> {t('home.support.donateButton')}
          </Link>
          <Link to="/about" className="text-sm font-bold text-earth-600 dark:text-earth-300 hover:text-lsc-orange">{t('home.about.learnMore')} →</Link>
        </div>
      </section>
    </div>
  )
}
