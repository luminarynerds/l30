/**
 * BibframeCatalogPage
 *
 * An enhanced catalog page built on the BIBFRAME data model.
 * BIBFRAME (Bibliographic Framework Initiative) is a Library of Congress standard
 * that organises library resources into three levels:
 *   - Work   → the abstract intellectual content (idea / story)
 *   - Instance → a specific published edition or format of that Work
 *   - Item   → an individual physical or digital copy held by this library
 *
 * This page allows patrons and staff to search the BIBFRAME catalog, browse
 * results showing Work/Instance/Item hierarchy, and view full BIBFRAME metadata
 * for a selected Work.
 */

import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  BookOpen,
  Loader2,
  Filter,
  X,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  AlertTriangle,
  Info,
  Layers,
  Database,
  Package,
  Clock,
  Globe,
  Hash,
  Tag,
  ArrowLeft,
  CheckCircle,
  XCircle,
  HelpCircle,
} from 'lucide-react'

import {
  searchBibframeCatalog,
  listBibframeWorks,
  getBibframeWork,
  type BibframeWork,
  type BibframeWorkDetail,
  type BibframeSearchParams,
  type BibframeInstance,
  type BibframeItemRecord,
} from '@/api/domains/catalog/bibframe-api'
import { useDebounce } from '@/hooks/useDebounce'
import { clsx } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import { t } from '@/i18n'

// ==================== Constants ====================

const SORT_OPTIONS: { value: string; label: string; sort_by: BibframeSearchParams['sort_by']; sort_direction: BibframeSearchParams['sort_direction'] }[] = [
  { value: 'relevance-desc', label: 'Relevance', sort_by: 'relevance', sort_direction: 'desc' },
  { value: 'title-asc', label: 'Title (A-Z)', sort_by: 'title', sort_direction: 'asc' },
  { value: 'title-desc', label: 'Title (Z-A)', sort_by: 'title', sort_direction: 'desc' },
  { value: 'year-desc', label: 'Year (Newest)', sort_by: 'year', sort_direction: 'desc' },
  { value: 'year-asc', label: 'Year (Oldest)', sort_by: 'year', sort_direction: 'asc' },
]

const LANGUAGE_OPTIONS = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fre', label: 'French' },
  { code: 'ger', label: 'German' },
  { code: 'por', label: 'Portuguese' },
  { code: 'chi', label: 'Chinese' },
  { code: 'jpn', label: 'Japanese' },
  { code: 'ara', label: 'Arabic' },
  { code: 'rus', label: 'Russian' },
  { code: 'ita', label: 'Italian' },
]

const CURRENT_YEAR = new Date().getFullYear()
const FILTER_DEBOUNCE = 400

// ==================== Tooltip / BIBFRAME Glossary ====================

/**
 * Small inline help tooltip for BIBFRAME terminology.
 * Helps library staff and patrons unfamiliar with BIBFRAME understand the hierarchy.
 */
function BibframeTooltip({ term, definition }: { term: string; definition: string }): React.ReactElement {
  const [open, setOpen] = useState(false)
  const tooltipRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (tooltipRef.current && !tooltipRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <span className="relative inline-flex items-center gap-1" ref={tooltipRef}>
      <span className="font-semibold">{term}</span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="text-lsc-dark/50 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light focus:outline-none focus:ring-1 focus:ring-lsc-orange rounded"
        aria-label={`What is a ${term}?`}
        aria-expanded={open}
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 rounded-lg bg-lsc-dark dark:bg-earth-700 text-lsc-cream text-xs p-3 shadow-lg z-50 leading-relaxed"
        >
          {definition}
        </span>
      )}
    </span>
  )
}

// ==================== Circulation Status Badge ====================

function CirculationBadge({ status }: { status: string | null }): React.ReactElement {
  const cfg: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
    available: {
      label: 'Available',
      className: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
      icon: <CheckCircle className="w-3 h-3" aria-hidden="true" />,
    },
    checked_out: {
      label: 'Checked Out',
      className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
      icon: <Clock className="w-3 h-3" aria-hidden="true" />,
    },
    on_hold: {
      label: 'On Hold',
      className: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/40 dark:text-lsc-orange-light',
      icon: <Clock className="w-3 h-3" aria-hidden="true" />,
    },
    lost: {
      label: 'Lost',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
      icon: <XCircle className="w-3 h-3" aria-hidden="true" />,
    },
  }

  const raw = (status ?? 'unknown').toLowerCase()
  const c = cfg[raw] ?? {
    label: status ?? 'Unknown',
    className: 'bg-lsc-cream text-lsc-dark dark:bg-earth-700 dark:text-lsc-cream',
    icon: <Info className="w-3 h-3" aria-hidden="true" />,
  }

  return (
    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', c.className)}>
      {c.icon}
      {c.label}
    </span>
  )
}

