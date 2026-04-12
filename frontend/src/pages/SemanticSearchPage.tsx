import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Sparkles,
  BookOpen,
  Users,
  Gem,
  Loader2,
  Clock,
  Library,
  Brain,
  Zap,
  Globe,
  ArrowRight,
  X,
  Info,
  Star,
  AlertCircle,
  Settings,
} from 'lucide-react'
import {
  semanticSearch,
  hybridSearch,
  crossCollectionSearch,
  autocomplete,
  findSimilarAuthors,
  getHiddenGems,
  findSimilarItems,
  getSemanticHealth,
  getConfidenceColor,
  getConfidenceLabel,
  getMatchTypeLabel,
  getSimilarityColor,
  type SemanticSearchResult,
  type AutocompleteSuggestion,
  type SimilarAuthor,
  type HiddenGemResult,
  type CrossCollectionResponse,
  type EmbeddingHealthResponse,
} from '@/api/domains/catalog/semantic-search-api'
import { clsx } from '@/utils/helpers'
import { t } from '@/i18n'

// ==================== Constants ====================

const AUTOCOMPLETE_DEBOUNCE_MS = 150

type SearchMode = 'hybrid' | 'semantic' | 'cross-collection' | 'hidden-gems' | 'similar-authors'

interface SearchModeConfig {
  id: SearchMode
  label: string
  description: string
  icon: React.ElementType
  color: string
  activeColor: string
}

const SOURCE_CONFIG: Record<string, { label: string; color: string }> = {
  local: { label: 'Catalog', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  gutenberg: { label: 'Gutenberg', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  palace: { label: 'Palace', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
}

// Example natural language queries per mode
const EXAMPLE_QUERIES: Record<SearchMode, string[]> = {
  hybrid: [
    'mystery novels set in Japan',
    'Stephen King horror',
    'books about climate change',
  ],
  semantic: [
    'books about finding purpose in life',
    'cozy mysteries with strong female leads',
    'coming of age during wartime',
    'novels that explore memory and grief',
  ],
  'cross-collection': [
    'classic science fiction space opera',
    'Victorian detective fiction',
    'ancient Greek philosophy',
  ],
  'hidden-gems': ['science fiction', 'historical fiction', 'poetry', 'nature writing'],
  'similar-authors': ['Isaac Asimov', 'Ursula K. Le Guin', 'Terry Pratchett', 'Agatha Christie'],
}

// ==================== Badge Components ====================

function SimilarityBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const colorClass = getSimilarityColor(score)
  return (
    <span className={`inline-flex items-center text-xs font-semibold tabular-nums ${colorClass}`}>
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
    semantic: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    keyword: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    both: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
        bgMap[matchType] || 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300'
      }`}
    >
      {getMatchTypeLabel(matchType)}
    </span>
  )
}

function SourceBadge({ source }: { source: string }) {
  const cfg = SOURCE_CONFIG[source] || { label: source, color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300' }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${cfg.color}`}>
      {cfg.label}
    </span>
  )
}

// ==================== Search Result Card ====================

interface SearchResultCardProps {
  result: SemanticSearchResult
  onFindSimilar?: (result: SemanticSearchResult) => void
  onAuthorExplore?: (author: string) => void
  showRelevanceExplanation?: boolean
}

