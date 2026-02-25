import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  BookOpen,
  Loader2,
  Filter,
  X,
  Sparkles,
  Headphones,
  Film,
  Disc,
  Newspaper,
  Gamepad2,
  Smartphone,
  Package,
  Clock,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  AlertTriangle,
  Zap,
  BookText,
  Keyboard,
  ArrowUpDown,
  Type,
} from 'lucide-react'
import { type CatalogItem, type CatalogSortBy, type CatalogSortDirection, searchCatalog } from '@/api/api'
import type { SearchFacets, FacetValue } from '@/api/domains/catalog/catalog-api'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { useTranslation } from '@/i18n/I18nContext'
import { clsx } from '@/utils/helpers'
import { CatalogItemSkeletonList } from '@/components/skeletons/CatalogItemSkeleton'
import { StreamingBadge } from '@/components/StreamingAvailability'
import { MAX_YEAR, MIN_YEAR, SEARCH_PREFS_KEY } from '@/pages/catalog/utils/catalogPageConstants'
import { useCatalogDebouncedFilters } from '@/pages/catalog/hooks/useCatalogDebouncedFilters'

// Sort options for catalog results
const SORT_OPTIONS: { value: string; label: string; sortBy: CatalogSortBy; sortDirection: CatalogSortDirection }[] = [
  { value: 'relevance', label: 'Best Match', sortBy: 'relevance', sortDirection: 'desc' },
  { value: 'title-asc', label: 'Title (A-Z)', sortBy: 'title', sortDirection: 'asc' },
  { value: 'title-desc', label: 'Title (Z-A)', sortBy: 'title', sortDirection: 'desc' },
  { value: 'author-asc', label: 'Author (A-Z)', sortBy: 'author', sortDirection: 'asc' },
  { value: 'author-desc', label: 'Author (Z-A)', sortBy: 'author', sortDirection: 'desc' },
  { value: 'year-desc', label: 'Year (Newest)', sortBy: 'year', sortDirection: 'desc' },
  { value: 'year-asc', label: 'Year (Oldest)', sortBy: 'year', sortDirection: 'asc' },
]

// Format icons mapping
const FORMAT_ICONS: Record<string, React.ReactNode> = {
  book: <BookOpen className="w-4 h-4" aria-hidden="true" />,
  audiobook: <Headphones className="w-4 h-4" aria-hidden="true" />,
  ebook: <Smartphone className="w-4 h-4" aria-hidden="true" />,
  dvd: <Film className="w-4 h-4" aria-hidden="true" />,
  bluray: <Film className="w-4 h-4" aria-hidden="true" />,
  cd: <Disc className="w-4 h-4" aria-hidden="true" />,
  vinyl: <Disc className="w-4 h-4" aria-hidden="true" />,
  magazine: <Newspaper className="w-4 h-4" aria-hidden="true" />,
  game: <Gamepad2 className="w-4 h-4" aria-hidden="true" />,
  equipment: <Package className="w-4 h-4" aria-hidden="true" />,
  kit: <Package className="w-4 h-4" aria-hidden="true" />,
  other: <Package className="w-4 h-4" aria-hidden="true" />,
}

// Format labels with friendly names
const FORMAT_LABELS: Record<string, string> = {
  book: 'Book',
  audiobook: 'Audiobook',
  ebook: 'E-Book',
  dvd: 'DVD',
  bluray: 'Blu-ray',
  cd: 'CD',
  vinyl: 'Vinyl',
  magazine: 'Magazine',
  game: 'Game',
  equipment: 'Equipment',
  kit: 'Kit',
  other: 'Other',
}

// Sensory information for different media types - respectful and informative
const SENSORY_WARNINGS: Record<string, string[]> = {
  dvd: ['This video may have quick scene changes or bright flashes', 'Some audio moments may be loud or sudden'],
  bluray: ['This video may have quick scene changes or bright flashes', 'Some audio moments may be loud or sudden'],
  game: ['This game has visual movement and changes', 'You may need to react quickly or work within time limits'],
  cd: ['Best enjoyed with headphones for full experience'],
  vinyl: ['You\'ll need a record player to listen'],
  audiobook: ['Narrated experience-different narrators have different pacing and styles'],
}

// Calculate reading time estimate
function getReadingTimeEstimate(pageCount: number | null, itemType: string): string | null {
  if (!pageCount) return null

  // Different reading speeds for different content types
  const wordsPerPage = 250
  const wordsPerMinute = itemType === 'magazine' ? 250 : 200

  const totalMinutes = Math.ceil((pageCount * wordsPerPage) / wordsPerMinute)

  if (totalMinutes < 60) {
    return `~${totalMinutes} min read`
  } else {
    const hours = Math.floor(totalMinutes / 60)
    const mins = totalMinutes % 60
    return mins > 0 ? `~${hours}h ${mins}m read` : `~${hours}h read`
  }
}

// Get complexity rating based on page count and type - with concrete page counts for clarity
function getComplexityRating(pageCount: number | null, itemType: string): { label: string; level: 'easy' | 'medium' | 'complex' } | null {
  if (!pageCount) return null

  if (itemType === 'magazine') {
    return { label: 'Quick Read', level: 'easy' }
  }

  if (pageCount < 150) {
    return { label: `Short (${pageCount} pages)`, level: 'easy' }
  } else if (pageCount < 400) {
    return { label: `Medium (${pageCount} pages)`, level: 'medium' }
  } else {
    return { label: `Long (${pageCount} pages)`, level: 'complex' }
  }
}

const CATALOG_COPY = {
  loadingResults: 'Loading results...',
  clearFiltersCta: 'Clear filters',
  noFilterMatches: 'No matches for your current filters. Clear one filter or try a broader keyword.',
  noSearchMatches: 'No matches for your search. Try a broader keyword.',
  singleResult: '1 item found. Open it to view availability and details.',
  multiResultNextStep: 'Use filters or open an item for details.',
} as const

