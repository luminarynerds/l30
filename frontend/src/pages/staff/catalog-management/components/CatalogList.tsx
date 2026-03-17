import { Loader2, BookOpen } from 'lucide-react'
import type { CatalogItem } from '../hooks/useCatalog'

interface CatalogListProps {
  items: CatalogItem[]
  isLoading: boolean
  onSelectItem: (item: CatalogItem) => void
  selectedId?: number
}

export function CatalogList({ items, isLoading, onSelectItem, selectedId }: CatalogListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
        <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="font-medium">No catalog items found</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          onClick={() => onSelectItem(item)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => onSelectItem(item))(); } }}
          className={`p-4 rounded-lg cursor-pointer transition-colors ${
            selectedId === item.id
              ? 'bg-brand-accent/20 dark:bg-brand-accent/30 border border-brand-accent/50'
              : 'bg-brand-cream dark:bg-brand-surface/50 hover:bg-brand-cream/80 dark:hover:bg-brand-surface/60'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-brand-dark dark:text-brand-cream truncate">
                {item.title}
              </h4>
              {item.author && (
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 truncate">
                  by {item.author}
                </p>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {item.isbn && (
                  <span className="text-xs bg-white/50 dark:bg-brand-dark/30 px-2 py-1 rounded text-brand-dark/70 dark:text-brand-cream/70">
                    ISBN: {item.isbn}
                  </span>
                )}
                {item.barcode && (
                  <span className="text-xs bg-white/50 dark:bg-brand-dark/30 px-2 py-1 rounded text-brand-dark/70 dark:text-brand-cream/70">
                    {item.barcode}
                  </span>
                )}
              </div>
            </div>
            {item.available_copies !== undefined && (
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-brand-accent">
                  {item.available_copies}/{item.total_copies}
                </p>
                <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Available</p>
              </div>
            )}
          </div>
          {item.status && (
            <div className="mt-2">
              <span
                className={`text-xs font-medium px-2 py-1 rounded ${
                  item.status === 'available'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                    : item.status === 'checked_out'
                      ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                }`}
              >
                {item.status.replace('_', ' ')}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