function SearchResultCard({
  result,
  onFindSimilar,
  onAuthorExplore,
  showRelevanceExplanation = true,
}: SearchResultCardProps) {
  const [showExplanation, setShowExplanation] = useState(false)

  // Build a human-readable reason this result matched
  const relevanceReason = useMemo(() => {
    if (result.matched_by === 'both') {
      return `Matched by both AI semantic understanding and keyword — strong relevance to your query.`
    }
    if (result.matched_by === 'semantic') {
      return `Matched by AI — the meaning and concepts in this book align closely with your query, even if exact words differ.`
    }
    return `Matched by keyword — contains exact or near-exact terms from your search.`
  }, [result.matched_by])

  return (
    <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4 hover:shadow-md transition-shadow bg-white dark:bg-earth-800 group">
      <div className="flex gap-4">
        {/* Cover Image */}
        <div className="flex-shrink-0 w-16 h-24 bg-earth-100 dark:bg-earth-700 rounded-lg overflow-hidden shadow-sm">
          {result.cover_url ? (
            <img
              src={result.cover_url}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-earth-600 dark:text-earth-300" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100 leading-snug">
              {result.title}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {result.similarity_score !== null && result.similarity_score !== undefined && (
                <SimilarityBadge score={result.similarity_score} />
              )}
            </div>
          </div>

          {result.author && (
            <button
              className="text-xs text-lsc-orange hover:underline mt-0.5 text-left"
              onClick={() => onAuthorExplore?.(result.author!)}
              title="Find similar authors"
            >
              {result.author}
            </button>
          )}

          {result.description && (
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1.5 line-clamp-2 leading-relaxed" title={result.description}>
              {result.description}
            </p>
          )}

          {/* Subject tags */}
          {result.subjects && result.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {result.subjects.slice(0, 3).map((subj, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 bg-earth-50 dark:bg-earth-700 text-earth-600 dark:text-earth-300 text-xs rounded border border-earth-200 dark:border-earth-500"
                >
                  {subj}
                </span>
              ))}
              {result.subjects.length > 3 && (
                <span className="text-xs text-earth-600 dark:text-earth-300">+{result.subjects.length - 3} more</span>
              )}
            </div>
          )}

          {/* Badges Row */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <SourceBadge source={result.source} />
            <MatchTypeBadge matchType={result.matched_by} />
            <ConfidenceBadge confidence={result.search_confidence} />
            {result.is_available ? (
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">Available</span>
            ) : (
              <span className="text-xs text-earth-600 dark:text-earth-300 font-medium">Not Available</span>
            )}
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-3 mt-2.5">
            {onFindSimilar && (
              <button
                onClick={() => onFindSimilar(result)}
                className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 font-medium"
              >
                <Sparkles className="w-3 h-3" />
                More like this
              </button>
            )}
            {showRelevanceExplanation && (
              <button
                onClick={() => setShowExplanation(!showExplanation)}
                className="inline-flex items-center gap-1 text-xs text-earth-600 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300"
              >
                <Info className="w-3 h-3" />
                Why this result?
              </button>
            )}
          </div>

          {/* Relevance Explanation */}
          {showExplanation && (
            <div className="mt-2 p-2 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg">
              <p className="text-xs text-indigo-700 dark:text-indigo-300 leading-relaxed">
                {relevanceReason}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ==================== Hidden Gem Card ====================

function HiddenGemCard({ gem }: { gem: HiddenGemResult }) {
  const gemPct = Math.round(gem.gem_score * 100)
  const similarityPct = Math.round(gem.avg_similarity_to_popular * 100)

  return (
    <div className="border border-amber-200 dark:border-amber-800 rounded-xl p-4 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/10 dark:to-orange-900/10">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Gem className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100 truncate" title={gem.title}>
              {gem.title}
            </h3>
          </div>
          {gem.author && (
            <p className="text-xs text-earth-600 dark:text-earth-300 mb-2">{gem.author}</p>
          )}

          {/* Gem explanation */}
          <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
            {similarityPct}% similar to popular books in this genre — but only {gem.circulation_count} checkouts.
            This is a hidden gem waiting to be discovered!
          </p>

          {gem.subjects && gem.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {gem.subjects.slice(0, 4).map((s, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs rounded"
                >
                  {s}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 mt-2">
            <SourceBadge source={gem.source_collection} />
            <span className="text-xs text-earth-600 dark:text-earth-300">{gem.circulation_count} checkouts</span>
          </div>
        </div>

        {/* Gem Score */}
        <div className="flex-shrink-0 text-center bg-amber-100 dark:bg-amber-900/30 rounded-lg p-3 min-w-[60px]">
          <div className="text-xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
            {gemPct}
          </div>
          <div className="text-xs text-amber-600 dark:text-amber-400 whitespace-nowrap">gem score</div>
          <Star className="w-3 h-3 text-amber-500 mx-auto mt-1" />
        </div>
      </div>
    </div>
  )
}

// ==================== Similar Author Card ====================

function SimilarAuthorCard({
  author,
  onSearch,
}: {
  author: SimilarAuthor
  onSearch?: (name: string) => void
}) {
  return (
    <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4 bg-white dark:bg-earth-800 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
              {author.author_name}
            </h3>
          </div>
          <p className="text-xs text-earth-600 dark:text-earth-300 mb-2">
            {author.book_count} book{author.book_count !== 1 ? 's' : ''} in collection
          </p>

          {author.shared_subjects.length > 0 && (
            <div className="mb-2">
              <span className="text-xs text-earth-600 dark:text-earth-300">Shared topics: </span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400">
                {author.shared_subjects.slice(0, 4).join(', ')}
              </span>
            </div>
          )}

          {author.genres.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {author.genres.slice(0, 3).map((g, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 text-xs rounded border border-rose-100 dark:border-rose-800"
                >
                  {g}
                </span>
              ))}
            </div>
          )}

          {author.source_collections.length > 0 && (
            <div className="flex gap-1">
              {author.source_collections.map((s) => (
                <SourceBadge key={s} source={s} />
              ))}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 flex flex-col items-end gap-2">
          <SimilarityBadge score={author.similarity_score} />
          {onSearch && (
            <button
              onClick={() => onSearch(author.author_name)}
              className="text-xs text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
            >
              <Search className="w-3 h-3" />
              Explore
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ==================== Cross-Collection Source Breakdown ====================

function SourceBreakdown({ breakdown }: { breakdown: Record<string, number> }) {
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0)
  if (total === 0) return null

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {Object.entries(breakdown).map(([source, count]) => {
        const cfg = SOURCE_CONFIG[source] || { label: source, color: '' }
        const pct = Math.round((count / total) * 100)
        return (
          <div key={source} className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${cfg.color}`}>
              {cfg.label}
            </span>
            <span className="text-xs text-earth-600 dark:text-earth-300 tabular-nums">
              {count} ({pct}%)
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ==================== Autocomplete Dropdown ====================

function AutocompleteDropdown({
  suggestions,
  visible,
  onSelect,
  onClose,
}: {
  suggestions: AutocompleteSuggestion[]
  visible: boolean
  onSelect: (suggestion: AutocompleteSuggestion) => void
  onClose: () => void
}) {
  if (!visible || suggestions.length === 0) return null

  return (
    <div
      className="absolute z-50 w-full mt-1 bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-xl shadow-lg max-h-80 overflow-y-auto"
      role="listbox"
      aria-label={t('aria.headerSearch.searchSuggestions')}
    >
      <div className="p-2 border-b border-earth-100 dark:border-earth-700 flex items-center justify-between">
        <span className="text-xs text-earth-600 dark:text-earth-300 flex items-center gap-1">
          <Brain className="w-3 h-3" />
          Intelligent suggestions
        </span>
        <button
          onClick={onClose}
          className="p-1 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded"
          aria-label={t('aria.semanticSearch.closeSuggestions')}
        >
          <X className="w-3 h-3 text-earth-600 dark:text-earth-300" />
        </button>
      </div>
      {suggestions.map((s, i) => (
        <button
          key={`${s.id}-${i}`}
          role="option"
          className="w-full text-left px-4 py-2.5 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 border-b border-earth-100 dark:border-earth-700 last:border-0 flex items-center gap-3 transition-colors"
          onClick={() => onSelect(s)}
        >
          <div className="flex-shrink-0 w-8 h-10 bg-earth-100 dark:bg-earth-700 rounded flex items-center justify-center overflow-hidden">
            {s.cover_url ? (
              <img src={s.cover_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <BookOpen className="w-4 h-4 text-earth-600 dark:text-earth-300" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-earth-900 dark:text-earth-100 truncate" title={s.title}>
              {s.title}
            </div>
            {s.author && (
              <div className="text-xs text-earth-600 dark:text-earth-300 truncate" title={s.author}>{s.author}</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={clsx(
                'text-xs px-1.5 py-0.5 rounded',
                s.match_type === 'prefix'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                  : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
              )}
            >
              {s.match_type === 'prefix' ? 'exact' : `${Math.round(s.similarity_score * 100)}%`}
            </span>
            <SourceBadge source={s.source} />
          </div>
        </button>
      ))}
    </div>
  )
}

// ==================== System Health Banner ====================

function SemanticHealthBanner({ health }: { health: EmbeddingHealthResponse }) {
  if (health.semantic_search_ready) return null

  return (
    <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-3">
      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
          AI Search Initializing
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
          {health.message} — {health.embeddings_available} / {health.minimum_embeddings_required} embeddings ready.
          Keyword autocomplete is still available.
        </p>
      </div>
    </div>
  )
}

// ==================== Search Meta Bar ====================

function SearchMetaBar({
  searchTime,
  totalResults,
  mode,
  wasCached,
  crossBreakdown,
  searchModes,
}: {
  searchTime: number
  totalResults: number
  mode: SearchMode
  wasCached?: boolean
  crossBreakdown?: Record<string, number>
  searchModes: SearchModeConfig[]
}) {
  const modeConfig = searchModes.find((m: SearchModeConfig) => m.id === mode)!
  const ModeIcon = modeConfig.icon

  return (
    <div className="flex flex-col gap-1.5 mt-3">
      <div className="flex items-center gap-3 text-xs text-earth-600 dark:text-earth-300">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {searchTime < 1 ? '<1' : searchTime.toFixed(0)}ms
        </span>
        <span className="font-medium text-earth-700 dark:text-earth-300 tabular-nums">
          {totalResults.toLocaleString()} result{totalResults !== 1 ? 's' : ''}
        </span>
        <span className="flex items-center gap-1">
          <ModeIcon className="w-3 h-3" />
          {modeConfig.label}
        </span>
        {wasCached && (
          <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <Zap className="w-3 h-3" />
            Cached
          </span>
        )}
      </div>
      {crossBreakdown && Object.keys(crossBreakdown).length > 0 && (
        <SourceBreakdown breakdown={crossBreakdown} />
      )}
    </div>
  )
}

// ==================== Hybrid Weight Slider ====================

function HybridWeightSlider({
  semanticWeight,
  onChange,
}: {
  semanticWeight: number
  onChange: (w: number) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl border border-earth-200 dark:border-earth-500">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-earth-600 dark:text-earth-300 flex items-center gap-1">
          <Settings className="w-3 h-3" />
          Hybrid Blend
        </span>
        <span className="text-xs text-earth-600 dark:text-earth-300 tabular-nums">
          {Math.round(semanticWeight * 100)}% AI / {Math.round((1 - semanticWeight) * 100)}% Keyword
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-earth-600 dark:text-earth-300">Keyword</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={semanticWeight}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 h-1.5 accent-indigo-600"
          aria-label={t('semanticSearch.adjustSemanticVsKeywordWeight')}
        />
        <span className="text-xs text-earth-600 dark:text-earth-300">AI</span>
      </div>
    </div>
  )
}

// ==================== Collection Filter Pills ====================

const COLLECTION_OPTIONS = [
  { id: 'local', label: 'Library Catalog', icon: Library },
  { id: 'gutenberg', label: 'Gutenberg', icon: BookOpen },
]

function CollectionFilter({
  selected,
  onChange,
}: {
  selected: string[]
  onChange: (sources: string[]) => void
}) {
  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]
    onChange(next)
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-earth-600 dark:text-earth-300">Collections:</span>
      {COLLECTION_OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = selected.includes(id)
        return (
          <button
            key={id}
            onClick={() => toggle(id)}
            className={clsx(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
              active
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 border-earth-200 dark:border-earth-500 hover:border-indigo-300'
            )}
            aria-pressed={active}
          >
            <Icon className="w-3 h-3" />
            {label}
          </button>
        )
      })}
    </div>
  )
}

// ==================== Main Page ====================

export default function SemanticSearchPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [mode, setMode] = useState<SearchMode>('hybrid')

  const SEARCH_MODES: SearchModeConfig[] = useMemo(() => [
    {
      id: 'hybrid',
      label: 'Hybrid',
      description: 'AI + keyword. Best for most searches.',
      icon: Zap,
      color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
      activeColor: 'bg-indigo-600 text-white',
    },
    {
      id: 'semantic',
      label: 'AI Search',
      description: 'Natural language. Describe what you want.',
      icon: Sparkles,
      color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
      activeColor: 'bg-purple-600 text-white',
    },
    {
      id: 'cross-collection',
      label: 'Cross-Collection',
      description: 'Search local, Palace, & Gutenberg together.',
      icon: Globe,
      color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
      activeColor: 'bg-emerald-600 text-white',
    },
    {
      id: 'hidden-gems',
      label: 'Hidden Gems',
      description: 'Discover underrated, overlooked books.',
      icon: Gem,
      color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
      activeColor: 'bg-amber-600 text-white',
    },
    {
      id: 'similar-authors',
      label: 'Similar Authors',
      description: 'Find authors like your favorites.',
      icon: Users,
      color: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
      activeColor: 'bg-rose-600 text-white',
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t])
  const [query, setQuery] = useState('')
  const [authorQuery, setAuthorQuery] = useState('')
  const [gemSubject, setGemSubject] = useState('')
  const [gemSource, setGemSource] = useState('')

  // Results state
  const [results, setResults] = useState<SemanticSearchResult[]>([])
  const [gems, setGems] = useState<HiddenGemResult[]>([])
  const [similarAuthors, setSimilarAuthors] = useState<SimilarAuthor[]>([])
  const [crossData, setCrossData] = useState<CrossCollectionResponse | null>(null)

  // Search metadata
  const [searchTime, setSearchTime] = useState<number | null>(null)
  const [totalResults, setTotalResults] = useState(0)
  const [wasCached, setWasCached] = useState(false)

  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [showOptions, setShowOptions] = useState(false)

  // Autocomplete
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)

  // Options
  const [semanticWeight, setSemanticWeight] = useState(0.6)
  const [selectedSources, setSelectedSources] = useState<string[]>(['local', 'gutenberg', 'palace'])
  const [minSimilarity, setMinSimilarity] = useState(0.3)

  const searchInputRef = useRef<HTMLDivElement>(null)
  const autocompleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const hasInitializedFromUrl = useRef(false)

  // Health check for semantic readiness
  const { data: health } = useQuery({
    queryKey: ['semantic-health'],
    queryFn: getSemanticHealth,
    staleTime: 1000 * 60 * 2, // 2 min
    refetchInterval: 1000 * 60 * 5, // recheck every 5 min
  })

  // Autocomplete
  const handleAutocomplete = useCallback(async (value: string) => {
    if (value.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    try {
      const result = await autocomplete({ query: value, limit: 8 })
      setSuggestions(result.suggestions)
      setShowSuggestions(result.suggestions.length > 0)
    } catch {
      setSuggestions([])
    }
  }, [])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setQuery(value)
      if (autocompleteTimerRef.current) clearTimeout(autocompleteTimerRef.current)
      autocompleteTimerRef.current = setTimeout(() => {
        handleAutocomplete(value)
      }, AUTOCOMPLETE_DEBOUNCE_MS)
    },
    [handleAutocomplete]
  )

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

  // Execute search
  const executeSearch = useCallback(async (overrideQuery?: string) => {
    setShowSuggestions(false)
    setError(null)
    setHasSearched(true)

    if (mode === 'hidden-gems') {
      setLoading(true)
      try {
        const result = await getHiddenGems(clean({
          subject: gemSubject || undefined,
          source: gemSource || undefined,
          limit: 24,
          minScore: 0.3,
        }))
        setGems(result.gems)
        setTotalResults(result.total)
        setSearchTime(result.search_time_ms)
        setResults([])
        setSimilarAuthors([])
        setCrossData(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to discover hidden gems')
      } finally {
        setLoading(false)
      }
      return
    }

    if (mode === 'similar-authors') {
      const authorName = authorQuery.trim() || query.trim()
      if (!authorName) return
      setLoading(true)
      try {
        const result = await findSimilarAuthors(authorName, 12)
        setSimilarAuthors(result.similar_authors)
        setTotalResults(result.similar_authors.length)
        setSearchTime(result.search_time_ms)
        setResults([])
        setGems([])
        setCrossData(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to find similar authors')
      } finally {
        setLoading(false)
      }
      return
    }

    const trimmedQuery = (overrideQuery ?? query).trim()
    if (!trimmedQuery) return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('q', trimmedQuery)
    setSearchParams(nextParams, { replace: true })

    setLoading(true)
    try {
      if (mode === 'cross-collection') {
        const result = await crossCollectionSearch(trimmedQuery, 30)
        setCrossData(result)
        setResults(result.results)
        setTotalResults(result.total_results)
        setSearchTime(result.search_time_ms)
        setWasCached(result.was_cached)
        setGems([])
        setSimilarAuthors([])
      } else if (mode === 'semantic') {
        const result = await semanticSearch(clean({
          query: trimmedQuery,
          limit: 30,
          sources: selectedSources.length < 3 ? selectedSources : undefined,
          minSimilarity,
        }))
        setResults(result.results)
        setTotalResults(result.total_results)
        setSearchTime(result.search_time_ms)
        setWasCached(result.was_cached)
        setGems([])
        setSimilarAuthors([])
        setCrossData(null)
      } else {
        // hybrid
        const result = await hybridSearch(clean({
          query: trimmedQuery,
          limit: 30,
          semanticWeight,
          keywordWeight: 1 - semanticWeight,
          sources: selectedSources.length < 3 ? selectedSources : undefined,
        }))
        setResults(result.merged_results)
        setTotalResults(result.total_results)
        setSearchTime(result.search_time_ms)
        setWasCached(false)
        setGems([])
        setSimilarAuthors([])
        setCrossData(null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed')
    } finally {
      setLoading(false)
    }

    // Scroll to results
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
  }, [
    mode,
    query,
    authorQuery,
    gemSubject,
    gemSource,
    semanticWeight,
    selectedSources,
    minSimilarity,
    searchParams,
    setSearchParams,
  ])

  // Initialize search from URL query (?q=...)
  useEffect(() => {
    if (hasInitializedFromUrl.current) return

    const initialQuery = searchParams.get('q')?.trim()
    if (!initialQuery) {
      hasInitializedFromUrl.current = true
      return
    }

    hasInitializedFromUrl.current = true
    setQuery(initialQuery)
    setTimeout(() => {
      void executeSearch(initialQuery)
    }, 0)
  }, [searchParams, executeSearch])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') executeSearch()
      if (e.key === 'Escape') setShowSuggestions(false)
    },
    [executeSearch]
  )

  const handleSuggestionSelect = useCallback(
    (suggestion: AutocompleteSuggestion) => {
      setQuery(suggestion.title)
      setShowSuggestions(false)
      setTimeout(() => executeSearch(), 50)
    },
    [executeSearch]
  )

  const handleFindSimilar = useCallback(async (result: SemanticSearchResult) => {
    setLoading(true)
    setError(null)
    try {
      const similar = await findSimilarItems(result.source, result.source_id, 12)
      setResults(similar.similar_items)
      setTotalResults(similar.similar_items.length)
      setSearchTime(similar.search_time_ms)
      setQuery(`Similar to: ${result.title}`)
      setHasSearched(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to find similar items')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleAuthorExplore = useCallback((author: string) => {
    setMode('similar-authors')
    setAuthorQuery(author)
    setResults([])
    setGems([])
    setSimilarAuthors([])
    setSearchTime(null)
    setHasSearched(false)
  }, [])

  const handleModeChange = useCallback((newMode: SearchMode) => {
    setMode(newMode)
    setResults([])
    setGems([])
    setSimilarAuthors([])
    setCrossData(null)
    setSearchTime(null)
    setError(null)
    setHasSearched(false)
  }, [])

  const handleExampleQuery = useCallback(
    (example: string) => {
      if (mode === 'similar-authors') {
        setAuthorQuery(example)
      } else if (mode === 'hidden-gems') {
        setGemSubject(example)
      } else {
        setQuery(example)
      }
    },
    [mode]
  )

  const currentMode = SEARCH_MODES.find((m) => m.id === mode)!
  const ModeIcon = currentMode.icon

  const hasResults =
    results.length > 0 || gems.length > 0 || similarAuthors.length > 0

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
              AI-Powered Discovery
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Search by meaning, discover hidden gems, and explore author connections
            </p>
          </div>
        </div>

        {/* Semantic system health */}
        {health && <SemanticHealthBanner health={health} />}

        {/* Feature pills */}
        {!health?.semantic_search_ready && health && (
          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(health.features).map(([feature, ready]) => (
              <span
                key={feature}
                className={clsx(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border',
                  ready
                    ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800'
                    : 'bg-earth-50 text-earth-600 border-earth-200 dark:bg-earth-700 dark:text-earth-300 dark:border-earth-500'
                )}
              >
                {ready ? '✓' : '○'} {feature.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-2 mb-5">
        {SEARCH_MODES.map((m) => {
          const Icon = m.icon
          const isActive = mode === m.id
          return (
            <button
              key={m.id}
              onClick={() => handleModeChange(m.id)}
              title={m.description}
              className={clsx(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all shadow-sm',
                isActive ? m.activeColor + ' shadow-md' : m.color + ' hover:shadow'
              )}
              aria-pressed={isActive}
            >
              <Icon className="w-3.5 h-3.5" />
              {m.label}
            </button>
          )
        })}
      </div>

      {/* Mode Description */}
      <p className="text-sm text-earth-600 dark:text-earth-300 mb-4 flex items-center gap-2">
        <ModeIcon className="w-4 h-4" />
        {currentMode.description}
      </p>

      {/* Search Bar */}
      <div className="relative mb-4" ref={searchInputRef}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <div className="absolute left-3 top-1/2 -translate-y-1/2">
              {loading ? (
                <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
              ) : (
                <Search className="w-5 h-5 text-earth-600 dark:text-earth-300" />
              )}
            </div>

            {/* Main query input (all modes except hidden-gems / similar-authors) */}
            {(mode === 'semantic' || mode === 'hybrid' || mode === 'cross-collection') && (
              <input
                type="text"
                value={query}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={
                  mode === 'semantic'
                    ? 'Describe what you want, e.g. "books about grief and healing"'
                    : mode === 'cross-collection'
                    ? 'Search all collections — local catalog and Gutenberg'
                    : 'Search by title, author, topic, or concept...'
                }
                className="w-full pl-10 pr-4 py-3 border border-earth-300 dark:border-earth-500 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-earth-800 dark:text-earth-100 text-sm"
                aria-label={t('aria.federated-search.searchQuery')}
                aria-autocomplete="list"
                aria-controls="autocomplete-list"
                aria-expanded={showSuggestions}
              />
            )}

            {/* Author search input */}
            {mode === 'similar-authors' && (
              <input
                type="text"
                value={authorQuery}
                onChange={(e) => setAuthorQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder='Enter an author name, e.g. "Isaac Asimov" or "Ursula K. Le Guin"'
                className="w-full pl-10 pr-4 py-3 border border-earth-300 dark:border-earth-500 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 bg-white dark:bg-earth-800 dark:text-earth-100 text-sm"
                aria-label={t('aria.semanticSearch.authorName')}
              />
            )}

            {/* Hidden gems subject input */}
            {mode === 'hidden-gems' && (
              <input
                type="text"
                value={gemSubject}
                onChange={(e) => setGemSubject(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder='Filter by subject, e.g. "science fiction" — or leave blank for all genres'
                className="w-full pl-10 pr-4 py-3 border border-earth-300 dark:border-earth-500 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white dark:bg-earth-800 dark:text-earth-100 text-sm"
                aria-label={t('aria.semanticSearch.subjectFilter')}
              />
            )}
          </div>

          <button
            onClick={() => executeSearch()}
            disabled={loading}
            className={clsx(
              'px-5 py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition-all shadow-sm hover:shadow-md active:shadow-sm',
              mode === 'hybrid' ? 'bg-indigo-600 hover:bg-indigo-700'
              : mode === 'semantic' ? 'bg-purple-600 hover:bg-purple-700'
              : mode === 'cross-collection' ? 'bg-emerald-600 hover:bg-emerald-700'
              : mode === 'hidden-gems' ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-rose-600 hover:bg-rose-700'
            )}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </button>

          <button
            onClick={() => setShowOptions(!showOptions)}
            className={clsx(
              'px-3 py-3 rounded-xl border text-sm font-medium transition-colors',
              showOptions
                ? 'bg-earth-100 dark:bg-earth-700 border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-200'
                : 'bg-white dark:bg-earth-800 border-earth-200 dark:border-earth-700 text-earth-600 dark:text-earth-300 hover:border-earth-300'
            )}
            aria-expanded={showOptions}
            aria-label={t('aria.semanticSearch.toggleSearchOptions')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Autocomplete Dropdown */}
        <AutocompleteDropdown
          suggestions={suggestions}
          visible={showSuggestions}
          onSelect={handleSuggestionSelect}
          onClose={() => setShowSuggestions(false)}
        />
      </div>

      {/* Advanced Options */}
      {showOptions && (
        <div className="mb-4 p-4 bg-earth-50 dark:bg-earth-700/30 border border-earth-200 dark:border-earth-700 rounded-xl space-y-4">
          <h3 className="text-sm font-semibold text-earth-700 dark:text-earth-200 flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Search Options
          </h3>

          {/* Hybrid weight slider */}
          {mode === 'hybrid' && (
            <HybridWeightSlider semanticWeight={semanticWeight} onChange={setSemanticWeight} />
          )}

          {/* Collection filter */}
          {(mode === 'semantic' || mode === 'hybrid') && (
            <CollectionFilter selected={selectedSources} onChange={setSelectedSources} />
          )}

          {/* Similarity threshold */}
          {mode === 'semantic' && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-earth-600 dark:text-earth-300 whitespace-nowrap">
                Min similarity: {Math.round(minSimilarity * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.05}
                value={minSimilarity}
                onChange={(e) => setMinSimilarity(parseFloat(e.target.value))}
                className="flex-1 h-1.5 accent-purple-600"
                aria-label={t('aria.semanticSearch.minimumSimilarityThreshold')}
              />
            </div>
          )}

          {/* Source filter for hidden gems */}
          {mode === 'hidden-gems' && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-earth-600 dark:text-earth-300">Source:</span>
              {['', 'local', 'gutenberg'].map((src) => (
                <button
                  key={src || 'all'}
                  onClick={() => setGemSource(src)}
                  className={clsx(
                    'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                    gemSource === src
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 border-earth-200 dark:border-earth-500 hover:border-amber-300'
                  )}
                >
                  {src === '' ? 'All Sources' : src === 'local' ? 'Library Catalog' : 'Gutenberg'}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Example Queries */}
      {!hasSearched && (
        <div className="mb-6">
          <p className="text-xs text-earth-600 dark:text-earth-300 mb-2">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUERIES[mode].map((ex) => (
              <button
                key={ex}
                onClick={() => handleExampleQuery(ex)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-full text-xs text-earth-600 dark:text-earth-300 transition-colors"
              >
                <ArrowRight className="w-3 h-3 text-earth-600 dark:text-earth-300" />
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-700 dark:text-red-300">Search Error</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="ml-auto p-1 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/40 rounded"
          >
            <X className="w-3.5 h-3.5 text-red-500" />
          </button>
        </div>
      )}

      {/* Search Metadata */}
      {searchTime !== null && !loading && (
        <SearchMetaBar
          searchTime={searchTime}
          totalResults={totalResults}
          mode={mode}
          {...(wasCached ? { wasCached } : {})}
          {...(crossData?.source_breakdown ? { crossBreakdown: crossData.source_breakdown } : {})}
          searchModes={SEARCH_MODES}
        />
      )}

      {/* Results */}
      <div ref={resultsRef} className="mt-6 space-y-3">
        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="border border-earth-200 dark:border-earth-700 rounded-xl p-4 flex gap-4">
                <div className="w-16 h-24 bg-earth-200 dark:bg-earth-700 rounded-lg flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-earth-200 dark:bg-earth-700 rounded w-3/4" />
                  <div className="h-3 bg-earth-100 dark:bg-earth-700/50 rounded w-1/3" />
                  <div className="h-3 bg-earth-100 dark:bg-earth-700/50 rounded w-5/6" />
                  <div className="h-3 bg-earth-100 dark:bg-earth-700/50 rounded w-4/6" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Semantic / Hybrid / Cross-collection results */}
        {!loading && (mode === 'semantic' || mode === 'hybrid' || mode === 'cross-collection') &&
          results.map((result, i) => (
            <SearchResultCard
              key={`${result.id}-${i}`}
              result={result}
              onFindSimilar={handleFindSimilar}
              onAuthorExplore={handleAuthorExplore}
            />
          ))}

        {/* Hidden Gems */}
        {!loading && mode === 'hidden-gems' && gems.map((gem, i) => (
          <HiddenGemCard key={`gem-${gem.entity_id}-${i}`} gem={gem} />
        ))}

        {/* Similar Authors */}
        {!loading && mode === 'similar-authors' && similarAuthors.map((author, i) => (
          <SimilarAuthorCard
            key={`author-${i}`}
            author={author}
            onSearch={(name) => {
              setMode('similar-authors')
              setAuthorQuery(name)
              setSimilarAuthors([])
              setHasSearched(false)
            }}
          />
        ))}

        {/* Empty state after search */}
        {!loading && hasSearched && !hasResults && !error && (
          <div className="text-center py-16 text-earth-600 dark:text-earth-300">
            <Search className="w-12 h-12 mx-auto mb-4 text-earth-300 dark:text-earth-300" />
            <p className="text-base font-medium text-earth-600 dark:text-earth-300 mb-1">
              No results found
            </p>
            <p className="text-sm mb-6">
              {mode === 'hidden-gems'
                ? 'No hidden gems found for that subject. Try a broader term or leave it blank.'
                : mode === 'similar-authors'
                ? 'No similar authors found. Make sure the author name is spelled correctly.'
                : 'Try rephrasing your query, or switch to a different search mode.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => handleModeChange('hybrid')}
                className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg text-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
              >
                Try Hybrid Search
              </button>
              <Link
                to="/catalog"
                className="px-4 py-2 bg-earth-50 dark:bg-earth-700 text-earth-600 dark:text-earth-300 rounded-lg text-sm hover:bg-earth-100 dark:hover:bg-earth-600 transition-colors"
              >
                Browse Catalog
              </Link>
            </div>
          </div>
        )}

        {/* Initial state */}
        {!loading && !hasSearched && (
          <div className="text-center py-16 text-earth-600 dark:text-earth-300">
            <ModeIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-sm">
              {mode === 'hidden-gems'
                ? 'Click Search to discover overlooked books with high similarity to popular titles'
                : mode === 'similar-authors'
                ? 'Enter an author name above to find authors with similar writing styles and themes'
                : 'Enter a query above and press Search — or try one of the example queries'}
            </p>
          </div>
        )}
      </div>

      {/* Admin link for staff */}
      <div className="mt-12 pt-6 border-t border-earth-100 dark:border-earth-800">
        <div className="flex items-center justify-between">
          <p className="text-xs text-earth-600 dark:text-earth-300">
            AI-powered search
          </p>
          <Link
            to="/staff/admin/semantic-search"
            className="inline-flex items-center gap-1 text-xs text-earth-600 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300"
          >
            <Settings className="w-3 h-3" />
            Embedding Admin
          </Link>
        </div>
      </div>
    </div>
  )
}
