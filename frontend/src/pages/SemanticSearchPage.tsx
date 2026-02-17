import { SemanticSearch } from '../components/catalog/SemanticSearch'

export default function SemanticSearchPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
          Discover Books
        </h1>
        <p className="mt-1 text-sm text-earth-500 dark:text-earth-400">
          AI-powered search across our entire collection - find books by concept, discover hidden gems, and explore similar authors.
        </p>
      </div>
      <SemanticSearch />
    </div>
  )
}
