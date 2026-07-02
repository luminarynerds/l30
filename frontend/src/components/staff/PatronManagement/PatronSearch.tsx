/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useMemo } from "react"
 
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  Search,
  Filter,
  Loader2,
  Users,
  Ban,
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Square,
} from "lucide-react"
import { BulkOperationsPanel, useBulkSelection, type BulkAction, type BulkOperationResult } from "../../../components/staff"
import { Patron } from "../../../api/api"
import { usePatronManagement } from "./PatronManagementContext"
import { useTranslation} from '@/i18n'

interface PatronSearchProps {
  onSearch: (e: React.FormEvent) => void
  onSelectPatron: (patron: Patron) => void
  bulkActions: BulkAction[]
  bulkOperationResult: BulkOperationResult | null
  onBulkResultDismiss: () => void
}

export const PatronSearch: React.FC<PatronSearchProps> = ({
  onSearch,
  onSelectPatron,
  bulkActions,
  bulkOperationResult,
  onBulkResultDismiss,
}) => {
  const { t } = useTranslation()
  const {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isSearching,
    patrons,
    totalPatrons,
    currentPage,
    setCurrentPage,
    perPage,
    activeAlertFilter,
    setActiveAlertFilter,
    selectedPatron,
  } = usePatronManagement()

  const {
    selectedIds: bulkSelectedIds,
    setSelectedIds: setBulkSelectedIds,
    toggleSelectionWithRange: toggleBulkSelectionWithRange,
    isSelected: isBulkSelected,
    clearSelection: clearBulkSelection,
  } = useBulkSelection()

  const [isBulkMode, setIsBulkMode] = React.useState(false)

  const totalPages = Math.ceil(totalPatrons / perPage)

  // Filter patrons based on alert filter
  const filteredPatrons = useMemo(() => {
    if (activeAlertFilter === "none") return patrons

    return patrons.filter((p) => {
      switch (activeAlertFilter) {
        case "overdue":
          // Note: overdue_count is not available in the Patron type
          // This filter would need backend support or additional data
          return false
        case "fines":
          return (p.fines_balance || 0) > 25
        case "inactive":
          // Note: last_activity_date is not available in the Patron type
          // This filter would need backend support or additional data
          return false
        default:
          return true
      }
    })
  }, [patrons, activeAlertFilter])

  const allPatronIds = useMemo(() => filteredPatrons.map((p) => p.id), [filteredPatrons])
  const pagePatronIds = useMemo(() => filteredPatrons.map((p) => p.id), [filteredPatrons])

  const shouldVirtualizePatrons = filteredPatrons.length > 20
  const patronListRef = React.useRef<HTMLDivElement>(null)
   
   

  // eslint-disable-next-line react-hooks/incompatible-library
  const patronVirtualizer = useVirtualizer({
    count: filteredPatrons.length,
    getScrollElement: () => patronListRef.current,
    estimateSize: () => 80,
    overscan: 10,
  })

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('components.staff.patronSearch.searchByNameEmailOr')}
              aria-label={t('components.staff.patronSearch.searchByNameEmailOr2')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | "active" | "blocked")
                  setCurrentPage(1)
                }}
                className="pl-9 pr-8 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent appearance-none cursor-pointer"
              >
                <option value="all">All Patrons</option>
                <option value="active">Active Only</option>
                <option value="blocked">Blocked Only</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-6 py-2.5 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose text-white rounded-xl font-medium flex items-center gap-2 transition-colors"
            >
              {isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Patron List */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Patrons
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setIsBulkMode(!isBulkMode)
                  if (isBulkMode) {
                    clearBulkSelection()
                    onBulkResultDismiss()
                  }
                }}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  isBulkMode
                    ? "bg-lsc-rose text-white"
                    : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-brown/80"
                }`}
              >
                {isBulkMode ? "Exit Bulk" : "Bulk Mode"}
              </button>
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {activeAlertFilter !== "none" ? (
                  <span className="flex items-center gap-1">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeAlertFilter === "overdue"
                          ? "bg-status-danger-500"
                          : activeAlertFilter === "fines"
                            ? "bg-status-warning-500"
                            : "bg-earth-500"
                      }`}
                    />
                    {filteredPatrons.length} filtered
                  </span>
                ) : (
                  <>{totalPatrons} total</>
                )}
              </span>
            </div>
          </div>

          {/* Bulk Operations Panel */}
          {isBulkMode && (
            <div className="mt-4">
              <BulkOperationsPanel
                selectedIds={bulkSelectedIds}
                totalItems={filteredPatrons.length}
                actions={bulkActions}
                onSelectionChange={setBulkSelectedIds}
                allItemIds={allPatronIds}
                pageItemIds={pagePatronIds}
                itemLabel="patrons"
                {...(bulkOperationResult && { lastResult: bulkOperationResult })}
                onResultDismiss={onBulkResultDismiss}
                compact
              />
            </div>
          )}
        </div>

        {isSearching && filteredPatrons.length === 0 ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose dark:text-lsc-rose-light" />
          </div>
        ) : filteredPatrons.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {activeAlertFilter !== "none" ? "No matching at-risk patrons in current view" : "No patrons found"}
            </p>
            {activeAlertFilter !== "none" && (
              <button
                onClick={() => setActiveAlertFilter("none")}
                className="mt-2 text-sm text-lsc-rose dark:text-lsc-rose-light hover:underline"
              >
                Clear filter
              </button>
            )}
          </div>
        ) : shouldVirtualizePatrons ? (
          /* Virtualized patron list for large datasets */
          <div ref={patronListRef} className="h-[400px] overflow-auto" role="list" aria-label={t('aria.staff.patronList')}>
            <div
              style={{
                height: `${patronVirtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {patronVirtualizer.getVirtualItems().map((virtualRow) => {
                const patron = filteredPatrons[virtualRow.index]!
                if (!patron) return null
                const index = virtualRow.index
                return (
                  <PatronRow
                    key={patron.id}
                    patron={patron}
                    index={index}
                    isSelected={selectedPatron?.id === patron.id}
                    isBulkSelected={isBulkSelected(patron.id)}
                    isBulkMode={isBulkMode}
                    onSelect={() => !isBulkMode && onSelectPatron(patron)}
                    onToggleBulk={(e) => {
                      e.stopPropagation()
                      const allIds = filteredPatrons.map((p) => p.id)
                      toggleBulkSelectionWithRange(patron.id, index, allIds, e.shiftKey)
                    }}
                    virtualRow={virtualRow}
                  />
                )
              })}
            </div>
          </div>
        ) : (
          /* Standard patron list for small datasets */
          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {filteredPatrons.map((patron, index) => (
              <PatronRow
                key={patron.id}
                patron={patron}
                index={index}
                isSelected={selectedPatron?.id === patron.id}
                isBulkSelected={isBulkSelected(patron.id)}
                isBulkMode={isBulkMode}
                onSelect={() => !isBulkMode && onSelectPatron(patron)}
                onToggleBulk={(e) => {
                  e.stopPropagation()
                  const allIds = filteredPatrons.map((p) => p.id)
                  toggleBulkSelectionWithRange(patron.id, index, allIds, e.shiftKey)
                }}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

interface PatronRowProps {
  patron: Patron
  index: number
  isSelected: boolean
  isBulkSelected: boolean
  isBulkMode: boolean
  onSelect: () => void
  onToggleBulk: (e: React.MouseEvent) => void
  virtualRow?: {
    size: number
    start: number
  }
}

const PatronRow: React.FC<PatronRowProps> = ({
  patron,
  isSelected,
  isBulkSelected,
  isBulkMode,
  onSelect,
  onToggleBulk,
  virtualRow,
}) => {
  const rowClass = `w-full flex items-center gap-3 p-4 text-left transition-colors ${
    isSelected ? "bg-lsc-cream dark:bg-lsc-brown/30" : isBulkSelected ? "bg-lsc-rose/10 dark:bg-lsc-rose/20" : "hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
  }`

  const content = (
    <>
      {isBulkMode && (
        <button
          onClick={onToggleBulk}
          className="flex-shrink-0 p-1 rounded hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          aria-label={isBulkSelected ? "Deselect patron" : "Select patron. Hold Shift to select range"}
        >
          {isBulkSelected ? (
            <CheckSquare className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
          ) : (
            <Square className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          )}
        </button>
      )}

      <button
        onClick={onSelect}
        className="flex-1 flex items-center gap-3 min-w-0"
        disabled={isBulkMode}
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            patron.is_active ? "bg-lsc-cream dark:bg-lsc-brown/30" : "bg-status-danger-100 dark:bg-status-danger-900/30"
          }`}
        >
          {/* User icon would go here */}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={`${patron.first_name} ${patron.last_name}`}>
              {patron.first_name} {patron.last_name}
            </p>
            {!patron.is_active && <Ban className="w-4 h-4 text-status-danger-500 dark:text-status-danger-400 flex-shrink-0" />}
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={patron.email ?? patron.email_masked ?? undefined}>
            {patron.email ?? patron.email_masked ?? ""}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              {patron.current_checkouts || 0}
            </span>
            <span className="flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5" />
              {patron.current_holds || 0}
            </span>
          </div>
          {(patron.fines_balance ?? 0) > 0 && (
            <span className="text-xs font-medium text-lsc-rose dark:text-lsc-rose-light">
              ${(patron.fines_balance ?? 0).toFixed(2)}
            </span>
          )}
        </div>
      </button>
    </>
  )

  if (virtualRow) {
    return (
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: `${virtualRow.size}px`,
          transform: `translateY(${virtualRow.start}px)`,
        }}
        className={rowClass}
        role="listitem"
      >
        {content}
      </div>
    )
  }

  return (
    <div className={rowClass}>
      {content}
    </div>
  )
}
