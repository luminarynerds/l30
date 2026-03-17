/**
 * Featured Book Hero Banner
 * Staff-controlled hero banner for a featured indie ebook on the catalog page.
 * Mirrors FeaturedEventHero design pattern.
 */

import { BookOpen, Star, Users, BookMarked } from 'lucide-react'
import type { BookCard } from '@/api/indie-api'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { getRatingInfo } from '@/utils/content-ratings'
import ShareButton from '@/components/ShareButton'

interface FeaturedBookHeroProps {
  book: BookCard
  onBookClick: (slug: string) => void
}

/** Convert snake_case genre to Title Case: "literary_fiction" -> "Literary Fiction" */
function formatGenre(genre: string): string {
  return genre
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Render filled/empty stars for a rating out of 5 */
function StarRating({ rating }: { rating: number }): React.ReactElement {
  const rounded = Math.round(rating * 2) / 2
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i <= rounded
              ? 'text-yellow-400 fill-yellow-400'
              : 'text-cream-500'
          }`}
          aria-hidden="true"
        />
      ))}
      <span className="ml-1 text-sm text-cream-200">{rating.toFixed(1)}</span>
    </span>
  )
}

export default function FeaturedBookHero({
  book,
  onBookClick,
}: FeaturedBookHeroProps): React.ReactElement {
  const { shouldHideFOMO } = useNeurodivergentUX()
  const ratingInfo = getRatingInfo(book.content_rating)
  const isAvailable = book.available_copies > 0

  return (
    <section
      aria-label={`Featured book: ${book.title} by ${book.author_pen_name}`}
      className="relative mb-8 overflow-hidden rounded-2xl bg-earth-800 dark:bg-earth-900"
    >
      {/* Content */}
      <div className="relative z-10 flex flex-col gap-6 p-6 md:flex-row md:items-center md:gap-8 md:p-8 lg:p-10">
        {/* Book Cover */}
        <div className="flex-shrink-0 self-center md:self-start">
          <div className="w-48 h-64 rounded-lg shadow-xl overflow-hidden bg-earth-700 flex items-center justify-center">
            {book.cover_url ? (
              <img
                src={book.cover_url}
                alt={`Cover of ${book.title}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            ) : (
              <BookOpen className="w-12 h-12 text-cream-400/50" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-3 min-w-0">
          {/* Top row: badges */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Featured badge */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lsc-orange px-3 py-1 text-xs font-bold text-white">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              Featured
            </span>

            {/* Genre badge */}
            {book.genre && (
              <span className="rounded-full bg-cream-50/10 px-3 py-1 text-xs font-medium text-cream-200">
                {formatGenre(book.genre)}
              </span>
            )}

            {/* Content rating badge */}
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${ratingInfo.color}`}>
              {ratingInfo.label}
            </span>
          </div>

          {/* Title */}
          <h2
            className="max-w-2xl cursor-pointer text-2xl font-serif font-bold text-cream-50 md:text-3xl"
            onClick={() => onBookClick(book.slug)}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onBookClick(book.slug)
              }
            }}
            tabIndex={0}
            role="link"
          >
            {book.title}
          </h2>

          {/* Author */}
          <p className="text-sm text-cream-200">
            by{' '}
            <span className="font-medium text-lsc-orange-light hover:underline cursor-pointer">
              {book.author_pen_name}
            </span>
          </p>

          {/* Rating + Reader count */}
          <div className="flex flex-wrap items-center gap-4">
            {book.average_rating !== null && book.average_rating > 0 && (
              <StarRating rating={book.average_rating} />
            )}
            {!shouldHideFOMO && book.total_borrows > 0 && (
              <span className="flex items-center gap-1.5 text-sm text-cream-200">
                <Users className="h-4 w-4 text-cream-300" aria-hidden="true" />
                {book.total_borrows} reader{book.total_borrows === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {/* Description */}
          {book.description && (
            <p className="max-w-2xl text-sm leading-relaxed text-cream-300 line-clamp-2">
              {book.description}
            </p>
          )}

          {/* Actions row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {/* Borrow / Unavailable CTA */}
            {isAvailable ? (
              <button
                onClick={() => onBookClick(book.slug)}
                className="inline-flex items-center gap-2 rounded-xl bg-lsc-orange px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lsc-orange/90 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 focus:ring-offset-earth-800"
              >
                <BookMarked className="h-4 w-4" aria-hidden="true" />
                Borrow
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-xl bg-cream-50/10 border-2 border-cream-300/30 px-5 py-2.5 text-sm font-semibold text-cream-300">
                Unavailable
              </span>
            )}

            {/* Share button */}
            <ShareButton
              resourceType="book"
              resourceId={book.id}
              title={book.title}
              author={book.author_pen_name}
              {...(book.description ? { description: book.description } : {})}
              {...(book.cover_url ? { imageUrl: book.cover_url } : {})}
              variant="compact"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
