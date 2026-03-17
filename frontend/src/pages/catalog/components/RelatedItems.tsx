import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import type { CatalogItem } from '@/api/api'
import { getItemIcon, formatItemType } from './ItemOverview'
import CatalogItemThumbnail from './CatalogItemThumbnail'

interface RelatedItemsProps {
  items: CatalogItem[]
}

export function RelatedItems({ items }: RelatedItemsProps): React.ReactElement {
  if (!items.length) {
    return <></>
  }

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
      <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
        Similar available now
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((candidate: CatalogItem) => (
          <Link
            key={candidate.id}
            to={`/catalog/${candidate.id}`}
            className="flex gap-3 p-4 rounded-lg border border-brand-border dark:border-earth-700 hover:border-brand-accent hover:shadow-md transition-all"
          >
            {/* Cover image or icon */}
            <div className="flex-shrink-0 w-16 h-24 bg-brand-cream dark:bg-brand-surface rounded-lg flex items-center justify-center overflow-hidden">
              {candidate.cover_url ? (
                <img
                  src={candidate.cover_url}
                  alt={`${candidate.title} cover`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CatalogItemThumbnail title={candidate.title} itemType={candidate.item_type} size="sm" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-2 mb-1">
                <span className="text-xs px-2 py-0.5 bg-brand-cream dark:bg-brand-dark text-brand-accent dark:text-earth-300 rounded-full font-medium flex-shrink-0">
                  {formatItemType(candidate.item_type)}
                </span>
              </div>
              <p className="text-base font-medium text-brand-dark dark:text-brand-cream line-clamp-2 mb-1">
                {candidate.title}
              </p>
              {candidate.author && (
                <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 truncate mb-2">
                  {candidate.author}
                </p>
              )}
              <p className="text-sm font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
                <Check className="w-3 h-3" aria-hidden="true" />
                Available now
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
