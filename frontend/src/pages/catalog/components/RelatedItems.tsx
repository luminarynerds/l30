import { Link } from 'react-router-dom'
import type { CatalogItem } from '@/api/api'

interface RelatedItemsProps {
  items: CatalogItem[]
}

export function RelatedItems({ items }: RelatedItemsProps): React.ReactElement {
  if (!items.length) {
    return <></>
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
      <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
        Similar available now
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map((candidate: CatalogItem) => (
          <Link
            key={candidate.id}
            to={`/catalog/${candidate.id}`}
            className="p-3 rounded-lg border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors"
          >
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream line-clamp-2">{candidate.title}</p>
            {candidate.author && (
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{candidate.author}</p>
            )}
            <p className="text-xs text-green-700 dark:text-green-300 mt-2">Available now</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
