/**
 * Staff Picks Section
 * Horizontal scrollable row of staff-curated indie book picks.
 * Mirrors HorizontalEventCarousel scroll pattern.
 */

import { useRef, useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Heart, BookOpen, Star } from 'lucide-react'
import type { BookCard } from '@/api/indie-api'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

interface StaffPicksSectionProps {
  books: BookCard[]
  onBookClick: (slug: string) => void
}

const CARD_WIDTH = 200
const GAP = 16
const SCROLL_AMOUNT = (CARD_WIDTH + GAP) * 2

/** Convert snake_case genre to Title Case: "literary_fiction" -> "Literary Fiction" */
function formatGenre(genre: string): string {
  return genre
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Render filled/empty stars for a rating */
function StarRating({ rating }: { rating: number }): React.ReactElement {
  const rounded = Math.round(rating * 2) / 2
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${
            i <= rounded
              ? 'text-yellow-400 fill-yellow-400'
              : 'text-brand-dark/20 dark:text-brand-cream/20'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

function StaffPickCard({
  book,
  onBookClick,
}: {
  book: BookCard
  onBookClick: (slug: string) => void
}): React.ReactElement {
  return (
    <div
      className="flex-shrink-0 w-[200px] bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group"
      role="listitem"
      tabIndex={0}
      aria-label={`${book.title} by ${book.author_pen_name}`}
      onClick={() => onBookClick(book.slug)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onBookClick(book.slug)
        }
      }}
    >
      {/* Cover image */}
      <div className="h-52 bg-brand-cream dark:bg-earth-700 flex items-center justify-center overflow-hidden">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={`Cover of ${book.title}`}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none'
            }}
          />
        ) : (
          <BookOpen className="w-10 h-10 text-brand-accent/40" aria-hidden="true" />
        )}
      </div>

      {/* Card content */}
      <div className="p-3">
        {/* Title */}
        <h3 className="font-serif font-semibold text-sm text-brand-dark dark:text-brand-cream line-clamp-2 leading-snug mb-1">
          {book.title}
        </h3>

        {/* Author */}
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 truncate mb-1.5">
          by {book.author_pen_name}
        </p>

        {/* Star rating */}
        {book.average_rating !== null && book.average_rating > 0 && (
          <div className="mb-1.5">
            <StarRating rating={book.average_rating} />
          </div>
        )}

        {/* Genre badge */}
        {book.genre && (
          <span className="inline-block text-[11px] px-2 py-0.5 rounded bg-brand-cream dark:bg-earth-700 text-brand-dark/70 dark:text-brand-cream/80 font-medium">
            {formatGenre(book.genre)}
          </span>
        )}
      </div>
    </div>
  )
}

export default function StaffPicksSection({
  books,
  onBookClick,
}: StaffPicksSectionProps): React.ReactElement | null {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const { settings } = useAccessibility()

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 0)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }, [])

  const scroll = useCallback((direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    const offset = direction === 'left' ? -SCROLL_AMOUNT : SCROLL_AMOUNT
    el.scrollBy({
      left: offset,
      behavior: settings.reduceMotion ? 'auto' : 'smooth',
    })
  }, [settings.reduceMotion])

  if (books.length === 0) return null

  return (
    <section role="region" aria-label="Staff picks">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-4">
        <Heart className="w-5 h-5 text-brand-accent" aria-hidden="true" />
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          Staff Picks
        </h2>
      </div>

      {/* Carousel */}
      <div className="relative">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-earth-700 shadow-md text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors -ml-3"
            aria-label="Scroll staff picks left"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-earth-700 shadow-md text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors -mr-3"
            aria-label="Scroll staff picks right"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        {/* Scrollable container */}
        <div
          ref={scrollRef}
          onScroll={updateScrollButtons}
          className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth px-1 py-2"
          role="list"
        >
          {books.map((book) => (
            <StaffPickCard
              key={book.id}
              book={book}
              onBookClick={onBookClick}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
