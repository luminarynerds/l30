/**
 * CatalogSearchWidget - Usage Examples
 *
 * This file demonstrates various ways to use the CatalogSearchWidget component
 * in your application.
 */

import React, { useState } from 'react'
import CatalogSearchWidget, { type CatalogSearchWidgetProps } from './CatalogSearchWidget'
import type { CatalogItem } from '@/api/catalog-api'

// ==================== Basic Usage ====================

/**
 * Basic search widget with default configuration
 */
export function BasicCatalogSearch() {
  const handleSelectItem = (item: CatalogItem) => {
    console.log('Selected item:', item)
    // Navigate to detail page or open modal
  }

  return (
    <div className="p-6 bg-white dark:bg-earth-800">
      <h1 className="text-3xl font-bold font-serif text-brand-dark dark:text-brand-cream mb-6">Library Catalog</h1>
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
      <h1 className="text-3xl font-bold font-serif text-brand-dark dark:text-brand-cream mb-6">Search for Science Books</h1>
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
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-800 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold font-serif text-brand-dark dark:text-brand-cream mb-2">Search Our Catalog</h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-8">Find books, audiobooks, and more in our collection</p>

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
      <nav className="px-6 py-4 border-b border-brand-border">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-sm">
          <a href="/" className="text-brand-accent hover:underline">
            Home
          </a>
          <span className="text-brand-dark/50 dark:text-brand-cream/50">/</span>
          <span className="text-brand-dark dark:text-brand-cream font-medium">Catalog</span>
        </div>
      </nav>

      {/* Page Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold font-serif text-brand-dark dark:text-brand-cream">Library Catalog</h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-2">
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
  item: CatalogItem
  onClose: () => void
}

function ItemDetailModal({ item, onClose }: ItemDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-brand-border flex items-center justify-between">
          <h2 className="text-2xl font-bold font-serif text-brand-dark dark:text-brand-cream">Item Details</h2>
          <button
            onClick={onClose}
            className="text-brand-dark/50 dark:text-brand-cream/50 hover:text-brand-dark text-2xl font-bold"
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
                <div className="w-full aspect-[3/4] bg-brand-cream dark:bg-earth-800 rounded-lg flex items-center justify-center">
                  <span className="text-brand-dark/30 dark:text-brand-cream/30">No cover</span>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="col-span-2 space-y-4">
              <div>
                <h3 className="text-2xl font-bold font-serif text-brand-dark dark:text-brand-cream">{item.title}</h3>
                <p className="text-lg text-brand-dark/70 dark:text-brand-cream/70">{item.author}</p>
              </div>

              {item.publication_year && (
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Published: {item.publication_year}</p>
              )}

              {item.isbn && <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">ISBN: {item.isbn}</p>}

              {item.publisher && <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Publisher: {item.publisher}</p>}

              {item.category && (
                <p className="text-sm">
                  <span className="inline-block px-3 py-1 bg-brand-cream dark:bg-earth-800 text-brand-dark dark:text-brand-cream rounded-full">
                    {item.category}
                  </span>
                </p>
              )}

              <button
                onClick={onClose}
                className="mt-4 px-6 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/80 transition-colors font-medium"
              >
                View Full Details
              </button>
            </div>
          </div>

          {item.description && (
            <div>
              <h4 className="font-bold text-brand-dark dark:text-brand-cream mb-2">Description</h4>
              <p className="text-brand-dark/70 dark:text-brand-cream/70 leading-relaxed">{item.description}</p>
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
