import { X, Loader2, BookOpen, Barcode } from 'lucide-react'
import type { CatalogItem } from '../hooks/useCatalog'

interface CatalogDetailModalProps {
  item: CatalogItem | null
  isLoading: boolean
  onClose: () => void
}

export function CatalogDetailModal({ item, isLoading, onClose }: CatalogDetailModalProps) {
  if (!item) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-lsc-dark rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-lsc-cream dark:border-lsc-brown/50 sticky top-0 bg-white dark:bg-lsc-dark">
          <h2 className="font-serif text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Catalog Item Details
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
            </div>
          ) : (
            <>
              {/* Title & Author */}
              <div>
                <h3 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                  {item.title}
                </h3>
                {item.author && (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 italic">
                    by {item.author}
                  </p>
                )}
              </div>

              {/* Basic Information */}
              <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">
                  Information
                </h4>
                <div className="space-y-3 text-sm">
                  {item.isbn && (
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        ISBN
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream font-mono">{item.isbn}</p>
                    </div>
                  )}

                  {item.barcode && (
                    <div className="flex items-start gap-2">
                      <Barcode className="w-4 h-4 flex-shrink-0 mt-1 text-lsc-dark/70 dark:text-lsc-cream/70" />
                      <div>
                        <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                          Barcode
                        </p>
                        <p className="text-lsc-dark dark:text-lsc-cream font-mono">
                          {item.barcode}
                        </p>
                      </div>
                    </div>
                  )}

                  {item.item_type && (
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        Item Type
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream">{item.item_type}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Availability */}
              <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">
                  Availability
                </h4>
                <div className="space-y-3">
                  {item.status && (
                    <div>
                      <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Status
                      </p>
                      <span
                        className={`text-sm font-medium px-3 py-1 rounded-full ${
                          item.status === 'available'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                            : item.status === 'checked_out'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                              : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {item.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  )}

                  {item.total_copies !== undefined && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-white/50 dark:bg-lsc-dark/30 rounded">
                        <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Total Copies
                        </p>
                        <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                          {item.total_copies}
                        </p>
                      </div>
                      <div className="p-3 bg-white/50 dark:bg-lsc-dark/30 rounded">
                        <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          Available
                        </p>
                        <p className="text-lg font-semibold text-lsc-orange">
                          {item.available_copies}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700/30 rounded-lg p-4 text-sm text-lsc-orange dark:text-lsc-orange-light">
                <p>
                  This catalog item information is synced with the main library system. Changes
                  made here will be reflected across all library services.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-lsc-cream dark:border-lsc-brown/50 p-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-lsc-cream dark:bg-lsc-brown/50 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/60 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
