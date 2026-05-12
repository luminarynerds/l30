/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MoodIcon } from '@/pages/catalog/utils/catalogLandingConfig'
import { useMoodCategories } from '@/hooks/useMoodCategories'
import type { MoodCategory } from '@/api/domains/catalog/mood-categories-api'

interface MoodBrowseRowProps {
  quietMode?: boolean
}

function MoodCard({ mood }: { mood: MoodCategory }) {
  return (
    <Link
      to={`/catalog/mood/${mood.slug}`}
      className="flex-shrink-0 w-[65vw] sm:w-[180px] group focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded-xl"
      aria-label={mood.label}
    >
      <div className="w-full rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 p-5 hover:border-lsc-rose/50 hover:shadow-sm transition-all flex flex-col items-center text-center gap-3 min-h-[120px] justify-center">
        <MoodIcon name={mood.icon} className="w-7 h-7 text-lsc-rose dark:text-lsc-rose-light" />
        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream leading-snug">
          {mood.label}
        </span>
      </div>
    </Link>
  )
}

export default function MoodBrowseRow({ quietMode }: MoodBrowseRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { data: moods } = useMoodCategories()

  if (quietMode) return null
  if (!moods || moods.length === 0) return null

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return
    scrollRef.current.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' })
  }

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          How are you feeling?
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => scroll('left')}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-lg flex items-center justify-center text-lsc-dark/70 dark:text-lsc-cream/50 hover:bg-lsc-cream dark:hover:bg-earth-800"
            aria-label="Scroll mood options left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-lg flex items-center justify-center text-lsc-dark/70 dark:text-lsc-cream/50 hover:bg-lsc-cream dark:hover:bg-earth-800"
            aria-label="Scroll mood options right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); scroll('right') }
          if (e.key === 'ArrowLeft') { e.preventDefault(); scroll('left') }
        }}
        role="region"
        aria-label="Browse by mood"
        className="flex overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-lsc-dark"
      >
        <div role="list" className="flex gap-3">
          {moods.map((mood) => (
            <div key={mood.slug} role="listitem" className="snap-start">
              <MoodCard mood={mood} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