function formatResultsCount(total: number): string {
  return `${total} ${total === 1 ? 'item' : 'items'} found`
}

// Gentle results messages - supportive and specific
function getGentleResultsMessage(total: number, hasFilters: boolean): string {
  if (total === 0) {
    return hasFilters ? CATALOG_COPY.noFilterMatches : CATALOG_COPY.noSearchMatches
  }

  if (total === 1) {
    return CATALOG_COPY.singleResult
  }

  return `${formatResultsCount(total)}. ${CATALOG_COPY.multiResultNextStep}`
}

function getEmptyStateHeadline(activeQuery: string, hasFilters: boolean): string {
  if (activeQuery && hasFilters) {
    return `No items matched '${activeQuery}' with current filters.`
  }

  if (activeQuery) {
    return `No items matched '${activeQuery}'.`
  }

  return 'No items matched your current filters.'
}

// Text-to-Speech utility
function speakText(text: string, onEnd?: () => void): SpeechSynthesisUtterance | null {
  if (!('speechSynthesis' in window)) return null

  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 0.9
  utterance.pitch = 1
  if (onEnd) utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
  return utterance
}

function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

// Color palette for fallback covers based on item type
const ITEM_TYPE_COLORS: Record<string, string> = {
  book: 'bg-blue-700',
  audiobook: 'bg-purple-700',
  ebook: 'bg-earth-800',
  dvd: 'bg-lsc-orange',
  bluray: 'bg-blue-900',
  cd: 'bg-purple-800',
  vinyl: 'bg-earth-900',
  magazine: 'bg-earth-500',
  game: 'bg-green-700',
  equipment: 'bg-emerald-700',
  kit: 'bg-amber-800',
  other: 'bg-earth-600',
}

interface ItemCardProps {
  item: CatalogItem
  simplifiedView: boolean
  quietMode: boolean
  showImages: boolean
  isSpeaking: boolean
  onSpeak: (text: string) => void
  onStopSpeak: () => void
}

function ItemCard({
  item,
  simplifiedView,
  quietMode,
  showImages,
  isSpeaking,
  onSpeak,
  onStopSpeak,
}: ItemCardProps): React.ReactElement {
  const [imageError, setImageError] = useState(false)
  const isNew = item.created_at ?
    (Date.now() - new Date(item.created_at).getTime()) <= 30 * 24 * 60 * 60 * 1000
    : false

  const formatIcon = FORMAT_ICONS[item.item_type] || FORMAT_ICONS.other
  const formatLabel = FORMAT_LABELS[item.item_type] || item.item_type
  const readingTime = getReadingTimeEstimate(item.page_count, item.item_type)
  const complexity = getComplexityRating(item.page_count, item.item_type)
  const sensoryWarnings = SENSORY_WARNINGS[item.item_type]
  const hasCover = item.cover_url && !imageError
  const statusLabel = {
    available: 'Available',
    checked_out: 'Checked Out',
    on_hold: 'On Hold',
    in_transit: 'In Transit',
    on_order: 'On Order',
    in_processing: 'In Processing',
    missing: 'Missing',
    lost: 'Lost',
    damaged: 'Damaged',
    withdrawn: 'Withdrawn',
    reference: 'Reference',
    restricted: 'Restricted',
  }[item.status] || item.status.replace('_', ' ')

  const actionLabel = item.status === 'available' ? 'Place Hold' : 'Check Availability'

  const speakableText = `${item.title}${item.author ? `, by ${item.author}` : ''}. ${formatLabel}${item.is_large_print ? ', Large Print edition' : ''}. ${item.status === 'available' ? 'Available now' : `Currently ${item.status.replace('_', ' ')}`}. ${item.description || ''}`

  return (
    <Link
      to={`/catalog/${item.id}`}
      className="block bg-lsc-white dark:bg-earth-800 rounded-2xl border border-lsc-border dark:border-earth-700 p-5 hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark"
      aria-label={`${item.title}${item.author ? ` by ${item.author}` : ''}, ${formatLabel}${item.is_large_print ? ', Large Print' : ''}, ${item.status === 'available' ? 'Available' : item.status.replace('_', ' ')}`}
    >
      <div className="flex flex-col gap-4 items-start sm:flex-row">
        {/* Cover Image - Hidden in simplified view or when images disabled */}
        {!simplifiedView && showImages && (
          <div className="w-16 h-24 rounded-md flex-shrink-0 overflow-hidden shadow-sm">
            {hasCover ? (
              <img
                src={item.cover_url!}
                alt={`Cover of ${item.title}`}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className={`w-full h-full flex items-center justify-center ${ITEM_TYPE_COLORS[item.item_type] || ITEM_TYPE_COLORS.other}`}>
                <BookOpen aria-hidden="true" className="w-8 h-8 text-white/70" />
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream leading-tight">
                {item.title}
              </h3>
              {item.author && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.author}</p>
              )}
            </div>
            {/* New badge - Hidden in quiet mode */}
            {isNew && !quietMode && (
              <span className="text-xs px-2 py-1 bg-lsc-orange text-white rounded-full font-medium flex-shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                New
              </span>
            )}
          </div>

          {/* Format and Status badges with icons */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="text-xs px-2.5 py-1 bg-lsc-orange/10 dark:bg-lsc-orange/20 text-earth-700 dark:text-lsc-orange-light rounded-full flex items-center gap-1">
              {formatIcon}
              {formatLabel}
            </span>
            <span className={clsx(
              'text-xs px-2 py-1 rounded',
              item.status === 'available' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                : item.status === 'on_hold' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                : item.status === 'in_transit' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200'
                : item.status === 'on_order' || item.status === 'in_processing' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                : item.status === 'lost' || item.status === 'missing' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                : item.status === 'reference' || item.status === 'restricted' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200'
                : item.status === 'withdrawn' || item.status === 'damaged' ? 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200'
                : 'bg-lsc-cream text-lsc-orange dark:bg-lsc-brown dark:text-lsc-orange-light'
            )}>
              {statusLabel}
            </span>

            {/* Large print badge */}
            {item.is_large_print && (
              <span className="text-xs px-2 py-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 rounded flex items-center gap-1">
                <Type className="w-3 h-3" aria-hidden="true" />
                Large Print
              </span>
            )}

            {/* Reading time estimate */}
            {readingTime && !simplifiedView && (
              <span className="text-xs px-2 py-1 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {readingTime}
              </span>
            )}

            {/* Complexity rating */}
            {complexity && !simplifiedView && (
              <span className={clsx(
                'text-xs px-2 py-1 rounded flex items-center gap-1',
                complexity.level === 'easy' && 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-300',
                complexity.level === 'medium' && 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-300',
                complexity.level === 'complex' && 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300'
              )}>
                <BookText className="w-3 h-3" aria-hidden="true" />
                {complexity.label}
              </span>
            )}

            {/* Streaming badge */}
            <StreamingBadge catalogItemId={item.id} />
          </div>

          {/* Sensory information */}
          {sensoryWarnings && !simplifiedView && (
            <div className="mt-2 flex items-start gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="text-lsc-orange flex-shrink-0 mt-0.5">ℹ</span>
              <span>{sensoryWarnings[0]}</span>
            </div>
          )}

          {/* Description - Hidden in simplified view */}
          {item.description && !simplifiedView && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 line-clamp-2">
              {item.description}
            </p>
          )}

          {/* Text-to-Speech button */}
          {!simplifiedView && (
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (isSpeaking) {
                  onStopSpeak()
                } else {
                  onSpeak(speakableText)
                }
              }}
              className="mt-2 text-xs text-lsc-orange dark:text-lsc-orange-light hover:underline flex items-center gap-1"
              aria-label={isSpeaking ? 'Stop reading aloud' : 'Read item description aloud'}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3 h-3" aria-hidden="true" />
                  Stop
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  Read aloud
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex w-full shrink-0 sm:w-auto items-center self-stretch sm:self-center">
          <span className={clsx(
            'w-full text-center px-4 py-2 md:px-6 md:py-3 rounded-xl border text-sm md:text-base font-semibold',
            item.status === 'available'
              ? 'bg-earth-700 dark:bg-earth-600 border-earth-700 dark:border-earth-600 text-white'
              : 'bg-white dark:bg-earth-800 border-lsc-border dark:border-earth-700 text-earth-700 dark:text-earth-200'
          )}>
            {actionLabel}
          </span>
        </div>
      </div>
    </Link>
  )
}

// Filter chip component for active filters
interface FilterChipProps {
  label: string
  onRemove: () => void
}

function FilterChip({ label, onRemove }: FilterChipProps): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-2 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm">
      {label}
      <button
        onClick={onRemove}
        className="hover:bg-lsc-orange/20 rounded-full p-2 min-w-[32px] min-h-[32px] flex items-center justify-center -mr-1 touch-manipulation"
        aria-label={`Remove ${label} filter`}
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </span>
  )
}

function toTitleCaseLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

// ==================== Facet Badges ====================

/** Human-friendly labels for facet group headings */
const FACET_GROUP_LABELS: Record<string, string> = {
  item_type: 'Item Type',
  status: 'Status',
  location: 'Location',
  character: 'Character',
  publisher: 'Publisher',
}

/** Friendly display value for facet values */
function formatFacetValue(group: string, value: string): string {
  if (group === 'item_type') {
    return FORMAT_LABELS[value] || value
  }
  if (group === 'status') {
    const STATUS_LABELS: Record<string, string> = {
      available: 'Available',
      checked_out: 'Checked Out',
      on_hold: 'On Hold',
      in_transit: 'In Transit',
      on_order: 'On Order',
      in_processing: 'In Processing',
      missing: 'Missing',
      lost: 'Lost',
      damaged: 'Damaged',
      withdrawn: 'Withdrawn',
      reference: 'Reference',
      restricted: 'Restricted',
    }
    return STATUS_LABELS[value] || value.replace(/_/g, ' ')
  }
  if (group === 'character' || group === 'publisher') {
    return value
  }
  return value
}

interface FacetBadgesProps {
  facets: SearchFacets
  activeFilters: {
    item_type: string | null
    status: string | null
    location: string
    character: string
    publisher: string
  }
  onFilterSelect: (group: string, value: string) => void
}

