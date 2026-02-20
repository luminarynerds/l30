import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Loader2,
  Search,
  X,
  Zap,
} from 'lucide-react'
import { searchCatalog } from '@/api/api'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'
import { useDebounce } from '@/hooks/useDebounce'

interface StoryArcInfo {
  name: string
  seriesCount: number
  issueCount: number
  isCrossover: boolean
  description: string
}

export default function BrowseStoryArcsPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 300)

  // Sample story arcs data - would come from API in full implementation
  const SAMPLE_ARCS: StoryArcInfo[] = [
    {
      name: 'Crisis on Infinite Earths',
      seriesCount: 12,
      issueCount: 48,
      isCrossover: true,
      description: 'A multiverse-spanning event that changed the DC Universe forever.',
    },
    {
      name: 'Infinity War',
      seriesCount: 8,
      issueCount: 32,
      isCrossover: true,
      description: 'Thanos threatens the entire Marvel Universe in this epic crossover.',
    },
    {
      name: 'The Dark Knight Returns',
      seriesCount: 1,
      issueCount: 4,
      isCrossover: false,
      description: 'Batman returns from retirement in this landmark miniseries.',
    },
    {
      name: 'Clone Saga',
      seriesCount: 5,
      issueCount: 20,
      isCrossover: true,
      description: 'Spider-Man faces his greatest challenge: clones.',
    },
    {
      name: 'House of X/Powers of X',
      seriesCount: 3,
      issueCount: 12,
      isCrossover: true,
      description: 'The X-Men are reborn with a new status quo.',
    },
    {
      name: 'Annihilation',
      seriesCount: 6,
      issueCount: 24,
      isCrossover: true,
      description: 'Marvel cosmic event that changes the universe.',
    },
  ]

  const filteredArcs = SAMPLE_ARCS.filter(arc =>
    arc.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    arc.description.toLowerCase().includes(debouncedSearch.toLowerCase())
  )

  const handleClearSearch = () => {
    setSearchQuery('')
  }

  return (
    <div className={clsx('space-y-8 px-4 py-8 bg-[#f8f7f5] dark:bg-lsc-dark min-h-screen')}>
      <div className="text-center space-y-4 max-w-4xl mx-auto">
        <p className="inline-flex items-center rounded-full bg-[#ece8e2] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#5f5a52]">
          STORY ARC BROWSER
        </p>
        <h1 className="text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-relaxed">
          Explore Story Arcs
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-lg leading-relaxed max-w-3xl mx-auto">
          Discover major story arcs and crossover events across comic series.
        </p>
      </div>

      {/* Search Bar */}
      <form className="max-w-3xl mx-auto w-full" onSubmit={(e) => e.preventDefault()}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              maxLength={1000}
              placeholder="Search story arcs by name or description..."
              aria-label="Search story arcs"
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream p-2 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                aria-label="Clear search"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Results */}
      {filteredArcs.length > 0 ? (
        <div className="max-w-5xl mx-auto">
          <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-4 mb-6">
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 font-medium">
              Found {filteredArcs.length} story arc{filteredArcs.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="space-y-4">
            {filteredArcs.map((arc) => (
              <Link
                key={arc.name}
                to={`/catalog?q=${encodeURIComponent(arc.name)}`}
                className="bg-lsc-white dark:bg-earth-800 rounded-2xl border border-[#e7e4df] dark:border-earth-700 p-6 hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark flex items-start gap-4"
              >
                {/* Icon */}
                <div className="w-12 h-12 rounded-lg bg-lsc-orange/10 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-6 h-6 text-lsc-orange" aria-hidden="true" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
                        {arc.name}
                      </h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 line-clamp-2">
                        {arc.description}
                      </p>
                    </div>

                    {/* Crossover Badge */}
                    {arc.isCrossover && (
                      <span className="text-xs px-3 py-1.5 bg-lsc-orange/10 text-lsc-orange rounded-full font-medium whitespace-nowrap flex-shrink-0 flex items-center gap-1">
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        Crossover
                      </span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 mt-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                    <span>{arc.seriesCount} {arc.seriesCount === 1 ? 'series' : 'series'}</span>
                    <span className="text-lsc-border dark:text-earth-600">•</span>
                    <span>{arc.issueCount} {arc.issueCount === 1 ? 'issue' : 'issues'}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-4 text-lg">No story arcs found</p>
          <p className="text-sm">Try adjusting your search terms.</p>
        </div>
      )}
    </div>
  )
}
