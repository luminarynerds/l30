/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Search, User, Loader2 } from "lucide-react"
import { useTranslation } from "@/i18n"
import type { Patron } from "../types"

interface PatronSearchSectionProps {
  patronQuery: string
  setPatronQuery: (query: string) => void
  searchResults: Patron[]
  selectedResultIndex: number
  isSearching: boolean
  handlePatronSearch: (e: React.FormEvent) => void
  selectPatron: (patron: Patron) => void
  searchInputRef: React.RefObject<HTMLInputElement>
}

export function PatronSearchSection({
  patronQuery,
  setPatronQuery,
  searchResults,
  selectedResultIndex,
  isSearching,
  handlePatronSearch,
  selectPatron,
  searchInputRef,
}: PatronSearchSectionProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
      <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3 md:mb-4">Find Patron</h2>
      <form onSubmit={handlePatronSearch} className="flex gap-2">
        <input ref={searchInputRef} type="text" value={patronQuery} onChange={(e) => setPatronQuery(e.target.value)} aria-label={t('staffCirculation.searchPatronsByNameEmail')} placeholder={t('staffCirculation.searchByNameEmailOr')} className="flex-1 px-3 md:px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm md:text-base" />
        <button type="submit" disabled={isSearching} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium flex items-center gap-2 text-sm md:text-base">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}<span className="hidden sm:inline">Search</span></button>
      </form>
      {/* Screen reader announcement for search results */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {searchResults.length > 0 && `${searchResults.length} patron${searchResults.length === 1 ? '' : 's'} found. Use arrow keys to navigate.`}
      </div>
      {searchResults.length > 0 && (
        <div className="mt-4 space-y-2" role="listbox" aria-label={t('aria.staffCirculation.patronSearchResults')}>
          {searchResults.map((patron, index) => (
            <button key={patron.id} onClick={() => selectPatron(patron)} role="option" aria-selected={index === selectedResultIndex} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left ${index === selectedResultIndex ? "bg-lsc-orange/20 dark:bg-lsc-orange/10 ring-2 ring-lsc-orange" : "bg-lsc-cream dark:bg-lsc-brown/50 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/30"}`}>
              <div className="w-8 h-8 md:w-10 md:h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full flex items-center justify-center flex-shrink-0"><User aria-hidden="true" className="w-4 h-4 md:w-5 md:h-5 text-lsc-orange dark:text-lsc-orange-light" /></div>
              <div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm md:text-base truncate" title={`${patron.first_name} ${patron.last_name}`}>{patron.first_name} {patron.last_name}</p><p className="text-xs md:text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={patron.email}>{patron.email}</p></div>
              <span className="text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70 hidden sm:block">{patron.library_card}</span>
            </button>
          ))}
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center pt-1">{t('staffCirculation.useArrowsToNavigateEnter')}</p>
        </div>
      )}
    </div>
  )
}