function FacetBadges({ facets, activeFilters, onFilterSelect }: FacetBadgesProps): React.ReactElement | null {
  // Only show facet groups that have values (skip publication_year per requirements)
  const facetGroups: { key: keyof SearchFacets; values: FacetValue[] }[] = []

  if (facets.item_type?.length > 0) {
    facetGroups.push({ key: 'item_type', values: facets.item_type })
  }
  if (facets.status?.length > 0) {
    facetGroups.push({ key: 'status', values: facets.status })
  }
  if (facets.location?.length > 0) {
    facetGroups.push({ key: 'location', values: facets.location })
  }
  if (facets.character?.length > 0) {
    facetGroups.push({ key: 'character', values: facets.character })
  }
  if (facets.publisher?.length > 0) {
    facetGroups.push({ key: 'publisher', values: facets.publisher })
  }

  if (facetGroups.length === 0) return null

  return (
    <div
      className="space-y-3 bg-lsc-cream/40 dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border/50 dark:border-earth-700/50"
      role="region"
      aria-label="Filter by facets"
    >
      {facetGroups.map(({ key, values }) => {
        const activeValue =
          key === 'item_type'
            ? activeFilters.item_type
            : key === 'status'
            ? activeFilters.status
            : key === 'location'
            ? activeFilters.location
            : key === 'character'
            ? activeFilters.character
            : key === 'publisher'
            ? activeFilters.publisher
            : null

        return (
          <div key={key}>
            <h3 className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide mb-2">
              {FACET_GROUP_LABELS[key] || key}
            </h3>
            <div className="flex flex-wrap gap-2">
              {values.map((facet) => {
                const isActive = activeValue === facet.value
                const label = formatFacetValue(key, facet.value)

                return (
                  <button
                    key={facet.value}
                    onClick={() => onFilterSelect(key, isActive ? '' : facet.value)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-lsc-orange text-white shadow-sm'
                        : 'bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange/50 hover:bg-lsc-orange/5'
                    )}
                    aria-pressed={isActive}
                    aria-label={`${isActive ? 'Remove' : 'Filter by'} ${FACET_GROUP_LABELS[key] || key}: ${label} (${facet.count})`}
                  >
                    {key === 'item_type' && FORMAT_ICONS[facet.value] && (
                      <span className="flex-shrink-0" aria-hidden="true">
                        {FORMAT_ICONS[facet.value]}
                      </span>
                    )}
                    <span>{label}</span>
                    <span
                      className={clsx(
                        'text-xs px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center',
                        isActive
                          ? 'bg-white dark:bg-earth-800/20 text-white'
                          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
                      )}
                    >
                      {facet.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function CatalogPage(): React.ReactElement {
  const { t } = useTranslation()
  const {
    quietMode,
    focusMode,
    simplifiedView: accessibilitySimplifiedView,
    reduceMotion,
    showImages: accessibilityShowImages,
    preferPagination,
    noFOMO,
    announceToScreenReader,
  } = useUnifiedAccessibility()

  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showNewArrivals, setShowNewArrivals] = useState(false)
  const [showLargePrintOnly, setShowLargePrintOnly] = useState(false)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [simplifiedView, setSimplifiedView] = useState(accessibilitySimplifiedView)
  const [speakingItemId, setSpeakingItemId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortBy, setSortBy] = useState<CatalogSortBy>('relevance')
  const [sortDirection, setSortDirection] = useState<CatalogSortDirection>('desc')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const virtualScrollRef = useRef<HTMLDivElement>(null)

  // Filter states
  const [filters, setFilters] = useState({
    item_type: '' as string | null,
    status: '' as string | null,
    year_min: '',
    year_max: '',
    location: '',
    character: '',
    publisher: '',
  })

  const { activeQuery, debouncedFilters, debouncedSearchQuery } = useCatalogDebouncedFilters(searchQuery, submittedQuery, filters)

  // Year filter handlers with validation
  const handleYearMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    const numVal = parseInt(val)
    if (val === '' || (numVal >= MIN_YEAR && numVal <= MAX_YEAR)) {
      setFilters({ ...filters, year_min: val })
    }
  }

  const handleYearMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    const numVal = parseInt(val)
    if (val === '' || (numVal >= MIN_YEAR && numVal <= MAX_YEAR)) {
      setFilters({ ...filters, year_max: val })
    }
  }

  // Read search query from URL on mount
  useEffect(() => {
    const urlQuery = searchParams.get('q')
    if (urlQuery) {
      setSearchQuery(urlQuery)
      setSubmittedQuery(urlQuery)
    }
  }, [searchParams])

  // Load saved search preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SEARCH_PREFS_KEY)
      if (saved) {
        const prefs = JSON.parse(saved)

        // Validate structure
        if (typeof prefs !== 'object' || prefs === null) {
          localStorage.removeItem(SEARCH_PREFS_KEY)
          return
        }

        // Validate and sanitize filters
        if (prefs.filters && typeof prefs.filters === 'object') {
          const validatedFilters = {
            item_type: typeof prefs.filters.item_type === 'string' ? prefs.filters.item_type : '',
            status: typeof prefs.filters.status === 'string' ? prefs.filters.status : '',
            year_min: typeof prefs.filters.year_min === 'string' ? prefs.filters.year_min : '',
            year_max: typeof prefs.filters.year_max === 'string' ? prefs.filters.year_max : '',
            location: typeof prefs.filters.location === 'string' ? prefs.filters.location.slice(0, 50) : '',
            character: typeof prefs.filters.character === 'string' ? prefs.filters.character.slice(0, 100) : '',
            publisher: typeof prefs.filters.publisher === 'string' ? prefs.filters.publisher.slice(0, 100) : '',
          }
          setFilters(validatedFilters)
        }

        if (typeof prefs.showNewArrivals === 'boolean') {
          setShowNewArrivals(prefs.showNewArrivals)
        }

        if (typeof prefs.showLargePrintOnly === 'boolean') {
          setShowLargePrintOnly(prefs.showLargePrintOnly)
        }

        // Validate simplifiedView
        if (typeof prefs.simplifiedView === 'boolean') {
          setSimplifiedView(prefs.simplifiedView)
        }

        // Validate and restore sort preferences
        if (typeof prefs.sortBy === 'string' && ['relevance', 'title', 'author', 'year'].includes(prefs.sortBy)) {
          setSortBy(prefs.sortBy as CatalogSortBy)
        }
        if (typeof prefs.sortDirection === 'string' && ['asc', 'desc'].includes(prefs.sortDirection)) {
          setSortDirection(prefs.sortDirection as CatalogSortDirection)
        }
      }
    } catch (_err) {
      console.error('Error loading search preferences:', _err)
      localStorage.removeItem(SEARCH_PREFS_KEY)
    }
  }, [])

  // Save search preferences when they change
  useEffect(() => {
    try {
      localStorage.setItem(SEARCH_PREFS_KEY, JSON.stringify({
        filters,
        simplifiedView,
        showNewArrivals,
        showLargePrintOnly,
        sortBy,
        sortDirection,
      }))
    } catch {
      // Ignore errors saving preferences
    }
  }, [filters, simplifiedView, showNewArrivals, showLargePrintOnly, sortBy, sortDirection])

  // Keyboard shortcuts - use refs to avoid re-subscribing
  const showFiltersRef = useRef(showFilters)
  const simplifiedViewRef = useRef(simplifiedView)
  const announceToScreenReaderRef = useRef(announceToScreenReader)

  useEffect(() => {
    showFiltersRef.current = showFilters
  }, [showFilters])

  useEffect(() => {
    simplifiedViewRef.current = simplifiedView
  }, [simplifiedView])

  useEffect(() => {
    announceToScreenReaderRef.current = announceToScreenReader
  }, [announceToScreenReader])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target

      // Don't trigger if user is typing in an input
      if (
        target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target instanceof HTMLSelectElement
        || (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }

      switch (e.key) {
        case '/':
          e.preventDefault()
          searchInputRef.current?.focus()
          announceToScreenReaderRef.current('Search field focused')
          break
        case 'f':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            setShowFilters(prev => !prev)
            announceToScreenReaderRef.current(showFiltersRef.current ? 'Filters hidden' : 'Filters shown')
          }
          break
        case 'Escape':
          if (showFiltersRef.current) {
            setShowFilters(false)
            announceToScreenReaderRef.current('Filters hidden')
          }
          stopSpeaking()
          setSpeakingItemId(null)
          break
        case 's':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            setSimplifiedView(prev => !prev)
            announceToScreenReaderRef.current(simplifiedViewRef.current ? 'Full view enabled' : 'Simplified view enabled')
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // Empty deps array - handler uses refs which are stable
     
  }, [])

  // Check if any filters are active (must be defined before useEffect that uses it)
  const hasActiveFilters = Object.values(filters).some(v => v) || showNewArrivals || showLargePrintOnly

  const { data, isLoading, error } = useQuery({
    // Use debouncedFilters and activeQuery to prevent excessive API calls
    queryKey: ['catalog', activeQuery, debouncedFilters, showNewArrivals, showLargePrintOnly, currentPage, preferPagination, sortBy, sortDirection],
    queryFn: () => searchCatalog({
      query: activeQuery || undefined,
      item_type: debouncedFilters.item_type || undefined,
      status: debouncedFilters.status || undefined,
      year_min: debouncedFilters.year_min || undefined,
      year_max: debouncedFilters.year_max || undefined,
      location: debouncedFilters.location || undefined,
      character: debouncedFilters.character || undefined,
      publisher: debouncedFilters.publisher || undefined,
      is_new: showNewArrivals || undefined,
      is_large_print: showLargePrintOnly || undefined,
      page: preferPagination ? currentPage : undefined,
      per_page: preferPagination ? 20 : undefined,
      sort_by: sortBy,
      sort_direction: sortDirection,
      include_facets: true,
    }),
    enabled: true,
  })

  // Virtualization for large result sets (>20 items without pagination)
  const items = data?.items ?? []
  const shouldVirtualize = !preferPagination && items.length > 20
  const ITEM_HEIGHT = 160 // Estimated height of ItemCard in pixels

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => virtualScrollRef.current,
    estimateSize: useCallback(() => ITEM_HEIGHT, []),
    overscan: 5, // Render 5 extra items above/below viewport for smooth scrolling
  })

  // Announce results to screen reader
  useEffect(() => {
    if (data && (activeQuery || hasActiveFilters)) {
      const message = getGentleResultsMessage(data.total, hasActiveFilters)
      announceToScreenReader(message)
    }
  }, [data, activeQuery, hasActiveFilters, announceToScreenReader])

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    setCurrentPage(1)
    // Scroll to results after search
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
    }, 100)
  }

  const handleClearFilters = () => {
    setFilters({
      item_type: '',
      status: '',
      year_min: '',
      year_max: '',
      location: '',
      character: '',
      publisher: '',
    })
    setShowNewArrivals(false)
    setShowLargePrintOnly(false)
    setCurrentPage(1)
    announceToScreenReader('All filters cleared')
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setSubmittedQuery('')
    setCurrentPage(1)
    searchInputRef.current?.focus()
    announceToScreenReader('Search cleared')
  }

  // Keep submittedQuery in sync with debounced typing so activeQuery stays consistent
  useEffect(() => {
    setSubmittedQuery(debouncedSearchQuery)
  }, [debouncedSearchQuery])

  const handleBrowseFormat = (formatType: string) => {
    setSearchQuery('')
    setSubmittedQuery('')
    setFilters({
      item_type: formatType,
      status: '',
      year_min: '',
      year_max: '',
      location: '',
      character: '',
      publisher: '',
    })
    setShowNewArrivals(false)
    setCurrentPage(1)
    announceToScreenReader(`Browsing ${FORMAT_LABELS[formatType] || formatType} collection`)
  }

  const handleSpeak = (text: string, itemId: number) => {
    setSpeakingItemId(itemId)
    speakText(text, () => setSpeakingItemId(null))
  }

  const handleStopSpeak = () => {
    stopSpeaking()
    setSpeakingItemId(null)
  }

  const handleSortChange = (value: string) => {
    const option = SORT_OPTIONS.find(opt => opt.value === value)
    if (option) {
      setSortBy(option.sortBy)
      setSortDirection(option.sortDirection)
      setCurrentPage(1)
      announceToScreenReader(`Sorted by ${option.label}`)
    }
  }

  const handleQuickAvailableNow = () => {
    setFilters(prev => ({ ...prev, status: 'available' }))
    setCurrentPage(1)
    announceToScreenReader('Filtered to available items')
  }

  const handleQuickNewArrivals = () => {
    setShowNewArrivals(true)
    setCurrentPage(1)
    announceToScreenReader('Filtered to new arrivals')
  }

  const handleFacetSelect = useCallback((group: string, value: string) => {
    if (group === 'item_type') {
      setFilters(prev => ({ ...prev, item_type: value || null }))
    } else if (group === 'status') {
      setFilters(prev => ({ ...prev, status: value || null }))
    } else if (group === 'location') {
      setFilters(prev => ({ ...prev, location: value }))
    } else if (group === 'character') {
      setFilters(prev => ({ ...prev, character: value }))
    } else if (group === 'publisher') {
      setFilters(prev => ({ ...prev, publisher: value }))
    }
    setCurrentPage(1)
    announceToScreenReader(
      value
        ? `Filtered by ${FACET_GROUP_LABELS[group] || group}: ${value}`
        : `${FACET_GROUP_LABELS[group] || group} filter removed`
    )
  }, [announceToScreenReader])

  // Get the current sort value for the select
  const currentSortValue = SORT_OPTIONS.find(
    opt => opt.sortBy === sortBy && opt.sortDirection === sortDirection
  )?.value || 'relevance'

  // Determine effective settings
  const effectiveQuietMode = quietMode || noFOMO
  const effectiveSimplifiedView = simplifiedView || accessibilitySimplifiedView
  const effectiveShowImages = accessibilityShowImages !== false

  // Get active filter labels for chips
  const activeFilterChips: { key: string; label: string }[] = []
  if (filters.item_type) {
    activeFilterChips.push({ key: 'item_type', label: `Format: ${FORMAT_LABELS[filters.item_type] || toTitleCaseLabel(filters.item_type)}` })
  }
  if (filters.status) {
    activeFilterChips.push({ key: 'status', label: `Availability: ${filters.status === 'available' ? 'Available Now' : toTitleCaseLabel(filters.status)}` })
  }
  if (filters.year_min) {
    activeFilterChips.push({ key: 'year_min', label: `Year From: ${filters.year_min}` })
  }
  if (filters.year_max) {
    activeFilterChips.push({ key: 'year_max', label: `Year To: ${filters.year_max}` })
  }
  if (filters.location) {
    activeFilterChips.push({ key: 'location', label: `Location: ${filters.location}` })
  }
  if (filters.character) {
    activeFilterChips.push({ key: 'character', label: `Character: ${filters.character}` })
  }
  if (filters.publisher) {
    activeFilterChips.push({ key: 'publisher', label: `Publisher: ${filters.publisher}` })
  }
  if (showNewArrivals) {
    activeFilterChips.push({ key: 'new', label: 'New Arrivals' })
  }
  if (showLargePrintOnly) {
    activeFilterChips.push({ key: 'large_print', label: 'Large Print' })
  }

  return (
    <div className={clsx('space-y-8 px-4 py-8 bg-lsc-cream dark:bg-lsc-dark min-h-screen', focusMode && 'focus-deep-dive')}>
      <div className="text-center space-y-4 max-w-4xl mx-auto">
        <p className="inline-flex items-center rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 px-4 py-1.5 text-xs font-semibold tracking-wide text-earth-600 dark:text-lsc-cream/80">
          LITTLE SCHITT CREEK REGIONAL LIBRARY
        </p>
        <h1 className="text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-relaxed">
          Find Your Next Great Adventure
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-lg leading-relaxed max-w-3xl mx-auto">
          Browse thousands of books, audiobooks, and more. What can we help you find today?
        </p>

        {/* Keyboard shortcuts hint - subtle and optional */}
        <div className="mt-3 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 flex items-center justify-center gap-2">
          <Keyboard className="w-3 h-3" aria-hidden="true" />
          <span>Tip: Press <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded text-xs">/</kbd> to search, <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded text-xs">f</kbd> for filters</span>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="max-w-3xl mx-auto w-full">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              maxLength={1000}
              placeholder="Search by title, author, or topic..."
              aria-label="Search for books, audiobooks, and more"
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
          <button
            type="submit"
            disabled={isLoading}
            className={clsx(
              'px-8 py-3 min-h-[48px] rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 dark:bg-lsc-orange dark:hover:bg-lsc-orange/80 text-white font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all disabled:opacity-50 touch-manipulation',
              reduceMotion && 'transition-none'
            )}
          >
            {isLoading ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-label={t('common.loading')} /> : t('common.search')}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              'px-4 py-3 min-h-[48px] rounded-xl border-2 font-medium flex items-center gap-2 shadow-sm hover:shadow touch-manipulation',
              showFilters
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown',
              reduceMotion ? 'transition-none' : 'transition-all'
            )}
            aria-expanded={showFilters}
            aria-controls="filter-panel"
            aria-label={showFilters ? 'Hide filters' : 'Show filters'}
          >
            <Filter className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('catalog.filters')}</span>
            {hasActiveFilters && (
              <span className="bg-white dark:bg-earth-800 text-lsc-orange text-xs px-2 py-1 rounded-full min-w-[1.25rem] text-center font-semibold">
                {activeFilterChips.length}
              </span>
            )}
          </button>
        </div>
      </form>

      <div className="max-w-3xl mx-auto flex flex-wrap justify-center gap-2">
        <button onClick={() => handleSortChange('relevance')} className="rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 px-6 py-2.5 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Best Match</button>
        <button onClick={handleQuickAvailableNow} className="rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 px-6 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream">Available Now</button>
        <button onClick={handleQuickNewArrivals} className="rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 px-6 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream">New Arrivals</button>
      </div>

      {/* Sort and View Controls */}
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-4 py-2">
        {/* Sort Dropdown */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-select"
            className="flex items-center gap-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80"
          >
            <ArrowUpDown className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sort by</span>
          </label>
          <select
            id="sort-select"
            value={currentSortValue}
            onChange={(e) => handleSortChange(e.target.value)}
            aria-label="Sort results by"
            className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange cursor-pointer"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* View Toggle */}
        <button
          onClick={() => setSimplifiedView(!effectiveSimplifiedView)}
          className={clsx(
            'text-sm px-3 py-1.5 rounded-lg flex items-center gap-1.5',
            effectiveSimplifiedView
              ? 'bg-lsc-orange/10 text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown'
          )}
          aria-pressed={effectiveSimplifiedView}
          aria-label={effectiveSimplifiedView ? 'Switch to full view' : 'Switch to simplified view'}
        >
          {effectiveSimplifiedView ? (
            <>
              <Eye className="w-4 h-4" aria-hidden="true" />
              {t('catalog.fullView')}
            </>
          ) : (
            <>
              <EyeOff className="w-4 h-4" aria-hidden="true" />
              {t('catalog.simplified')}
            </>
          )}
        </button>
      </div>

      {/* Active Filter Chips */}
      {activeFilterChips.length > 0 && (
        <div className="max-w-4xl mx-auto flex flex-wrap gap-2 items-center" role="region" aria-label={t('catalog.activeFilters')}>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('catalog.activeFilters')}</span>
          {activeFilterChips.map((chip) => (
            <FilterChip
              key={chip.key}
              label={chip.label}
              onRemove={() => {
                if (chip.key === 'new') {
                  setShowNewArrivals(false)
                } else if (chip.key === 'large_print') {
                  setShowLargePrintOnly(false)
                } else {
                  setFilters(prev => ({ ...prev, [chip.key]: '' }))
                }
                announceToScreenReader(`${chip.label} filter removed`)
              }}
            />
          ))}
          <button
            onClick={handleClearFilters}
            className="text-sm text-lsc-orange hover:underline"
          >
            {t('catalog.clearAll')}
          </button>
        </div>
      )}

      {/* Filters Panel - Progressive Disclosure */}
      {showFilters && (
        <div
          id="filter-panel"
          className={clsx(
            'max-w-4xl mx-auto bg-lsc-cream/60 dark:bg-lsc-dark/40 rounded-lg p-7 space-y-5 border border-lsc-orange/20 dark:border-lsc-orange/15',
            focusMode && 'opacity-90 hover:opacity-100 focus-within:opacity-100'
          )}
          role="region"
          aria-label="Search filters"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Narrow it down (if you want to)</h2>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Start over
              </button>
            )}
          </div>

          {/* Primary filters - always visible */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Format Filter */}
            <div>
              <label htmlFor="filter-format" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                {t('catalog.format')}
              </label>
              <select
                id="filter-format"
                value={filters.item_type || ''}
                onChange={(e) => setFilters({ ...filters, item_type: e.target.value || null })}
                className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <option value="">Any Format</option>
                <optgroup label="Books & Reading">
                  <option value="book">Book</option>
                  <option value="ebook">E-Book</option>
                  <option value="audiobook">Audiobook</option>
                  <option value="magazine">Magazine</option>
                </optgroup>
                <optgroup label="Movies & TV">
                  <option value="dvd">DVD</option>
                  <option value="bluray">Blu-ray</option>
                </optgroup>
                <optgroup label="Music">
                  <option value="cd">CD</option>
                  <option value="vinyl">Vinyl</option>
                </optgroup>
                <optgroup label="Games & More">
                  <option value="game">Video Game</option>
                  <option value="equipment">Equipment</option>
                  <option value="kit">Kit</option>
                  <option value="other">Other</option>
                </optgroup>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label htmlFor="filter-status" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                {t('catalog.availability')}
              </label>
              <select
                id="filter-status"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || null })}
                className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <option value="">Any Status</option>
                <option value="available">Available Now</option>
                <option value="checked_out">Checked Out</option>
                <option value="on_hold">On Hold</option>
                <option value="in_transit">In Transit</option>
                <option value="on_order">On Order</option>
                <option value="in_processing">In Processing</option>
                <option value="missing">Missing</option>
                <option value="lost">Lost</option>
                <option value="damaged">Damaged</option>
                <option value="withdrawn">Withdrawn</option>
                <option value="reference">Reference</option>
                <option value="restricted">Restricted</option>
              </select>
            </div>
          </div>

          {/* Large Print filter - prominent for accessibility */}
          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showLargePrintOnly}
                onChange={(e) => {
                  setShowLargePrintOnly(e.target.checked)
                  setCurrentPage(1)
                  announceToScreenReader(e.target.checked ? 'Showing large print editions only' : 'Large print filter removed')
                }}
                className="w-4 h-4 rounded text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 flex items-center gap-2">
                <Type className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                Large print editions only
              </span>
            </label>
          </div>

          {/* Advanced filters - Progressive disclosure */}
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
            aria-expanded={showAdvancedFilters}
          >
            {showAdvancedFilters ? (
              <>
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                Fewer options
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                More options
              </>
            )}
          </button>

          {showAdvancedFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-lsc-border dark:border-earth-700">
              {/* Publication Year */}
              <div>
                <label htmlFor="filter-year-min" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Year From
                </label>
                <input
                  id="filter-year-min"
                  type="number"
                  value={filters.year_min}
                  onChange={handleYearMinChange}
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                  placeholder="e.g., 2020"
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>

              <div>
                <label htmlFor="filter-year-max" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Year To
                </label>
                <input
                  id="filter-year-max"
                  type="number"
                  value={filters.year_max}
                  onChange={handleYearMaxChange}
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                  placeholder="e.g., 2025"
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>

              {/* Year range validation warning */}
              {filters.year_min && filters.year_max && parseInt(filters.year_min) > parseInt(filters.year_max) && (
                <div className="sm:col-span-2 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>Year From is greater than Year To. Results may be empty.</span>
                </div>
              )}

              {/* Location Filter */}
              <div>
                <label htmlFor="filter-location" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Location
                </label>
                <input
                  id="filter-location"
                  type="text"
                  value={filters.location}
                  onChange={(e) => setFilters({ ...filters, location: e.target.value.slice(0, 50) })}
                  maxLength={50}
                  placeholder="e.g., Main Library, Branch..."
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>

              {/* Character Filter - Graphic-specific */}
              <div>
                <label htmlFor="filter-character" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Character
                </label>
                <input
                  id="filter-character"
                  type="text"
                  value={filters.character}
                  onChange={(e) => setFilters({ ...filters, character: e.target.value.slice(0, 100) })}
                  maxLength={100}
                  placeholder="e.g., Spider-Man, Batman..."
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
                <p className="mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  Search for a named character (example: Sherlock Holmes).
                </p>
              </div>

              {/* Publisher Filter */}
              <div>
                <label htmlFor="filter-publisher" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                  Publisher
                </label>
                <input
                  id="filter-publisher"
                  type="text"
                  value={filters.publisher}
                  onChange={(e) => setFilters({ ...filters, publisher: e.target.value.slice(0, 100) })}
                  maxLength={100}
                  placeholder="e.g., DC Comics, Marvel..."
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
                <p className="mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  Limit to a specific publisher or imprint.
                </p>
              </div>

              {/* New Arrivals Toggle - Hidden in quiet mode */}
              {!effectiveQuietMode && (
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showNewArrivals}
                      onChange={(e) => setShowNewArrivals(e.target.checked)}
                      className="w-4 h-4 rounded text-lsc-orange focus:ring-lsc-orange"
                    />
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                      Show only new arrivals (last 30 days)
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Screen reader announcement for search results and filter changes */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isLoading
          ? CATALOG_COPY.loadingResults
          : data && (activeQuery || hasActiveFilters)
            ? getGentleResultsMessage(data.total, hasActiveFilters)
            : ''}
      </div>

      {/* Results */}
      <div ref={resultsRef}>
        {/* Loading state with skeleton */}
        {isLoading && (
          <div className="space-y-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{t('catalog.loadingItems')}</p>
            <CatalogItemSkeletonList count={5} />
          </div>
        )}

        {error && (
          <div className="text-center py-8" role="alert">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-500" aria-hidden="true" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
              {t('catalog.unableToLoad')}
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              {t('catalog.temporaryIssue', { phone: '(555) 123-4567' })}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
            >
              {t('catalog.refreshPage')}
            </button>
          </div>
        )}

        {!isLoading && data && data.items.length > 0 && (
          <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
            {/* Gentle results message */}
            <div className="flex items-center justify-between bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 font-medium">
                {getGentleResultsMessage(data.total, hasActiveFilters)}
              </p>
              {data.total > 20 && !effectiveQuietMode && (
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                  Showing {data.items.length} of {data.total}
                </p>
              )}
            </div>

            {/* Facet Filter Badges */}
            {data.facets && (
              <FacetBadges
                facets={data.facets}
                activeFilters={{
                  item_type: filters.item_type,
                  status: filters.status,
                  location: filters.location,
                  character: filters.character,
                  publisher: filters.publisher,
                }}
                onFilterSelect={handleFacetSelect}
              />
            )}

            {/* Results grid - virtualized for large lists */}
            {shouldVirtualize ? (
              <div
                ref={virtualScrollRef}
                className="h-[600px] overflow-auto"
                role="list"
                aria-label="Catalog results"
              >
                <div
                  style={{
                    height: `${virtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {virtualizer.getVirtualItems().map((virtualRow) => {
                    const item = items[virtualRow.index]!
                    return (
                      <div
                        key={item.id}
                        role="listitem"
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: `${virtualRow.size}px`,
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                        className="pb-4"
                      >
                        <ItemCard
                          item={item}
                          simplifiedView={effectiveSimplifiedView}
                          quietMode={effectiveQuietMode}
                          showImages={effectiveShowImages}
                          isSpeaking={speakingItemId === item.id}
                          onSpeak={(text) => handleSpeak(text, item.id)}
                          onStopSpeak={handleStopSpeak}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="grid gap-5">
                {items.map((item: CatalogItem) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    simplifiedView={effectiveSimplifiedView}
                    quietMode={effectiveQuietMode}
                    showImages={effectiveShowImages}
                    isSpeaking={speakingItemId === item.id}
                    onSpeak={(text) => handleSpeak(text, item.id)}
                    onStopSpeak={handleStopSpeak}
                  />
                ))}
              </div>
            )}

            {/* Pagination - when preferPagination is enabled */}
            {preferPagination && data.total_pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                  aria-label={t('common.previous')}
                >
                  {t('common.previous')}
                </button>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {t('catalog.pageOf', { current: currentPage, total: data.total_pages })}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(data.total_pages, p + 1))}
                  disabled={currentPage === data.total_pages}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                  aria-label={t('common.next')}
                >
                  {t('common.next')}
                </button>
              </div>
            )}
          </div>
        )}

        {data && data.items.length === 0 && (activeQuery || hasActiveFilters) && (
          <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
            <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="mb-4 text-lg">{getEmptyStateHeadline(activeQuery, hasActiveFilters)}</p>

            {activeQuery && (
              <p className="text-sm mb-4">
                Try checking your spelling, or search with fewer or different words.
              </p>
            )}

            <button
              onClick={handleClearFilters}
              className="mb-6 px-4 py-2 text-lsc-orange hover:bg-lsc-orange/10 rounded-lg transition-colors"
            >
              {CATALOG_COPY.clearFiltersCta}
            </button>

            <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
              <p className="text-sm mb-4 font-medium">You can also explore by type:</p>
              <div className="flex flex-wrap justify-center gap-3">
                {[
                  { type: 'book', icon: <BookOpen className="w-4 h-4" aria-hidden="true" /> },
                  { type: 'audiobook', icon: <Headphones className="w-4 h-4" aria-hidden="true" /> },
                  { type: 'ebook', icon: <Smartphone className="w-4 h-4" aria-hidden="true" /> },
                  { type: 'dvd', icon: <Film className="w-4 h-4" aria-hidden="true" /> },
                ].map(({ type, icon }) => (
                  <button
                    key={type}
                    onClick={() => handleBrowseFormat(type)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-orange/30 hover:border-lsc-orange hover:bg-lsc-orange/10 text-lsc-dark dark:text-lsc-cream transition-colors"
                  >
                    {icon}
                    <span>{FORMAT_LABELS[type]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {!activeQuery && !hasActiveFilters && !isLoading && (!data || data.items.length === 0) && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-2 text-lg">Ready when you are</p>
          <p className="text-sm">Start by searching for a title or author, or use the filters to explore by type.</p>
        </div>
      )}
    </div>
  )
}
