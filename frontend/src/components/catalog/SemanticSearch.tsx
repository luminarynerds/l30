/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import {
  Search, Sparkles, BookOpen, Users, Gem, Loader,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  semanticSearch,
  hybridSearch,
  autocomplete,
  findSimilarAuthors,
  getHiddenGems,
  findSimilarItems,
  getConfidenceColor,
  getConfidenceLabel,
  getMatchTypeLabel,
  getSimilarityColor,
  type SemanticSearchResult,
  type AutocompleteSuggestion,
  type SimilarAuthor,
  type HiddenGemResult,
} from '@/api/domains/catalog/semantic-search-api'
import CatalogItemThumbnail, { CatalogCover } from '@/pages/catalog/components/CatalogItemThumbnail'
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

// ==================== Constants ====================

const AUTOCOMPLETE_DEBOUNCE_MS = 150

type SearchMode = 'semantic' | 'hybrid' | 'hidden-gems' | 'similar-authors'

const SEARCH_MODES: { id: SearchMode; label: string; description: string; icon: React.ElementType }[] = [
  { id: 'semantic', label: 'AI Search', description: 'Natural language search', icon: Sparkles },
  { id: 'hybrid', label: 'Hybrid', description: 'AI + keyword combined', icon: Search },
  { id: 'hidden-gems', label: 'Hidden Gems', description: 'Discover underrated books', icon: Gem },
  { id: 'similar-authors', label: 'Similar Authors', description: 'Find authors like...', icon: Users },
]

// ==================== Similarity Score Badge ====================

function SimilarityBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const colorClass = getSimilarityColor(score)
  return (
    <span className={`inline-flex items-center text-xs font-medium ${colorClass}`}>
      {pct}% match
    </span>
  )
}

function ConfidenceBadge({ confidence }: { confidence: string }) {
  const colorClass = getConfidenceColor(confidence)
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      {getConfidenceLabel(confidence)}
    </span>
  )
}

