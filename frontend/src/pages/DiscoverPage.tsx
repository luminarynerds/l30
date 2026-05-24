/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen, ChevronLeft, ChevronRight, Star,
  Loader2, Sparkles, Headphones, Monitor, Disc3, Gamepad2,
} from 'lucide-react'
import { Cover } from '@/components/Cover'
import ShelfChipRow from '@/components/discover/ShelfChipRow'
import { type CatalogItem } from '@/api/catalog-api'
import { type ContentFormat } from '@/api/domains/catalog/unified-search-api'
import { getPublicStaffPicksLists, getPublicStaffPicksList } from '@/api/staff-picks-api'
import { fetchApi } from '@/api/fetchApi'
import { t } from '@/i18n'

// Each tab's `formats` list is sent as repeated `item_types` query params to
// /catalog/search, which OR-joins them in SQL. Equipment rolls up kit/tool
// because those are device-with-accessory checkouts that share the same
// patron mental model ("a thing the library lends, not a book").
// Periodicals = magazine only today; widens if we ever ingest serials.
type FormatTab = { value: string; label: string; formats?: ContentFormat[] }
const FORMAT_TABS: FormatTab[] = [
  { value: '', label: 'All Formats' },
  { value: 'book', label: 'Books', formats: ['book'] },
  { value: 'audiobook', label: 'Audiobooks', formats: ['audiobook'] },
  { value: 'ebook', label: 'E-Books', formats: ['ebook'] },
  { value: 'dvd', label: 'DVDs', formats: ['dvd', 'bluray'] },
  { value: 'game', label: 'Games', formats: ['game'] },
  { value: 'equipment', label: 'Equipment', formats: ['equipment', 'kit', 'tool'] },
  { value: 'magazine', label: 'Periodicals', formats: ['magazine'] },
]

type ReadingLevel = '' | 'beginner' | 'intermediate' | 'advanced'

// Reading-level chips map to coarse min/max Lexile bands. Deliberately broad
// -- the goal is "roughly my child's level", not Lexile-precision filtering.
const READING_LEVEL_BANDS: Record<Exclude<ReadingLevel, ''>, { min: number; max: number | null }> = {
  beginner: { min: 0, max: 500 },
  intermediate: { min: 500, max: 1000 },
  advanced: { min: 1000, max: null },
}

const LANGUAGE_OPTIONS = [
  { value: '', label: 'Any language' },
  { value: 'eng', label: 'English' },
  { value: 'spa', label: 'Spanish' },
] as const
type LanguageChoice = (typeof LANGUAGE_OPTIONS)[number]['value']

const SLIDE_COLORS = [
  'bg-lsc-rose',
  'bg-[#4A6E66]',
  'bg-[#7d5aaf]',
  'bg-lsc-rose-dark',
  'bg-[#7BA098]',
]

// Digital item types route to "Borrow now" semantics. Anything else is
// physical-with-a-hold flow. Equipment/kit follows the same physical path.
const DIGITAL_ITEM_TYPES = new Set(['ebook', 'audiobook'])

type StatusKind = 'available' | 'checkedOut' | 'onOrder' | 'inTransit' | 'unavailable' | 'unknown'

interface StatusInfo {
  kind: StatusKind
  label: string
}

/**
 * Map the 19-value ItemStatus enum down to the 4 spec'd display states plus
 * 'unavailable' for terminal/non-circulating statuses and 'unknown' for the
 * legacy sidebar rows that don't carry status yet. Centralised so the badge,
 * the link aria-label and the primary-action picker all agree.
 */
function statusInfo(rawStatus: string | null | undefined): StatusInfo {
  if (!rawStatus) return { kind: 'unknown', label: '' }
  switch (rawStatus) {
    case 'available':
      return { kind: 'available', label: t('discover.status.available', 'Available') }
    case 'on_order':
      return { kind: 'onOrder', label: t('discover.status.onOrder', 'On order') }
    case 'in_transit':
      return { kind: 'inTransit', label: t('discover.status.inTransit', 'In transit') }
    case 'checked_out':
    case 'on_hold':
    case 'in_processing':
    case 'in_mending':
    case 'claims_returned':
    case 'damaged_repairable':
      return { kind: 'checkedOut', label: t('discover.status.checkedOut', 'Checked out') }
    default:
      // lost*, withdrawn*, missing, damaged, damaged_withdrawn, reference, restricted
      return { kind: 'unavailable', label: t('discover.status.unavailable', 'Unavailable') }
  }
}

interface PrimaryAction {
  label: string
  to: string
}

