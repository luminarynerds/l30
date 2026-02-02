import { Link, useNavigate } from 'react-router-dom'
import { Home, Search, AlertCircle } from 'lucide-react'
import { useState } from 'react'

export default function NotFoundPage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      {/* Icon */}
      <div className="w-20 h-20 rounded-full bg-lsc-cream dark:bg-lsc-dark/30 flex items-center justify-center mb-6">
        <AlertCircle aria-hidden="true" className="w-10 h-10 text-lsc-orange dark:text-lsc-orange-light" />
      </div>

      {/* Message */}
      <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
        Page Not Found
      </h1>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-md mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 mb-10">
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange text-white font-medium rounded-2xl transition-colors"
        >
          <Home aria-hidden="true" className="w-5 h-5" />
          Back to Home
        </Link>
        <Link
          to="/catalog"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream font-medium rounded-2xl border border-lsc-border dark:border-earth-700 hover:border-lsc-300 dark:hover:border-lsc-700 transition-colors"
        >
          <Search aria-hidden="true" className="w-5 h-5" />
          Browse Catalog
        </Link>
      </div>

      {/* Search Suggestion */}
      <div className="w-full max-w-md">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
          Or try searching for what you need:
        </p>
        <form onSubmit={handleSearch} className="flex gap-0 shadow-md rounded-2xl overflow-hidden">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books, events, resources..."
              aria-label="Search the library"
              className="w-full pl-10 pr-4 py-3 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60 border-0 focus:ring-0 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 bg-lsc-orange hover:bg-lsc-orange text-white font-medium transition-colors"
          >
            Search
          </button>
        </form>
      </div>
    </div>
  )
}
