/**
 * CatalogSearchWidget - Integration Examples
 *
 * Real-world integration examples showing how to use CatalogSearchWidget
 * in your application pages and workflows.
 */

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CatalogSearchWidget from './CatalogSearchWidget'
import type { CatalogItem } from '@/api/catalog-api'

// ==================== Page Integration ====================

/**
 * Full catalog page with search and item detail modal
 */
export function CatalogPageWithModal() {
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [showModal, setShowModal] = useState(false)

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-800">
      {/* Header */}
      <header className="bg-white dark:bg-earth-800 shadow-sm border-b border-lsc-border">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-4xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">Library Catalog</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            Search our collection of books, audiobooks, and digital resources
          </p>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <CatalogSearchWidget
          showFilters={true}
          showAdvancedFilters={true}
          pageSize={12}
          onSelectItem={(item) => {
            setSelectedItem(item)
            setShowModal(true)
          }}
        />
      </main>

      {/* Item Detail Modal */}
      {showModal && selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          onClose={() => setShowModal(false)}
          onViewFull={() => {
            window.location.href = `/catalog/${selectedItem.id}`
          }}
        />
      )}
    </div>
  )
}

/**
 * Catalog page with navigation to detail page
 */
export function CatalogPageWithNavigation() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-white dark:bg-earth-800">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-8">Browse Catalog</h1>
        <CatalogSearchWidget
          onSelectItem={(item) => {
            navigate(`/catalog/${item.id}`, { state: { from: 'search' } })
          }}
        />
      </div>
    </div>
  )
}

// ==================== Category-Specific Searches ====================

/**
 * Search for children's books
 */
export function ChildrensBooksSearch() {
  return (
    <div className="p-6 bg-white dark:bg-earth-800">
      <h2 className="text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-6">Children's Books</h2>
      <CatalogSearchWidget
        initialQuery="children"
        onSelectItem={(item) => {
          console.log('Selected children book:', item.title)
        }}
      />
    </div>
  )
}

/**
 * Search for fiction with pre-filtered category
 */
export function FictionSearch() {
  const [filters, setFilters] = React.useState({
    category: 'Fiction',
  })

  return (
    <div className="p-6 bg-white dark:bg-earth-800">
      <h2 className="text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-6">Fiction Books</h2>
      <CatalogSearchWidget
        showFilters={true}
        showAdvancedFilters={false}
        onSelectItem={(item) => {
          console.log('Selected fiction:', item.title)
        }}
      />
    </div>
  )
}

// ==================== Search Results Page ====================

/**
 * Results page showing search query and results
 */
