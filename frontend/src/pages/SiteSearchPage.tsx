/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, BookOpen, Library, Calendar, Megaphone, User } from "lucide-react"
import { siteSearch, type SiteSearchResponse } from '@/api/site-search-api'
import { searchStaticSiteIndex } from '@/utils/site-search-index'

export default function SiteSearchPage(): React.ReactElement {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q')?.trim() || ''
  const page = Number(searchParams.get('page') || '1')

  const [result, setResult] = useState<SiteSearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runSearch = () => {
    if (!query) {
      setResult(null)
      return
    }

    setLoading(true)
    setError(null)

    siteSearch(query, page, 20)
      .then((response) => {
        const staticResults = searchStaticSiteIndex(query, 20)
        const merged = [...response.results]

        for (const staticResult of staticResults) {
          if (!merged.some((existingResult) => existingResult.url === staticResult.url)) {
            merged.push(staticResult)
          }
        }

        merged.sort((a, b) => b.score - a.score)

        setResult({
          ...response,
          total_results: merged.length,
          results: merged.slice(0, 20),
          has_more: merged.length > 20,
        })
      })
      .catch(() => setError('Unable to search the full site right now. Please try again.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    runSearch()
  }, [query, page])

  const entityLabel: Record<string, string> = {
    catalog: 'Catalog',
    ebook: 'eBook',
    event: 'Event',
    announcement: 'Announcement',
    indie_author: 'Indie Author',
    page: 'Page',
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-serif font-bold text-lsc-brown dark:text-lsc-cream">Site Search</h1>
        <p className="text-lsc-brown/70 dark:text-lsc-cream/70">
          Search catalog, events, and announcements from one place.
        </p>
      </header>

      {!query && (
        <div className="rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 p-6 text-sm text-lsc-brown/70 dark:text-lsc-cream/70">
          Enter a query in the header search and select <strong>Site Search</strong>.
        </div>
      )}

      {query && (
        <div className="rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 p-4">
          <p className="text-sm text-lsc-brown/70 dark:text-lsc-cream/70">
            Results for <span className="font-semibold text-lsc-brown dark:text-lsc-cream">&quot;{query}&quot;</span>
          </p>
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 p-6 text-sm text-lsc-brown/70 dark:text-lsc-cream/70">
          Searching site content...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            onClick={runSearch}
            className="shrink-0 rounded-lg bg-red-100 dark:bg-red-800/30 px-3 py-1.5 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800/50 transition"
          >
            Try Again
          </button>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-3">
          <p className="text-sm text-lsc-brown/70 dark:text-lsc-cream/70">
            Found {result.total_results} result{result.total_results === 1 ? '' : 's'} 
          </p>

          {result.results.length === 0 ? (
            <div className="rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 p-6 text-sm text-lsc-brown/70 dark:text-lsc-cream/70 space-y-2">
              <p>No results found. Try:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Check your spelling or use different keywords</li>
                <li>Use fewer or broader search terms</li>
                <li><Link to="/catalog" className="text-lsc-orange hover:underline">Browse the catalog</Link> directly</li>
              </ul>
            </div>
          ) : (
            result.results.map((item) => (
              <Link
                to={item.url}
                key={item.id}
                className="block rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 p-4 hover:border-lsc-orange/60 hover:shadow-sm transition"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-lsc-orange">
                    {item.entity_type === 'ebook' ? <Library className="w-4 h-4" aria-hidden="true" /> :
                     item.entity_type === 'catalog' ? <BookOpen className="w-4 h-4" aria-hidden="true" /> :
                     item.entity_type === 'event' ? <Calendar className="w-4 h-4" aria-hidden="true" /> :
                     item.entity_type === 'announcement' ? <Megaphone className="w-4 h-4" aria-hidden="true" /> :
                     item.entity_type === 'indie_author' ? <User className="w-4 h-4" aria-hidden="true" /> :
                     <Search className="w-4 h-4" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-base font-semibold text-lsc-brown dark:text-lsc-cream">{item.title}</h2>
                      <span className="text-xs uppercase tracking-wide px-2 py-0.5 rounded bg-lsc-orange/10 text-lsc-orange">
                        {entityLabel[item.entity_type] ?? item.entity_type}
                      </span>
                    </div>
                    {item.snippet && (
                      <p className="mt-1 text-sm text-lsc-brown/75 dark:text-lsc-cream/75 line-clamp-2" title={item.snippet}>{item.snippet}</p>
                    )}
                    <p className="mt-2 text-xs text-lsc-brown/60 dark:text-lsc-cream/70">{item.url}</p>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  )
}