function MatchTypeBadge({ matchType }: { matchType: string }) {
  const bgMap: Record<string, string> = {
    semantic: 'bg-category-100 text-category-700 dark:bg-category-900/30 dark:text-category-300',
    keyword: 'bg-earth-100 text-lsc-rose dark:bg-earth-800/30 dark:text-lsc-rose-light',
    both: 'bg-lsc-rose/10 text-lsc-rose dark:bg-lsc-rose/20 dark:text-lsc-rose-light',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${bgMap[matchType] || 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'}`}>
      {getMatchTypeLabel(matchType)}
    </span>
  )
}

function SourceBadge({ source }: { source: string }) {
  const config: Record<string, { label: string; color: string }> = {
    local: { label: 'Catalog', color: 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-300' },
    gutenberg: { label: 'Gutenberg', color: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-300' },
  }
  const { label, color } = config[source] || { label: source, color: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70' }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${color}`}>
      {label}
    </span>
  )
}

// ==================== Search Result Card ====================

function SearchResultCard({
  result,
  onFindSimilar,
  onAuthorClick,
}: {
  result: SemanticSearchResult
  onFindSimilar?: (result: SemanticSearchResult) => void
  onAuthorClick?: (author: string) => void
}) {
  return (
    <div className="border border-lsc-border rounded-lg p-4 hover:shadow-md transition-shadow bg-lsc-white dark:bg-earth-800 dark:border-earth-700">
      <div className="flex gap-4">
        {/* Cover */}
        <div className="flex-shrink-0 w-16 h-24 bg-earth-100 dark:bg-earth-700 rounded overflow-hidden">
          {result.cover_url ? (
            <CatalogCover
              coverUrl={result.cover_url}
              alt={`Cover of ${result.title}`}
              title={result.title}
              {...(result.item_type ? { itemType: result.item_type } : {})}
              size="sm"
            />
          ) : (
            <CatalogItemThumbnail title={result.title} {...(result.item_type ? { itemType: result.item_type } : {})} size="sm" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={result.title}>
              {result.title}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {result.similarity_score !== null && (
                <SimilarityBadge score={result.similarity_score} />
              )}
            </div>
          </div>

          {result.author && (
            <Button variant="tertiary"
              onClick={() => onAuthorClick?.(result.author!)}
            >
              {result.author}
            </Button>
          )}

          {result.description && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2" title={result.description}>
              {result.description}
            </p>
          )}

          {/* Badges */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <SourceBadge source={result.source} />
            <MatchTypeBadge matchType={result.matched_by} />
            <ConfidenceBadge confidence={result.search_confidence} />
            {result.is_available ? (
              <span className="text-xs text-status-success-600 font-medium">Available</span>
            ) : (
              <span className="text-xs text-status-danger-500 font-medium">Checked Out</span>
            )}
          </div>

          {/* Actions */}
          {onFindSimilar && (
            <Button variant="tertiary"
              onClick={() => onFindSimilar(result)}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Find similar
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// ==================== Hidden Gem Card ====================

function HiddenGemCard({ gem }: { gem: HiddenGemResult }) {
  return (
    <div className="border border-status-warning-200 rounded-lg p-4 bg-status-warning-50 dark:bg-status-warning-900/20 dark:border-status-warning-800">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-status-warning-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
              {gem.title}
            </h3>
          </div>
          {gem.author && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">{gem.author}</p>
          )}
          {gem.subjects && gem.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {gem.subjects.slice(0, 3).map((s, i) => (
                <span key={i} className="px-1.5 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300 text-xs rounded">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="text-right flex-shrink-0 ml-3">
          <div className="text-lg font-bold text-status-warning-600">
            {(gem.gem_score * 100).toFixed(0)}
          </div>
          <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">gem score</div>
          <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {gem.circulation_count} checkouts
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================== Similar Author Card ====================

function SimilarAuthorCard({ author }: { author: SimilarAuthor }) {
  return (
    <div className="border border-lsc-border rounded-lg p-4 bg-lsc-white dark:bg-earth-800 dark:border-earth-700">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
            {author.author_name}
          </h3>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
            {author.book_count} books in collection
          </p>
          {author.shared_subjects.length > 0 && (
            <div className="mt-2">
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Shared topics: </span>
              <span className="text-xs text-lsc-rose">
                {author.shared_subjects.slice(0, 4).join(', ')}
              </span>
            </div>
          )}
          {author.source_collections.length > 0 && (
            <div className="flex gap-1 mt-1.5">
              {author.source_collections.map((s) => (
                <SourceBadge key={s} source={s} />
              ))}
            </div>
          )}
        </div>
        <SimilarityBadge score={author.similarity_score} />
      </div>
    </div>
  )
}

// ==================== Autocomplete Dropdown ====================

function AutocompleteDropdown({
  suggestions,
  visible,
  onSelect,
}: {
  suggestions: AutocompleteSuggestion[]
  visible: boolean
  onSelect: (suggestion: AutocompleteSuggestion) => void
}) {
  if (!visible || suggestions.length === 0) return null

  return (
    <div className="absolute z-50 w-full mt-1 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg shadow-lg max-h-80 overflow-y-auto">
      {suggestions.map((s, i) => (
        <Button variant="tertiary"
          key={`${s.id}-${i}`}
          onClick={() => onSelect(s)}
        >
          <div className="flex-shrink-0 w-8 h-10 bg-earth-100 dark:bg-earth-700 rounded flex items-center justify-center">
            {s.cover_url ? (
              <CatalogCover
                coverUrl={s.cover_url}
                alt={`Cover of ${s.title}`}
                title={s.title}
                itemType={s.format}
                size="sm"
                imgClassName="w-full h-full object-cover rounded"
              />
            ) : (
              <BookOpen className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={s.title}>
              {s.title}
            </div>
            {s.author && (
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={s.author}>{s.author}</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-xs px-1.5 py-0.5 rounded ${
              s.match_type === 'prefix' ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300'
              : s.match_type === 'fuzzy' ? 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300'
              : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
            }`}>
              {s.match_type === 'prefix' ? 'exact' : `${Math.round(s.similarity_score * 100)}%`}
            </span>
            <SourceBadge source={s.source} />
          </div>
        </Button>
      ))}
    </div>
  )
}

// ==================== Main Component ====================

export function SemanticSearch() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<SearchMode>('hybrid')
  const [results, setResults] = useState<SemanticSearchResult[]>([])
  const [gems, setGems] = useState<HiddenGemResult[]>([])
  const [similarAuthors, setSimilarAuthors] = useState<SimilarAuthor[]>([])
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [searchTime, setSearchTime] = useState<number | null>(null)
  const [totalResults, setTotalResults] = useState(0)
  const [authorQuery, setAuthorQuery] = useState('')
  const [gemSubject, setGemSubject] = useState('')
  const [error, setError] = useState<string | null>(null)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const autocompleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Autocomplete handler
  const handleAutocomplete = useCallback(async (value: string) => {
    if (value.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    try {
      const result = await autocomplete({ query: value, limit: 8 })
      setSuggestions(result.suggestions)
      setShowSuggestions(true)
    } catch {
      setSuggestions([])
    }
  }, [])

  // Input change with debounced autocomplete
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)

    if (autocompleteTimerRef.current) clearTimeout(autocompleteTimerRef.current)
    autocompleteTimerRef.current = setTimeout(() => {
      handleAutocomplete(value)
    }, AUTOCOMPLETE_DEBOUNCE_MS)
  }, [handleAutocomplete])

  // Execute search
  const executeSearch = useCallback(async () => {
    setShowSuggestions(false)
    setError(null)

    if (mode === 'hidden-gems') {
      setLoading(true)
      try {
        const result = await getHiddenGems(clean({ subject: gemSubject || undefined, limit: 20 }))
        setGems(result.gems)
        setTotalResults(result.total)
        setSearchTime(result.search_time_ms)
        setResults([])
        setSimilarAuthors([])
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search didn\'t return results. Please try different terms or try again.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (mode === 'similar-authors') {
      const authorToSearch = authorQuery || query
      if (!authorToSearch.trim()) return
      setLoading(true)
      try {
        const result = await findSimilarAuthors(authorToSearch, 10)
        setSimilarAuthors(result.similar_authors)
        setTotalResults(result.similar_authors.length)
        setSearchTime(result.search_time_ms)
        setResults([])
        setGems([])
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search didn\'t return results. Please try different terms or try again.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!query.trim()) return

    setLoading(true)
    try {
      if (mode === 'semantic') {
        const result = await semanticSearch({ query, limit: 30 })
        setResults(result.results)
        setTotalResults(result.total_results)
        setSearchTime(result.search_time_ms)
      } else {
        const result = await hybridSearch({ query, limit: 30 })
        setResults(result.merged_results)
        setTotalResults(result.total_results)
        setSearchTime(result.search_time_ms)
      }
      setGems([])
      setSimilarAuthors([])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search didn\'t return results. Please try different terms or try again.')
    } finally {
      setLoading(false)
    }
  }, [query, mode, gemSubject, authorQuery])

  // Handle enter key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      executeSearch()
    }
    if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }, [executeSearch])

  // Click outside to close autocomplete
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchInputRef.current && !searchInputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Handle suggestion select
  const handleSuggestionSelect = useCallback((suggestion: AutocompleteSuggestion) => {
    setQuery(suggestion.title)
    setShowSuggestions(false)
    // Auto-search with the selected title
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      executeSearch()
    }, 100)
  }, [executeSearch])

  // Find similar handler
  const handleFindSimilar = useCallback(async (result: SemanticSearchResult) => {
    setLoading(true)
    try {
      const similar = await findSimilarItems(result.source, result.source_id, 10)
      setResults(similar.similar_items)
      setTotalResults(similar.similar_items.length)
      setSearchTime(similar.search_time_ms)
      setQuery(`Similar to: ${result.title}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn\'t find similar items right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Author click handler
  const handleAuthorClick = useCallback((author: string) => {
    setMode('similar-authors')
    setAuthorQuery(author)
  }, [])

  const currentMode = useMemo(
    () => SEARCH_MODES.find((m) => m.id === mode)!,
    [mode]
  )

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Search Mode Selector */}
      <div className="flex items-center gap-2 mb-4">
        {SEARCH_MODES.map((m) => {
          const Icon = m.icon
          return (
            <Button variant="primary"
              key={m.id}
              onClick={() => {
                setMode(m.id)
                setResults([])
                setGems([])
                setSimilarAuthors([])
                setError(null)
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              {m.label}
            </Button>
          )
        })}
      </div>

      {/* Search Input */}
      <div className="relative" ref={searchInputRef}>
        <div className="relative flex items-center">
          <div className="absolute left-3 text-lsc-dark/70 dark:text-lsc-cream/70">
            {loading ? <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="w-5 h-5" aria-hidden="true" />}
          </div>
          {(mode === 'semantic' || mode === 'hybrid') && (
            <input
              type="text"
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={
                mode === 'semantic'
                  ? 'Try: "books about time travel and philosophy"'
                  : 'Search by title, author, or topic...'
              }
              aria-label={mode === 'semantic' ? 'AI semantic search' : 'Hybrid search'}
              className="w-full pl-10 pr-10 py-3 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose bg-lsc-white dark:bg-earth-800 dark:border-earth-700 dark:text-lsc-cream text-sm"
            />
          )}
          {mode === 'similar-authors' && (
            <input
              type="text"
              value={authorQuery}
              onChange={(e) => setAuthorQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Author name, e.g. "Isaac Asimov"'
              aria-label={t('aria.catalog.authorNameSearch')}
              className="w-full pl-10 pr-10 py-3 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose bg-lsc-white dark:bg-earth-800 dark:border-earth-700 dark:text-lsc-cream text-sm"
            />
          )}
          {mode === 'hidden-gems' && (
            <input
              type="text"
              value={gemSubject}
              onChange={(e) => setGemSubject(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Filter by subject, e.g. "science fiction" (or leave blank for all)'
              aria-label={t('aria.catalog.hiddenGemsSubjectFilter')}
              className="w-full pl-10 pr-10 py-3 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose bg-lsc-white dark:bg-earth-800 dark:border-earth-700 dark:text-lsc-cream text-sm"
            />
          )}
          <Button variant="primary"
            onClick={executeSearch}
            disabled={loading}
          >
            Search
          </Button>
        </div>

        {/* Autocomplete Dropdown */}
        <AutocompleteDropdown
          suggestions={suggestions}
          visible={showSuggestions}
          onSelect={handleSuggestionSelect}
        />
      </div>

      {/* Search Metadata */}
      {searchTime !== null && !loading && (
        <div className="flex items-center gap-3 mt-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {searchTime.toFixed(0)}ms
          </span>
          <span>{totalResults} results</span>
          <span className="flex items-center gap-1">
            <currentMode.icon className="w-3 h-3" aria-hidden="true" />
            {currentMode.label}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-900/50 rounded-lg text-sm text-status-danger-700 dark:text-status-danger-300">
          {error}
        </div>
      )}

      {/* Results */}
      <div className="mt-4 space-y-3">
        {/* Semantic / Hybrid results */}
        {(mode === 'semantic' || mode === 'hybrid') && results.map((result, i) => (
          <SearchResultCard
            key={`${result.id}-${i}`}
            result={result}
            onFindSimilar={handleFindSimilar}
            onAuthorClick={handleAuthorClick}
          />
        ))}

        {/* Hidden Gems */}
        {mode === 'hidden-gems' && gems.map((gem, i) => (
          <HiddenGemCard key={`gem-${gem.entity_id}-${i}`} gem={gem} />
        ))}

        {/* Similar Authors */}
        {mode === 'similar-authors' && similarAuthors.map((author, i) => (
          <SimilarAuthorCard key={`author-${i}`} author={author} />
        ))}

        {/* Empty state */}
        {!loading && totalResults === 0 && searchTime !== null && (
          <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
            <Search className="w-10 h-10 mx-auto mb-3 text-earth-300 dark:text-earth-600" />
            <p className="text-sm">No results found. Try a different query or search mode.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SemanticSearch
