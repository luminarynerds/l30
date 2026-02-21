import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import {
  Search, Sparkles, BookOpen, Users, Gem, ArrowRight, Loader,
  ChevronDown, X, Clock, TrendingUp, Library,
} from 'lucide-react'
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

// ==================== Constants ====================

const DEBOUNCE_MS = 250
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
    semantic: 'bg-purple-100 text-purple-700',
    keyword: 'bg-blue-100 text-blue-700',
    both: 'bg-indigo-100 text-indigo-700',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${bgMap[matchType] || 'bg-earth-100 text-earth-600'}`}>
      {getMatchTypeLabel(matchType)}
    </span>
  )
}

function SourceBadge({ source }: { source: string }) {
  const config: Record<string, { label: string; color: string }> = {
    local: { label: 'Catalog', color: 'bg-green-100 text-green-700' },
    gutenberg: { label: 'Gutenberg', color: 'bg-amber-100 text-amber-700' },
    overdrive: { label: 'OverDrive', color: 'bg-blue-100 text-blue-700' },
  }
  const { label, color } = config[source] || { label: source, color: 'bg-earth-100 text-earth-600' }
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
    <div className="border border-earth-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white dark:bg-earth-800 dark:border-earth-700">
      <div className="flex gap-4">
        {/* Cover */}
        <div className="flex-shrink-0 w-16 h-24 bg-earth-100 dark:bg-earth-700 rounded overflow-hidden">
          {result.cover_url ? (
            <img src={result.cover_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-earth-400" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100 truncate">
              {result.title}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {result.similarity_score !== null && (
                <SimilarityBadge score={result.similarity_score} />
              )}
            </div>
          </div>

          {result.author && (
            <button
              className="text-xs text-blue-600 hover:underline mt-0.5"
              onClick={() => onAuthorClick?.(result.author!)}
              aria-label={`Search by author ${result.author}`}
            >
              {result.author}
            </button>
          )}

          {result.description && (
            <p className="text-xs text-earth-500 dark:text-earth-400 mt-1 line-clamp-2">
              {result.description}
            </p>
          )}

          {/* Badges */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <SourceBadge source={result.source} />
            <MatchTypeBadge matchType={result.matched_by} />
            <ConfidenceBadge confidence={result.search_confidence} />
            {result.is_available ? (
              <span className="text-xs text-green-600 font-medium">Available</span>
            ) : (
              <span className="text-xs text-red-500 font-medium">Checked Out</span>
            )}
          </div>

          {/* Actions */}
          {onFindSimilar && (
            <button
              onClick={() => onFindSimilar(result)}
              className="text-xs text-indigo-600 hover:text-indigo-800 mt-2 inline-flex items-center gap-1"
              aria-label={`Find items similar to ${result.title}`}
            >
              <Sparkles className="w-3 h-3" />
              Find similar
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ==================== Hidden Gem Card ====================

function HiddenGemCard({ gem }: { gem: HiddenGemResult }) {
  return (
    <div className="border border-amber-200 rounded-lg p-4 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
              {gem.title}
            </h3>
          </div>
          {gem.author && (
            <p className="text-xs text-earth-500 mt-0.5">{gem.author}</p>
          )}
          {gem.subjects && gem.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {gem.subjects.slice(0, 3).map((s, i) => (
                <span key={i} className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-xs rounded">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="text-right flex-shrink-0 ml-3">
          <div className="text-lg font-bold text-amber-600">
            {(gem.gem_score * 100).toFixed(0)}
          </div>
          <div className="text-xs text-earth-500">gem score</div>
          <div className="text-xs text-earth-400 mt-1">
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
    <div className="border border-earth-200 rounded-lg p-4 bg-white dark:bg-earth-800 dark:border-earth-700">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
            {author.author_name}
          </h3>
          <p className="text-xs text-earth-500 mt-0.5">
            {author.book_count} books in collection
          </p>
          {author.shared_subjects.length > 0 && (
            <div className="mt-2">
              <span className="text-xs text-earth-400">Shared topics: </span>
              <span className="text-xs text-indigo-600">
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
    <div className="absolute z-50 w-full mt-1 bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg shadow-lg max-h-80 overflow-y-auto">
      {suggestions.map((s, i) => (
        <button
          key={`${s.id}-${i}`}
          className="w-full text-left px-4 py-2.5 hover:bg-earth-50 dark:hover:bg-earth-700 border-b border-earth-100 dark:border-earth-700 last:border-0 flex items-center gap-3"
          onClick={() => onSelect(s)}
          aria-label={`Select suggestion: ${s.title || s.name || ""}`}
        >
          <div className="flex-shrink-0 w-8 h-10 bg-earth-100 dark:bg-earth-700 rounded flex items-center justify-center">
            {s.cover_url ? (
              <img src={s.cover_url} alt="" className="w-full h-full object-cover rounded" />
            ) : (
              <BookOpen className="w-4 h-4 text-earth-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-earth-900 dark:text-earth-100 truncate">
              {s.title}
            </div>
            {s.author && (
              <div className="text-xs text-earth-500 truncate">{s.author}</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-xs px-1.5 py-0.5 rounded ${
              s.match_type === 'prefix' ? 'bg-green-100 text-green-700'
              : s.match_type === 'fuzzy' ? 'bg-yellow-100 text-yellow-700'
              : 'bg-earth-100 text-earth-600'
            }`}>
              {s.match_type === 'prefix' ? 'exact' : `${Math.round(s.similarity_score * 100)}%`}
            </span>
            <SourceBadge source={s.source} />
          </div>
        </button>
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
  const [showModeSelector, setShowModeSelector] = useState(false)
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
        const result = await getHiddenGems({ ...(gemSubject ? { subject: gemSubject } : {}), limit: 20 })
        setGems(result.gems)
        setTotalResults(result.total)
        setSearchTime(result.search_time_ms)
        setResults([])
        setSimilarAuthors([])
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search failed')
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
        setError(e instanceof Error ? e.message : 'Search failed')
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
      setError(e instanceof Error ? e.message : 'Search failed')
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
      setError(e instanceof Error ? e.message : 'Failed to find similar items')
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
          const isActive = mode === m.id
          return (
            <button
              key={m.id}
              onClick={() => {
                setMode(m.id)
                setResults([])
                setGems([])
                setSimilarAuthors([])
                setError(null)
              }}
              aria-label={`Switch to ${m.label} search mode`}
              aria-pressed={mode === m.id}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-earth-100 text-earth-600 hover:bg-earth-200 dark:bg-earth-700 dark:text-earth-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {m.label}
            </button>
          )
        })}
      </div>

      {/* Search Input */}
      <div className="relative" ref={searchInputRef}>
        <div className="relative flex items-center">
          <div className="absolute left-3 text-earth-400">
            {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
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
              className="w-full pl-10 pr-10 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-earth-800 dark:border-earth-600 dark:text-white text-sm"
            />
          )}
          {mode === 'similar-authors' && (
            <input
              type="text"
              value={authorQuery}
              onChange={(e) => setAuthorQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Author name, e.g. "Isaac Asimov"'
              className="w-full pl-10 pr-10 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-earth-800 dark:border-earth-600 dark:text-white text-sm"
            />
          )}
          {mode === 'hidden-gems' && (
            <input
              type="text"
              value={gemSubject}
              onChange={(e) => setGemSubject(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Filter by subject, e.g. "science fiction" (or leave blank for all)'
              className="w-full pl-10 pr-10 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-earth-800 dark:border-earth-600 dark:text-white text-sm"
            />
          )}
          <button
            onClick={executeSearch}
            disabled={loading}
            className="absolute right-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            aria-label="Search catalog"
          >
            Search
          </button>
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
        <div className="flex items-center gap-3 mt-3 text-xs text-earth-500">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {searchTime.toFixed(0)}ms
          </span>
          <span>{totalResults} results</span>
          <span className="flex items-center gap-1">
            <currentMode.icon className="w-3 h-3" />
            {currentMode.label}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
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
          <div className="text-center py-12 text-earth-500">
            <Search className="w-10 h-10 mx-auto mb-3 text-earth-300" />
            <p className="text-sm">No results found. Try a different query or search mode.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SemanticSearch
