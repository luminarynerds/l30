import { ArrowRight } from 'lucide-react'
import { LegalCollection } from '@/api/legal-api'

interface RelatedCollectionsProps {
  relatedCollections: LegalCollection[]
  onCollectionClick?: (collection: LegalCollection) => void
}

export default function RelatedCollections({
  relatedCollections,
  onCollectionClick,
}: RelatedCollectionsProps) {
  if (!relatedCollections || relatedCollections.length === 0) {
    return null
  }

  return (
    <div className="pt-4 border-t border-brand-border dark:border-earth-700">
      <h4 className="font-medium text-brand-dark dark:text-earth-50 mb-3 text-sm">
        Related Legal Journeys
      </h4>
      <div className="space-y-2">
        {relatedCollections.map((collection) => (
          <button
            key={collection.id}
            onClick={() => onCollectionClick?.(collection)}
            className="w-full text-left p-3 bg-brand-cream/50 dark:bg-earth-700/30 hover:bg-brand-cream dark:hover:bg-earth-700/50 rounded-lg border border-brand-border dark:border-earth-500 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {collection.icon && <span className="text-lg">{collection.icon}</span>}
                  <p className="font-medium text-sm text-brand-dark dark:text-earth-50 truncate">
                    {collection.title}
                  </p>
                </div>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1 line-clamp-1">
                  {collection.description}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
