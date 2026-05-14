/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * LocImport Component
 *
 * Search and import BIBFRAME records from the Library of Congress
 * linked data service (id.loc.gov).
 */

import { useState, useCallback } from 'react'
import {
  Search,
  Download,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  Book,
  User,
  Tag,
  FileText,
  ChevronDown,
} from 'lucide-react'
import {
  searchLoc,
  importFromLoc,
  type LocSearchResult,
  type LocImportResult,
} from '@/api/linked-data-api'
import { useTranslation } from '@/i18n/I18nContext'
import { clean } from '@/lib/utils'

interface LocImportProps {
  /** Authentication token */
  token: string
  /** Callback when import is successful */
  onImportSuccess?: (result: LocImportResult) => void
  /** Optional catalog item ID to link the imported work to */
  catalogItemId?: number
  /** Additional CSS classes */
  className?: string
}

type SearchType = 'keyword' | 'title' | 'author' | 'subject' | 'isbn' | 'lccn'

const SEARCH_TYPES: { value: SearchType; label: string; icon: React.ElementType }[] = [
  { value: 'keyword', label: 'Keyword', icon: Search },
  { value: 'title', label: 'Title', icon: Book },
  { value: 'author', label: 'Author', icon: User },
  { value: 'subject', label: 'Subject', icon: Tag },
  { value: 'isbn', label: 'ISBN', icon: FileText },
  { value: 'lccn', label: 'LCCN', icon: FileText },
]

/**
 * Library of Congress BIBFRAME import component
 */
