/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Search, Loader, Star } from 'lucide-react'
import { searchKnowledgeBase } from '../../api/library-agents-api'
import type { KnowledgeBaseEntry } from '../../api/library-agents-api'
import { useTranslation } from '@/i18n'
import { t } from '@/i18n'

export default function KnowledgeBaseSection() {
  const { t: tHook } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<KnowledgeBaseEntry[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || query.length < 2) return
    setIsSearching(true)
    setError(null)
    setHasSearched(true)
    try {
      const data = await searchKnowledgeBase(query, { limit: 6 })
      setResults(data)
    } catch {
      setError('Search failed. Please try again.')
      setResults([])
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <section className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-lsc-rose/10 dark:bg-lsc-rose/20 flex items-center justify-center">
          <Search className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-serif font-bold text-earth-700 dark:text-lsc-cream">Quick Answers</h2>
          <p className="text-sm text-earth-600 dark:text-earth-400">
            Search our knowledge base for instant answers
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mt-4 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tHook('libraryAgents.searchHoursEventsServices')}
          aria-label={t('aria.adminLibraryAgents.searchKnowledgeBase')}
          className="flex-1 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50 text-sm text-earth-700 dark:text-lsc-cream placeholder-earth-400 focus:outline-none focus:border-lsc-rose"
        />
        <button
          type="submit"
          disabled={isSearching || query.length < 2}
          aria-label={t('aria.essentialsHomePage.search')}
          className="px-4 py-2.5 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSearching ? (
            <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && <p className="text-sm text-status-danger-600 dark:text-status-danger-400 mb-3">{error}</p>}

      {hasSearched && results.length === 0 && !isSearching && !error && (
        <p className="text-sm text-earth-600 dark:text-earth-400 text-center py-4">
          No results found. Try a different search or ask an agent directly.
        </p>
      )}

      {results.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {results.map((entry) => (
            <div
              key={entry.id}
              className="border border-lsc-border dark:border-earth-700 rounded-xl p-4 hover:border-lsc-rose/50 transition-colors"
            >
              <div className="flex items-start gap-2">
                {entry.is_frequently_asked && (
                  <Star className="w-3.5 h-3.5 text-lsc-rose flex-shrink-0 mt-0.5" aria-label={t('aria.adminLibraryAgents.frequentlyAsked')} />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-earth-700 dark:text-lsc-cream">
                    {entry.question}
                  </p>
                  <p className="text-sm text-earth-600 dark:text-earth-400 mt-1 line-clamp-3" title={entry.answer}>
                    {entry.answer}
                  </p>
                  <span className="inline-block text-xs px-1.5 py-0.5 rounded bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400 mt-2">
                    {entry.category}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
