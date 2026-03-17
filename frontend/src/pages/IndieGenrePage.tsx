/**
 * Genre/Category Page
 * SEO-friendly page for browsing books by genre
 */
import { useState, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Star,
  Users,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle,
  Filter,
  ChevronRight,
  Rss,
  Tag,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import {
  getGenrePage,
  getGenreList,
  getRssFeedUrl,
  type BookCard as BookCardType,
  type ContentRating,
} from '@/api/indie-api'

const CONTENT_RATING_LABELS: Record<ContentRating, { label: string; color: string }> = {
  general: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  teen: { label: '13+', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  mature: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
}

function BookCard({ book }: { book: BookCardType }): React.ReactElement {
  const ratingInfo = CONTENT_RATING_LABELS[book.content_rating] ?? { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' }
  const isAvailable = book.available_copies > 0

  return (
    <Link
      to={`/indie/book/${book.slug}`}
      className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow block"
    >
      <div className="flex gap-4">
        <div className="w-20 h-28 bg-brand-cream dark:bg-brand-surface rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={`Cover of ${book.title}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-8 h-8 text-brand-accent/50" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream truncate">
            {book.title}
          </h3>
          <p className="text-sm text-brand-accent truncate">by {book.author_pen_name}</p>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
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

          <div className="flex items-center gap-4 mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
            {book.average_rating && (
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                {book.average_rating.toFixed(1)} ({book.rating_count})
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {book.total_borrows} borrows
            </span>
          </div>

          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2 line-clamp-2">
            {book.description}
          </p>
        </div>
      </div>
    </Link>
  )
}

export default function IndieGenrePage(): React.ReactElement {
  const { genre } = useParams<{ genre: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1', 10)
  const sort = (searchParams.get('sort') || 'popular') as 'popular' | 'new' | 'rating'

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-genre', genre, page, sort],
    queryFn: () => getGenrePage(genre!, { page, sort }),
    enabled: !!genre,
  })

  const { data: allGenres } = useQuery({
    queryKey: ['indie-genres'],
    queryFn: getGenreList,
  })

  const handleSortChange = (newSort: 'popular' | 'new' | 'rating') => {
    setSearchParams({ sort: newSort, page: '1' })
  }

  const handlePageChange = (newPage: number) => {
    setSearchParams({ sort, page: newPage.toString() })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          Genre Not Found
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          This genre may not exist or has no available books.
        </p>
        <Link to="/indie/discover" className="text-brand-accent hover:underline">
          Browse all genres
        </Link>
      </div>
    )
  }

  // Set page title
  useEffect(() => {
    if (data) {
      document.title = `${data.genre} Books | Indie Ebooks`
    }
    return () => { document.title = 'LSC Library' }
  }, [data])

  return (
    <div className="max-w-5xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          <Link to="/indie" className="hover:text-brand-accent hover:underline">Indie Books</Link>
          <span className="mx-2">/</span>
          <Link to="/indie/discover" className="hover:text-brand-accent hover:underline">Discover</Link>
          <span className="mx-2">/</span>
          <span className="text-brand-dark dark:text-brand-cream">{data.genre}</span>
        </nav>

        {/* Header */}
        <div className="bg-gradient-to-r from-brand-accent/10 to-brand-cream dark:from-brand-accent/20 dark:to-earth-800 rounded-xl p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Tag className="w-8 h-8 text-brand-accent" />
                <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  {data.genre}
                </h1>
              </div>
              {data.description && (
                <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-xl">
                  {data.description}
                </p>
              )}
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-2">
                {data.total} {data.total === 1 ? 'book' : 'books'} available
              </p>
            </div>
            <a
              href={getRssFeedUrl(data.genre)}
              className="p-2 border border-brand-border dark:border-earth-700 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-800"
              title="RSS Feed"
            >
              <Rss className="w-5 h-5 text-orange-500" />
            </a>
          </div>

          {/* Related Genres */}
          {data.related_genres.length > 0 && (
            <div className="mt-4 pt-4 border-t border-brand-border/50 dark:border-earth-700">
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mr-2">Related:</span>
              {data.related_genres.map((related, i) => (
                <span key={related}>
                  <Link
                    to={`/indie/genre/${encodeURIComponent(related)}`}
                    className="text-sm text-brand-accent hover:underline"
                  >
                    {related}
                  </Link>
                  {i < data.related_genres.length - 1 && (
                    <span className="text-brand-dark/40 dark:text-brand-cream/70 mx-2">·</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sort Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Sort by:</span>
            <div className="flex gap-1">
              {[
                { value: 'popular', label: 'Popular' },
                { value: 'new', label: 'Newest' },
                { value: 'rating', label: 'Top Rated' },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleSortChange(option.value as unknown)}
                  className={clsx(
                    'px-3 py-1.5 text-sm rounded-lg transition-colors',
                    sort === option.value
                      ? 'bg-brand-accent text-white'
                      : 'bg-brand-cream dark:bg-earth-800 hover:bg-brand-accent/20'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Books Grid */}
        {data.books.length > 0 ? (
          <div className="grid gap-4">
            {data.books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-brand-cream/50 dark:bg-earth-800 rounded-xl">
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-brand-dark/30 dark:text-brand-cream/30" />
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              No books found in this genre yet.
            </p>
          </div>
        )}

        {/* Pagination */}
        {data.pages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => handlePageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Page {page} of {data.pages}
            </span>
            <button
              onClick={() => handlePageChange(Math.min(data.pages, page + 1))}
              disabled={page === data.pages}
              className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}

        {/* Other Genres Sidebar */}
        {allGenres && allGenres.length > 0 && (
          <section className="bg-brand-cream/50 dark:bg-earth-800 rounded-xl p-6">
            <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Browse Other Genres
            </h2>
            <div className="flex flex-wrap gap-2">
              {allGenres
                .filter((g) => g.name !== data.genre)
                .map((g) => (
                  <Link
                    key={g.name}
                    to={`/indie/genre/${encodeURIComponent(g.name)}`}
                    className="px-3 py-1.5 bg-brand-white dark:bg-earth-700 rounded-lg text-sm hover:bg-brand-accent/20 transition-colors"
                  >
                    {g.name}
                    <span className="ml-1 text-brand-dark/70 dark:text-brand-cream/70">({g.count})</span>
                  </Link>
                ))}
            </div>
          </section>
        )}
      </div>
  )
}
