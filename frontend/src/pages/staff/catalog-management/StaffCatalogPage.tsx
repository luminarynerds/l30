'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useCatalog } from './hooks/useCatalog'
import { CatalogList } from './components/CatalogList'
import { CatalogDetailModal } from './components/CatalogDetailModal'
import { Search, BookOpen } from 'lucide-react'

export default function StaffCatalogPage() {
  const { token } = useAuth()
  const {
    catalogItems,
    isLoadingList,
    selectedItem,
    isLoadingDetail,
    totalItems,
    currentPage,
    perPage,
    searchQuery,
    setSearchQuery,
    loadCatalog,
    selectItem,
    setSelectedItem,
  } = useCatalog(token)

  const [localSearchQuery, setLocalSearchQuery] = useState('')

  useEffect(() => {
    loadCatalog(1)
  }, [searchQuery])

  const handleSearch = () => {
    setSearchQuery(localSearchQuery)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const totalPages = Math.ceil(totalItems / perPage)

  return (
    <div className="min-h-screen bg-white dark:bg-brand-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="w-8 h-8 text-brand-accent" />
            <h1 className="font-serif text-3xl font-bold text-brand-dark dark:text-brand-cream">
              Catalog Management
            </h1>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Search and view library catalog items
          </p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70" />
              <input
                type="text"
                placeholder="Search by title, author, ISBN, or barcode..."
                aria-label="Search by title, author, ISBN, or barcode"
                value={localSearchQuery}
                onChange={(e) => setLocalSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-brand-cream dark:border-brand-surface/50 bg-white dark:bg-brand-surface/20 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-6 py-2 rounded-lg bg-brand-accent text-white hover:bg-brand-accent/90 transition-colors font-medium"
            >
              Search
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Catalog List */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-brand-surface/30 rounded-xl p-6 border border-brand-cream dark:border-brand-surface/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
                  Items
                </h2>
                <span className="text-xs px-2 py-1 bg-brand-accent/20 dark:bg-brand-accent/30 text-brand-accent rounded">
                  {totalItems}
                </span>
              </div>

              <CatalogList
                items={catalogItems}
                isLoading={isLoadingList}
                onSelectItem={selectItem}
                selectedId={selectedItem?.id}
              />

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex gap-2 mt-6 justify-center">
                  <button
                    onClick={() => loadCatalog(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1 || isLoadingList}
                    className="px-3 py-1 text-sm rounded bg-brand-cream dark:bg-brand-surface/50 text-brand-dark dark:text-brand-cream disabled:opacity-50 hover:bg-brand-cream/80 dark:hover:bg-brand-surface/60 transition-colors"
                  >
                    Prev
                  </button>
                  <span className="px-3 py-1 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => loadCatalog(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages || isLoadingList}
                    className="px-3 py-1 text-sm rounded bg-brand-cream dark:bg-brand-surface/50 text-brand-dark dark:text-brand-cream disabled:opacity-50 hover:bg-brand-cream/80 dark:hover:bg-brand-surface/60 transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Detail View */}
          <div className="lg:col-span-2">
            {selectedItem ? (
              <div className="bg-white dark:bg-brand-surface/30 rounded-xl p-6 border border-brand-cream dark:border-brand-surface/50 sticky top-8">
                <h2 className="font-serif text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
                  {selectedItem.title}
                </h2>
                {selectedItem.author && (
                  <p className="text-brand-dark/70 dark:text-brand-cream/70 italic mb-6">
                    by {selectedItem.author}
                  </p>
                )}

                {isLoadingDetail ? (
                  <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
                    Loading details...
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Item Details */}
                    <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
                      <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-3">
                        Details
                      </h3>
                      <div className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {selectedItem.isbn && (
                          <p>
                            <span className="font-medium">ISBN:</span> {selectedItem.isbn}
                          </p>
                        )}
                        {selectedItem.barcode && (
                          <p>
                            <span className="font-medium">Barcode:</span> {selectedItem.barcode}
                          </p>
                        )}
                        {selectedItem.item_type && (
                          <p>
                            <span className="font-medium">Item Type:</span> {selectedItem.item_type}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Availability */}
                    {(selectedItem.total_copies !== undefined ||
                      selectedItem.available_copies !== undefined) && (
                      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
                        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-3">
                          Availability
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {selectedItem.total_copies !== undefined && (
                            <div className="p-3 bg-white/50 dark:bg-brand-dark/30 rounded">
                              <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                                Total Copies
                              </p>
                              <p className="text-lg font-semibold text-brand-dark dark:text-brand-cream mt-1">
                                {selectedItem.total_copies}
                              </p>
                            </div>
                          )}
                          {selectedItem.available_copies !== undefined && (
                            <div className="p-3 bg-white/50 dark:bg-brand-dark/30 rounded">
                              <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                                Available
                              </p>
                              <p className="text-lg font-semibold text-brand-accent mt-1">
                                {selectedItem.available_copies}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Status */}
                    {selectedItem.status && (
                      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
                        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-3">
                          Status
                        </h3>
                        <span
                          className={`text-sm font-medium px-3 py-1 rounded-full ${
                            selectedItem.status === 'available'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                              : selectedItem.status === 'checked_out'
                                ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                                : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {selectedItem.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-brand-surface/30 rounded-xl p-6 border border-brand-cream dark:border-brand-surface/50 text-center text-brand-dark/70 dark:text-brand-cream/70">
                <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Select a catalog item to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      <CatalogDetailModal
        item={selectedItem}
        isLoading={isLoadingDetail}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  )
}