export function SearchResultsPage({ query }: { query: string }) {
  const [resultCount, setResultCount] = React.useState(0)

  return (
    <div className="min-h-screen bg-white dark:bg-earth-800">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">
            Search Results for: <span className="text-lsc-orange">"{query}"</span>
          </h1>
          {resultCount > 0 && (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              Found {resultCount} result{resultCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {/* Search Widget */}
        <CatalogSearchWidget
          initialQuery={query}
          onSelectItem={(item) => {
            window.location.href = `/catalog/${item.id}`
          }}
        />
      </div>
    </div>
  )
}

// ==================== Helper Components ====================

interface ItemDetailModalProps {
  item: CatalogItem
  onClose: () => void
  onViewFull?: () => void
  onAddToCart?: () => void
}

/**
 * Modal showing item details with quick actions
 */
export function ItemDetailModal({
  item,
  onClose,
  onViewFull,
  onAddToCart,
}: ItemDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-lg">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-earth-800 border-b border-lsc-border p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">Item Details</h2>
          <button
            onClick={onClose}
            className="text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark text-3xl font-bold leading-none"
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Title and Author */}
          <div>
            <h3 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-2">{item.title}</h3>
            <p className="text-xl text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">{item.author || 'Unknown Author'}</p>
          </div>

          {/* Cover and Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Cover */}
            <div className="sm:col-span-1">
              {item.cover_url ? (
                <img
                  src={item.cover_url}
                  alt={item.title}
                  className="w-full aspect-[3/4] object-cover rounded-lg shadow-md"
                  loading="lazy"
                />
              ) : (
                <div className="w-full aspect-[3/4] bg-lsc-cream dark:bg-earth-800 rounded-lg flex items-center justify-center text-lsc-dark/30 dark:text-lsc-cream/30">
                  No cover image
                </div>
              )}
            </div>

            {/* Details */}
            <div className="sm:col-span-2 space-y-4">
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-4">
                {item.publication_year && (
                  <div>
                    <p className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase">Published</p>
                    <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">{item.publication_year}</p>
                  </div>
                )}

                {item.isbn && (
                  <div>
                    <p className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase">ISBN</p>
                    <p className="text-sm font-mono text-lsc-dark dark:text-lsc-cream">{item.isbn}</p>
                  </div>
                )}

                {item.publisher && (
                  <div className="col-span-2">
                    <p className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase">Publisher</p>
                    <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">{item.publisher}</p>
                  </div>
                )}
              </div>

              {/* Category Badge */}
              {item.category && (
                <div>
                  <span className="inline-block px-4 py-2 bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream rounded-full text-sm font-medium">
                    {item.category}
                  </span>
                </div>
              )}

              {/* Language */}
              {item.language && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Language: <span className="font-medium">{item.language}</span>
                </p>
              )}

              {/* Pages */}
              {item.pages && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Pages: <span className="font-medium">{item.pages}</span>
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          {item.description && (
            <div>
              <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3">Description</h4>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed line-clamp-4">{item.description}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-6 border-t border-lsc-border">
            {onViewFull && (
              <button
                onClick={onViewFull}
                className="flex-1 px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/80 transition-colors font-bold"
              >
                View Full Details
              </button>
            )}

            {onAddToCart && (
              <button
                onClick={onAddToCart}
                className="flex-1 px-6 py-3 bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border-2 border-lsc-orange rounded-lg hover:bg-lsc-orange hover:text-white transition-colors font-bold"
              >
                Add to Cart
              </button>
            )}

            <button
              onClick={onClose}
              className="px-6 py-3 bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border transition-colors font-bold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================== Dashboard Widget ====================

/**
 * Compact search widget for dashboard or sidebar
 */
export function SearchDashboardWidget() {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6 border border-lsc-border">
      <h3 className="text-lg font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-4">Quick Search</h3>
      <CatalogSearchWidget
        showFilters={false}
        showAdvancedFilters={false}
        pageSize={6}
        onSelectItem={(item) => {
          window.location.href = `/catalog/${item.id}`
        }}
      />
    </div>
  )
}

// ==================== Recommendation Context ====================

/**
 * Search with related recommendations
 */
export function SearchWithRecommendations() {
  const [selectedItem, setSelectedItem] = React.useState<CatalogItem | null>(null)
  const [recommendations, setRecommendations] = React.useState<CatalogItem[]>([])

  const handleSelectItem = (item: CatalogItem) => {
    setSelectedItem(item)
    // Fetch recommendations for this item
    // getRelatedItems(item.id).then(setRecommendations)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Search Results */}
      <div className="lg:col-span-2">
        <CatalogSearchWidget
          onSelectItem={handleSelectItem}
          showFilters={true}
          showAdvancedFilters={true}
        />
      </div>

      {/* Recommendations Sidebar */}
      {selectedItem && (
        <aside className="bg-white dark:bg-earth-800 rounded-lg p-6 border border-lsc-border shadow h-fit">
          <h3 className="text-lg font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-4">
            Related to: {selectedItem.title}
          </h3>

          {recommendations.length > 0 ? (
            <div className="space-y-4">
              {recommendations.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  className="w-full text-left p-3 rounded-lg hover:bg-lsc-cream dark:bg-earth-800 transition-colors border border-transparent hover:border-lsc-orange"
                >
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm">{item.title}</p>
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">{item.author}</p>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Select an item to see recommendations</p>
          )}
        </aside>
      )}
    </div>
  )
}

// ==================== Exports ====================

export const integrationExamples = {
  CatalogPageWithModal,
  CatalogPageWithNavigation,
  ChildrensBooksSearch,
  FictionSearch,
  SearchResultsPage,
  ItemDetailModal,
  SearchDashboardWidget,
  SearchWithRecommendations,
}
