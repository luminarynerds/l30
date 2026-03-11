import { X, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { FacetValue } from '@/api/domains/catalog/catalog-api'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import {
  FORMAT_FACETS,
  READING_TIME_BRACKETS,
  ACCESS_FILTERS,
  TOPIC_FILTERS,
} from '@/pages/catalog/utils/catalogFilterData'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CatalogFilterSidebarProps {
  filters: {
    item_type: string | null
    status: string | null
    location: string
    character: string
    publisher: string
    reading_time: string
    access: string
    topic: string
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
  'filters' | 'availableNowOnly' | 'onFilterChange' | 'onToggleAvailableNow'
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
// CheckboxGroup -- generic group for readonly filter arrays
// ---------------------------------------------------------------------------

function CheckboxGroup({
  title,
  options,
  activeValue,
  filterKey,
  onFilterChange,
}: {
  title: string
  options: ReadonlyArray<{ value: string; label: string }>
  activeValue: string
  filterKey: string
  onFilterChange: (key: string, value: string) => void
}) {
  return (
    <div className="mb-5">
      <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
        {title}
      </h3>
      {options.map((opt) => {
        const isActive = activeValue === opt.value
        return (
          <label
            key={opt.value}
            className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-dark dark:hover:text-lsc-cream"
          >
            <input
              type="checkbox"
              checked={isActive}
              onChange={() => onFilterChange(filterKey, isActive ? '' : opt.value)}
              className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
            />
            <span>{opt.label}</span>
          </label>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// FilterContent -- shared between desktop sidebar & mobile drawer
// ---------------------------------------------------------------------------

function FilterContent({
  filters,
  availableNowOnly,
  onFilterChange,
  onToggleAvailableNow,
}: FilterContentProps) {
  return (
    <>
      {/* Availability radio group */}
      <div className="mb-5">
        <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          Availability
        </h3>
        <label className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
          <input
            type="radio"
            name="availability"
            checked={!availableNowOnly}
            onChange={() => { if (availableNowOnly) onToggleAvailableNow() }}
            className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
          />
          <span>All items</span>
        </label>
        <label className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
          <input
            type="radio"
            name="availability"
            checked={availableNowOnly}
            onChange={() => { if (!availableNowOnly) onToggleAvailableNow() }}
            className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
          />
          <span>Available now</span>
        </label>
      </div>

      {/* Format */}
      <FilterGroup
        title="Format"
        values={FORMAT_FACETS}
        activeValue={filters.item_type}
        formatLabel={(v) => FORMAT_LABELS[v] || v}
        onSelect={(v) => onFilterChange('item_type', v)}
      />

      {/* Reading Time */}
      <CheckboxGroup
        title="Reading Time"
        options={READING_TIME_BRACKETS}
        activeValue={filters.reading_time}
        filterKey="reading_time"
        onFilterChange={onFilterChange}
      />

      {/* Access & Sensory */}
      <CheckboxGroup
        title="Access & Sensory"
        options={ACCESS_FILTERS}
        activeValue={filters.access}
        filterKey="access"
        onFilterChange={onFilterChange}
      />

      {/* Topic */}
      <CheckboxGroup
        title="Topic"
        options={TOPIC_FILTERS}
        activeValue={filters.topic}
        filterKey="topic"
        onFilterChange={onFilterChange}
      />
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