export default function LocImport({
  token,
  onImportSuccess,
  catalogItemId,
  className = '',
}: LocImportProps): React.ReactElement {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<SearchType>('keyword')
  const [results, setResults] = useState<LocSearchResult[]>([])
  const [totalResults, setTotalResults] = useState(0)
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState<string | null>(null)
  const [imported, setImported] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [showSearchOptions, setShowSearchOptions] = useState(false)
  const [importOptions, setImportOptions] = useState({
    createWork: true,
    createInstance: true,
    linkAuthorities: true,
  })

  const handleSearch = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault()

    if (!query.trim()) {
      setError('Please enter a search query')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await searchLoc(query, searchType, 20, token)
      setResults(response.results)
      setTotalResults(response.total_results)
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Search failed')
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [query, searchType, token])

  const handleImport = async (result: LocSearchResult) => {
    setImporting(result.uri)
    setError(null)

    try {
      const importResult = await importFromLoc(
        result.uri,
        clean({
          createWork: importOptions.createWork,
          createInstance: importOptions.createInstance,
          linkAuthorities: importOptions.linkAuthorities,
          catalogItemId,
        }),
        token
      )

      setImported((prev) => new Set([...prev, result.uri]))
      onImportSuccess?.(importResult)

      // Show success message with warnings if any
      if (importResult.warnings.length > 0) {
        Sentry.captureMessage('Import warnings: ' + JSON.stringify(importResult.warnings), 'warning')
      }
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Import failed')
    } finally {
      setImporting(null)
    }
  }

  const currentSearchType = SEARCH_TYPES.find((t) => t.value === searchType)!

  return (
    <div className={`bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md overflow-hidden ${className}`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-4">
        <h2 className="text-lg font-serif font-semibold text-white flex items-center gap-2">
          <Download className="w-5 h-5" />
          {t('linkedData.importFromLoc')}
        </h2>
        <p className="text-white/80 text-sm mt-1">
          {t('linkedData.searchLocDescription')}
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="p-4 border-b border-lsc-border dark:border-earth-700">
        <div className="flex gap-2">
          {/* Search Type Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSearchOptions(!showSearchOptions)}
              className="h-full px-4 py-2 flex items-center gap-2 rounded-l-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-700 transition-colors"
            >
              <currentSearchType.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{currentSearchType.label}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showSearchOptions ? 'rotate-180' : ''}`} />
            </button>

            {showSearchOptions && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-lsc-white dark:bg-earth-800 rounded-lg shadow-lg border border-lsc-border dark:border-earth-700 z-20">
                {SEARCH_TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => {
                      setSearchType(type.value)
                      setShowSearchOptions(false)
                    }}
                    className={`w-full px-4 py-2 flex items-center gap-2 text-left hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors ${
                      searchType === type.value ? 'bg-lsc-cream dark:bg-lsc-brown' : ''
                    }`}
                  >
                    <type.icon className="w-4 h-4 text-lsc-rose" />
                    <span className="text-lsc-dark dark:text-lsc-cream">{type.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Input */}
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search by ${currentSearchType.label.toLowerCase()}...`}
            className="flex-1 px-4 py-2 border border-l-0 border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
          />

          {/* Search Button */}
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-6 py-2 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 disabled:cursor-not-allowed text-white rounded-r-lg font-medium flex items-center gap-2 transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Search
          </button>
        </div>

        {/* Import Options */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('linkedData.importOptions')}</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.createWork}
              onChange={(e) => setImportOptions((prev) => ({ ...prev, createWork: e.target.checked }))}
              className="w-4 h-4 rounded border-lsc-border dark:border-earth-700 text-lsc-rose focus:ring-lsc-rose"
            />
            <span className="text-lsc-dark dark:text-lsc-cream">{t('linkedData.work')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.createInstance}
              onChange={(e) => setImportOptions((prev) => ({ ...prev, createInstance: e.target.checked }))}
              className="w-4 h-4 rounded border-lsc-border dark:border-earth-700 text-lsc-rose focus:ring-lsc-rose"
            />
            <span className="text-lsc-dark dark:text-lsc-cream">{t('linkedData.instance')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.linkAuthorities}
              onChange={(e) => setImportOptions((prev) => ({ ...prev, linkAuthorities: e.target.checked }))}
              className="w-4 h-4 rounded border-lsc-border dark:border-earth-700 text-lsc-rose focus:ring-lsc-rose"
            />
            <span className="text-lsc-dark dark:text-lsc-cream">{t('linkedData.linkAuthorities')}</span>
          </label>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="mx-4 mt-4 flex items-start gap-2 p-4 bg-status-danger-50 dark:bg-status-danger-900/20 rounded-lg">
          <AlertCircle className="w-5 h-5 text-status-danger-500 flex-shrink-0 mt-0.5" />
          <div className="text-status-danger-700 dark:text-status-danger-400 text-sm">{error}</div>
        </div>
      )}

      {/* Results */}
      <div className="p-4">
        {results.length > 0 && (
          <div className="mb-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Showing {results.length} of {totalResults} results
          </div>
        )}

        {results.length > 0 ? (
          <div className="space-y-3">
            {results.map((result) => (
              <div
                key={result.uri}
                className="p-4 border border-lsc-border dark:border-earth-700 rounded-lg hover:border-lsc-border dark:hover:border-earth-600 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={result.title}>
                      {result.title}
                    </h3>

                    {result.contributors.length > 0 && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {result.contributors.join('; ')}
                      </p>
                    )}

                    {result.publication_info && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {result.publication_info}
                      </p>
                    )}

                    {/* Identifiers */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {Object.entries(result.identifiers).map(([type, value]) => (
                        <span
                          key={type}
                          className="px-2 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded"
                        >
                          {type.toUpperCase()}: {value}
                        </span>
                      ))}
                      {result.work_type && (
                        <span className="px-2 py-0.5 text-xs bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-300 rounded">
                          {result.work_type}
                        </span>
                      )}
                    </div>

                    {/* URI */}
                    <a
                      href={result.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-xs text-lsc-rose dark:text-lsc-rose-light hover:underline"
                    >
                      {result.uri}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* Import Button */}
                  <button
                    onClick={() => handleImport(result)}
                    disabled={importing === result.uri || imported.has(result.uri)}
                    className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors flex-shrink-0 ${
                      imported.has(result.uri)
                        ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-400 cursor-default'
                        : 'bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 text-white'
                    }`}
                  >
                    {importing === result.uri ? (
                      <>
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        {t('linkedData.importing')}
                      </>
                    ) : imported.has(result.uri) ? (
                      <>
                        <Check className="w-4 h-4" />
                        {t('linkedData.imported')}
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        {t('linkedData.import')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : !loading && query ? (
          <div className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
            {t('linkedData.noResults')}
          </div>
        ) : !loading ? (
          <div className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{t('linkedData.searchPrompt')}</p>
            <p className="text-sm mt-2">
              {t('linkedData.supportsSearching')}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
