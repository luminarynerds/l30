import { X, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { SearchFacets, FacetValue } from '@/api/domains/catalog/catalog-api'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CatalogFilterSidebarProps {
  facets: SearchFacets | undefined
  filters: {
    item_type: string | null
    status: string | null
    location: string
    character: string
    publisher: string
  }
  showNewArrivals: boolean
  showLargePrintOnly: boolean
  availableNowOnly: boolean
  onFilterChange: (key: string, value: string) => void
  onToggleNewArrivals: () => void
  onToggleLargePrint: () => void
  onToggleAvailableNow: () => void
  onClearFilters: () => void
  isDrawerOpen: boolean
  onDrawerClose: () => void
}

type FilterContentProps = Pick<
  CatalogFilterSidebarProps,
  'facets' | 'filters' | 'availableNowOnly' | 'onFilterChange' | 'onToggleAvailableNow'
>

// ---------------------------------------------------------------------------
// FilterGroup -- renders a single facet group as checkboxes
// ---------------------------------------------------------------------------

function FilterGroup({
  title,
  values,
  activeValue,
  formatLabel,
  onSelect,
}: {
  title: string
  values: FacetValue[]
  activeValue: string | null
  formatLabel: (v: string) => string
  onSelect: (value: string) => void
}) {
  return (
    <div className="mb-5">
      <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
        {title}
      </h3>
      {values.map((facet) => {
        const isActive = activeValue === facet.value
        return (
          <label
            key={facet.value}
            className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-dark dark:hover:text-lsc-cream"
          >
            <input
              type="checkbox"
              checked={isActive}
              onChange={() => onSelect(isActive ? '' : facet.value)}
              className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
            />
            <span>{formatLabel(facet.value)}</span>
          </label>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Status label map (local to this file)
// ---------------------------------------------------------------------------

const STATUS_LABELS: Record<string, string> = {
  available: 'Available',
  checked_out: 'Checked Out',
  on_hold: 'On Hold',
  in_transit: 'In Transit',
  on_order: 'On Order',
  in_processing: 'In Processing',
}

// ---------------------------------------------------------------------------
// FilterContent -- shared between desktop sidebar & mobile drawer
// ---------------------------------------------------------------------------

function FilterContent({
  facets,
  filters,
  availableNowOnly,
  onFilterChange,
  onToggleAvailableNow,
}: FilterContentProps) {
  return (
    <>
      {/* Available Now Only master toggle */}
      <button
        className={clsx(
          'flex items-center justify-between gap-[10px] w-full px-[14px] py-3 rounded-xl text-[13px] font-bold transition-colors',
          availableNowOnly
            ? 'bg-green-700 dark:bg-green-600 text-white border-2 border-green-700 dark:border-green-600'
            : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-2 border-green-600 dark:border-green-500'
        )}
        onClick={onToggleAvailableNow}
        aria-pressed={availableNowOnly}
        aria-label="Show only items available right now"
      >
        <span>Available Now Only</span>
        <span
          className={clsx(
            'w-5 h-5 rounded flex items-center justify-center border-2 flex-shrink-0',
            availableNowOnly
              ? 'bg-white border-white'
              : 'bg-white dark:bg-earth-800 border-green-600 dark:border-green-500'
          )}
        >
          {availableNowOnly && (
            <svg
              className="w-[14px] h-[14px] text-green-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </span>
      </button>

      <div className="mb-5" />

      {/* Filter groups from facets */}
      {facets && (
        <>
          {/* Item Type / Format filter group */}
          {facets.item_type && facets.item_type.length > 0 && (
            <FilterGroup
              title="Format"
              values={facets.item_type}
              activeValue={filters.item_type}
              formatLabel={(v) => FORMAT_LABELS[v] || v}
              onSelect={(v) => onFilterChange('item_type', v)}
            />
          )}

          {/* Status filter group */}
          {facets.status && facets.status.length > 0 && (
            <FilterGroup
              title="Availability"
              values={facets.status}
              activeValue={filters.status}
              formatLabel={(v) => STATUS_LABELS[v] || v.replace(/_/g, ' ')}
              onSelect={(v) => onFilterChange('status', v)}
            />
          )}

          {/* Location filter group */}
          {facets.location && facets.location.length > 0 && (
            <FilterGroup
              title="Branch"
              values={facets.location}
              activeValue={filters.location}
              formatLabel={(v) => v}
              onSelect={(v) => onFilterChange('location', v)}
            />
          )}
        </>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// MobileFilterButton -- exported separately for use in page header area
// ---------------------------------------------------------------------------

export function MobileFilterButton({
  onClick,
  activeCount,
}: {
  onClick: () => void
  activeCount: number
}) {
  return (
    <button
      className="flex lg:hidden items-center justify-center gap-[6px] w-full px-[18px] py-[10px] min-h-[44px] border-2 border-lsc-border dark:border-earth-700 rounded-xl text-sm font-bold text-lsc-dark dark:text-lsc-cream bg-lsc-white dark:bg-earth-800 mb-4"
      onClick={onClick}
      aria-label="Show filters"
    >
      <Filter className="w-[18px] h-[18px]" />
      Filters
      {activeCount > 0 && (
        <span className="bg-lsc-orange text-white text-xs px-2 py-0.5 rounded-full min-w-[1.25rem] text-center">
          {activeCount}
        </span>
      )}
    </button>
  )
}

// ---------------------------------------------------------------------------
// CatalogFilterSidebar -- main export
// ---------------------------------------------------------------------------

export default function CatalogFilterSidebar(props: CatalogFilterSidebarProps) {
  const { isDrawerOpen, onDrawerClose, ...rest } = props

  const filterContentProps: FilterContentProps = {
    facets: rest.facets,
    filters: rest.filters,
    availableNowOnly: rest.availableNowOnly,
    onFilterChange: rest.onFilterChange,
    onToggleAvailableNow: rest.onToggleAvailableNow,
  }

  return (
    <>
      {/* Desktop sidebar -- hidden on mobile */}
      <aside
        className="hidden lg:block w-[260px] flex-shrink-0 sticky top-[90px] self-start max-h-[calc(100vh-110px)] overflow-y-auto"
        aria-label="Filters"
      >
        <FilterContent {...filterContentProps} />
      </aside>

      {/* Mobile drawer overlay */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[200] lg:hidden"
          onClick={onDrawerClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer */}
      <div
        className={clsx(
          'fixed top-0 left-0 bottom-0 w-[300px] max-w-[85vw] bg-lsc-cream dark:bg-lsc-dark z-[201] p-5 overflow-y-auto shadow-xl transition-transform duration-200 lg:hidden',
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        role="dialog"
        aria-label="Filters"
        aria-hidden={!isDrawerOpen}
      >
        <button
          className="flex items-center justify-center w-10 h-10 ml-auto mb-3 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-lsc-orange/10"
          onClick={onDrawerClose}
          aria-label="Close filters"
        >
          <X className="w-5 h-5" />
        </button>
        <FilterContent {...filterContentProps} />
      </div>
    </>
  )
}
