import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from '@/api/types';
import {
  ShieldAlert,
  BookOpen,
  MapPin,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Ban,
  Lock,
  Clock,
  Library,
  TrendingUp,
  Megaphone,
  X,
  Flame,
  Hash,
  Info,
  FileQuestion,
  Scale,
  Users,
  Globe,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import api from '@/lib/api-client'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

// ==================== TypeScript Interfaces ====================

interface BanReport {
  id: number
  title: string
  author: string
  state: string
  ban_type: 'challenged' | 'restricted' | 'banned' | 'pending'
  reason_category: string
  source?: string
  district?: string
  date_reported?: string
  has_in_catalog?: boolean
  catalog_item_id?: number
  cover_url?: string
}

interface BanReportsResponse {
  items: BanReport[]
  total: number
  page: number
  per_page: number
  pages: number
}

interface StateCount {
  state: string
  count: number
}

interface TypeCount {
  ban_type: string
  count: number
}

interface ReasonCount {
  reason_category: string
  count: number
}

interface BanStats {
  total_reports: number
  total_states: number
  total_has_in_cataloges: number
  by_state: StateCount[]
  by_type: TypeCount[]
  by_reason: ReasonCount[]
}

interface MostBannedBook {
  title: string
  author: string
  report_count: number
  state_count: number
  states: string[]
}

// The API returns dicts, but the UI needs arrays of objects
interface BanStatsRaw {
  total_reports: number
  total_states: number
  total_catalog_matches?: number
  total_has_in_cataloges?: number
  by_state: Record<string, number>
  by_type: Record<string, number>
  by_reason: Record<string, number>
}

function normalizeStats(raw: BanStatsRaw): BanStats {
  return {
    total_reports: raw.total_reports ?? 0,
    total_states: raw.total_states ?? 0,
    total_has_in_cataloges: raw.total_catalog_matches ?? raw.total_has_in_cataloges ?? 0,
    by_state: Object.entries(raw.by_state ?? {}).map(([state, count]) => ({ state, count })),
    by_type: Object.entries(raw.by_type ?? {}).map(([ban_type, count]) => ({ ban_type, count })),
    by_reason: Object.entries(raw.by_reason ?? {}).map(([reason_category, count]) => ({ reason_category, count })),
  }
}

// ==================== Constants ====================

const PER_PAGE = 20

const US_STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'District of Columbia',
}

// ==================== Helper Functions ====================

function getBanTypeBadge(banType: string): { label: string; className: string } {
  switch (banType) {
    case 'banned':
      return {
        label: 'Banned',
        className: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
      }
    case 'restricted':
      return {
        label: 'Restricted',
        className: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
      }
    case 'challenged':
      return {
        label: 'Challenged',
        className: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
      }
    case 'pending':
      return {
        label: 'Pending',
        className: 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light',
      }
    default:
      return {
        label: banType,
        className: 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300',
      }
  }
}

function getBanTypeIcon(banType: string): React.ReactElement {
  switch (banType) {
    case 'banned':
      return <Ban className="w-4 h-4" aria-hidden="true" />
    case 'restricted':
      return <Lock className="w-4 h-4" aria-hidden="true" />
    case 'challenged':
      return <AlertTriangle className="w-4 h-4" aria-hidden="true" />
    case 'pending':
      return <Clock className="w-4 h-4" aria-hidden="true" />
    default:
      return <AlertTriangle className="w-4 h-4" aria-hidden="true" />
  }
}


function formatNumber(n: number): string {
  return n.toLocaleString()
}

const REASON_LABELS: Record<string, string> = {
  sexual_content: 'Sexual Content',
  lgbtq: 'LGBTQ+ Themes',
  race: 'Race & Racism',
  suicide_self_harm: 'Suicide / Self-Harm',
  violence_profanity: 'Violence & Profanity',
  other: 'Other',
}

const SOURCE_LABELS: Record<string, string> = {
  PEN_AMERICA: 'PEN America',
  ALA: 'ala',
  STAFF_ENTRY: 'Staff Entry',
  NEWS: 'News Report',
}

function formatReason(raw: string): string {
  return REASON_LABELS[raw] ?? raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// ==================== Sub-components ====================

function StatCard({
  value,
  label,
  icon: Icon,
  colorClass,
}: {
  value: number
  label: string
  icon: React.ElementType
  colorClass: string
}): React.ReactElement {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6 text-center">
      <div className="flex justify-center mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>
      <div className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-1">
        {formatNumber(value)}
      </div>
      <div className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{label}</div>
    </div>
  )
}