// ==================== Item Level Row ====================

function ItemRow({ item }: { item: BibframeItemRecord }): React.ReactElement {
  return (
    <tr className="border-t border-lsc-border/40 dark:border-earth-700/40 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/20 transition-colors">
      <td className="py-2 px-3 text-sm font-mono text-lsc-dark dark:text-lsc-cream">{item.barcode ?? '—'}</td>
      <td className="py-2 px-3 text-sm text-lsc-dark dark:text-lsc-cream">{item.call_number ?? '—'}</td>
      <td className="py-2 px-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{item.library_branch ?? '—'}</td>
      <td className="py-2 px-3">
        <CirculationBadge status={item.circulation_status} />
      </td>
    </tr>
  )
}

// ==================== Instance Panel ====================

interface InstancePanelProps {
  instance: BibframeInstance
  index: number
}

function InstancePanel({ instance, index }: InstancePanelProps): React.ReactElement {
  const [expanded, setExpanded] = useState(index === 0) // expand first by default

  const availableCount = instance.items.filter(
    (it) => (it.circulation_status ?? '').toLowerCase() === 'available'
  ).length

  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
      {/* Instance Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start justify-between gap-3 px-4 py-3 bg-lsc-cream/60 dark:bg-earth-800/60 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors text-left"
        aria-expanded={expanded}
      >
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={instance.title ?? `Edition ${index + 1}`}>
              {instance.title ?? `Edition ${index + 1}`}
            </span>
            {instance.instance_type && (
              <span className="text-xs px-2 py-0.5 rounded bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light">
                {instance.instance_type}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-xs text-lsc-dark/60 dark:text-lsc-cream/70 flex-wrap">
            {instance.publisher && (
              <span>{instance.publisher}</span>
            )}
            {instance.publication_date && (
              <span>{instance.publication_date}</span>
            )}
            {instance.isbn_13 && (
              <span className="font-mono">ISBN {instance.isbn_13}</span>
            )}
            {instance.media_type && (
              <span className="capitalize">{instance.media_type}</span>
            )}
            {instance.carrier_type && (
              <span className="capitalize">{instance.carrier_type}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {instance.items.length > 0 && (
            <span className={clsx(
              'text-xs px-2 py-0.5 rounded-full font-medium',
              availableCount > 0
                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                : 'bg-lsc-cream text-lsc-dark/70 dark:bg-earth-700 dark:text-lsc-cream/70'
            )}>
              {availableCount}/{instance.items.length} available
            </span>
          )}
          {expanded
            ? <ChevronUp className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" aria-hidden="true" />
            : <ChevronDown className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" aria-hidden="true" />
          }
        </div>
      </button>

      {/* Item Table */}
      {expanded && (
        <div className="bg-lsc-white dark:bg-earth-800">
          {instance.items.length === 0 ? (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 px-4 py-3 italic">
              No physical copies recorded for this edition.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" aria-label={`Copies of ${instance.title ?? 'this edition'}`}>
                <thead>
                  <tr className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide border-b border-lsc-border dark:border-earth-700">
                    <th className="py-2 px-3 text-left">Barcode</th>
                    <th className="py-2 px-3 text-left">Call Number</th>
                    <th className="py-2 px-3 text-left">Branch</th>
                    <th className="py-2 px-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {instance.items.map((item) => (
                    <ItemRow key={item.id} item={item} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ==================== Work Detail Panel ====================

interface WorkDetailPanelProps {
  workId: number
  onClose: () => void
}

function WorkDetailPanel({ workId, onClose }: WorkDetailPanelProps): React.ReactElement {
  const { data: work, isLoading, error } = useQuery<BibframeWorkDetail>({
    queryKey: ['bibframe-work', workId],
    queryFn: () => getBibframeWork(workId),
    staleTime: 1000 * 60 * 30, // 30 minutes - matches backend 1-hour cache
  })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={work ? `BIBFRAME details for ${work.title}` : 'Loading work details'}
      className="fixed inset-0 z-50 flex items-start justify-end"
    >
      {/* Backdrop */}
      <button
        type="button"
        className="absolute inset-0 bg-black/40 dark:bg-black/60 cursor-default"
        onClick={onClose}
        aria-label={t('aria.bibframeCatalog.closeWorkDetails')}
        tabIndex={-1}
      />

      {/* Slide-in panel */}
      <div className="relative z-10 h-full w-full max-w-2xl bg-lsc-white dark:bg-earth-900 shadow-lg overflow-y-auto">
        {/* Panel header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-lsc-white dark:bg-earth-900 border-b border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light">
            <Layers className="w-5 h-5" aria-hidden="true" />
            <span className="font-semibold text-sm uppercase tracking-wide">BIBFRAME Work Detail</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            aria-label={t('aria.bibframeCatalog.closePanel')}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" aria-label={t('aria.bibframeCatalog.loadingWorkDetails')} />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="px-5 py-10 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 mx-auto text-amber-500" aria-hidden="true" />
            <p className="text-lsc-dark/80 dark:text-lsc-cream/80">Could not load work details. Please try again.</p>
          </div>
        )}

        {/* Content */}
        {work && (
          <div className="px-5 py-6 space-y-8">
            {/* ── WORK LEVEL ── */}
            <section aria-labelledby="work-heading">
              <div className="flex items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lsc-orange text-white text-xs font-semibold uppercase tracking-wide">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <BibframeTooltip
                    term="Work"
                    definition="A Work is the abstract intellectual or artistic content — the story, ideas, or music — independent of any particular edition or format. Think of it as 'Hamlet the play' rather than any specific book."
                  />
                </span>
              </div>

              <h2 id="work-heading" className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-snug">
                {work.title}
                {work.subtitle && (
                  <span className="block text-lg font-normal text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {work.subtitle}
                  </span>
                )}
              </h2>

              {work.summary && (
                <p className="mt-4 text-lsc-dark/80 dark:text-lsc-cream/80 leading-relaxed text-sm">
                  {work.summary}
                </p>
              )}

              {/* Work metadata grid */}
              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {work.genre_form && (
                  <div className="flex items-start gap-2">
                    <Tag className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">Genre / Form</dt>
                      <dd className="text-sm text-lsc-dark dark:text-lsc-cream">{formatGenre(work.genre_form)}</dd>
                    </div>
                  </div>
                )}
                {work.language && (
                  <div className="flex items-start gap-2">
                    <Globe className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">Language</dt>
                      <dd className="text-sm text-lsc-dark dark:text-lsc-cream">{work.language}</dd>
                    </div>
                  </div>
                )}
                {work.origin_date && (
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">Origin Date</dt>
                      <dd className="text-sm text-lsc-dark dark:text-lsc-cream">{work.origin_date}</dd>
                    </div>
                  </div>
                )}
                {work.dewey_classification && (
                  <div className="flex items-start gap-2">
                    <Hash className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">Dewey Classification</dt>
                      <dd className="text-sm font-mono text-lsc-dark dark:text-lsc-cream">{work.dewey_classification}</dd>
                    </div>
                  </div>
                )}
                {work.lc_classification && (
                  <div className="flex items-start gap-2">
                    <Hash className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">LC Classification</dt>
                      <dd className="text-sm font-mono text-lsc-dark dark:text-lsc-cream">{work.lc_classification}</dd>
                    </div>
                  </div>
                )}
                {work.series_title && (
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <BookOpen className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">Series</dt>
                      <dd className="text-sm text-lsc-dark dark:text-lsc-cream">
                        {work.series_title}
                        {work.series_number && ` (vol. ${work.series_number})`}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>
            </section>

            {/* ── INSTANCE LEVEL ── */}
            <section aria-labelledby="instances-heading">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lsc-orange text-white text-xs font-semibold uppercase tracking-wide">
                  <Package className="w-3.5 h-3.5" aria-hidden="true" />
                  <BibframeTooltip
                    term="Instances"
                    definition="An Instance is a specific published edition or format of a Work — for example, the 2019 paperback edition or the audiobook version. One Work can have many Instances."
                  />
                </span>
                <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                  {work.instances.length} edition{work.instances.length !== 1 ? 's' : ''}
                </span>
              </div>
              <h3 id="instances-heading" className="sr-only">Editions and Formats</h3>

              {work.instances.length === 0 ? (
                <div className="rounded-lg border border-lsc-border dark:border-earth-700 px-5 py-6 text-center text-lsc-dark/60 dark:text-lsc-cream/70 text-sm">
                  No editions recorded for this work yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {work.instances.map((instance, idx) => (
                    <InstancePanel key={instance.id} instance={instance} index={idx} />
                  ))}
                </div>
              )}
            </section>

            {/* Caching indicator */}
            <div className="flex items-center gap-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/70 border-t border-lsc-border dark:border-earth-700 pt-4">
              <Database className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span>
                Metadata sourced from BIBFRAME catalog. Results are cached for up to 1 hour to ensure fast loading.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ==================== Work Result Card ====================

interface WorkCardProps {
  work: BibframeWork
  onClick: (id: number) => void
}

function WorkCard({ work, onClick }: WorkCardProps): React.ReactElement {
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <article
      className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-5 hover:shadow-md transition-all duration-200 cursor-pointer focus-within:ring-2 focus-within:ring-lsc-orange border border-transparent hover:border-lsc-orange/20 dark:hover:border-lsc-orange/20"
      onClick={() => onClick(work.id)}
    >
      <button
        type="button"
        className="w-full text-left focus:outline-none"
        onClick={() => onClick(work.id)}
        aria-label={`View BIBFRAME details for ${work.title}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream leading-snug">
              {work.title}
            </h3>
            {work.subtitle && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5 truncate" title={work.subtitle}>
                {work.subtitle}
              </p>
            )}
          </div>
          {/* Hierarchy level badges */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {typeof work.instance_count === 'number' && (
              <span
                className="text-xs px-2 py-0.5 rounded-full bg-earth-50 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light font-medium"
                title={`${work.instance_count} edition(s) / format(s)`}
              >
                {work.instance_count} ed.
              </span>
            )}
            {typeof work.item_count === 'number' && (
              <span
                className={clsx(
                  'text-xs px-2 py-0.5 rounded-full font-medium',
                  work.item_count > 0
                    ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-lsc-cream text-lsc-dark/60 dark:bg-earth-700 dark:text-lsc-cream/70'
                )}
                title={`${work.item_count} physical/digital cop${work.item_count === 1 ? 'y' : 'ies'}`}
              >
                {work.item_count} cop{work.item_count === 1 ? 'y' : 'ies'}
              </span>
            )}
          </div>
        </div>

        {/* Work metadata row */}
        <div className="mt-3 flex items-center gap-3 flex-wrap text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
          {work.genre_form && (
            <span className="inline-flex items-center gap-1">
              <Tag className="w-3 h-3" aria-hidden="true" />
              {formatGenre(work.genre_form)}
            </span>
          )}
          {work.language && (
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3 h-3" aria-hidden="true" />
              {work.language.toUpperCase()}
            </span>
          )}
          {work.origin_date && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {work.origin_date}
            </span>
          )}
          {work.dewey_classification && (
            <span className="inline-flex items-center gap-1 font-mono">
              <Hash className="w-3 h-3" aria-hidden="true" />
              {work.dewey_classification}
            </span>
          )}
        </div>

        {work.summary && (
          <p className="mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2 leading-relaxed" title={work.summary}>
            {work.summary}
          </p>
        )}
      </button>
    </article>
  )
}

// ==================== Filter Panel ====================

interface FilterState {
  title: string
  author: string
  subject: string
  genre: string
  language: string
  year_min: string
  year_max: string
}

const EMPTY_FILTERS: FilterState = {
  title: '',
  author: '',
  subject: '',
  genre: '',
  language: '',
  year_min: '',
  year_max: '',
}

// ==================== Main Page ====================

export default function BibframeCatalogPage(): React.ReactElement {
  const [searchParams] = useSearchParams()

  // Search state
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [submittedQuery, setSubmittedQuery] = useState(() => searchParams.get('q') ?? '')
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [sortValue, setSortValue] = useState('relevance-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null)

  // Debounced filters to limit API calls while typing
  const debouncedFilters = {
    title: useDebounce(filters.title, FILTER_DEBOUNCE),
    author: useDebounce(filters.author, FILTER_DEBOUNCE),
    subject: useDebounce(filters.subject, FILTER_DEBOUNCE),
    genre: useDebounce(filters.genre, FILTER_DEBOUNCE),
    language: filters.language, // select - no debounce needed
    year_min: useDebounce(filters.year_min, FILTER_DEBOUNCE),
    year_max: useDebounce(filters.year_max, FILTER_DEBOUNCE),
  }

  const searchInputRef = useRef<HTMLInputElement>(null)

  // Derive sort params
  const currentSort = (SORT_OPTIONS.find((o) => o.value === sortValue) ?? SORT_OPTIONS[0])!

  const hasFilters = Object.values(filters).some(Boolean)
  const hasSearch = Boolean(submittedQuery)

  // ── Build query params for API ──
  const apiParams: BibframeSearchParams = {
    ...(submittedQuery ? { q: submittedQuery } : {}),
    ...(debouncedFilters.title ? { title: debouncedFilters.title } : {}),
    ...(debouncedFilters.author ? { author: debouncedFilters.author } : {}),
    ...(debouncedFilters.subject ? { subject: debouncedFilters.subject } : {}),
    ...(debouncedFilters.genre ? { genre: debouncedFilters.genre } : {}),
    ...(debouncedFilters.language ? { language: debouncedFilters.language } : {}),
    ...(debouncedFilters.year_min ? { year_min: Number(debouncedFilters.year_min) } : {}),
    ...(debouncedFilters.year_max ? { year_max: Number(debouncedFilters.year_max) } : {}),
    ...(currentSort.sort_by ? { sort_by: currentSort.sort_by } : {}),
    ...(currentSort.sort_direction ? { sort_direction: currentSort.sort_direction } : {}),
    page: currentPage,
    per_page: 20,
  }

  const useSearch = hasSearch || hasFilters

  const {
    data,
    isLoading,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['bibframe-catalog', apiParams],
    queryFn: () =>
      useSearch
        ? searchBibframeCatalog(apiParams)
        : listBibframeWorks(currentPage, 20),
    staleTime: 1000 * 60 * 30, // 30 min – backend caches 1 hour
  })

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
      if (e.key === 'Escape' && selectedWorkId) {
        setSelectedWorkId(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [selectedWorkId])

  // ── Handlers ──
  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setSubmittedQuery(query)
    setCurrentPage(1)
  }

  function handleClearSearch() {
    setQuery('')
    setSubmittedQuery('')
    setCurrentPage(1)
    searchInputRef.current?.focus()
  }

  function handleClearFilters() {
    setFilters(EMPTY_FILTERS)
    setCurrentPage(1)
  }

  function handleFilterChange(field: keyof FilterState, value: string) {
    setFilters((prev) => ({ ...prev, [field]: value }))
    setCurrentPage(1)
  }

  function handleSortChange(value: string) {
    setSortValue(value)
    setCurrentPage(1)
  }

  const totalPages = data?.pages ?? 1
  const totalItems = data?.total ?? 0

  return (
    <div className="space-y-8 px-4 py-8 max-w-5xl mx-auto">
      {/* ── Page Header ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Standard Catalog
          </Link>
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
              <Layers className="w-7 h-7 text-lsc-orange flex-shrink-0" aria-hidden="true" />
              BIBFRAME Catalog
            </h1>
            <p className="mt-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed max-w-2xl">
              Browse the catalog using the{' '}
              <a
                href="https://www.loc.gov/bibframe/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-lsc-orange hover:underline"
              >
                BIBFRAME
              </a>{' '}
              data model — a modern Library of Congress standard that organises resources into{' '}
              <strong>Works</strong> (the idea), <strong>Instances</strong> (editions / formats), and{' '}
              <strong>Items</strong> (physical copies on the shelf).
            </p>
          </div>

          {/* Cache indicator */}
          <div className="flex items-center gap-1.5 text-xs text-lsc-dark/50 dark:text-lsc-cream/70 bg-lsc-cream dark:bg-earth-800 rounded-lg px-3 py-2 flex-shrink-0">
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            Results cached up to 1 hr
          </div>
        </div>

        {/* BIBFRAME hierarchy legend */}
        <div className="flex items-center gap-3 flex-wrap pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lsc-orange text-white text-xs font-semibold">
            <Layers className="w-3 h-3" aria-hidden="true" />
            Work — abstract content
          </span>
          <span className="text-lsc-dark/40 dark:text-lsc-cream/70 text-sm" aria-hidden="true">→</span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lsc-orange text-white text-xs font-semibold">
            <Package className="w-3 h-3" aria-hidden="true" />
            Instance — edition / format
          </span>
          <span className="text-lsc-dark/40 dark:text-lsc-cream/70 text-sm" aria-hidden="true">→</span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-600 text-white text-xs font-semibold">
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            Item — physical / digital copy
          </span>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <form onSubmit={handleSearch} className="max-w-2xl">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/70"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={500}
              placeholder={t('placeholder.bibframeCatalog.searchTitlesSubjectsPress')}
              aria-label={t('aria.bibframeCatalog.searchBibframeCatalog')}
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-lsc-dark/50 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                aria-label={t('aria.advancedStaffSearchModal.clearSearch')}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-3 rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold shadow-sm disabled:opacity-50 transition-colors"
          >
            {isLoading ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-label={t('aria.bibframeCatalog.searching')} /> : 'Search'}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="bibframe-filter-panel"
            className={clsx(
              'px-4 py-3 rounded-xl border-2 font-medium flex items-center gap-2 transition-colors',
              showFilters
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800'
            )}
          >
            <Filter className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Filters</span>
            {hasFilters && (
              <span className="bg-white dark:bg-earth-800 text-lsc-orange text-xs px-1.5 py-0.5 rounded-full font-bold">
                {Object.values(filters).filter(Boolean).length}
              </span>
            )}
          </button>
        </div>
      </form>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <div
          id="bibframe-filter-panel"
          role="region"
          aria-label={t('aria.bibframeCatalog.bibframeSearchFilters')}
          className="bg-lsc-cream/60 dark:bg-earth-800/60 rounded-xl border border-lsc-orange/20 dark:border-lsc-orange/10 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
              BIBFRAME Filters
            </h2>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs text-lsc-orange hover:underline flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Clear all filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Title */}
            <div>
              <label htmlFor="bf-filter-title" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Title contains
              </label>
              <input
                id="bf-filter-title"
                type="text"
                value={filters.title}
                onChange={(e) => handleFilterChange('title', e.target.value)}
                maxLength={200}
                placeholder={t('placeholder.bibframeCatalog.filterByTitle')}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>

            {/* Author */}
            <div>
              <label htmlFor="bf-filter-author" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Author / Creator
              </label>
              <input
                id="bf-filter-author"
                type="text"
                value={filters.author}
                onChange={(e) => handleFilterChange('author', e.target.value)}
                maxLength={200}
                placeholder={t('placeholder.bibframeCatalog.filterByAuthor')}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>

            {/* Subject */}
            <div>
              <label htmlFor="bf-filter-subject" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Subject
              </label>
              <input
                id="bf-filter-subject"
                type="text"
                value={filters.subject}
                onChange={(e) => handleFilterChange('subject', e.target.value)}
                maxLength={200}
                placeholder={t('placeholder.bibframeCatalog.filterBySubject')}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>

            {/* Genre */}
            <div>
              <label htmlFor="bf-filter-genre" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Genre / Form
              </label>
              <input
                id="bf-filter-genre"
                type="text"
                value={filters.genre}
                onChange={(e) => handleFilterChange('genre', e.target.value)}
                maxLength={200}
                placeholder={t('placeholder.bibframeCatalog.egFictionBiography')}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>

            {/* Language */}
            <div>
              <label htmlFor="bf-filter-language" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Language
              </label>
              <select
                id="bf-filter-language"
                value={filters.language}
                onChange={(e) => handleFilterChange('language', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <option value="">Any Language</option>
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>{l.label} ({l.code})</option>
                ))}
              </select>
            </div>

            {/* Year Range */}
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1.5">
                Publication Year Range
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={filters.year_min}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === '' || (Number(value) >= 1000 && Number(value) <= CURRENT_YEAR + 5)) {
                      handleFilterChange('year_min', value)
                    }
                  }}
                  min={1000}
                  max={CURRENT_YEAR + 5}
                  placeholder={t('placeholder.bibframeCatalog.from')}
                  aria-label={t('aria.bibframeCatalog.yearFrom')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
                <span className="text-lsc-dark/50 dark:text-lsc-cream/70 text-xs flex-shrink-0">—</span>
                <input
                  type="number"
                  value={filters.year_max}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === '' || (Number(value) >= 1000 && Number(value) <= CURRENT_YEAR + 5)) {
                      handleFilterChange('year_max', value)
                    }
                  }}
                  min={1000}
                  max={CURRENT_YEAR + 5}
                  placeholder={t('placeholder.bibframeCatalog.to')}
                  aria-label={t('aria.bibframeCatalog.yearTo')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>
              {filters.year_min && filters.year_max && Number(filters.year_min) > Number(filters.year_max) && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  "From" year is after "To" year
                </p>
              )}
            </div>
          </div>

          {/* Info note for staff */}
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 flex items-center gap-1.5 pt-1">
            <Info className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            Author and subject filters search within BIBFRAME Work metadata fields. For precise authority-controlled searches, use the Linked Data or SPARQL tools.
          </p>
        </div>
      )}

      {/* ── Sort + Results Count ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {isLoading ? (
            'Loading…'
          ) : (
            <>
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">{totalItems.toLocaleString()}</span>
              {' '}Work{totalItems !== 1 ? 's' : ''} found
              {(isFetching && !isLoading) && (
                <span className="ml-2 text-lsc-orange text-xs">(refreshing…)</span>
              )}
            </>
          )}
        </p>

        <div className="flex items-center gap-2">
          <label htmlFor="bf-sort" className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 flex items-center gap-1">
            <ArrowUpDown className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sort by</span>
          </label>
          <select
            id="bf-sort"
            value={sortValue}
            onChange={(e) => handleSortChange(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Results ── */}
      <div aria-live="polite" aria-atomic="false">
        {/* Loading skeleton */}
        {isLoading && (
          <div className="space-y-4" aria-label={t('aria.bibframeCatalog.loadingBibframeWorks')}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-lg bg-lsc-cream dark:bg-earth-800 motion-safe:animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div className="text-center py-12 space-y-3" role="alert">
            <AlertTriangle className="w-12 h-12 mx-auto text-amber-500" aria-hidden="true" />
            <p className="text-lsc-dark/80 dark:text-lsc-cream/80 font-medium">
              Unable to load BIBFRAME catalog
            </p>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
              The catalog service may be temporarily unavailable. Please try again shortly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && data && data.items.length === 0 && (
          <div className="text-center py-16 space-y-4">
            <BookOpen className="w-16 h-16 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" aria-hidden="true" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-lg font-medium">
              No Works found
            </p>
            <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 max-w-sm mx-auto">
              {hasSearch || hasFilters
                ? 'Try adjusting your search terms or clearing some filters.'
                : 'The BIBFRAME catalog is empty. Records can be imported from MARC or cataloged directly.'}
            </p>
            {(hasSearch || hasFilters) && (
              <div className="flex items-center justify-center gap-3">
                {hasSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="px-4 py-2 rounded-lg border border-lsc-orange/30 text-lsc-orange text-sm hover:bg-lsc-orange/10"
                  >
                    Clear search
                  </button>
                )}
                {hasFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-4 py-2 rounded-lg border border-lsc-orange/30 text-lsc-orange text-sm hover:bg-lsc-orange/10"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Work cards */}
        {!isLoading && !error && data && data.items.length > 0 && (
          <div className="space-y-4">
            {data.items.map((work: BibframeWork) => (
              <WorkCard
                key={work.id}
                work={work}
                onClick={(id) => setSelectedWorkId(id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Pagination ── */}
      {!isLoading && totalPages > 1 && (
        <nav aria-label={t('aria.bibframeCatalog.bibframeCatalogPagination')} className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-40 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-earth-800 text-sm"
          >
            Previous
          </button>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 px-3">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-40 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-earth-800 text-sm"
          >
            Next
          </button>
        </nav>
      )}

      {/* ── Work Detail Slide-Over Panel ── */}
      {selectedWorkId !== null && (
        <WorkDetailPanel
          workId={selectedWorkId}
          onClose={() => setSelectedWorkId(null)}
        />
      )}
    </div>
  )
}
