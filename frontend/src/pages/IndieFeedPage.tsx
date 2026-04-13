/**
 * Discovery Feed Page
 * Infinite scroll feed for browsing indie books
 */
import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Star,
  Users,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle,
  Filter,
  X,
  Rss,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import {
  getDiscoveryFeed,
  getRssFeedUrl,
  type BookCard as BookCardType,
  type ContentRating,
} from '@/api/indie-api'
import { clean } from '@/lib/utils'
import { formatGenre } from '@/utils/format-utils'

const CONTENT_RATING_LABELS: Record<ContentRating, { label: string; color: string }> = {
  g: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  pg: { label: 'PG', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200' },
  pg13: { label: 'PG-13', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  t: { label: 'Teen', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  m: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
  r: { label: 'R', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200' },
  nc17: { label: 'NC-17', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
  e: { label: 'Everyone', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  e10: { label: '10+', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200' },
  general: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  teen: { label: '13+', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  mature: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
  ao: { label: 'Adults Only', color: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200' },
  explicit: { label: 'Explicit', color: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200' },
  clean: { label: 'Clean', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  unrated: { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' },
  not_rated: { label: 'Not Rated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' },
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
]

function BookCard({ book }: { book: BookCardType }): React.ReactElement {
  const ratingInfo = CONTENT_RATING_LABELS[book.content_rating] ?? { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' }
  const isAvailable = book.available_copies > 0

  return (
    <Link
      to={`/indie/book/${book.slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-lg transition-all overflow-hidden group"
    >
      {/* Cover */}
      <div className="aspect-[2/3] bg-lsc-cream dark:bg-lsc-brown overflow-hidden">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={`Cover of ${book.title}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-lsc-orange/30" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream line-clamp-2" title={book.title}>
            {book.title}
          </h3>
          {isAvailable ? (
            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
          ) : (
            <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
          )}
        </div>

        <p className="text-sm text-lsc-orange truncate mb-2" title={book.author_pen_name}>
          {book.author_pen_name}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          {book.average_rating && (
            <span className="flex items-center gap-1 text-xs">
              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
              {book.average_rating.toFixed(1)}
            </span>
          )}
          <span className={clsx('text-xs px-2 py-0.5 rounded', ratingInfo.color)}>
            {ratingInfo.label}
          </span>
          {book.genre && (
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              {formatGenre(book.genre)}
            </span>
          )}
        </div>

        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={book.description}>
          {book.description}
        </p>

        <div className="flex items-center gap-2 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {book.total_borrows}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function IndieFeedPage(): React.ReactElement {
  const [genre, setGenre] = useState<string>('')
  const [contentRating, setContentRating] = useState<ContentRating | ''>('')
  const [showFilters, setShowFilters] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
  } = useInfiniteQuery({
    queryKey: ['indie-feed', genre, contentRating],
    queryFn: ({ pageParam }) =>
      getDiscoveryFeed(clean({
        cursor: pageParam,
        limit: 20,
        ...(genre ? { genre: genre } : {}),
        ...(contentRating ? { content_rating: contentRating } : {}),
      })),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.length < 20) return undefined
      return lastPage[lastPage.length - 1]?.id
    },
  })

  // Infinite scroll intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]!.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { threshold: 0.1 }
    )

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current)
    }

    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const allBooks = data?.pages.flatMap((page) => page) || []
  const hasFilters = genre || contentRating

  const clearFilters = () => {
    setGenre('')
    setContentRating('')
  }

  // Set page title
  useEffect(() => {
    document.title = 'Browse Indie Books | Discovery Feed'
    return () => { document.title = 'L/30 Community Library' }
  }, [])

  return (
    
    <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Discovery Feed
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Browse and discover indie books
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={clsx(
                'px-4 py-2 rounded-xl flex items-center gap-2 transition-colors',
                showFilters || hasFilters
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-orange/20'
              )}
            >
              <Filter className="w-4 h-4" />
              Filters
              {hasFilters && (
                <span className="bg-white dark:bg-earth-800 text-lsc-orange text-xs px-1.5 rounded-full">
                  {(genre ? 1 : 0) + (contentRating ? 1 : 0)}
                </span>
              )}
            </button>
            <a
              href={getRssFeedUrl(genre || undefined)}
              className="p-2 border border-lsc-border dark:border-earth-700 rounded-xl hover:bg-lsc-cream dark:hover:bg-earth-800"
              title="RSS Feed"
            >
              <Rss className="w-5 h-5 text-orange-500" />
            </a>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Filter Books</h2>
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Clear all
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-lsc-dark dark:text-lsc-cream">
                  Genre
                </label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800"
                >
                  <option value="">All Genres</option>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-lsc-dark dark:text-lsc-cream">
                  Content Rating
                </label>
                <select
                  value={contentRating}
                  onChange={(e) => setContentRating(e.target.value as ContentRating | '')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800"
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

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-16">
            <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Unable to load books. Please refresh the page.
            </p>
          </div>
        )}

        {/* Books Grid */}
        {!isLoading && !error && (
          <>
            {allBooks.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {allBooks.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/60" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  No books found with the selected filters.
                </p>
                {hasFilters && (
                  <button
                    onClick={clearFilters}
                    className="mt-4 text-lsc-orange hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {/* Load More Trigger */}
            <div ref={loadMoreRef} className="h-10 flex items-center justify-center">
              {isFetchingNextPage && (
                <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
              )}
              {!hasNextPage && allBooks.length > 0 && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  You've seen all the books!
                </p>
              )}
            </div>
          </>
        )}
      </div>
  
  )
}
