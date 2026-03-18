import React from 'react'
import { BookOpen, Headphones, Smartphone, Film, AlertTriangle } from 'lucide-react'
import { type Virtualizer } from '@tanstack/react-virtual'
import { type CatalogDisplayItem } from '@/pages/catalog/hooks/useCatalogSearch'
import { useTranslation } from '@/i18n/I18nContext'
import { CatalogItemSkeletonList, CatalogItemSkeletonGrid } from '@/components/skeletons/CatalogItemSkeleton'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'
import CatalogListCard from '@/pages/catalog/components/CatalogListCard'
import CatalogGridCard from '@/pages/catalog/components/CatalogGridCard'

// ---------------------------------------------------------------------------
// Copy & helpers (kept local to preserve exact behavior)
// ---------------------------------------------------------------------------

const CATALOG_COPY = {
  loadingResults: 'Loading results...',
  clearFiltersCta: 'Clear filters',
  noFilterMatches: 'No matches for your current filters. Clear one filter or try a broader keyword.',
  noSearchMatches: 'No matches for your search. Try a broader keyword.',
  singleResult: '1 item found. Open it to view availability and details.',
  multiResultNextStep: 'Use filters or open an item for details.',
} as const

function getEmptyStateHeadline(activeQuery: string, hasFilters: boolean): string {
  if (activeQuery && hasFilters) {
    return `No items matched '${activeQuery}' with current filters.`
  }
  if (activeQuery) {
    return `No items matched '${activeQuery}'.`
  }
  return 'No items matched your current filters.'
}

interface CatalogResultsListProps {
  filteredItems: CatalogDisplayItem[]
  viewMode: 'list' | 'grid'
  isLoading: boolean
  error: Error | null
  data: { total: number; pages: number } | undefined
  activeQuery: string
  hasActiveFilters: boolean
  effectiveQuietMode: boolean
  effectiveSimplifiedView: boolean
  effectiveShowImages: boolean
  speakingItemId: number | null
  onSpeak: (text: string, itemId: number) => void
  onStopSpeak: () => void
  shouldVirtualize: boolean
  virtualizer: Virtualizer<HTMLDivElement, Element>
  virtualScrollRef: React.RefObject<HTMLDivElement>
  preferPagination: boolean
  currentPage: number
  onPageChange: (page: number) => void
  didYouMean: string | null
  onDidYouMeanClick: (term: string) => void
  onClearFilters: () => void
  onBrowseFormat: (format: string) => void
  /** Map of catalog item ID to user's shelf status. */
  shelfStatusMap: Map<number, string>
}

