/**
 * Indie Ebook Catalog Page
 * Browse and borrow indie ebooks from local authors
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  BookOpen,
  Loader2,
  Star,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Filter,
  X,
  User,
  BookMarked,
  ShieldCheck,
  Heart,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  browseIndieCatalog,
  borrowEbook,
  joinWaitlist,
  generateSlug,
  getDiscoveryPage,
  type IndieEbookPublic,
  type ContentRating,
} from '@/api/indie-api'
import FeaturedBookHero from '@/components/indie/FeaturedBookHero'
import StaffPicksSection from '@/components/indie/StaffPicksSection'
import NewThisWeekSection from '@/components/indie/NewThisWeekSection'
import ShareButton from '@/components/ShareButton'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

import { getRatingInfo } from '@/utils/content-ratings'

function formatGenre(genre: string): string {
  return genre
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const GENRES = [
  'Fiction',
  'Non-Fiction',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Fantasy',
  'Thriller',
  'Horror',
  'Historical',
  'Biography',
  'Self-Help',
  'Poetry',
  'Local History',
  'Other',
]

function EbookCard({ ebook, onBorrow, onJoinWaitlist, isBorrowing }: {
  ebook: IndieEbookPublic
  onBorrow: (id: number) => void
  onJoinWaitlist: (id: number) => void
  isBorrowing: boolean
}): React.ReactElement {
  const { user } = useAuth()
  const { settings } = useAccessibility()
  const isAvailable = ebook.available_copies > 0
  const ratingInfo = getRatingInfo(ebook.content_rating)

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow">
      <div className="flex gap-4">
        {/* Cover Image */}
        <div className="w-20 h-28 bg-brand-cream dark:bg-brand-surface rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          {ebook.cover_url ? (
            <img
              src={ebook.cover_url}
              alt={`Cover of ${ebook.title}`}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            <BookOpen className="w-8 h-8 text-brand-accent/50" aria-hidden="true" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream truncate">
                {ebook.title}
              </h3>
              <Link
                to={`/indie/author/${generateSlug(ebook.author_pen_name, ebook.author_id)}`}
                className="text-sm text-brand-accent hover:underline"
              >
                by {ebook.author_pen_name}
              </Link>
            </div>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {ebook.genre && (
              <span className="text-xs px-2 py-1 bg-brand-cream dark:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/80 rounded">
                {formatGenre(ebook.genre)}
              </span>
            )}
            <span className={clsx('text-xs px-2 py-1 rounded', ratingInfo.color)}>
              {ratingInfo.label}
            </span>
            {isAvailable ? (
              <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200 rounded flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Available
              </span>
            ) : (
              <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Waitlist
              </span>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
            {ebook.average_rating && (
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500 dark:text-yellow-400 fill-yellow-500 dark:fill-yellow-400" />
                {ebook.average_rating.toFixed(1)} ({ebook.rating_count})
              </span>
            )}
            {!settings.noFOMO && ebook.total_borrows > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {ebook.total_borrows} readers
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {ebook.borrow_duration_days} days
            </span>
          </div>

          {/* Description */}
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2 line-clamp-2">
            {ebook.description}
          </p>

          {/* Content Warnings */}
          {ebook.content_warnings.length > 0 && (
            <div className="mt-2 flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>CW: {ebook.content_warnings.slice(0, 2).join(', ')}</span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/indie/book/${generateSlug(ebook.title, ebook.id)}`}
              className="text-sm text-brand-accent hover:underline"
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
            {user && (
              <>
                {isAvailable ? (
                  <button
                    onClick={() => onBorrow(ebook.id)}
                    disabled={isBorrowing}
                    className="ml-auto px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-1"
                  >
                    {isBorrowing ? (
                      <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                    ) : (
                      <BookMarked className="w-3 h-3" />
                    )}
                    Borrow
                  </button>
                ) : (
                  <button
                    onClick={() => onJoinWaitlist(ebook.id)}
                    disabled={isBorrowing}
                    className="ml-auto px-3 py-1.5 text-sm border border-brand-accent text-brand-accent rounded-lg hover:bg-brand-accent/10 disabled:opacity-50"
                  >
                    Join Waitlist
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function IndieCatalogPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: discoveryData } = useQuery({
    queryKey: ['indie-discovery'],
    queryFn: getDiscoveryPage,
  })
  const featuredBook = discoveryData?.featured?.[0]
  const staffPicks = discoveryData?.staff_picks || []
  const newArrivals = discoveryData?.new_arrivals || []

  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [selectedGenre, setSelectedGenre] = useState('')
  const [selectedRating, setSelectedRating] = useState<ContentRating | ''>('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-catalog', submittedQuery, selectedGenre, selectedRating, page],
    queryFn: () => {
      const params: Parameters<typeof browseIndieCatalog>[0] = { page, per_page: 20 }
      if (submittedQuery) params.q = submittedQuery
      if (selectedGenre) params.genre = selectedGenre
      if (selectedRating) params.content_rating = selectedRating
      return browseIndieCatalog(params)
    },
  })

  const borrowMutation = useMutation({
    mutationFn: borrowEbook,
    onSuccess: (data) => {
      toast.success(`Successfully borrowed "${data.ebook_title}"!`)
      queryClient.invalidateQueries({ queryKey: ['indie-catalog'] })
      queryClient.invalidateQueries({ queryKey: ['active-borrows'] })
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Failed to borrow ebook')
    },
  })

  const waitlistMutation = useMutation({
    mutationFn: joinWaitlist,
    onSuccess: (data) => {
      toast.success(`Added to waitlist for "${data.ebook_title}" (position ${data.position})`)
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Failed to join waitlist')
    },
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    setPage(1)
  }

  const handleClearFilters = () => {
    setSelectedGenre('')
    setSelectedRating('')
    setPage(1)
  }

  const hasFilters = selectedGenre || selectedRating

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Heart className="w-6 h-6 text-brand-accent" />
          <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Local Authors, Local Stories
          </h1>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-2xl mx-auto">
          Ebooks written by people from around here. Your neighbor might be a novelist.
          (Okay, probably not Greg from the hardware store. But you never know.)
        </p>
        {!user && (
          <p className="mt-2 text-sm text-brand-accent">
            <Link to="/login" className="underline">Sign in</Link> to borrow - it's free, always has been
          </p>
        )}
      </div>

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

      {/* Become an Author CTA */}
      <div className="bg-gradient-to-r from-brand-accent/10 to-brand-cream dark:from-brand-accent/20 dark:to-earth-800 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-brand-accent/20 rounded-full">
            <User className="w-6 h-6 text-brand-accent" />
          </div>
          <div>
            <h2 className="font-semibold text-brand-dark dark:text-brand-cream">Got a book in you?</h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Share your stories with folks who actually know your name
            </p>
          </div>
        </div>
        <Link
          to="/indie/author/register"
          className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 flex items-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          Join Our Authors
        </Link>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search indie ebooks..."
              aria-label="Search indie ebooks"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              'px-4 py-3 rounded-xl border flex items-center gap-2',
              showFilters
                ? 'bg-brand-accent text-white border-brand-accent'
                : 'border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream'
            )}
          >
            <Filter className="w-5 h-5" />
            {hasFilters && (
              <span className="bg-white dark:bg-earth-800 text-brand-accent text-xs px-1.5 rounded-full">
                {(selectedGenre ? 1 : 0) + (selectedRating ? 1 : 0)}
              </span>
            )}
          </button>
        </div>
      </form>

      {/* Filters */}
      {showFilters && (
        <div className="max-w-2xl mx-auto bg-brand-cream dark:bg-earth-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Filters</h3>
            {hasFilters && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-brand-accent hover:underline flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-brand-dark dark:text-brand-cream">
                Genre
              </label>
              <select
                value={selectedGenre}
                onChange={(e) => {
                  setSelectedGenre(e.target.value)
                  setPage(1)
                }}
                className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800"
              >
                <option value="">All Genres</option>
                {GENRES.map((genre) => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-brand-dark dark:text-brand-cream">
                Content Rating
              </label>
              <select
                value={selectedRating}
                onChange={(e) => {
                  setSelectedRating(e.target.value as ContentRating | '')
                  setPage(1)
                }}
                className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800"
              >
                <option value="">All Ratings</option>
                <option value="general">All Ages</option>
                <option value="teen">Teen (13+)</option>
                <option value="mature">Mature (18+)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      )}

      {error && (
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-2">
            Unable to load ebooks right now.
          </p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
            Please refresh the page or try again in a few minutes. If the problem continues, call (555) 867-5309.
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              {data.total === 0
                ? 'No ebooks found'
                : `Showing ${data.items.length} of ${data.total} ebooks`}
            </p>
          </div>

          {data.items.length > 0 ? (
            <div className="grid gap-4">
              {data.items.map((ebook) => (
                <EbookCard
                  key={ebook.id}
                  ebook={ebook}
                  onBorrow={(id) => borrowMutation.mutate(id)}
                  onJoinWaitlist={(id) => waitlistMutation.mutate(id)}
                  isBorrowing={borrowMutation.isPending || waitlistMutation.isPending}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-brand-dark/30 dark:text-brand-cream/30" />
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                No indie ebooks found. Try adjusting your filters.
              </p>
            </div>
          )}

          {/* Pagination */}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Page {page} of {data.pages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 disabled:opacity-50"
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
