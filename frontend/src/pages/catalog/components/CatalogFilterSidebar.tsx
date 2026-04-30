import { X, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '@/i18n/I18nContext'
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
    year_min: string
    year_max: string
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
      <h2 className="font-serif text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
        {title}
      </h2>
      {values.map((facet) => {
        const isActive = activeValue === facet.value
        return (
          <label
            key={facet.value}
            className={clsx(
              'flex items-center gap-[10px] py-[7px] px-2 -mx-2 rounded-lg text-sm cursor-pointer transition-colors',
              isActive
                ? 'text-lsc-orange font-semibold bg-lsc-orange/8 dark:bg-lsc-orange/10'
                : 'text-lsc-dark dark:text-lsc-cream hover:text-lsc-dark dark:hover:text-lsc-cream',
            )}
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
      <h2 className="font-serif text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
        {title}
      </h2>
      {options.map((opt) => {
        const isActive = activeValue === opt.value
        return (
          <label
            key={opt.value}
            className={clsx(
              'flex items-center gap-[10px] py-[7px] px-2 -mx-2 rounded-lg text-sm cursor-pointer transition-colors',
              isActive
                ? 'text-lsc-orange font-semibold bg-lsc-orange/8 dark:bg-lsc-orange/10'
                : 'text-lsc-dark dark:text-lsc-cream hover:text-lsc-dark dark:hover:text-lsc-cream',
            )}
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
  const { t } = useTranslation()

  // Build translated reading time options
  const translatedReadingTime = READING_TIME_BRACKETS.map(b => ({
    ...b,
    label: b.value === 'under_2h' ? t('catalog.filterOptions.under2Hours')
         : b.value === '2_to_4h' ? t('catalog.filterOptions.2to4Hours')
         : t('catalog.filterOptions.over4Hours'),
  }))

  // Build translated access options
  const translatedAccess = ACCESS_FILTERS.map(a => ({
    ...a,
    label: a.value === 'has_audio' ? t('catalog.filterOptions.hasAudio')
         : a.value === 'visual_graphic' ? t('catalog.filterOptions.visualGraphic')
         : t('catalog.filterOptions.shortGentle'),
  }))

  // Build translated topic options
  const topicKeyMap: Record<string, string> = {
    fiction: 'fiction', nonfiction: 'nonfiction', scifi: 'sciFi', memoir: 'memoir',
    poetry: 'poetry', lgbtq: 'lgbtq', neurodiversity: 'neurodiversity', ya: 'youngAdult',
    stem: 'stemScience', health: 'healthWellness', home: 'homeGarden',
  }
  const translatedTopics = TOPIC_FILTERS.map(tp => ({
    ...tp,
    label: t(`catalog.filterOptions.${topicKeyMap[tp.value] || tp.value}`),
  }))

  return (
    <>
      {/* Availability radio group */}
      <div className="mb-5">
        <h2 className="font-serif text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          {t('catalog.filterGroups.availability')}
        </h2>
        <label className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
          <input
            type="radio"
            name="availability"
            checked={!availableNowOnly}
            onChange={() => { if (availableNowOnly) onToggleAvailableNow() }}
            className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
          />
          <span>{t('catalog.filterOptions.allItems')}</span>
        </label>
        <label className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
          <input
            type="radio"
            name="availability"
            checked={availableNowOnly}
            onChange={() => { if (!availableNowOnly) onToggleAvailableNow() }}
            className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
          />
          <span>{t('catalog.filterOptions.availableNow')}</span>
        </label>
      </div>

      {/* Format */}
      <FilterGroup
        title={t('catalog.filterGroups.format')}
        values={FORMAT_FACETS}
        activeValue={filters.item_type}
        formatLabel={(v) => FORMAT_LABELS[v] || v}
        onSelect={(v) => onFilterChange('item_type', v)}
      />

      {/* Reading Time */}
      <CheckboxGroup
        title={t('catalog.filterGroups.readingTime')}
        options={translatedReadingTime}
        activeValue={filters.reading_time}
        filterKey="reading_time"
        onFilterChange={onFilterChange}
      />

      {/* Access & Sensory */}
      <CheckboxGroup
        title={t('catalog.filterGroups.accessSensory')}
        options={translatedAccess}
        activeValue={filters.access}
        filterKey="access"
        onFilterChange={onFilterChange}
      />

      {/* Topic */}
      <CheckboxGroup
        title={t('catalog.filterGroups.topic')}
        options={translatedTopics}
        activeValue={filters.topic}
        filterKey="topic"
        onFilterChange={onFilterChange}
      />

      {/* Publication Year */}
      <div className="mb-5">
        <h2 className="font-serif text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          {t('catalog.filterGroups.publicationYear', 'Publication Year')}
        </h2>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder={t('catalog.filterOptions.yearFrom', 'From')}
            min={1900}
            max={new Date().getFullYear()}
            value={filters.year_min || ''}
            onChange={(e) => onFilterChange('year_min', e.target.value)}
            aria-label={t('catalog.filterOptions.yearFrom', 'From year')}
            className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/40"
          />
          <span className="text-lsc-dark/50 dark:text-lsc-cream/50 flex-shrink-0">&ndash;</span>
          <input
            type="number"
            placeholder={t('catalog.filterOptions.yearTo', 'To')}
            min={1900}
            max={new Date().getFullYear()}
            value={filters.year_max || ''}
            onChange={(e) => onFilterChange('year_max', e.target.value)}
            aria-label={t('catalog.filterOptions.yearTo', 'To year')}
            className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/40"
          />
        </div>
      </div>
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
  const { t } = useTranslation()

  return (
    <button
      className="flex lg:hidden items-center justify-center gap-[6px] w-full px-[18px] py-[10px] min-h-[44px] border-2 border-lsc-border dark:border-earth-700 rounded-xl text-sm font-bold text-lsc-dark dark:text-lsc-cream bg-lsc-white dark:bg-earth-800 mb-4"
      onClick={onClick}
      aria-label={t('catalog.showFilters')}
    >
      <Filter className="w-[18px] h-[18px]" />
      {t('catalog.filters')}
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
  const { t } = useTranslation()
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
        className="hidden lg:block w-[260px] flex-shrink-0 sticky top-[90px] self-start max-h-[calc(100vh-110px)] overflow-y-auto pb-6 scrollbar-thin scrollbar-thumb-lsc-border dark:scrollbar-thumb-earth-600"
        aria-label={t('catalog.filters')}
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
          'fixed top-0 left-0 bottom-0 w-[300px] max-w-[85vw] bg-lsc-cream dark:bg-lsc-dark z-[201] p-5 overflow-y-auto shadow-lg transition-transform duration-200 lg:hidden',
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        role="dialog"
        aria-label={t('catalog.filters')}
        aria-hidden={!isDrawerOpen}
        // @ts-expect-error inert is valid HTML but not in React 18 types
        inert={!isDrawerOpen ? true : undefined}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-base font-bold text-lsc-dark dark:text-lsc-cream">
            {t('catalog.filters')}
          </h2>
          <button
            className="flex items-center justify-center w-10 h-10 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-lsc-orange/10"
            onClick={onDrawerClose}
            aria-label={t('catalog.closeFilters')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <FilterContent {...filterContentProps} />
        <div className="sticky bottom-0 pt-3 pb-1 bg-lsc-cream dark:bg-lsc-dark border-t border-lsc-border dark:border-earth-700 mt-4 -mx-5 px-5">
          <button
            onClick={onDrawerClose}
            className="w-full py-3 bg-lsc-orange text-white font-semibold rounded-xl hover:bg-lsc-orange/90 transition-colors"
          >
            {t('catalog.showResults', 'Show Results')}
          </button>
        </div>
      </div>
    </>
  )
}
