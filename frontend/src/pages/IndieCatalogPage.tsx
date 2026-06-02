/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Indie Ebook Catalog Page
 * Browse and borrow indie ebooks from local authors
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  BookOpen,
  Bookmark,
  Loader2,
  Star,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Filter,
  X,
  BookMarked,
  ShieldCheck,
  Heart,
  CalendarClock,
  Bell,
  ShoppingCart,
  TrendingUp,
  Sparkles,
  Settings} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  browseIndieCatalog,
  borrowEbook,
  joinWaitlist,
  placePreorderHold,
  getPreorderEbooks,
  generateSlug,
  getDiscoveryPage,
  getJustAvailableEbooks,
  getPublicBookDetail,
  getPublicReadingLists,
  getUpcomingIndieEvents,
  type IndieEbookPublic,
  type ContentRating,
  getFeaturedAuthor,
} from '@/api/indie-catalog-api'
import ContinueReadingRail from '@/components/indie/ContinueReadingRail'
import FeaturedBookHero from '@/components/indie/FeaturedBookHero'
import StaffPicksSection from '@/components/indie/StaffPicksSection'
import NewThisWeekSection from '@/components/indie/NewThisWeekSection'
import JustAvailableSection from '@/components/indie/JustAvailableSection'
import UpcomingEventsRail from '@/components/indie/UpcomingEventsRail'
import PublicListsRail from '@/components/indie/PublicListsRail'
import AuthorSpotlight from "@/components/indie/AuthorSpotlight"
import ShareButton from '@/components/ShareButton'
import BookPreviewModal from '@/components/indie/BookPreviewModal'
import BookmarkButton from '@/components/indie/BookmarkButton'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
import { getContentPreferences } from '@/api/indie-engagement-api'
import ContentPreferencesPanel from '@/components/indie/ContentPreferencesPanel'
import ContentWarningBadges from '@/components/indie/ContentWarningBadges'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'

import { getRatingInfo } from '@/utils/content-ratings'
import { t } from '@/i18n'
import { parseDate } from '@/utils/format-utils'

function formatGenre(genre: string): string {
  try {
    return decodeURIComponent(genre)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
  } catch {
    return genre.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }
}

const GENRES = [
  'Fiction',
  'Literary Fiction',
  'Non-Fiction',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Fantasy',
  'LitRPG',
  'Thriller',
  'Horror',
  'Historical',
  'Biography',
  'Self-Help',
  'Poetry',
  'Local History',
  'Other',
]

const GENRE_CHIPS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Romance', value: 'Romance' },
  { label: 'Sci-Fi', value: 'Science Fiction' },
  { label: 'Fantasy', value: 'Fantasy' },
  { label: 'LitRPG', value: 'LitRPG' },
  { label: 'Horror', value: 'Horror' },
  { label: 'Poetry', value: 'Poetry' },
  { label: 'Literary Fiction', value: 'Literary Fiction' },
]

const COLLECTOR_CARD_THRESHOLD = 15