/**
 * Format-aware primary action.
 *
 * - Physical, available -> Place hold (deeplinks to /catalog/{id}?action=hold;
 *   the detail page already owns PlaceHoldModal + branch/pickup logic).
 * - Physical, checked_out -> Join waitlist (same target; messaging only).
 * - Physical, on_order / in_transit -> Place hold (queue is meaningful).
 * - Physical, unavailable -> no action (View Details remains via the title link).
 * - Digital (ebook/audiobook) -> Borrow now -> /catalog/{id} (View Details).
 *   Routing direct to OverDrive/Hoopla needs a catalog<->streaming bridge
 *   that doesn't exist yet (streaming_item_id ≠ catalog_id). Follow-up.
 */
function primaryAction(item: { id: number; item_type?: string | null }, kind: StatusKind): PrimaryAction | null {
  const itemType = (item.item_type ?? '').toLowerCase()
  const isDigital = DIGITAL_ITEM_TYPES.has(itemType)
  const href = `/catalog/${item.id}`

  if (isDigital) {
    return { label: t('discover.action.borrowNow', 'Borrow now'), to: href }
  }

  switch (kind) {
    case 'available':
    case 'onOrder':
    case 'inTransit':
      return { label: t('discover.action.placeHold', 'Place hold'), to: `${href}?action=hold` }
    case 'checkedOut':
      return { label: t('discover.action.joinWaitlist', 'Join waitlist'), to: `${href}?action=hold` }
    case 'unavailable':
    case 'unknown':
    default:
      return null
  }
}

// Visual badge palette. Tuned for WCAG AA against the card background;
// 'available' uses forest-600 (currently shipped). earth-600 (#54505C) on
// white is ~8.2:1, comfortably AA for the small-text badge — earth-500
// (#6E6A76) sits at ~5.8:1 which clears normal-text AA but is close enough
// to the small-text 4.5:1 floor that we prefer earth-600 here.
const BADGE_CLASSES: Record<StatusKind, string> = {
  available: 'bg-forest-600 text-white',
  onOrder: 'bg-earth-600 text-white',
  inTransit: 'bg-earth-600 text-white',
  checkedOut: 'bg-earth-200 text-earth-800 dark:bg-earth-700 dark:text-cream-200',
  unavailable: 'bg-earth-200 text-earth-800 dark:bg-earth-700 dark:text-cream-200',
  unknown: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-cream-300',
}