// Geographically-arranged tile grid layout (FiveThirtyEight / NPR style)
// [col, row] — 12 columns x 8 rows
const TILE_GRID: Record<string, [number, number]> = {
  ME: [11, 0],
  VT: [10, 0], NH: [11, 1],
  WA: [1, 1], MT: [2, 1], ND: [3, 1], MN: [4, 1], WI: [5, 1], MI: [7, 1], NY: [9, 1], MA: [10, 1],
  OR: [1, 2], ID: [2, 2], SD: [3, 2], IA: [4, 2], IL: [5, 2], IN: [6, 2], OH: [7, 2], PA: [8, 2], NJ: [9, 2], CT: [10, 2], RI: [11, 2],
  NV: [1, 3], WY: [2, 3], NE: [3, 3], MO: [4, 3], KY: [5, 3], WV: [6, 3], VA: [7, 3], MD: [8, 3], DE: [9, 3],
  CA: [0, 4], UT: [1, 4], CO: [2, 4], KS: [3, 4], AR: [4, 4], TN: [5, 4], NC: [6, 4], SC: [7, 4], DC: [9, 4],
  AZ: [1, 5], NM: [2, 5], OK: [3, 5], LA: [4, 5], MS: [5, 5], AL: [6, 5], GA: [7, 5],
  TX: [3, 6], FL: [7, 6],
  AK: [0, 7], HI: [2, 7],
}

function getHeatFill(count: number, maxCount: number, isDark: boolean): string {
  if (maxCount === 0 || count === 0) return isDark ? '#374151' : '#f3f4f6'
  const ratio = count / maxCount
  if (isDark) {
    if (ratio > 0.75) return '#7f1d1d'
    if (ratio > 0.5) return '#78350f'
    if (ratio > 0.25) return '#713f12'
    return '#422006'
  }
  if (ratio > 0.75) return '#fecaca'
  if (ratio > 0.5) return '#fed7aa'
  if (ratio > 0.25) return '#fde68a'
  return '#fef9c3'
}

function getHeatTextFill(count: number, maxCount: number, isDark: boolean): string {
  if (maxCount === 0 || count === 0) return '#9ca3af'
  const ratio = count / maxCount
  if (isDark) {
    if (ratio > 0.75) return '#fecaca'
    if (ratio > 0.5) return '#fed7aa'
    if (ratio > 0.25) return '#fde68a'
    return '#fef9c3'
  }
  if (ratio > 0.75) return '#991b1b'
  if (ratio > 0.5) return '#9a3412'
  if (ratio > 0.25) return '#92400e'
  return '#854d0e'
}