export default function CatalogResultsList({
  filteredItems,
  viewMode,
  isLoading,
  error,
  data,
  activeQuery,
  hasActiveFilters,
  effectiveQuietMode,
  effectiveSimplifiedView,
  effectiveShowImages,
  speakingItemId,
  onSpeak,
  onStopSpeak,
  shouldVirtualize,
  virtualizer,
  virtualScrollRef,
  preferPagination,
  currentPage,
  onPageChange,
  didYouMean,
  onDidYouMeanClick,
  onClearFilters,
  onBrowseFormat,
  shelfStatusMap,
}: CatalogResultsListProps) {
  const { t } = useTranslation()

  // -----------------------------------------------------------------------
  // Render helpers
  // -----------------------------------------------------------------------

  const renderListItems = () => {
    if (effectiveQuietMode) {
      return (
        <div className="divide-y divide-lsc-border dark:divide-earth-700 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
          {filteredItems.map((item: CatalogDisplayItem) => (
            <CatalogListCard
              key={`${item.source}-${item.id}`}
              item={item}
              {...(item.source ? { source: item.source } : {})}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => onSpeak(text, item.id)}
              onStopSpeak={onStopSpeak}
              shelfStatus={shelfStatusMap.get(item.id)}
            />
          ))}
        </div>
      )
    }

    if (shouldVirtualize) {
      return (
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
              const item = filteredItems[virtualRow.index]!
              return (
                <div
                  key={`${item.source}-${item.id}`}
                  role="listitem"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="pb-3"
                >
                  <CatalogListCard
                    item={item}
                    {...(item.source != null ? { source: item.source } : {})}
                    simplifiedView={effectiveSimplifiedView}
                    quietMode={effectiveQuietMode}
                    showImages={effectiveShowImages}
                    isSpeaking={speakingItemId === item.id}
                    onSpeak={(text) => onSpeak(text, item.id)}
                    onStopSpeak={onStopSpeak}
                    shelfStatus={shelfStatusMap.get(item.id)}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    return (
      <div className="flex flex-col gap-3" role="list">
        {filteredItems.map((item: CatalogDisplayItem) => (
          <div key={`${item.source}-${item.id}`} role="listitem">
            <CatalogListCard
              item={item}
              {...(item.source ? { source: item.source } : {})}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => onSpeak(text, item.id)}
              onStopSpeak={onStopSpeak}
              shelfStatus={shelfStatusMap.get(item.id)}
            />
          </div>
        ))}
      </div>
    )
  }

  const renderGridItems = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]" role="list">
      {filteredItems.map((item: CatalogDisplayItem) => (
        <div key={`${item.source}-${item.id}`} role="listitem">
          <CatalogGridCard item={item} {...(item.source ? { source: item.source } : {})} shelfStatus={shelfStatusMap.get(item.id)} />
        </div>
      ))}
    </div>
  )

  return (
    <>
      {/* Loading state */}
      {isLoading && (
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{t('catalog.loadingItems')}</p>
          {viewMode === 'grid' ? <CatalogItemSkeletonGrid count={8} /> : <CatalogItemSkeletonList count={5} />}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="text-center py-8" role="alert">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-500" aria-hidden="true" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
            {t('catalog.unableToLoad')}
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
            {t('catalog.temporaryIssue', { phone: '(555) 867-5309' })}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-forest-500 text-white rounded-lg hover:bg-forest-600"
          >
            {t('catalog.refreshPage')}
          </button>
        </div>
      )}

      {/* Results */}
      {!isLoading && data && filteredItems.length > 0 && (activeQuery || hasActiveFilters) && (
        <>
          {viewMode === 'list' ? renderListItems() : renderGridItems()}

          {/* Pagination + back to top */}
          <div className="mt-8 text-center space-y-5">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
              {t('catalog.results.showingOf', { showing: filteredItems.length, total: data.total })}
            </p>

            {/* Load More (non-pagination mode) */}
            {!preferPagination && filteredItems.length < data.total && (
              <a
                href={`/catalog?q=${encodeURIComponent(activeQuery || '')}&page=2`}
                className="inline-block px-7 py-[11px] min-h-[44px] border-2 border-forest-500 rounded-lg text-forest-600 dark:text-forest-500 text-sm font-bold bg-lsc-white dark:bg-earth-800 hover:bg-forest-500/10"
              >
                {t('catalog.results.viewAllResults', { total: data.total })}
              </a>
            )}

            {/* Pagination controls */}
            {preferPagination && data.pages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                  aria-label={t('common.previous')}
                >
                  {t('common.previous')}
                </button>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {t('catalog.pageOf', { current: currentPage, total: data.pages })}
                </span>
                <button
                  onClick={() => onPageChange(Math.min(data.pages, currentPage + 1))}
                  disabled={currentPage === data.pages}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lsc-cream dark:hover:bg-lsc-brown"
                  aria-label={t('common.next')}
                >
                  {t('common.next')}
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-dashed border-lsc-border dark:border-earth-700">
              <a
                href="#results-top"
                className="inline-block text-[13px] font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors"
              >
                &uarr; {t('catalog.results.backToTop')}
              </a>
            </div>
          </div>
        </>
      )}

      {/* Empty state: search / filters active but no results */}
      {data && filteredItems.length === 0 && (activeQuery || hasActiveFilters) && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-2 text-lg font-semibold">{getEmptyStateHeadline(activeQuery, hasActiveFilters)}</p>

          <p className="text-sm mb-5 max-w-md mx-auto">
            {hasActiveFilters && activeQuery
              ? t('catalog.emptyStateSuggestionBoth', 'Try removing some filters or broadening your search terms.')
              : hasActiveFilters
                ? t('catalog.emptyStateSuggestionFilters', 'Try removing or changing your active filters to see more results.')
                : t('catalog.tryDifferentSearch')}
          </p>

          {didYouMean && (
            <p className="text-sm mb-4">
              {t('catalog.results.didYouMean')}{' '}
              <button
                onClick={() => onDidYouMeanClick(didYouMean)}
                className="text-forest-600 dark:text-forest-500 font-semibold hover:underline"
              >
                &ldquo;{didYouMean}&rdquo;
              </button>
              ?
            </p>
          )}

          <button
            onClick={onClearFilters}
            className="mb-6 px-5 py-2.5 bg-lsc-orange text-white font-semibold rounded-lg hover:bg-lsc-orange/90 transition-colors"
          >
            {hasActiveFilters ? t('catalog.clearAllFilters', 'Clear all filters') : t('catalog.clearSearch', 'Clear search')}
          </button>

          <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
            <p className="text-sm mb-4 font-medium">{t('catalog.results.exploreByType')}</p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                { type: 'book', icon: <BookOpen className="w-4 h-4" aria-hidden="true" /> },
                { type: 'audiobook', icon: <Headphones className="w-4 h-4" aria-hidden="true" /> },
                { type: 'ebook', icon: <Smartphone className="w-4 h-4" aria-hidden="true" /> },
                { type: 'dvd', icon: <Film className="w-4 h-4" aria-hidden="true" /> },
              ].map(({ type, icon }) => (
                <button
                  key={type}
                  onClick={() => onBrowseFormat(type)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-forest-500/30 hover:border-forest-500 hover:bg-forest-500/10 text-lsc-dark dark:text-lsc-cream transition-colors"
                >
                  {icon}
                  <span>{FORMAT_LABELS[type]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