function StatusBadge({ status, className = '' }: { status: StatusInfo; className?: string }): React.ReactElement | null {
  if (status.kind === 'unknown') return null
  return (
    // aria-hidden because the status is already part of the surrounding
    // link's aria-label. Without this, the badge becomes a free-standing
    // generic node that announces (e.g.) "Available" before the heading —
    // the exact a11y regression the panel review flagged. Visual rendering
    // is unaffected.
    <span
      aria-hidden="true"
      data-testid="status-badge"
      data-status={status.kind}
      className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${BADGE_CLASSES[status.kind]} ${className}`}
    >
      {status.label}
    </span>
  )
}

function itemTypeIcon(type: string) {
  switch (type) {
    case 'audiobook': return <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
    case 'ebook': return <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
    case 'dvd': case 'bluray': case 'cd': case 'vinyl':
      return <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />
    case 'game': return <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
    default: return <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
  }
}

function buildAriaLabel(title: string, itemType: string | null | undefined, status: StatusInfo): string {
  // Composition: "{title}, {format}, {status}". Title first satisfies the
  // a11y review finding that the bare-generic "Available" announced before
  // the heading. The status segment is omitted when unknown so SR users
  // aren't told "format, ," with an empty tail.
  const parts: string[] = [title]
  if (itemType) parts.push(itemType)
  if (status.kind !== 'unknown') parts.push(status.label)
  return parts.join(', ')
}

function FeaturedSlide({ item, color, eager }: { item: CatalogItem; color: string; eager: boolean }) {
  const status = statusInfo(item.status)
  const action = primaryAction(item, status.kind)
  const aria = buildAriaLabel(item.title, item.item_type, status)
  return (
    <div className={`${color} rounded-xl p-6 flex gap-6 min-w-0 h-64 snap-center shrink-0 w-full md:w-[calc(50%-0.5rem)]`}>
      <Link
        to={`/catalog/${item.id}`}
        aria-label={aria}
        className="shrink-0 w-36 h-52 -mb-4 rounded-lg shadow-lg overflow-hidden bg-white/10 hover:scale-[1.02] transition-transform focus-ring"
      >
        <Cover
          itemId={item.id}
          title={item.title}
          itemType={item.item_type}
          hasCover={!!item.cover_url}
          size="carousel"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
        />
      </Link>

      <div className="flex flex-col min-w-0 text-white py-1">
        <h3 className="font-serif font-bold text-lg leading-tight truncate">
          <Link to={`/catalog/${item.id}`} className="hover:underline decoration-2 underline-offset-2">
            {item.title}
          </Link>
        </h3>
        {item.author && (
          <p className="text-white/80 text-sm mt-1 truncate">by {item.author}</p>
        )}

        <div className="mt-2">
          <StatusBadge status={status} className="bg-white/15 text-white" />
        </div>

        {item.description && (
          <p className="text-white/70 text-sm mt-2 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        {action ? (
          <Link
            to={action.to}
            className="mt-auto inline-flex self-start items-center gap-2 px-4 py-2 bg-white text-lsc-dark text-sm font-semibold rounded-full hover:bg-white/90 transition-colors focus-ring"
          >
            {action.label}
          </Link>
        ) : (
          <Link
            to={`/catalog/${item.id}`}
            className="mt-auto inline-flex self-start items-center gap-2 px-4 py-2 bg-white text-lsc-dark text-sm font-semibold rounded-full hover:bg-white/90 transition-colors focus-ring"
          >
            {t('discover.action.viewDetails', 'View Details')}
          </Link>
        )}
      </div>
    </div>
  )
}

function BookCard({ item }: { item: CatalogItem }) {
  const status = statusInfo(item.status)
  const action = primaryAction(item, status.kind)
  const aria = buildAriaLabel(item.title, item.item_type, status)
  return (
    // No longer wraps the whole card in <Link>: the action button below
    // is a sibling Link, which is an a11y-invalid nested-interactive when
    // the outer is also a Link. Title + cover are each their own link.
    <article className="group bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm hover:shadow-soft-md transition-all overflow-hidden flex flex-col">
      <Link
        to={`/catalog/${item.id}`}
        aria-label={aria}
        className="relative h-48 bg-lsc-cream dark:bg-earth-900 overflow-hidden block focus-ring"
      >
        <Cover
          itemId={item.id}
          title={item.title}
          itemType={item.item_type}
          hasCover={!!item.cover_url}
          size="grid"
        />
        <span className="absolute top-2 right-2">
          <StatusBadge status={status} />
        </span>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream leading-tight truncate">
          <Link
            to={`/catalog/${item.id}`}
            className="hover:text-lsc-rose transition-colors focus-ring rounded"
          >
            {item.title}
          </Link>
        </h3>
        {item.author && (
          <p className="text-sm text-earth-500 dark:text-cream-400 mt-1 truncate">{item.author}</p>
        )}

        {item.description && (
          <p className="text-sm text-earth-500 dark:text-cream-400 mt-2 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-auto pt-3 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-lsc-cream dark:bg-earth-900 text-earth-600 dark:text-cream-400 rounded-full">
            {itemTypeIcon(item.item_type)}
            {item.item_type}
          </span>
          {action && (
            <Link
              to={action.to}
              data-testid="primary-action"
              className="ml-auto inline-flex items-center text-xs font-medium px-3 py-1 rounded-full bg-lsc-rose text-white hover:bg-lsc-rose/90 transition-colors focus-ring opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            >
              {action.label}
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

function SidebarItem({ item, note }: {
  item: { id: number; title: string; author: string | null; cover_url?: string | null; item_type?: string | null; status?: string | null }
  note?: string | null
}) {
  const status = statusInfo(item.status)
  const aria = buildAriaLabel(item.title, item.item_type, status)
  return (
    <Link
      to={`/catalog/${item.id}`}
      aria-label={aria}
      className="flex gap-3 group py-2 focus-ring rounded-lg"
    >
      <div className="w-10 h-14 rounded bg-lsc-cream dark:bg-earth-900 overflow-hidden shrink-0">
        <Cover
          itemId={item.id}
          title={item.title}
          itemType={item.item_type ?? null}
          hasCover={!!item.cover_url}
          size="sidebar"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate group-hover:text-lsc-rose transition-colors">
          {item.title}
        </p>
        {item.author && (
          <p className="text-xs text-earth-500 dark:text-cream-400 truncate">{item.author}</p>
        )}
        {status.kind !== 'unknown' && (
          <div className="mt-1">
            <StatusBadge status={status} />
          </div>
        )}
        {note && (
          <p className="text-xs text-earth-400 dark:text-cream-500 italic truncate mt-0.5">{note}</p>
        )}
      </div>
    </Link>
  )
}

interface ChipGroupOption {
  value: string
  label: string
}

function ChipGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  options: ChipGroupOption[]
}): React.ReactElement {
  return (
    <div className="flex items-center gap-2" role="radiogroup" aria-label={label}>
      <span className="text-sm text-earth-700 dark:text-cream-300">{label}:</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const selected = value === opt.value
          return (
            <button
              key={opt.value || '__any__'}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={`text-sm px-3 py-1 rounded-full focus-ring transition-colors ${
                selected
                  ? 'bg-lsc-rose text-white font-medium'
                  : 'text-earth-700 dark:text-cream-300 bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-rose/10'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function DiscoverPage(): React.ReactElement {
  const [activeFilter, setActiveFilter] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)
  const [language, setLanguage] = useState<LanguageChoice>('')
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>('')
  const [largePrintOnly, setLargePrintOnly] = useState(false)

  // New arrivals for featured carousel
  const { data: featured, isLoading: featuredLoading } = useQuery({
    queryKey: ['discover-featured'],
    queryFn: () => fetchApi('/catalog?is_new=true&per_page=5'),
    staleTime: 5 * 60 * 1000,
  })

  // Browseable grid. Over-fetched (per_page=20) because we filter out
  // carousel + staff-pick IDs client-side and still want a full-looking grid
  // of ~12 cards. Backend has no exclude_ids param yet; this keeps the change
  // self-contained to a single component.
  const { data: browse, isLoading: browseLoading } = useQuery({
    queryKey: ['discover-browse', activeFilter, language, readingLevel, largePrintOnly],
    queryFn: () => {
      const params = new URLSearchParams({ per_page: '20' })
      const activeTab = FORMAT_TABS.find((tab) => tab.value === activeFilter)
      for (const fmt of activeTab?.formats ?? []) params.append('item_types', fmt)
      if (language) params.append('language', language)
      if (largePrintOnly) params.append('is_large_print', 'true')
      if (readingLevel) {
        const band = READING_LEVEL_BANDS[readingLevel]
        params.append('min_lexile', String(band.min))
        if (band.max !== null) params.append('max_lexile', String(band.max))
      }
      return fetchApi(`/catalog/search?${params}`)
    },
    staleTime: 5 * 60 * 1000,
  })

  // Staff picks (public endpoint, no auth needed)
  const { data: staffPicksLists } = useQuery({
    queryKey: ['discover-staff-picks-lists'],
    queryFn: () => getPublicStaffPicksLists(3),
    staleTime: 10 * 60 * 1000,
  })

  const firstListId = staffPicksLists?.[0]?.id
  const { data: staffPicksDetail } = useQuery({
    queryKey: ['discover-staff-picks', firstListId],
    queryFn: () => getPublicStaffPicksList(firstListId!),
    enabled: !!firstListId,
    staleTime: 10 * 60 * 1000,
  })

  // Cross-rail dedup: staff picks have editorial priority; New Arrivals
  // carousel removes any ID also surfaced in the staff-pick rail. Browse grid
  // then removes anything in either rail. Editions (book + audiobook of the
  // same title) keep both IDs — dedup is by catalog id only, not by title.
  const { featuredItems, browseItems } = useMemo(() => {
    const rawFeatured: CatalogItem[] = featured?.items || []
    const rawBrowse: CatalogItem[] = browse?.items || []
    const staffPickIds = new Set<number>(
      (staffPicksDetail?.items || []).map((p) => p.catalog_item.id),
    )
    const dedupedFeatured = rawFeatured.filter((it) => !staffPickIds.has(it.id))
    const featuredIds = new Set<number>(dedupedFeatured.map((it) => it.id))
    const dedupedBrowse = rawBrowse
      .filter((it) => !featuredIds.has(it.id) && !staffPickIds.has(it.id))
      .slice(0, 12)
    return { featuredItems: dedupedFeatured, browseItems: dedupedBrowse }
  }, [featured, browse, staffPicksDetail])

  const canPrev = slideIndex > 0
  const canNext = slideIndex < Math.max(0, featuredItems.length - 2)

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Discover
        </h1>
        <p className="text-earth-500 dark:text-cream-400 mt-1">
          Staff picks, new arrivals, and what neighbors are borrowing this month.
        </p>
      </div>

      {/* Featured Carousel */}
      <section aria-label="New arrivals">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
            New Arrivals
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setSlideIndex(Math.max(0, slideIndex - 1))}
              disabled={!canPrev}
              aria-label="Previous featured items"
              className="p-2 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors focus-ring"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSlideIndex(Math.min(featuredItems.length - 2, slideIndex + 1))}
              disabled={!canNext}
              aria-label="Next featured items"
              className="p-2 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors focus-ring"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {featuredLoading ? (
          <div className="flex items-center justify-center h-64 text-earth-400">
            <Loader2 className="w-8 h-8 animate-spin" aria-label="Loading featured items" />
          </div>
        ) : featuredItems.length > 0 ? (
          <div className="overflow-hidden">
            <div
              className="flex gap-4 transition-transform duration-300 ease-in-out"
              style={{ transform: `translateX(-${slideIndex * 52}%)` }}
            >
              {featuredItems.map((item, i) => (
                <FeaturedSlide
                  key={item.id}
                  item={item}
                  color={SLIDE_COLORS[i % SLIDE_COLORS.length] ?? ''}
                  eager={i < 2}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-earth-400 dark:text-cream-500 bg-lsc-cream dark:bg-earth-900 rounded-xl">
            <p>Check back soon for new arrivals</p>
          </div>
        )}
      </section>

      {/* Readers'-advisory shelves chip row */}
      <ShelfChipRow />

      {/* Main content + sidebar */}
      <div className="flex gap-8">
        <section className="flex-1 min-w-0" aria-label="Browse catalog">
          <div className="flex items-center gap-2 border-b border-lsc-border dark:border-earth-700 pb-3 mb-4 overflow-x-auto scrollbar-hide">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream shrink-0 mr-2">
              Browse
            </h2>
            <div role="tablist" aria-label="Format" className="flex gap-1">
              {FORMAT_TABS.map((filter) => (
                <button
                  key={filter.value}
                  role="tab"
                  aria-selected={activeFilter === filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`text-sm px-3 py-1.5 rounded-full whitespace-nowrap transition-colors focus-ring ${
                    activeFilter === filter.value
                      ? 'bg-lsc-rose text-white font-medium'
                      : 'text-earth-600 dark:text-cream-400 hover:bg-lsc-cream dark:hover:bg-earth-800'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {/* Refinement chips. Single-select per L30 sidebar convention. */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-6" aria-label="Refine results">
            <ChipGroup
              label="Language"
              value={language}
              onChange={(v) => setLanguage(v as LanguageChoice)}
              options={LANGUAGE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            />
            <ChipGroup
              label="Reading level"
              value={readingLevel}
              onChange={(v) => setReadingLevel(v as ReadingLevel)}
              options={[
                { value: '', label: 'Any' },
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
            <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-cream-300 cursor-pointer focus-within:ring-2 focus-within:ring-lsc-rose focus-within:ring-offset-2 rounded-lg px-2 py-1">
              <input
                type="checkbox"
                checked={largePrintOnly}
                onChange={(e) => setLargePrintOnly(e.target.checked)}
                className="accent-lsc-rose"
              />
              Large print only
            </label>
          </div>

          {browseLoading ? (
            <div className="flex items-center justify-center h-48 text-earth-400">
              <Loader2 className="w-8 h-8 animate-spin" aria-label="Loading catalog" />
            </div>
          ) : browseItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" role="tabpanel">
              {browseItems.map((item) => (
                <BookCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-earth-400 dark:text-cream-500" role="tabpanel">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
              <p>No items found in this category</p>
            </div>
          )}

          {browseItems.length > 0 && (
            <div className="mt-8 text-center">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-xl transition-colors focus-ring"
              >
                View Full Catalog
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 space-y-8">
          <section aria-label="Staff picks">
            <h3 className="text-sm font-bold uppercase tracking-wider text-earth-500 dark:text-cream-400 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              {staffPicksDetail?.title || 'Staff Picks'}
            </h3>
            <div className="space-y-1">
              {staffPicksDetail?.items?.length ? (
                staffPicksDetail.items.slice(0, 5).map((pick) => (
                  <SidebarItem
                    key={pick.id}
                    item={{
                      id: pick.catalog_item.id,
                      title: pick.catalog_item.title,
                      author: pick.catalog_item.author,
                      cover_url: pick.catalog_item.cover_url,
                      item_type: pick.catalog_item.item_type,
                      status: pick.catalog_item.status,
                    }}
                    note={pick.staff_notes}
                  />
                ))
              ) : (
                <p className="text-sm text-earth-400 dark:text-cream-500 italic">
                  Our librarians are curating picks — check back soon
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

// Exposed for tests in src/pages/__tests__/DiscoverPage.test.tsx.
export { statusInfo, primaryAction, buildAriaLabel, FeaturedSlide, BookCard, SidebarItem }
