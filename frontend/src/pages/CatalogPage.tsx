import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, BookOpen, Loader2 } from 'lucide-react'
import { searchCatalog, type CatalogItem } from '@/services/api'

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

function ItemCard({ item }: { item: CatalogItem }): React.ReactElement {
  return (
    <Link
      to={`/catalog/${item.id}`}
      className="block bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-4 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark"
    >
      <div className="flex gap-4">
        <div className="w-16 h-24 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0">
          <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-dark/50" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate">
            {item.title}
          </h3>
          {item.author && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.author}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-orange dark:text-lsc-orange rounded">
              {item.item_type}
            </span>
            <span className={clsx(
              'text-xs px-2 py-1 rounded',
              item.status === 'available' 
                ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                : 'bg-lsc-cream text-lsc-orange dark:bg-lsc-brown dark:text-lsc-orange'
            )}>
              {item.status.replace('_', ' ')}
            </span>
          </div>
          {item.description && (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-2 line-clamp-2">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

export default function CatalogPage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', submittedQuery],
    queryFn: () => searchCatalog(submittedQuery),
    enabled: true,
  })

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Library Catalog
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Search our collection of books, audiobooks, DVDs, and more
        </p>
      </div>

      <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, author, ISBN..."
              aria-label="Search catalog by title, author, or ISBN"
              className="w-full pl-10 pr-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-3 rounded-2xl bg-lsc-orange hover:bg-lsc-orange text-white font-medium transition-colors disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" aria-label="Loading" /> : 'Search'}
          </button>
        </div>
      </form>

      <div aria-live="polite" aria-atomic="true">
        {error && (
          <div className="text-center text-red-500 dark:text-red-400 dark:text-red-400" role="alert">
            Failed to load results. Please try again.
          </div>
        )}

        {data && data.items.length > 0 && (
          <div className="space-y-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Found {data.total} result{data.total !== 1 ? 's' : ''}
            </p>
            <div className="grid gap-4">
              {data.items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {data && data.items.length === 0 && submittedQuery && (
          <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
            <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>No results found for "{submittedQuery}"</p>
          </div>
        )}
      </div>

      {!submittedQuery && !isLoading && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Enter a search term to find items in our catalog</p>
        </div>
      )}
    </div>
  )
}
