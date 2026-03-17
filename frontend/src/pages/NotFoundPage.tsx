import { Link, useNavigate } from 'react-router-dom'
import { Home, Search, AlertCircle, BookOpen, Calendar, HelpCircle, MapPin } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/i18n'

export default function NotFoundPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const popularPages = [
    { name: 'Catalog', path: '/catalog', icon: BookOpen },
    { name: 'Events', path: '/events', icon: Calendar },
    { name: 'Locations', path: '/branches', icon: MapPin },
    { name: 'Help', path: '/help', icon: HelpCircle },
  ]

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-12">
      {/* Icon */}
      <div className="w-20 h-20 rounded-full bg-brand-cream dark:bg-brand-dark/30 flex items-center justify-center mb-6">
        <AlertCircle aria-hidden="true" className="w-10 h-10 text-brand-accent dark:text-brand-accent-light" />
      </div>

      {/* Message */}
      <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
        We couldn't find that page
      </h1>
      <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-md mb-8">
        The page you're looking for doesn't exist or may have been moved. Let's help you find what you need!
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 mb-10">
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-xl transition-colors"
        >
          <Home aria-hidden="true" className="w-5 h-5" />
          Back to Home
        </Link>
        <Link
          to="/catalog"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream font-medium rounded-xl border border-brand-border dark:border-earth-700 hover:border-earth-300 dark:hover:border-earth-700 transition-colors"
        >
          <Search aria-hidden="true" className="w-5 h-5" />
          Browse Catalog
        </Link>
      </div>

      {/* Search Suggestion */}
      <div className="w-full max-w-md mb-8">
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
          Try searching for what you need:
        </p>
        <form onSubmit={handleSearch} className="flex gap-0 shadow-md rounded-xl overflow-hidden">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/70 dark:text-brand-cream/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('notFound.searchBooksEventsResources')}
              aria-label="Search the library"
              className="w-full pl-10 pr-4 py-3 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 dark:placeholder-earth-500 border-0 focus:ring-0 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium transition-colors"
            aria-label="Search the catalog"
          >
            Search
          </button>
        </form>
      </div>

      {/* Popular Pages */}
      <div className="w-full max-w-md">
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
          Or explore these popular pages:
        </p>
        <div className="grid grid-cols-2 gap-3">
          {popularPages.map((page) => {
            const Icon = page.icon
            return (
              <Link
                key={page.path}
                to={page.path}
                className="flex items-center gap-2 px-4 py-3 bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent-light hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors text-left"
              >
                <Icon className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{page.name}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