function StateMap({
  stateData,
  selectedState,
  onStateClick,
}: {
  stateData: StateCount[]
  selectedState: string
  onStateClick: (state: string) => void
}): React.ReactElement {
  const { t } = useTranslation()
  const [hoveredState, setHoveredState] = useState<string | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const stateCountMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of stateData) {
      map.set(item.state, item.count)
    }
    return map
  }, [stateData])

  const maxCount = useMemo(() => {
    let max = 0
    for (const item of stateData) {
      if (item.count > max) max = item.count
    }
    return max
  }, [stateData])

  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  const CELL = 56
  const GAP = 4
  const COLS = 12
  const ROWS = 8
  const svgWidth = COLS * (CELL + GAP) + GAP
  const svgHeight = ROWS * (CELL + GAP) + GAP

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  const hoveredCount = hoveredState ? (stateCountMap.get(hoveredState) ?? 0) : 0

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
          Bans by State
        </h3>
      </div>

      {/* Color legend */}
      <div className="flex items-center gap-3 mb-4 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
        <span>Fewer</span>
        <div className="flex gap-0.5">
          <div className="w-6 h-3 rounded-sm bg-yellow-100 dark:bg-yellow-900/30" />
          <div className="w-6 h-3 rounded-sm bg-amber-200 dark:bg-amber-900/40" />
          <div className="w-6 h-3 rounded-sm bg-orange-200 dark:bg-orange-900/40" />
          <div className="w-6 h-3 rounded-sm bg-red-200 dark:bg-red-900/50" />
        </div>
        <span>More</span>
      </div>

      {/* SVG Tile Grid Map */}
      <div className="relative w-full" onMouseMove={handleMouseMove}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto"
          role="img"
          aria-label={t('publicBanTracker.interactiveMapOfBookBans')}
        >
          {Object.entries(TILE_GRID).map(([abbrev, [col, row]]) => {
            const count = stateCountMap.get(abbrev) ?? 0
            const x = GAP + col * (CELL + GAP)
            const y = GAP + row * (CELL + GAP)
            const fill = getHeatFill(count, maxCount, isDark)
            const textFill = getHeatTextFill(count, maxCount, isDark)
            const isHovered = hoveredState === abbrev
            const isSelected = selectedState === abbrev

            return (
              <g
                key={abbrev}
                onClick={() => onStateClick(abbrev === selectedState ? '' : abbrev)}
                onMouseEnter={() => setHoveredState(abbrev)}
                onMouseLeave={() => setHoveredState(null)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`${US_STATES[abbrev]}: ${count} ban report${count !== 1 ? 's' : ''}. Click to filter.`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStateClick(abbrev === selectedState ? '' : abbrev) } }}
              >
                <rect
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={6}
                  fill={fill}
                  stroke={isSelected ? '#ea580c' : isHovered ? (isDark ? '#d97706' : '#f59e0b') : 'transparent'}
                  strokeWidth={isSelected ? 3 : isHovered ? 2 : 0}
                  style={{
                    transition: 'fill 0.15s ease, stroke 0.15s ease, transform 0.15s ease',
                    transformOrigin: `${x + CELL / 2}px ${y + CELL / 2}px`,
                    transform: isHovered ? 'scale(1.08)' : 'scale(1)',
                  }}
                />
                <text
                  x={x + CELL / 2}
                  y={y + CELL / 2 - 4}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={textFill}
                  fontSize="12"
                  fontWeight="700"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {abbrev}
                </text>
                <text
                  x={x + CELL / 2}
                  y={y + CELL / 2 + 12}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={textFill}
                  fontSize="10"
                  fontWeight="400"
                  opacity={0.75}
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {count}
                </text>
              </g>
            )
          })}
        </svg>

        {/* Tooltip */}
        {hoveredState && (
          <div
            className="absolute z-10 pointer-events-none px-3 py-2 rounded-lg shadow-lg bg-earth-900 dark:bg-earth-100 text-white dark:text-earth-900 text-xs font-medium whitespace-nowrap"
            style={{
              left: `${Math.min(tooltipPos.x + 12, (typeof window !== 'undefined' ? window.innerWidth * 0.8 : 400))}px`,
              top: `${tooltipPos.y - 40}px`,
            }}
          >
            <span className="font-bold">{US_STATES[hoveredState]}</span>
            {': '}
            {hoveredCount} ban{hoveredCount !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {selectedState && (
        <div className="mt-3 flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <span>
            Filtering by <span className="font-semibold text-lsc-orange dark:text-lsc-orange-light">{US_STATES[selectedState]}</span>
          </span>
          <button
            onClick={() => onStateClick('')}
            className="inline-flex items-center gap-1 text-xs text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
            aria-label={t('aria.publicBanTracker.clearStateFilter')}
          >
            <X className="w-3 h-3" aria-hidden="true" />
            Clear
          </button>
        </div>
      )}
    </div>
  )
}

function FilterBar({
  states,
  banTypes,
  reasonCategories,
  selectedState,
  selectedBanType,
  selectedReason,
  selectedSource,
  searchQuery,
  onStateChange,
  onBanTypeChange,
  onReasonChange,
  onSourceChange,
  onSearchChange,
  onClearFilters,
  hasActiveFilters,
}: {
  states: StateCount[]
  banTypes: TypeCount[]
  reasonCategories: ReasonCount[]
  selectedState: string
  selectedBanType: string
  selectedReason: string
  selectedSource: string
  searchQuery: string
  onStateChange: (val: string) => void
  onBanTypeChange: (val: string) => void
  onReasonChange: (val: string) => void
  onSourceChange: (val: string) => void
  onSearchChange: (val: string) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
}): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Filter className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <span className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Filters</span>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="ml-auto inline-flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
            aria-label={t('aria.catalog.clearAllFilters')}
          >
            <X className="w-3 h-3" aria-hidden="true" />
            Clear all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Search */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('publicBanTracker.searchTitleOrAuthor')}
            className="w-full pl-9 pr-3 py-2 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-400 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            aria-label={t('publicBanTracker.searchByTitleOrAuthor')}
          />
        </div>

        {/* State filter */}
        <select
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('aria.publicBanTracker.filterByState')}
        >
          <option value="">All States</option>
          {states
            .sort((a, b) => a.state.localeCompare(b.state))
            .map((s) => (
              <option key={s.state} value={s.state}>
                {US_STATES[s.state] ?? s.state} ({s.count})
              </option>
            ))}
        </select>

        {/* Ban type filter */}
        <select
          value={selectedBanType}
          onChange={(e) => onBanTypeChange(e.target.value)}
          className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('publicBanTracker.filterByBanType')}
        >
          <option value="">All Types</option>
          {banTypes.map((t) => (
            <option key={t.ban_type} value={t.ban_type}>
              {t.ban_type.charAt(0) + t.ban_type.slice(1).toLowerCase()} ({t.count})
            </option>
          ))}
        </select>

        {/* Reason filter */}
        <select
          value={selectedReason}
          onChange={(e) => onReasonChange(e.target.value)}
          className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('publicBanTracker.filterByReasonCategory')}
        >
          <option value="">All Reasons</option>
          {reasonCategories
            .sort((a, b) => a.reason_category.localeCompare(b.reason_category))
            .map((r) => (
              <option key={r.reason_category} value={r.reason_category}>
                {formatReason(r.reason_category)} ({r.count})
              </option>
            ))}
        </select>

        {/* Source filter */}
        <select
          value={selectedSource}
          onChange={(e) => onSourceChange(e.target.value)}
          className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          aria-label={t('aria.publicBanTracker.filterBySource')}
        >
          <option value="">All Sources</option>
          {Object.entries(SOURCE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function ReportCard({ report }: { report: BanReport }): React.ReactElement {
  const { t } = useTranslation()
  const badge = getBanTypeBadge(report.ban_type)
  const icon = getBanTypeIcon(report.ban_type)

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-lsc-dark dark:text-lsc-cream text-base leading-tight truncate" title={report.title}>
            {report.title}
          </h4>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
            by {report.author}
          </p>
        </div>
        {report.has_in_catalog && (
          <span
            className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
            title={t('publicBanTracker.availableInOurCatalog')}
          >
            <Library className="w-3 h-3" aria-hidden="true" />
            In Our Catalog
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        {/* Ban type badge */}
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full ${badge.className}`}>
          {icon}
          {badge.label}
        </span>

        {/* State */}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300">
          <MapPin className="w-3 h-3" aria-hidden="true" />
          {US_STATES[report.state] ?? report.state}
        </span>

        {/* Reason category */}
        <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
          {formatReason(report.reason_category)}
        </span>
      </div>

      {report.district && (
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
          District: {report.district}
        </p>
      )}
      {report.date_reported && (
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
          Reported: {new Date(report.date_reported).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}

function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number
  totalPages: number
  total: number
  onPageChange: (p: number) => void
}): React.ReactElement | null {
  if (totalPages <= 1) return null

  const getVisiblePages = (): (number | 'ellipsis')[] => {
    const pages: (number | 'ellipsis')[] = []
    const delta = 2

    pages.push(1)

    const rangeStart = Math.max(2, page - delta)
    const rangeEnd = Math.min(totalPages - 1, page + delta)

    if (rangeStart > 2) pages.push('ellipsis')

    for (let i = rangeStart; i <= rangeEnd; i++) {
      pages.push(i)
    }

    if (rangeEnd < totalPages - 1) pages.push('ellipsis')

    if (totalPages > 1) pages.push(totalPages)

    return pages
  }

  return (
    <nav
      className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6"
      aria-label={t('aria.publicBanTracker.pagination')}
    >
      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
        Showing page {page} of {totalPages} ({formatNumber(total)} total reports)
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-2 rounded-lg border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label={t('aria.account.previousPage')}
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {getVisiblePages().map((p, idx) =>
          p === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-lsc-dark/40 dark:text-lsc-cream/60"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                p === page
                  ? 'bg-lsc-orange text-white'
                  : 'border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700'
              }`}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          )
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-2 rounded-lg border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label={t('aria.account.nextPage')}
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}

function CatalogMatchesSection({
  reports,
}: {
  reports: BanReport[]
}): React.ReactElement | null {
  const matched = reports.filter((r) => r.has_in_catalog)
  if (matched.length === 0) return null

  // Group reports by title+author to deduplicate books banned in multiple states
  const groupedMap = new Map<string, {
    title: string
    author: string
    cover_url?: string
    catalog_item_id?: number
    bans: Array<{ state: string; ban_type: string }>
  }>()

  for (const report of matched) {
    const key = `${report.title}|||${report.author}`
    const existing = groupedMap.get(key)
    if (existing) {
      existing.bans.push({ state: report.state, ban_type: report.ban_type })
    } else {
      groupedMap.set(key, clean({
        title: report.title,
        author: report.author,
        cover_url: report.cover_url,
        catalog_item_id: report.catalog_item_id,
        bans: [{ state: report.state, ban_type: report.ban_type }],
      }))
    }
  }

  const groupedBooks = Array.from(groupedMap.values())

  return (
    <section aria-labelledby="catalog-matches-heading">
      <div className="flex items-center gap-2 mb-4">
        <Library className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
        <h2
          id="catalog-matches-heading"
          className="text-xl font-bold text-lsc-dark dark:text-lsc-cream"
        >
          In Our Collection
        </h2>
        <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
          ({groupedBooks.length} book{groupedBooks.length !== 1 ? 's' : ''})
        </span>
      </div>

      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
        These books have been banned or challenged elsewhere but remain freely available in our
        catalog. We believe in the freedom to read.
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {groupedBooks.map((book) => (
          <div
            key={`${book.title}|||${book.author}`}
            className="bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-200 dark:border-green-800/30 p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start gap-3">
              {book.cover_url ? (
                <img
                  src={book.cover_url}
                  alt={`Cover of ${book.title}`}
                  className="w-12 h-[72px] rounded object-cover flex-shrink-0 shadow-sm"
                  loading="lazy"
                  onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.remove('hidden') }}
                />
              ) : null}
              <div className={`w-9 h-9 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0 ${book.cover_url ? 'hidden' : ''}`}>
                <BookOpen className="w-4 h-4 text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-lsc-dark dark:text-lsc-cream leading-tight truncate" title={book.title}>
                  {book.title}
                </h4>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">
                  {book.author}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {book.bans.map((ban) => {
                    const badge = getBanTypeBadge(ban.ban_type)
                    return (
                      <span
                        key={`${ban.state}-${ban.ban_type}`}
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${badge.className}`}
                      >
                        {badge.label} in {US_STATES[ban.state] ?? ban.state}
                      </span>
                    )
                  })}
                </div>
                {book.catalog_item_id && (
                  <Link
                    to={`/catalog/${book.catalog_item_id}`}
                    className="inline-flex items-center gap-1 text-xs text-lsc-orange dark:text-lsc-orange-light hover:underline mt-2 font-medium"
                  >
                    View in catalog
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function MostChallengedSection({
  books,
}: {
  books: MostBannedBook[]
}): React.ReactElement | null {
  if (books.length === 0) return null

  const getRankStyle = (rank: number): string => {
    switch (rank) {
      case 1:
        return 'bg-amber-400 dark:bg-amber-500 text-white'
      case 2:
        return 'bg-gray-300 dark:bg-gray-500 text-white'
      case 3:
        return 'bg-amber-600 dark:bg-amber-700 text-white'
      default:
        return 'bg-earth-200 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
    }
  }

  return (
    <section aria-labelledby="most-challenged-heading">
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Flame className="w-5 h-5 text-red-500 dark:text-red-400" aria-hidden="true" />
          <h2
            id="most-challenged-heading"
            className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
          >
            Most Challenged Books
          </h2>
        </div>

        <div className="space-y-2">
          {books.map((book, index) => {
            const rank = index + 1
            return (
              <div
                key={`${book.title}-${book.author}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700/50 transition-colors"
              >
                {/* Rank badge */}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${getRankStyle(rank)}`}
                  aria-label={`Rank ${rank}`}
                >
                  {rank}
                </div>

                {/* Book info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="font-bold text-sm text-lsc-dark dark:text-lsc-cream truncate" title={book.title}>
                      {book.title}
                    </span>
                    <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                      — {book.author}
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                    <Hash className="w-3 h-3" aria-hidden="true" />
                    {book.report_count} {book.report_count === 1 ? 'report' : 'reports'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {book.state_count} {book.state_count === 1 ? 'state' : 'states'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ==================== Main Page Component ====================

export default function PublicBanTrackerPage(): React.ReactElement {
  const { t } = useTranslation()
  // Stats
  const [stats, setStats] = useState<BanStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)

  // Reports
  const [reports, setReports] = useState<BanReport[]>([])
  const [reportsLoading, setReportsLoading] = useState(true)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalReports, setTotalReports] = useState(0)

  // Catalog matches (dedicated fetch for ALL matches, not just current page)
  const [catalogMatches, setCatalogMatches] = useState<BanReport[]>([])

  // Most challenged books
  const [mostBanned, setMostBanned] = useState<MostBannedBook[]>([])

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedState, setSelectedState] = useState('')
  const [selectedBanType, setSelectedBanType] = useState('')
  const [selectedReason, setSelectedReason] = useState('')
  const [selectedSource, setSelectedSource] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounced(searchQuery)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Reset page on filter changes
  useEffect(() => {
    setPage(1)
  }, [searchDebounced, selectedState, selectedBanType, selectedReason, selectedSource])

  // Load stats
  useEffect(() => {
    let cancelled = false
    const loadStats = async () => {
      setStatsLoading(true)
      setStatsError(null)
      try {
        const raw: BanStatsRaw = await api.get(`${API_BASE}/ban-tracker/public/stats`)
        if (!cancelled) setStats(normalizeStats(raw))
      } catch (err: unknown) {
        if (!cancelled) {
          const e = err as { message?: string }
          setStatsError(e?.message ?? 'Failed to load statistics')
        }
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }
    loadStats()
    return () => { cancelled = true }
  }, [])

  // Load all catalog matches (single fetch, no pagination)
  useEffect(() => {
    let cancelled = false
    const loadCatalogMatches = async () => {
      try {
        const data: BanReport[] = await api.get(`${API_BASE}/ban-tracker/public/catalog-matches`)
        if (!cancelled) setCatalogMatches(data)
      } catch {
        // Non-critical — section simply won't render
      }
    }
    loadCatalogMatches()
    return () => { cancelled = true }
  }, [])

  // Load most challenged books
  useEffect(() => {
    let cancelled = false
    const loadMostBanned = async () => {
      try {
        const data: MostBannedBook[] = await api.get(`${API_BASE}/ban-tracker/public/most-banned`)
        if (!cancelled) setMostBanned(data)
      } catch {
        // Non-critical — section simply won't render
      }
    }
    loadMostBanned()
    return () => { cancelled = true }
  }, [])

  // Load reports
  const loadReports = useCallback(async () => {
    setReportsLoading(true)
    setReportsError(null)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('per_page', String(PER_PAGE))
      if (selectedState) params.set('state', selectedState)
      if (selectedBanType) params.set('ban_type', selectedBanType)
      if (selectedReason) params.set('reason_category', selectedReason)
      if (selectedSource) params.set('source', selectedSource)
      if (searchDebounced.trim()) params.set('search', searchDebounced.trim())

      const data: BanReportsResponse = await api.get(
        `${API_BASE}/ban-tracker/public/reports?${params.toString()}`
      )
      setReports(data.items)
      setTotalPages(data.pages)
      setTotalReports(data.total)
    } catch (err: unknown) {
      const e = err as { message?: string }
      setReportsError(e?.message ?? 'Failed to load reports')
    } finally {
      setReportsLoading(false)
    }
  }, [page, selectedState, selectedBanType, selectedReason, selectedSource, searchDebounced])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const hasActiveFilters = !!(selectedState || selectedBanType || selectedReason || selectedSource || searchQuery)

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedState('')
    setSelectedBanType('')
    setSelectedReason('')
    setSelectedSource('')
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    // Scroll to the book list section
    document.getElementById('book-list-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <StandardPageLayout
      title="Book Ban Tracker"
      subtitle={t('publicBanTracker.trackingBookBansChallengesAnd')}
      icon={ShieldAlert}
      isLoading={statsLoading && reportsLoading}
    >
      {/* ============================================================
          Hero Section
      ============================================================ */}
      <div className="bg-gradient-to-r from-red-600/90 to-lsc-brown/70 rounded-xl p-8 text-white mb-0 -mt-4">
        <div className="flex items-start gap-4">
          <ShieldAlert className="w-10 h-10 flex-shrink-0 mt-0.5 opacity-90" aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-bold mb-2">{t('publicBanTracker.theFreedomToReadIs')}</h2>
            <p className="text-white/85 text-base leading-relaxed max-w-2xl mb-4">
              Book bans are accelerating across the country. School boards, legislatures, and
              library committees are removing or restricting access to books at unprecedented
              rates. This tracker aggregates publicly reported bans, challenges, and restrictions
              so communities can stay informed and take action.
            </p>
            <Link
              to="/advocacy"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl text-white font-semibold text-sm transition-colors"
            >
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              Take Action
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* ============================================================
          Stats Bar
      ============================================================ */}
      {statsError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4 text-red-700 dark:text-red-300 text-sm">
          {statsError}
        </div>
      )}

      {stats && !statsError && (
        <section aria-labelledby="stats-heading">
          <h2 id="stats-heading" className="sr-only">Ban Statistics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              value={stats.total_reports}
              label="Total Ban Reports"
              icon={Ban}
              colorClass="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
            />
            <StatCard
              value={stats.total_states}
              label="States Affected"
              icon={MapPin}
              colorClass="bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
            />
            <StatCard
              value={stats.total_has_in_cataloges}
              label="Banned Books in Our Catalog"
              icon={Library}
              colorClass="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
            />
          </div>
        </section>
      )}

      {/* ============================================================
          Most Challenged Books
      ============================================================ */}
      {mostBanned.length > 0 && (
        <MostChallengedSection books={mostBanned} />
      )}

      {/* ============================================================
          State Breakdown Grid
      ============================================================ */}
      {stats && stats.by_state.length > 0 && (
        <section aria-labelledby="state-breakdown-heading">
          <h2 id="state-breakdown-heading" className="sr-only">State Breakdown</h2>
          <StateMap stateData={stats.by_state} selectedState={selectedState} onStateClick={setSelectedState} />
        </section>
      )}

      {/* ============================================================
          In Our Collection Highlight
      ============================================================ */}
      {catalogMatches.length > 0 && (
        <CatalogMatchesSection reports={catalogMatches} />
      )}

      {/* ============================================================
          Filterable Book List
      ============================================================ */}
      <section aria-labelledby="book-list-heading">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
          <h2
            id="book-list-heading"
            className="text-xl font-bold text-lsc-dark dark:text-lsc-cream"
          >
            Ban Reports
          </h2>
          {!reportsLoading && (
            <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
              ({formatNumber(totalReports)} total)
            </span>
          )}
        </div>

        {/* Filter bar */}
        {stats && (
          <FilterBar
            states={stats.by_state}
            banTypes={stats.by_type}
            reasonCategories={stats.by_reason}
            selectedState={selectedState}
            selectedBanType={selectedBanType}
            selectedReason={selectedReason}
            selectedSource={selectedSource}
            searchQuery={searchQuery}
            onStateChange={setSelectedState}
            onBanTypeChange={setSelectedBanType}
            onReasonChange={setSelectedReason}
            onSourceChange={setSelectedSource}
            onSearchChange={setSearchQuery}
            onClearFilters={clearFilters}
            hasActiveFilters={hasActiveFilters}
          />
        )}

        {/* Loading state */}
        {reportsLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-lsc-orange animate-spin" aria-hidden="true" />
            <span className="ml-3 text-lsc-dark/60 dark:text-lsc-cream/60">Loading reports...</span>
          </div>
        )}

        {/* Error state */}
        {reportsError && !reportsLoading && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-6 text-center">
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" aria-hidden="true" />
            <p className="text-red-700 dark:text-red-300 text-sm">{reportsError}</p>
            <button
              onClick={loadReports}
              className="mt-3 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm font-medium hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!reportsLoading && !reportsError && reports.length === 0 && (
          <div className="text-center py-16 text-lsc-dark/60 dark:text-lsc-cream/60">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" aria-hidden="true" />
            {hasActiveFilters ? (
              <>
                <p>{t('publicBanTracker.noReportsMatchYourCurrent')}</p>
                <button
                  onClick={clearFilters}
                  className="mt-3 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p className="text-lg font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                  This tracker is growing
                </p>
                <p className="text-sm max-w-md mx-auto">
                  We're actively gathering reports from PEN America, the ALA, and community sources.
                  Check back soon, or visit our{' '}
                  <Link to="/advocacy" className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">Advocacy Hub</Link>{' '}
                  to get involved.
                </p>
              </>
            )}
          </div>
        )}

        {/* Report cards */}
        {!reportsLoading && !reportsError && reports.length > 0 && (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              {reports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              total={totalReports}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </section>

      {/* ============================================================
          Type Breakdown (compact)
      ============================================================ */}
      {stats && stats.by_type.length > 0 && (
        <section aria-labelledby="type-breakdown-heading">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2
              id="type-breakdown-heading"
              className="text-xl font-bold text-lsc-dark dark:text-lsc-cream"
            >
              By Action Type
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {stats.by_type.map((item) => {
              const badge = getBanTypeBadge(item.ban_type)
              const icon = getBanTypeIcon(item.ban_type)
              return (
                <button
                  key={item.ban_type}
                  onClick={() => {
                    setSelectedBanType(item.ban_type === selectedBanType ? '' : item.ban_type)
                    document.getElementById('book-list-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${
                    selectedBanType === item.ban_type
                      ? 'border-lsc-orange ring-2 ring-lsc-orange/30 bg-lsc-orange/5 dark:bg-lsc-orange/10'
                      : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800'
                  }`}
                  aria-pressed={selectedBanType === item.ban_type}
                  aria-label={`Filter by ${badge.label}: ${item.count} reports`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full ${badge.className}`}>
                      {icon}
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {formatNumber(item.count)}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* ============================================================
          Report a Ban
      ============================================================ */}
      <section aria-labelledby="report-ban-heading">
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileQuestion className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2
              id="report-ban-heading"
              className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
            >
              Report a Book Ban
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 leading-relaxed mb-4">
                Know about a book that's been banned, challenged, or restricted in your community?
                Help us track censorship by reporting it. Staff members verify all submissions before
                they appear in the tracker.
              </p>
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">What to include:</h3>
              <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1.5">
                <li className="flex items-start gap-2">
                  <span className="text-lsc-orange mt-0.5">&#8226;</span>
                  Book title and author
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-lsc-orange mt-0.5">&#8226;</span>
                  Location (state, district, or institution)
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-lsc-orange mt-0.5">&#8226;</span>
                  Type of action (banned, challenged, restricted)
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-lsc-orange mt-0.5">&#8226;</span>
                  Reason given for the challenge
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-lsc-orange mt-0.5">&#8226;</span>
                  News article or source link, if available
                </li>
              </ul>
            </div>
            <div className="flex flex-col justify-center">
              <div className="bg-earth-50 dark:bg-earth-700/50 rounded-xl p-5 text-center">
                <Users className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-3" aria-hidden="true" />
                <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mb-4">
                  Have information about a ban or challenge? Contact our library staff to submit a report.
                </p>
                <a
                  href="mailto:freedomtoread@l30.org?subject=Book%20Ban%20Report"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange text-white font-semibold rounded-xl hover:bg-lsc-orange/90 transition-colors text-sm"
                >
                  Submit a Report
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          About This Data
      ============================================================ */}
      <section aria-labelledby="about-data-heading">
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2
              id="about-data-heading"
              className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
            >
              About This Data
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6 text-sm text-lsc-dark/80 dark:text-lsc-cream/80 leading-relaxed">
            <div>
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Sources</h3>
              <p className="mb-3">
                Ban reports are aggregated from multiple sources including PEN America's Index of
                School Book Bans, the American Library Association's Office for Intellectual Freedom,
                news reports, and verified staff entries. Each report includes its source for transparency.
              </p>
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Definitions</h3>
              <ul className="space-y-1.5">
                <li><span className="font-medium">Banned:</span> Removed entirely from a library or school</li>
                <li><span className="font-medium">Restricted:</span> Access limited (e.g., parental permission required, moved to a different section)</li>
                <li><span className="font-medium">Challenged:</span> Formal complaint filed requesting removal, regardless of outcome</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Limitations</h3>
              <p className="mb-3">
                This tracker reflects publicly documented cases and may not capture every ban
                or challenge. Many removals happen quietly without formal reporting. Data may lag
                behind real-time events as reports are verified before publication.
              </p>
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Catalog Matches</h3>
              <p>
                Books marked "In Our Catalog" are titles we carry at Little Schitt Creek Library.
                We believe access to challenged books is fundamental to intellectual freedom, and
                we are committed to keeping these titles available to our community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          Learn More Resources
      ============================================================ */}
      <section aria-labelledby="resources-heading">
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2
              id="resources-heading"
              className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
            >
              Learn More
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <a
              href="https://pen.org/report/banned-in-the-usa/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <Scale className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">PEN America</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Index of School Book Bans, research, and advocacy resources</div>
              </div>
            </a>
            <a
              href="https://www.ala.org/advocacy/bbooks"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <BookOpen className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">ALA Banned Books</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Frequently challenged books, Banned Books Week, and freedom to read</div>
              </div>
            </a>
            <a
              href="https://www.ala.org/aboutala/offices/oif"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <ShieldAlert className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">Office for Intellectual Freedom</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Reporting tools, support for librarians, and intellectual freedom resources</div>
              </div>
            </a>
            <Link
              to="/banned-books"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <Library className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">Our Intellectual Freedom Page</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Local challenge history, reconsideration requests, and our collection policy</div>
              </div>
            </Link>
            <Link
              to="/advocacy"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <Megaphone className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">Advocacy Hub</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Find your representatives, draft letters, and take action against censorship</div>
              </div>
            </Link>
            <a
              href="https://ncac.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-4 rounded-lg border border-earth-200 dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:shadow-md transition-all group"
            >
              <Users className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light flex-shrink-0 mt-0.5 transition-colors" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">National Coalition Against Censorship</div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Anti-censorship advocacy, legal support, and educational materials</div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ============================================================
          Cross-link to Advocacy
      ============================================================ */}
      <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-brown/10 dark:from-lsc-orange/20 dark:to-lsc-brown/20 rounded-xl p-8 border border-lsc-orange/20">
        <div className="flex items-start gap-4">
          <Megaphone className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Make Your Voice Heard
            </h2>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/80 text-sm leading-relaxed mb-4 max-w-2xl">
              The freedom to read depends on people willing to stand up. Find your elected
              officials, write a letter, and join the fight against censorship. Our Advocacy Hub
              gives you the tools to take action.
            </p>
            <Link
              to="/advocacy"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange text-white font-semibold rounded-xl hover:bg-lsc-orange/90 transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
            >
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              Visit Advocacy Hub
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  )
}