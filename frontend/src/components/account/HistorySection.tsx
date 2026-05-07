/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Checkout History Tab
 * Displays user's complete checkout history with search, filter, and pagination
 */
import React, { useState, useMemo } from 'react'
import {
  RefreshCw,
  Loader2,
  History,
  Search,
  SortAsc,
  SortDesc,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { Checkout } from '../../api/api'
import { useTranslation} from '@/i18n'

interface HistorySectionProps {
  history: Checkout[]
  loading: boolean
  onRefresh: () => void
}

type SortField = 'date' | 'title'
type SortOrder = 'asc' | 'desc'

const ITEMS_PER_PAGE = 10

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  history,
  loading,
  onRefresh,
}) => {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('date')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)

  // Filter and sort history
  const filteredAndSortedHistory = useMemo(() => {
    let result = [...history]

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (item) =>
          (item.item_title ?? '').toLowerCase().includes(query) ||
          (item.item_author && item.item_author.toLowerCase().includes(query))
      )
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0
      if (sortField === 'date') {
        comparison = new Date(b.checked_out_at).getTime() - new Date(a.checked_out_at).getTime()
      } else if (sortField === 'title') {
        comparison = (a.item_title ?? '').localeCompare(b.item_title ?? '')
      }
      return sortOrder === 'asc' ? -comparison : comparison
    })

    return result
  }, [history, searchQuery, sortField, sortOrder])

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedHistory.length / ITEMS_PER_PAGE)
  const paginatedHistory = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredAndSortedHistory.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredAndSortedHistory, currentPage])

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder(field === 'date' ? 'desc' : 'asc')
    }
    setCurrentPage(1)
  }

  const SortIcon = sortOrder === 'asc' ? SortAsc : SortDesc

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Checkout History
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Search and Sort Controls */}
      {history.length > 0 && (
        <div className="mb-6 space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              placeholder={t('components.account.historySection.searchByTitleOrAuthor')}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-10 py-3 rounded-xl border-2 border-sage/20 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/60 focus:border-sage focus:outline-none transition-colors"
              aria-label={t('aria.account.searchCheckoutHistory')}
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream transition-colors"
                aria-label={t('aria.advancedStaffSearchModal.clearSearch')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort Controls */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Sort by:</span>
            <button
              onClick={() => toggleSort('date')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm transition-colors ${
                sortField === 'date'
                  ? 'bg-sage text-white'
                  : 'bg-sage/10 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-sage/20'
              }`}
            >
              Date
              {sortField === 'date' && <SortIcon className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => toggleSort('title')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm transition-colors ${
                sortField === 'title'
                  ? 'bg-sage text-white'
                  : 'bg-sage/10 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-sage/20'
              }`}
            >
              Title
              {sortField === 'title' && <SortIcon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-12">
          <History className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No checkout history</p>
        </div>
      ) : filteredAndSortedHistory.length === 0 ? (
        <div className="text-center py-12">
          <Search className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No items match "{searchQuery}"
          </p>
          <button
            onClick={() => handleSearchChange('')}
            className="mt-2 text-sage hover:text-sage/80 transition-colors"
          >
            Clear search
          </button>
        </div>
      ) : (
        <>
          {/* Results count */}
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredAndSortedHistory.length)} of{' '}
            {filteredAndSortedHistory.length} items
            {searchQuery && ` matching "${searchQuery}"`}
          </p>

          {/* History List */}
          <div className="space-y-3">
            {paginatedHistory.map((item) => (
              <div key={item.id} className="p-4 rounded-xl bg-cream dark:bg-earth-800">
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {item.item_title}
                </h3>
                {item.item_author && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    by {item.item_author}
                  </p>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <span>Checked out: {formatDate(item.checked_out_at)}</span>
                  {item.returned_at && <span>Returned: {formatDate(item.returned_at)}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-full hover:bg-sage/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label={t('aria.account.previousPage')}
              >
                <ChevronLeft className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((page) => {
                    // Show first, last, current, and adjacent pages
                    return (
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1
                    )
                  })
                  .map((page, index, array) => (
                    <React.Fragment key={page}>
                      {index > 0 && array[index - 1] !== page - 1 && (
                        <span className="px-2 text-lsc-dark/70 dark:text-lsc-cream/70">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                          currentPage === page
                            ? 'bg-sage text-white'
                            : 'hover:bg-sage/10 text-lsc-dark dark:text-lsc-cream'
                        }`}
                        aria-label={`Page ${page}`}
                        aria-current={currentPage === page ? 'page' : undefined}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  ))}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-full hover:bg-sage/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label={t('aria.account.nextPage')}
              >
                <ChevronRight className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
