/**
 * New This Week Section
 * Compact horizontal scrollable strip showcasing recently added indie books.
 * Simpler than Staff Picks — fewer details, more visual.
 */

import { useRef, useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, BookOpen } from 'lucide-react'
import type { BookCard } from '@/api/indie-api'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

interface NewThisWeekSectionProps {
  books: BookCard[]
  onBookClick: (slug: string) => void
}

const CARD_WIDTH = 180
const GAP = 16
const SCROLL_AMOUNT = (CARD_WIDTH + GAP) * 2

function NewBookCard({
  book,
  onBookClick,
}: {
  book: BookCard
  onBookClick: (slug: string) => void
}): React.ReactElement {
  return (
    <div
      className="flex-shrink-0 w-[180px] bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group"
      role="listitem"
      tabIndex={0}
      aria-label={`${book.title} by ${book.author_pen_name} — new this week`}
      onClick={() => onBookClick(book.slug)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onBookClick(book.slug)
        }
      }}
    >
      {/* Cover image with "New" badge overlay */}
      <div className="h-48 bg-brand-cream dark:bg-earth-700 flex items-center justify-center overflow-hidden relative">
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

        {/* "New" badge */}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-brand-accent px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          New
        </span>
      </div>

      {/* Card content — compact */}
      <div className="p-2.5">
        {/* Title */}
        <h3 className="font-serif font-semibold text-sm text-brand-dark dark:text-brand-cream line-clamp-2 leading-snug mb-0.5">
          {book.title}
        </h3>

        {/* Author */}
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 truncate">
          {book.author_pen_name}
        </p>
      </div>
    </div>
  )
}

export default function NewThisWeekSection({
  books,
  onBookClick,
}: NewThisWeekSectionProps): React.ReactElement | null {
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
    <section role="region" aria-label="New this week">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-brand-accent" aria-hidden="true" />
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          New This Week
        </h2>
      </div>

      {/* Carousel */}
      <div className="relative">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-earth-700 shadow-md text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors -ml-3"
            aria-label="Scroll new books left"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-earth-700 shadow-md text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors -mr-3"
            aria-label="Scroll new books right"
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
            <NewBookCard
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
