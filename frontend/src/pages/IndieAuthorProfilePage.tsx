/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Public Author Page
 * Lists every indie title by a given author. Authorship in the owned catalog
 * is keyed on pen name (there is no per-author profile record), so the route
 * param is the URL-encoded pen name and books are matched exactly against it.
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Calendar,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import { getRatingInfo } from '@/utils/content-ratings'
import { getPublicAuthorBooks, type BookCard as BookCardType } from '@/api/indie-catalog-api'
import { useBranding } from '@/contexts/BrandingContext'

function BookCard({ book }: { book: BookCardType }): React.ReactElement {
  const ratingInfo = getRatingInfo(book.content_rating)
  const isAvailable = book.available_copies > 0

  return (
    <Link
      to={`/indie/book/${book.slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow block h-full"
    >
      <div className="flex gap-4">
        <div className="w-20 h-28 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={`Cover of ${book.title}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-8 h-8 text-lsc-rose/50" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={book.title}>
            {book.title}
          </h3>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {book.genre && (
              <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 rounded">
                {formatGenre(book.genre)}
              </span>
            )}
            {book.content_rating && book.content_rating !== 'unrated' && (
              <span
                className={clsx('text-xs px-2 py-1 rounded', ratingInfo.color)}
                title={ratingInfo.description}
                aria-label={ratingInfo.description}
              >
                {ratingInfo.label}
              </span>
            )}
            {isAvailable ? (
              <span className="text-xs px-2 py-1 bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200 rounded flex items-center gap-1">
                <CheckCircle className="w-3 h-3" aria-hidden="true" />
                Available
              </span>
            ) : (
              <span className="text-xs px-2 py-1 bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Waitlist
              </span>
            )}
          </div>

          {book.description && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-3 line-clamp-2" title={book.description}>
              {book.description}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

export default function IndieAuthorProfilePage(): React.ReactElement {
  const branding = useBranding()
  const { slug } = useParams<{ slug: string }>()
  // The route param is the URL-encoded pen name; react-router has already decoded it.
  const penName = slug ?? ''

  const { data: books, isLoading, error } = useQuery({
    queryKey: ['indie-author-books', penName],
    queryFn: () => getPublicAuthorBooks(penName),
    enabled: !!penName,
  })

  useEffect(() => {
    if (penName) {
      document.title = `${penName} | Indie Author`
    }
    return () => {
      document.title = branding.library_name
    }
  }, [penName, branding.library_name])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" aria-label="Loading author" />
      </div>
    )
  }

  if (error || !books || books.length === 0) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-status-danger-500" aria-hidden="true" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          No books found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          {penName
            ? `We couldn't find any indie titles by ${penName}.`
            : 'This author page is no longer available.'}
        </p>
        <Link to="/indie" className="text-lsc-rose hover:underline">
          Browse indie books
        </Link>
      </div>
    )
  }

  const bookCount = books.length
  const initial = penName.trim().charAt(0).toUpperCase() || '?'

  const genres = Array.from(
    new Set(books.map((b) => b.genre).filter((g): g is string => !!g)),
  ).sort((a, b) => a.localeCompare(b))

  const years = books
    .map((b) => b.publication_year)
    .filter((y): y is number => y != null)
  const minYear = years.length ? Math.min(...years) : null
  const maxYear = years.length ? Math.max(...years) : null
  const publishedSpan =
    minYear == null ? null : minYear === maxYear ? `${minYear}` : `${minYear}–${maxYear}`

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        <Link to="/indie" className="hover:text-lsc-rose hover:underline">Indie Books</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <Link to="/indie/author/browse" className="hover:text-lsc-rose hover:underline">Authors</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-lsc-dark dark:text-lsc-cream">{penName}</span>
      </nav>

      {/* Author Header */}
      <div className="bg-gradient-to-r from-lsc-rose/10 to-lsc-cream dark:from-lsc-rose/20 dark:to-earth-800 rounded-xl p-6 md:p-8">
        <div className="flex items-center gap-5">
          <div
            aria-hidden="true"
            className="w-20 h-20 rounded-full bg-lsc-rose text-lsc-white flex items-center justify-center flex-shrink-0"
          >
            <span className="text-3xl font-serif font-bold">{initial}</span>
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {penName}
            </h1>
            <p className="mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                {bookCount} {bookCount === 1 ? 'title' : 'titles'} in the indie collection
              </span>
              {publishedSpan && (
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  Published {publishedSpan}
                </span>
              )}
            </p>
          </div>
        </div>

        {genres.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Writes in:</span>
            {genres.map((g) => (
              <span
                key={g}
                className="text-xs px-2.5 py-1 bg-lsc-white/70 dark:bg-earth-800/70 text-lsc-dark/80 dark:text-lsc-cream/80 rounded-full"
              >
                {formatGenre(g)}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Books */}
      <section aria-labelledby="author-books-heading">
        <h2 id="author-books-heading" className="sr-only">Titles by {penName}</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 list-none p-0 m-0">
          {books.map((book) => (
            <li key={book.id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
