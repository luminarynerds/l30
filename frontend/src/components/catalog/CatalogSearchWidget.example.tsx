/**
 * CatalogSearchWidget - Usage Examples
 *
 * This file demonstrates various ways to use the CatalogSearchWidget component
 * in your application.
 */

import React, { useState } from 'react'
import CatalogSearchWidget, { type CatalogSearchWidgetProps, type CatalogItem as WidgetCatalogItem } from './CatalogSearchWidget'

// ==================== Basic Usage ====================

/**
 * Basic search widget with default configuration
 */
export function BasicCatalogSearch() {
  const handleSelectItem = (item: WidgetCatalogItem) => {
    console.log('Selected item:', item)
    // Navigate to detail page or open modal
  }

  return (
    <div className="p-6 bg-white dark:bg-earth-800">
      <h1 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-6">Library Catalog</h1>
      <CatalogSearchWidget onSelectItem={handleSelectItem} />
    </div>
  )
}

// ==================== With Initial Query ====================

/**
 * Search widget with a pre-filled search query
 */
export function CatalogSearchWithInitialQuery() {
  return (
    <div className="p-6 bg-white dark:bg-earth-800">
      <h1 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-6">Search for Science Books</h1>
      <CatalogSearchWidget
        initialQuery="quantum physics"
        onSelectItem={(item) => console.log('Selected:', item.title)}
      />
    </div>
  )
}

// ==================== Minimal Configuration ====================

/**
 * Search widget with minimal filters (no advanced filters)
 */
export function MinimalCatalogSearch() {
  return (
    <div className="p-6">
      <CatalogSearchWidget
        showFilters={true}
        showAdvancedFilters={false}
        onSelectItem={(item) => console.log('Selected:', item)}
      />
    </div>
  )
}

// ==================== Full-Featured Version ====================

/**
 * Complete implementation with modal for item details
 */
export function FullCatalogSearch() {
  const [selectedItem, setSelectedItem] = useState<WidgetCatalogItem | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-800 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold font-serif text-lsc-dark dark:text-lsc-cream mb-2">Search Our Catalog</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-8">Find books, audiobooks, and more in our collection</p>

        <CatalogSearchWidget
          showFilters={true}
          showAdvancedFilters={true}
          pageSize={12}
          onSelectItem={(item) => {
            setSelectedItem(item)
            setShowDetail(true)
          }}
        />

        {/* Item Detail Modal */}
        {showDetail && selectedItem && (
          <ItemDetailModal item={selectedItem} onClose={() => setShowDetail(false)} />
        )}
      </div>
    </div>
  )
}

// ==================== Page Integration ====================

/**
 * Catalog page with navigation breadcrumbs
 */
export function CatalogPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-earth-800">
      {/* Breadcrumbs */}
      <nav className="px-6 py-4 border-b border-lsc-border">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-sm">
          <a href="/" className="text-lsc-orange hover:underline">
            Home
          </a>
          <span className="text-lsc-dark/50 dark:text-lsc-cream/50">/</span>
          <span className="text-lsc-dark dark:text-lsc-cream font-medium">Catalog</span>
        </div>
      </nav>

      {/* Page Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">Library Catalog</h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              Browse our entire collection of books, audiobooks, and digital resources.
            </p>
          </div>

          <CatalogSearchWidget
            showFilters={true}
            showAdvancedFilters={true}
            onSelectItem={(item) => {
              // Navigate to detail page
              window.location.href = `/catalog/${item.id}`
            }}
          />
        </div>
      </div>
    </div>
  )
}

// ==================== Helper Component: Item Detail Modal ====================

interface ItemDetailModalProps {
  item: WidgetCatalogItem
  onClose: () => void
}

function ItemDetailModal({ item, onClose }: ItemDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border flex items-center justify-between">
          <h2 className="text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">Item Details</h2>
          <button
            onClick={onClose}
            className="text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark text-2xl font-bold"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-3 gap-6">
            {/* Cover Image */}
            <div>
              {item.cover_url ? (
                <img
                  src={item.cover_url}
                  alt={item.title}
                  className="w-full aspect-[3/4] object-cover rounded-lg shadow-md"
                />
              ) : (
                <div className="w-full aspect-[3/4] bg-lsc-cream dark:bg-earth-800 rounded-lg flex items-center justify-center">
                  <span className="text-lsc-dark/30 dark:text-lsc-cream/30">No cover</span>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="col-span-2 space-y-4">
              <div>
                <h3 className="text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">{item.title}</h3>
                <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">{item.author}</p>
              </div>

              {item.publication_year && (
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Published: {item.publication_year}</p>
              )}

              {item.isbn && <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">ISBN: {item.isbn}</p>}

              {item.publisher && <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Publisher: {item.publisher}</p>}

              {item.category && (
                <p className="text-sm">
                  <span className="inline-block px-3 py-1 bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream rounded-full">
                    {item.category}
                  </span>
                </p>
              )}

              <button
                onClick={onClose}
                className="mt-4 px-6 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/80 transition-colors font-medium"
              >
                View Full Details
              </button>
            </div>
          </div>

          {item.description && (
            <div>
              <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">Description</h4>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed">{item.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ==================== Custom Configuration Example ====================

/**
 * Search widget with custom configuration
 */
export function CustomCatalogSearch() {
  const customConfig: CatalogSearchWidgetProps = {
    showFilters: true,
    showAdvancedFilters: true,
    pageSize: 16,
    initialQuery: '',
    onSelectItem: (item) => {
      console.log('Item selected:', item)
    },
  }

  return (
    <div className="p-6">
      <CatalogSearchWidget {...customConfig} />
    </div>
  )
}

// ==================== Export for Testing ====================

/**
 * All example components exported for testing/documentation
 */
export const examples = {
  BasicCatalogSearch,
  CatalogSearchWithInitialQuery,
  MinimalCatalogSearch,
  FullCatalogSearch,
  CatalogPage,
  CustomCatalogSearch,
}