function EbookCard({ ebook, onBorrow, onJoinWaitlist, onPlaceHold, isBorrowing, flaggedWarnings = [], hiddenWarnings = [] }: {
  ebook: IndieEbookPublic
  onBorrow: (id: number) => void
  onJoinWaitlist: (id: number) => void
  onPlaceHold: (id: number) => void
  isBorrowing: boolean
  flaggedWarnings?: string[]
  hiddenWarnings?: string[]
}): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { settings } = useAccessibility()
  const isAvailable = ebook.available_copies > 0
  const ratingInfo = getRatingInfo(ebook.content_rating)
  const [showPreview, setShowPreview] = useState(false)

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow">
      <div className="flex gap-4">
        {/* Cover Image */}
        <div className="w-20 h-28 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          {ebook.cover_url ? (
            <img
              src={ebook.cover_url}
              alt={`Cover of ${ebook.title}`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            <BookOpen className="w-8 h-8 text-lsc-rose/50" aria-hidden="true" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={ebook.title}>
                {ebook.title}
              </h3>
              <Link
                to={`/indie/author/${generateSlug(ebook.author_pen_name, ebook.author_id)}`}
                className="text-sm text-lsc-rose underline hover:text-lsc-rose/80"
              >
                by {ebook.author_pen_name}
              </Link>
            </div>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {ebook.genre && (
              <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 rounded">
                {formatGenre(ebook.genre)}
              </span>
            )}
            <span
              className={clsx('text-xs px-2 py-1 rounded', ratingInfo.color)}
              title={ratingInfo.description}
              aria-label={ratingInfo.description}
            >
              {ratingInfo.label}
            </span>
            {ebook.content_warnings && ebook.content_warnings.length > 0 && (
              <ContentWarningBadges
                warnings={ebook.content_warnings}
                flaggedWarnings={flaggedWarnings}
                hiddenWarnings={hiddenWarnings}
              />
            )}
            {ebook.is_preorder ? (
              <span className="text-xs px-2 py-1 bg-category-100 text-category-700 dark:bg-category-900 dark:text-category-200 rounded flex items-center gap-1">
                <CalendarClock className="w-3 h-3" />
                {t('indie.preorder')}
              </span>
            ) : isAvailable ? (
              <span className="text-xs px-2 py-1 bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200 rounded flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                {t('indie.available')}
              </span>
            ) : (
              <span className="text-xs px-2 py-1 bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t('indie.waitlist')}
              </span>
            )}
            {ebook.demand_level && ebook.demand_level !== 'none' && (
              <span className={clsx(
                'text-xs px-2 py-1 rounded flex items-center gap-1',
                ebook.demand_level === 'card_available'
                  ? 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200'
                  : ebook.demand_level === 'high'
                    ? 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200'
                    : 'bg-lsc-cream text-lsc-dark/70 dark:bg-earth-800 dark:text-lsc-cream/70'
              )}>
                {ebook.demand_level === 'card_available' ? (
                  <ShoppingCart className="w-3 h-3" />
                ) : (
                  <TrendingUp className="w-3 h-3" />
                )}
                {ebook.demand_level === 'card_available'
                  ? t('indie.cardAvailable')
                  : ebook.demand_level === 'high'
                    ? t('indie.highDemand')
                    : t('indie.growingInterest')}
              </span>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <span className="flex items-center gap-1">
              <Star aria-hidden="true" className={clsx('w-3 h-3', ebook.average_rating ? 'text-status-warning-500 dark:text-status-warning-400 fill-yellow-500 dark:fill-yellow-400' : 'text-lsc-dark/30 dark:text-lsc-cream/60')} />
              {ebook.average_rating
                ? <>{ebook.average_rating.toFixed(1)} ({ebook.rating_count})</>
                : <span className="text-lsc-dark/70 dark:text-lsc-cream/50">No ratings yet</span>
              }
            </span>
            {!settings.noFOMO && ebook.total_borrows > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {ebook.total_borrows} {ebook.total_borrows === 1 ? t('indie.reader') : t('indie.readers')}
              </span>
            )}
            {ebook.is_preorder && ebook.preorder_release_date ? (
              <span className="flex items-center gap-1">
                <CalendarClock className="w-3 h-3" />
                Expected {parseDate(ebook.preorder_release_date)?.toLocaleDateString() ?? '-'}
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {ebook.borrow_duration_days} days
              </span>
            )}
          </div>

          {/* Description */}
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={ebook.description}>
            {ebook.description}
          </p>

          {/* Actions */}
          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/indie/book/${generateSlug(ebook.title, ebook.id)}`}
              className="text-sm text-lsc-rose underline hover:text-lsc-rose/80"
              aria-label={`View details for ${ebook.title}`}
              onMouseEnter={() => {
                const slug = generateSlug(ebook.title, ebook.id)
                queryClient.prefetchQuery({
                  queryKey: ['indie-book', slug],
                  queryFn: () => getPublicBookDetail(slug),
                  staleTime: 5 * 60 * 1000,
                })
              }}
            >
              View Details
            </Link>
            <ShareButton
              resourceType="book"
              resourceId={ebook.id}
              title={ebook.title}
              variant="compact"
              platforms={['copy_link', 'email', 'whatsapp']}
              {...(ebook.author_pen_name ? { author: ebook.author_pen_name } : {})}
              {...(ebook.cover_url ? { imageUrl: ebook.cover_url } : {})}
            />
            <button
              onClick={() => setShowPreview(true)}
              className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-lsc-rose flex items-center gap-1"
              aria-label={`Read sample of ${ebook.title}`}
            >
              <BookOpen className="w-3 h-3" />
              Preview
            </button>
            {user && <BookmarkButton ebookId={ebook.id} title={ebook.title} />}
            {user && (
              <>
                {ebook.is_preorder ? (
                  <button
                    onClick={() => onPlaceHold(ebook.id)}
                    disabled={isBorrowing}
                    aria-label={`Place hold on ${ebook.title}`}
                    className="ml-auto px-3 py-1.5 text-sm bg-category-600 text-white rounded-lg hover:bg-category-700 disabled:opacity-50 flex items-center gap-1"
                  >
                    {isBorrowing ? (
                      <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                    ) : (
                      <Bell className="w-3 h-3" />
                    )}
                    {t('indie.placeHold')}
                  </button>
                ) : isAvailable ? (
                  <button
                    onClick={() => onBorrow(ebook.id)}
                    disabled={isBorrowing}
                    aria-label={`Borrow ${ebook.title}`}
                    className="ml-auto px-3 py-1.5 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-1"
                  >
                    {isBorrowing ? (
                      <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                    ) : (
                      <BookMarked className="w-3 h-3" />
                    )}
                    {t('indie.borrow')}
                  </button>
                ) : (
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      onClick={() => onJoinWaitlist(ebook.id)}
                      disabled={isBorrowing}
                      aria-label={`Join waitlist for ${ebook.title}`}
                      className="px-3 py-1.5 text-sm border border-lsc-rose text-lsc-rose rounded-lg hover:bg-lsc-rose/10 disabled:opacity-50"
                    >
                      {t('indie.joinWaitlist')}
                    </button>
                    <Link
                      to={`/indie/book/${generateSlug(ebook.title, ebook.id)}`}
                      aria-label={`View ${ebook.title} details`}
                      className="px-3 py-1.5 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-1"
                    >
                      <ShoppingCart className="w-3 h-3" />
                      {t('indie.buy')}
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {showPreview && <BookPreviewModal ebookId={ebook.id} onClose={() => setShowPreview(false)} />}
    </div>
  )
}

export default function IndieCatalogPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { quietMode } = useNeurodivergentUX()
  const { settings } = useAccessibility()
  const [searchParams, setSearchParams] = useSearchParams()

  // URL-synced filter state (shareable, back-button friendly)
  const submittedQuery = searchParams.get('q') || ''
  const selectedGenre = searchParams.get('genre') || ''
  const selectedRating = (searchParams.get('rating') || '') as ContentRating | ''
  const selectedSort = searchParams.get('sort') || 'newest'
  const page = Number(searchParams.get('page')) || 1
  const [searchQuery, setSearchQuery] = useState(submittedQuery)
  const [showFilters, setShowFilters] = useState(!!selectedGenre || !!selectedRating)
  const [showStickySearch, setShowStickySearch] = useState(false)
  const [showCWPrefs, setShowCWPrefs] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)
  const browseRef = useRef<HTMLDivElement>(null)

  // Show sticky search bar when hero scrolls out of view
  useEffect(() => {
    if (!heroRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickySearch(!entry?.isIntersecting),
      { threshold: 0 }
    )
    observer.observe(heroRef.current)
    return () => observer.disconnect()
  }, [])

  const scrollToBrowse = useCallback(() => {
    browseRef.current?.scrollIntoView({ behavior: settings.reduceMotion ? "auto" : "smooth", block: "start" })
  }, [settings.reduceMotion])

  const { data: discoveryData, isLoading: discoveryLoading } = useQuery({
    queryKey: ['indie-discovery'],
    queryFn: getDiscoveryPage,
    staleTime: 10 * 60 * 1000,
  })
  const featuredBook = discoveryData?.featured?.[0]
  const staffPicks = discoveryData?.staff_picks || []
  const newArrivals = discoveryData?.new_arrivals || []

  const { data: preorderData } = useQuery({
    queryKey: ["indie-preorders"],
    queryFn: getPreorderEbooks,
    staleTime: 10 * 60 * 1000,
  })

  const { data: justAvailable } = useQuery({
    queryKey: ['indie-just-available'],
    queryFn: () => getJustAvailableEbooks(8, 7),
    staleTime: 5 * 60 * 1000,
  })

  const { data: upcomingEvents } = useQuery({
    queryKey: ['indie-upcoming-events'],
    queryFn: () => getUpcomingIndieEvents(5),
    staleTime: 5 * 60 * 1000,
  })

  const { data: publicLists } = useQuery({
    queryKey: ['indie-public-lists'],
    queryFn: () => getPublicReadingLists(6),
    staleTime: 5 * 60 * 1000,
  })

  const { data: contentPrefs } = useQuery({
    queryKey: ['indie-content-prefs'],
    queryFn: getContentPreferences,
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  })

  const { data: featuredAuthor } = useQuery({
    queryKey: ["indie-featured-author"],
    queryFn: getFeaturedAuthor,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const hiddenWarningsKey = [...(contentPrefs?.hidden_warnings || [])].sort().join('|')

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-catalog', submittedQuery, selectedGenre, selectedRating, selectedSort, page, hiddenWarningsKey],
    queryFn: () => {
      const params: Parameters<typeof browseIndieCatalog>[0] = { page, per_page: 20 }
      if (submittedQuery) params.q = submittedQuery
      if (selectedGenre) params.genre = selectedGenre
      if (selectedRating) params.content_rating = selectedRating
      if (selectedSort) params.sort = selectedSort
      if (contentPrefs?.hidden_warnings && contentPrefs.hidden_warnings.length > 0) {
        params.exclude_warnings = contentPrefs.hidden_warnings
      }
      return browseIndieCatalog(params)
    },
    staleTime: 2 * 60 * 1000,
    placeholderData: keepPreviousData,
  })

  const borrowMutation = useMutation({
    mutationFn: borrowEbook,
    onSuccess: (data) => {
      toast.success(t('toast.indieCatalog.successfullyBorrowedEbooktitle', { ebooktitle: data.ebook_title }))
      queryClient.invalidateQueries({ queryKey: ['indie-catalog'] })
      queryClient.invalidateQueries({ queryKey: ['active-borrows'] })
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : t('toast.indie.failedToBorrowEbook'))
    },
  })

  const waitlistMutation = useMutation({
    mutationFn: joinWaitlist,
    onSuccess: (data) => {
      toast.success(t('toast.indieCatalog.addedToWaitlistForEbooktitle', { ebooktitle: data.ebook_title, position: data.position }))
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : t('toast.indie.failedToJoinWaitlist'))
    },
  })

  const preorderHoldMutation = useMutation({
    mutationFn: (ebookId: number) => placePreorderHold(ebookId),
    onSuccess: (data) => {
      toast.success(t('toast.indieCatalog.message', { message: data.message }))
      queryClient.invalidateQueries({ queryKey: ['indie-preorders'] })
      queryClient.invalidateQueries({ queryKey: ['indie-catalog'] })
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : t('toast.holdFailed'))
    },
  })

  const updateParams = (updates: Record<string, string>) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(updates)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      return next
    }, { replace: true })
  }

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({ q: searchQuery, page: '' })
    scrollToBrowse()
  }

  const handleClearFilters = () => {
    updateParams({ genre: '', rating: '', page: '' })
  }

  const hasFilters = selectedGenre || selectedRating

  return (
    
    <div className="space-y-8">
      {/* Sticky Search -- appears when scrolling past hero */}
      <div
        className={clsx(
          'fixed top-0 left-0 right-0 z-50 transition-transform duration-300 bg-lsc-white/95 dark:bg-earth-900/95 backdrop-blur-sm shadow-md',
          showStickySearch ? 'translate-y-0' : '-translate-y-full'
        )}
      >
        <form
          onSubmit={submitSearch}
          className="max-w-2xl mx-auto px-4 py-2.5 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search indie ebooks..."
              aria-label="Search indie ebooks"
              className="w-full pl-9 pr-4 py-2 rounded-full border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm bg-lsc-rose text-white rounded-full hover:bg-lsc-rose/90"
          >
            Search
          </button>
        </form>
      </div>

      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Heart className="w-6 h-6 text-lsc-rose" />
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Indie Authors, Independent Voices
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          Independently published eBooks available to borrow for free through the library.
          Real authors, real stories. No waitlists on most titles.
        </p>
        {discoveryData && (discoveryData.total_books > 0 || discoveryData.total_authors > 0) && (
          <p className="mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60" aria-label="Catalog size">
            {discoveryData.total_books > 0 && (
              <span>{discoveryData.total_books} {discoveryData.total_books === 1 ? 'title' : 'titles'}</span>
            )}
            {discoveryData.total_books > 0 && discoveryData.total_authors > 0 && <span> &middot; </span>}
            {discoveryData.total_authors > 0 && (
              <span>{discoveryData.total_authors} {discoveryData.total_authors === 1 ? 'author' : 'authors'}</span>
            )}
          </p>
        )}
        {!user && (
          <p className="mt-2 text-sm text-lsc-rose">
            <Link to="/login" className="underline">Sign in</Link> to borrow - it's free, always has been
          </p>
        )}
        <div className="mt-3 flex items-center justify-center gap-4 text-sm flex-wrap">
          {user && (
            <>
              <Link to="/indie/my-borrows" className="text-lsc-rose underline hover:text-lsc-rose/80">
                My Borrows
              </Link>
              <Link to="/indie/saved" className="text-lsc-rose underline hover:text-lsc-rose/80 flex items-center gap-1">
                <Bookmark className="w-3.5 h-3.5" />
                My Saved Books
              </Link>
            </>
          )}
          <Link to="/indie/author/browse" className="text-lsc-rose underline hover:text-lsc-rose/80 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            Browse authors
          </Link>
        </div>
      </div>

      {/* Quick Search -- compact entry point below header */}
      <div ref={heroRef} className="max-w-xl mx-auto">
        <form
          onSubmit={submitSearch}
          className="relative"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, author, or genre..."
            aria-label="Quick search indie ebooks"
            className="w-full pl-9 pr-20 py-2.5 rounded-full border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 text-sm bg-lsc-rose text-white rounded-full hover:bg-lsc-rose/90"
          >
            Search
          </button>
        </form>
      </div>

      {/* Continue reading -- logged-in only, hidden in Quiet Mode */}
      {!quietMode && user && <ContinueReadingRail />}

      {/* Discovery sections -- hidden in Quiet Mode */}
      {!quietMode && (
        discoveryLoading ? (
          <div className="space-y-8 animate-pulse">
            {/* Hero skeleton */}
            <div className="h-64 rounded-xl bg-lsc-cream dark:bg-earth-800" />
            {/* Staff picks skeleton */}
            <div>
              <div className="h-6 w-32 rounded bg-lsc-cream dark:bg-earth-800 mb-4" />
              <div className="flex gap-4 overflow-hidden">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-[200px] flex-shrink-0 rounded-xl bg-lsc-cream dark:bg-earth-800 h-72" />
                ))}
              </div>
            </div>
            {/* New this week skeleton */}
            <div>
              <div className="h-6 w-36 rounded bg-lsc-cream dark:bg-earth-800 mb-4" />
              <div className="flex gap-4 overflow-hidden">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="w-[180px] flex-shrink-0 rounded-xl bg-lsc-cream dark:bg-earth-800 h-64" />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Featured Book Hero */}
            {featuredBook && (
              <FeaturedBookHero
                book={featuredBook}
                onBookClick={(slug) => navigate(`/indie/book/${slug}`)}
              />
            )}

            {/* Staff Picks */}
            <StaffPicksSection
              books={staffPicks}
              onBookClick={(slug) => navigate(`/indie/book/${slug}`)}
            />

            {/* New This Week */}
            <NewThisWeekSection
              books={newArrivals}
              onBookClick={(slug) => navigate(`/indie/book/${slug}`)}
            />

            {/* Just Became Available -- shows only when there are recent returns */}
            {justAvailable && justAvailable.length > 0 && (
              <JustAvailableSection books={justAvailable} />
            )}

            {/* Upcoming author events -- shows when indie authors have events */}
            {upcomingEvents && upcomingEvents.length > 0 && (
              <UpcomingEventsRail events={upcomingEvents} />
            )}

            {/* Public patron-made reading lists */}
            {publicLists && publicLists.length > 0 && (
              <PublicListsRail lists={publicLists} />
            )}
          </>
        )
      )}

      {/* Author Spotlight -- hidden in Quiet Mode */}
      {!quietMode && featuredAuthor && (
        <AuthorSpotlight author={featuredAuthor} />
      )}

      {/* Coming Soon / Preorders -- hidden in Quiet Mode */}
      {!quietMode && preorderData && preorderData.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-category-600 dark:text-category-400" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Coming Soon
            </h2>
            <span className="text-xs px-2 py-0.5 bg-category-100 text-category-700 dark:bg-category-900 dark:text-category-200 rounded-full">
              Place a hold now
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {preorderData.map((preorder) => (
              <div
                key={preorder.ebook_id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow border border-category-100 dark:border-category-900/30"
              >
                <div className="flex gap-3">
                  <div className="w-16 h-24 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {preorder.cover_url ? (
                      <img
                        src={preorder.cover_url}
                        alt={`Cover of ${preorder.title}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none'
                        }}
                      />
                    ) : (
                      <BookOpen className="w-6 h-6 text-category-400/50" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif font-semibold text-sm text-lsc-dark dark:text-lsc-cream truncate" title={preorder.title}>
                      {preorder.title}
                    </h3>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      by {preorder.author_pen_name}
                    </p>
                    {preorder.release_date && (
                      <p className="text-xs text-category-600 dark:text-category-400 mt-1 flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {parseDate(preorder.release_date)?.toLocaleDateString() ?? '-'}
                      </p>
                    )}
                    {preorder.hold_count >= COLLECTOR_CARD_THRESHOLD ? (
                      <p className="text-xs text-status-success-700 dark:text-status-success-300 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        Collector card unlocked ({preorder.hold_count} holds)
                      </p>
                    ) : (
                      <div className="mt-1.5">
                        <div className="flex items-center justify-between text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-0.5">
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" aria-hidden="true" />
                            {preorder.hold_count} of {COLLECTOR_CARD_THRESHOLD} holds
                          </span>
                          <span className="text-[10px] uppercase tracking-wide text-lsc-rose">
                            Card unlocks at {COLLECTOR_CARD_THRESHOLD}
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full rounded-full bg-lsc-cream dark:bg-earth-700 overflow-hidden"
                          role="progressbar"
                          aria-valuenow={preorder.hold_count}
                          aria-valuemin={0}
                          aria-valuemax={COLLECTOR_CARD_THRESHOLD}
                          aria-label={`${preorder.hold_count} of ${COLLECTOR_CARD_THRESHOLD} holds toward Collector Series card for ${preorder.title}`}
                        >
                          <div
                            className="h-full bg-lsc-rose transition-all"
                            style={{
                              width: `${Math.min(100, (preorder.hold_count / COLLECTOR_CARD_THRESHOLD) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={preorder.description}>
                  {preorder.description}
                </p>
                {user ? (
                  <button
                    onClick={() => preorderHoldMutation.mutate(preorder.ebook_id)}
                    disabled={preorderHoldMutation.isPending}
                    className="mt-3 w-full px-3 py-1.5 text-sm bg-category-600 text-white rounded-lg hover:bg-category-700 disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    {preorderHoldMutation.isPending ? (
                      <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                    ) : (
                      <Bell className="w-3 h-3" />
                    )}
                    {t('indie.placeHold')}
                  </button>
                ) : (
                  <Link
                    to={`/login?next=${encodeURIComponent('/indie')}`}
                    className="mt-3 w-full px-3 py-1.5 text-sm border border-category-600 text-category-700 dark:text-category-200 rounded-lg hover:bg-category-50 dark:hover:bg-category-900/30 flex items-center justify-center gap-1"
                    aria-label={`Sign in to place a hold on ${preorder.title}`}
                  >
                    <Bell className="w-3 h-3" />
                    Sign in to place a hold
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collector Series Promo -- hidden in Quiet Mode */}
      {!quietMode && <div className="bg-gradient-to-br from-earth-900 to-earth-800 rounded-xl overflow-hidden shadow-lg">
        <div className="flex flex-col md:flex-row items-center gap-6 p-6 md:p-8">
          <div className="flex-shrink-0 w-full md:w-auto flex justify-center">
            <img
              src="/images/indie/direct-submission-spell.webp"
              loading="lazy"
              decoding="async"
              alt="L30 Collector Series - Sample trading card featuring indie author Margaux Vane"
              className="rounded-lg shadow-lg max-h-72 object-contain"
            />
          </div>
          <div className="text-center md:text-left">
            <p className="text-lsc-rose text-sm font-semibold uppercase tracking-wider mb-1">
              L30 Collector Series
              <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-lsc-cream/15 text-lsc-cream/90 text-[0.65rem] font-semibold tracking-normal align-middle normal-case">Coming Soon</span>
            </p>
            <h2 className="text-2xl font-serif font-bold text-lsc-cream mb-3">
              Your Story Deserves a Card
            </h2>
            <p className="text-lsc-cream/80 mb-4 max-w-md">
              When {COLLECTOR_CARD_THRESHOLD} patrons preorder a title, we print a limited-edition collector card.
              Serialized, beautifully designed, and numbered to your library.
            </p>
            {/* How it works steps */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 mb-5 max-w-md">
              <div className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1 flex-1">
                <div className="p-2 bg-lsc-cream/10 rounded-full">
                  <BookOpen className="w-4 h-4 text-lsc-rose" />
                </div>
                <span className="text-xs text-lsc-cream/70">List your eBook</span>
              </div>
              <div className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1 flex-1">
                <div className="p-2 bg-lsc-cream/10 rounded-full">
                  <Users className="w-4 h-4 text-lsc-rose" />
                </div>
                <span className="text-xs text-lsc-cream/70">{COLLECTOR_CARD_THRESHOLD} patrons preorder</span>
              </div>
              <div className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1 flex-1">
                <div className="p-2 bg-lsc-cream/10 rounded-full">
                  <Sparkles className="w-4 h-4 text-lsc-rose" />
                </div>
                <span className="text-xs text-lsc-cream/70">We print your card</span>
              </div>
            </div>
            <Link
              to="/indie/author/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 font-medium"
            >
              <ShieldCheck className="w-4 h-4" />
              Become an Indie Author
            </Link>
          </div>
        </div>
      </div>}

      {/* Search */}
      <div ref={browseRef} />
      <form onSubmit={submitSearch} role="search" aria-label={t('aria.indieCatalog.searchIndieEbooks')} className="max-w-2xl mx-auto">
        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('placeholder.indieCatalog.searchIndieEbooks')}
              aria-label={t('aria.indieCatalog.searchIndieEbooks')}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
          <button
            type="submit"
            className="px-3 sm:px-6 py-3 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 shrink-0"
          >
            Search
          </button>
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCWPrefs(!showCWPrefs)}
                aria-label="Content warning preferences"
                className="px-3 py-3 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800 flex items-center gap-1"
              >
                <Settings className="w-5 h-5" />
                {(contentPrefs?.hidden_warnings?.length || 0) > 0 && (
                  <span className="text-xs bg-lsc-rose text-white px-1.5 rounded-full">
                    {contentPrefs?.hidden_warnings?.length}
                  </span>
                )}
              </button>
              {showCWPrefs && (
                <div className="absolute right-0 top-full mt-2 z-50">
                  <ContentPreferencesPanel onClose={() => setShowCWPrefs(false)} />
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-label={showFilters ? 'Hide filters' : 'Show filters'}
            className={clsx(
              'px-4 py-3 rounded-xl border flex items-center gap-2',
              showFilters
                ? 'bg-lsc-rose text-white border-lsc-rose'
                : 'border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream'
            )}
          >
            <Filter className="w-5 h-5" />
            {hasFilters && (
              <span className="bg-lsc-white dark:bg-earth-800 text-lsc-rose text-xs px-1.5 rounded-full">
                {(selectedGenre ? 1 : 0) + (selectedRating ? 1 : 0)}
              </span>
            )}
          </button>
        </div>
      </form>


      {/* Genre Quick Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 max-w-2xl mx-auto scrollbar-thin" role="group" aria-label="Filter by genre">
        {GENRE_CHIPS.map((chip) => (
          <button
            key={chip.label}
            onClick={() => updateParams({ genre: chip.value, page: '' })}
            className={clsx(
              'px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
              selectedGenre === chip.value
                ? 'bg-lsc-rose text-white'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/20'
            )}
            aria-pressed={selectedGenre === chip.value}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="max-w-2xl mx-auto bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Filters</h3>
            {hasFilters && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-lsc-rose hover:underline flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-lsc-dark dark:text-lsc-cream">
                Genre
              </label>
              <select
                value={selectedGenre}
                onChange={(e) => updateParams({ genre: e.target.value, page: '' })}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800"
              >
                <option value="">All Genres</option>
                {GENRES.map((genre) => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-lsc-dark dark:text-lsc-cream">
                Content Rating
              </label>
              <select
                value={selectedRating}
                onChange={(e) => updateParams({ rating: e.target.value, page: '' })}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800"
              >
                <option value="">All Ratings</option>
                <option value="e">All Ages (E)</option>
                <option value="pg">Parental Guidance (PG)</option>
                <option value="pg13">Teen (PG-13)</option>
                <option value="r">Mature (R)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      )}

      {error && (
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-status-danger-500" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
            Unable to load eBooks right now.
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Please refresh the page or try again in a few minutes.
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="sr-only">Browse eBooks</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70" aria-live="polite">
              {data.total === 0
                ? 'No eBooks found'
                : `Showing ${data.items.length} of ${data.total} eBooks`}
              {(contentPrefs?.hidden_warnings?.length || 0) > 0 && (
                <span className="ml-2 text-xs text-status-warning-600 dark:text-status-warning-400">Filtering active</span>
              )}
            </p>
            <select
              value={selectedSort}
              onChange={(e) => updateParams({ sort: e.target.value, page: '' })}
              aria-label="Sort books by"
              className="px-3 py-1.5 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="newest">Newest</option>
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="title">Title A-Z</option>
            </select>
          </div>

          {data.items.length > 0 ? (
            <div className="grid gap-4">
              {data.items.map((ebook) => (
                <EbookCard
                  key={ebook.id}
                  ebook={ebook}
                  onBorrow={(id) => borrowMutation.mutate(id)}
                  onJoinWaitlist={(id) => waitlistMutation.mutate(id)}
                  onPlaceHold={(id) => preorderHoldMutation.mutate(id)}
                  isBorrowing={borrowMutation.isPending || waitlistMutation.isPending || preorderHoldMutation.isPending}
                  flaggedWarnings={contentPrefs?.flagged_warnings || []}
                  hiddenWarnings={contentPrefs?.hidden_warnings || []}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/60" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                No indie eBooks found. Try adjusting your filters.
              </p>
            </div>
          )}

          {/* Pagination */}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => updateParams({ page: String(Math.max(1, page - 1)) })}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Page {page} of {data.pages}
              </span>
              <button
                onClick={() => updateParams({ page: String(Math.min(data.pages, page + 1)) })}
                disabled={page === data.pages}
                className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  
  )
}
