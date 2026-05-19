/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staff-facing History tab content for a book club: search across past
 * discussions, with optional date range and an "Include archived"
 * toggle. Gated by the ``book_club_history_enabled`` feature flag at
 * the API layer (404 when off).
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'

import { t } from '@/i18n'
import {
  searchClubDiscussions,
  type DiscussionSearchHit,
} from '@/api/book-clubs-api'

interface BookClubHistoryPanelProps {
  clubId: number
}

const DEBOUNCE_MS = 300

/**
 * Returns the input value after ``delay`` ms of stillness. Used to
 * avoid hammering the FTS endpoint on every keystroke.
 */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const tid = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(tid)
  }, [value, delay])
  return debounced
}

export default function BookClubHistoryPanel({
  clubId,
}: BookClubHistoryPanelProps): React.ReactElement {
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)

  const debouncedQ = useDebouncedValue(q, DEBOUNCE_MS)

  const query = useQuery({
    queryKey: [
      'book-club-discussions-search',
      clubId,
      debouncedQ,
      from,
      to,
      includeArchived,
    ],
    queryFn: () =>
      searchClubDiscussions(clubId, {
        q: debouncedQ,
        from: from || undefined,
        to: to || undefined,
        include_archived: includeArchived,
      }),
    enabled: debouncedQ.trim().length > 0,
  })

  const hits: DiscussionSearchHit[] = useMemo(
    () => query.data?.hits ?? [],
    [query.data?.hits],
  )

  const hasSearched = debouncedQ.trim().length > 0
  const showEmpty = hasSearched && !query.isLoading && hits.length === 0

  return (
    <section
      aria-labelledby="book-club-history-heading"
      className="flex flex-col gap-4"
    >
      <h2
        id="book-club-history-heading"
        className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
      >
        {t('placeholder.bookClubs.history.tab')}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,auto] gap-3">
        <label className="relative">
          <span className="sr-only">
            {t('placeholder.bookClubs.history.searchPlaceholder')}
          </span>
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600 dark:text-earth-400"
            aria-hidden="true"
          />
          <input
            id="bc-history-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('placeholder.bookClubs.history.searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-lsc-border bg-lsc-white dark:bg-earth-800 dark:border-earth-700 text-sm focus:outline-none focus:ring-2 focus:ring-lsc-rose"
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
          <span>{t('placeholder.bookClubs.history.dateFrom')}</span>
          <input
            id="bc-history-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="px-2 py-1 rounded border border-lsc-border bg-lsc-white dark:bg-earth-800 dark:border-earth-700 text-sm"
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
          <span>{t('placeholder.bookClubs.history.dateTo')}</span>
          <input
            id="bc-history-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="px-2 py-1 rounded border border-lsc-border bg-lsc-white dark:bg-earth-800 dark:border-earth-700 text-sm"
          />
        </label>
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
        <input
          id="bc-history-include-archived"
          type="checkbox"
          checked={includeArchived}
          onChange={(e) => setIncludeArchived(e.target.checked)}
          className="w-4 h-4 rounded border-lsc-border accent-lsc-rose"
        />
        <span>{t('placeholder.bookClubs.history.includeArchived')}</span>
      </label>

      {showEmpty && (
        <p className="text-sm text-earth-600 dark:text-earth-400 py-6 text-center">
          {t('placeholder.bookClubs.history.empty')}
        </p>
      )}

      {hits.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-earth-50 dark:bg-earth-900 text-xs uppercase text-earth-600 dark:text-earth-400">
              <tr>
                <th className="px-4 py-2">Meeting</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Snippet</th>
                <th className="px-4 py-2">Author</th>
              </tr>
            </thead>
            <tbody>
              {hits.map((hit) => (
                <tr
                  key={hit.id}
                  className="border-t border-lsc-border/60 dark:border-earth-700/60"
                >
                  <td className="px-4 py-2 align-top">
                    <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {hit.meeting_title ?? '--'}
                    </span>
                    {hit.meeting_is_archived && (
                      <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300 text-[10px] uppercase tracking-wide">
                        {t('placeholder.bookClubs.history.archivedBadge')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 align-top text-earth-600 dark:text-earth-400 whitespace-nowrap">
                    {new Date(hit.meeting_scheduled_at).toLocaleDateString()}
                  </td>
                  <td
                    className="px-4 py-2 align-top text-earth-700 dark:text-earth-300"
                    // ts_headline returns <b>...</b> wrapped fragments; safe
                    // by construction (server-side Postgres FTS, user query
                    // is plainto_tsquery-escaped). Mirrors how the catalog
                    // search renders snippets.
                    dangerouslySetInnerHTML={{ __html: hit.snippet }}
                  />
                  <td className="px-4 py-2 align-top text-earth-600 dark:text-earth-400">
                    {hit.author_display_name || '--'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
