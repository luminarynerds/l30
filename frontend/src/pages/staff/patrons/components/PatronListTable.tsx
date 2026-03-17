import { useRef } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  Users,
  Loader2,
  User,
  Ban,
  BookOpen,
  Bookmark,
  CheckSquare,
  Square,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react"
import type { Patron } from "../../../../api/api"
import type { PatronDetail } from "../types"
import { BulkOperationsPanel, type BulkAction, type BulkOperationResult } from "../../../../components/staff"
import type { PatronSortField, SortDirection } from "@/api/staff-api/patrons"

interface PatronListTableProps {
  patrons: Patron[]
  totalPatrons: number
  filteredPatrons: Patron[]
  selectedPatron: PatronDetail | null
  isSearching: boolean
  isBulkMode: boolean
  onBulkModeToggle: () => void
  bulkSelectedIds: number[]
  onSelectPatron: (patron: Patron) => void
  onBulkSelectionToggle: (id: number, index: number, allIds: number[], shiftKey: boolean) => void
  isBulkSelected: (id: number) => boolean
  bulkActions: BulkAction[]
  bulkOperationResult: BulkOperationResult | null
  onBulkResultDismiss: () => void
  onBulkSelectedIdsChange: (ids: number[]) => void
  clearBulkSelection: () => void
  activeAlertFilter: "none" | "overdue" | "fines" | "inactive"
  onClearAlertFilter: () => void
  sortBy?: PatronSortField
  sortDirection?: SortDirection
  onSortChange?: (field: PatronSortField) => void
}

const SORT_OPTIONS: { field: PatronSortField; label: string }[] = [
  { field: "name", label: "Name" },
  { field: "member_date", label: "Member Since" },
  { field: "fines_balance", label: "Fines" },
  { field: "checkout_count", label: "Checkouts" },
]

function SortIcon({ field, activeField, direction }: { field: PatronSortField; activeField?: PatronSortField; direction?: SortDirection }) {
  if (field !== activeField) return <ArrowUpDown className="w-3.5 h-3.5 opacity-40" aria-hidden="true" />
  if (direction === "asc") return <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
  return <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
}

export function PatronListTable({
  totalPatrons,
  filteredPatrons,
  selectedPatron,
  isSearching,
  isBulkMode,
  onBulkModeToggle,
  bulkSelectedIds,
  onSelectPatron,
  onBulkSelectionToggle,
  isBulkSelected,
  bulkActions,
  bulkOperationResult,
  onBulkResultDismiss,
  onBulkSelectedIdsChange,
  clearBulkSelection,
  activeAlertFilter,
  onClearAlertFilter,
  sortBy,
  sortDirection,
  onSortChange,
}: PatronListTableProps) {
  const patronListRef = useRef<HTMLDivElement>(null)

  // Virtualization for large patron lists
  const shouldVirtualizePatrons = filteredPatrons.length > 50
  const patronVirtualizer = useVirtualizer({
    count: filteredPatrons.length,
    getScrollElement: () => patronListRef.current,
    estimateSize: () => 76,
    overscan: 5,
    enabled: shouldVirtualizePatrons,
  })

  const allPatronIds = filteredPatrons.map((p) => p.id)
  const pagePatronIds = filteredPatrons.slice(0, 10).map((p) => p.id)

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-brand-border dark:border-earth-700">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-brand-dark dark:text-brand-cream">Patrons</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onBulkModeToggle()
                if (isBulkMode) {
                  clearBulkSelection()
                  onBulkResultDismiss()
                }
              }}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                isBulkMode
                  ? "bg-brand-accent text-white"
                  : "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream hover:bg-brand-border dark:hover:bg-brand-surface/80"
              }`}
            >
              {isBulkMode ? "Exit Bulk" : "Bulk Mode"}
            </button>
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              {activeAlertFilter !== "none" ? (
                <span className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activeAlertFilter === "overdue"
                        ? "bg-red-500"
                        : activeAlertFilter === "fines"
                        ? "bg-amber-500"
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
              onSelectionChange={onBulkSelectedIdsChange}
              allItemIds={allPatronIds}
              pageItemIds={pagePatronIds}
              itemLabel="patrons"
              {...(bulkOperationResult && { lastResult: bulkOperationResult })}
              onResultDismiss={onBulkResultDismiss}
              compact
            />
          </div>
        )}

        {/* Sort Bar */}
        {onSortChange && (
          <div className="mt-3 flex items-center gap-1 flex-wrap">
            <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mr-1">Sort:</span>
            {SORT_OPTIONS.map(({ field, label }) => (
              <button
                key={field}
                onClick={() => onSortChange(field)}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg transition-colors ${
                  sortBy === field
                    ? "bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent dark:text-brand-accent-light font-medium"
                    : "text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/50"
                }`}
                aria-label={`Sort by ${label}${sortBy === field ? `, currently ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
              >
                {label}
                <SortIcon field={field} activeField={sortBy} direction={sortDirection} />
              </button>
            ))}
          </div>
        )}
      </div>

      {isSearching && filteredPatrons.length === 0 ? (
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
        </div>
      ) : filteredPatrons.length === 0 ? (
        <div className="p-8 text-center">
          <Users aria-hidden="true" className="w-12 h-12 text-brand-border dark:text-brand-cream/70 mx-auto mb-3" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            {activeAlertFilter !== "none" ? "No matching at-risk patrons in current view" : "No patrons found"}
          </p>
          {activeAlertFilter !== "none" && (
            <button
              onClick={onClearAlertFilter}
              className="mt-2 text-sm text-brand-accent dark:text-brand-accent-light hover:underline"
            >
              Clear filter
            </button>
          )}
        </div>
      ) : shouldVirtualizePatrons ? (
        /* Virtualized patron list for large datasets */
        <div ref={patronListRef} className="h-[400px] overflow-auto" role="list" aria-label="Patron list">
          <div
            style={{
              height: `${patronVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {patronVirtualizer.getVirtualItems().map((virtualRow) => {
              const patron = filteredPatrons[virtualRow.index]
              const index = virtualRow.index
              if (!patron) return null
              return (
                <div
                  key={patron.id}
                  role="listitem"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className={`w-full flex items-center gap-3 p-4 text-left transition-colors border-b border-brand-border dark:border-earth-700 ${
                    selectedPatron?.id === patron.id
                      ? "bg-brand-cream dark:bg-brand-surface/30"
                      : isBulkSelected(patron.id)
                      ? "bg-brand-accent/10 dark:bg-brand-accent/20"
                      : "hover:bg-brand-cream dark:hover:bg-brand-surface/50"
                  }`}
                >
                  {isBulkMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onBulkSelectionToggle(patron.id, index, allPatronIds, e.shiftKey)
                      }}
                      className="flex-shrink-0 p-1 rounded hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors"
                      aria-label={
                        isBulkSelected(patron.id)
                          ? "Deselect patron"
                          : "Select patron. Hold Shift to select range"
                      }
                    >
                      {isBulkSelected(patron.id) ? (
                        <CheckSquare
                          className="w-5 h-5 text-brand-accent dark:text-brand-accent-light"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => !isBulkMode && onSelectPatron(patron)}
                    className="flex-1 flex items-center gap-3 min-w-0"
                    disabled={isBulkMode}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        patron.is_active ? "bg-brand-cream dark:bg-brand-surface/30" : "bg-red-100 dark:bg-red-900/30"
                      }`}
                    >
                      <User
                        className={`w-5 h-5 ${
                          patron.is_active
                            ? "text-brand-accent dark:text-brand-accent-light"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-brand-dark dark:text-brand-cream truncate">
                          {patron.first_name} {patron.last_name}
                        </p>
                        {!patron.is_active && (
                          <Ban
                            aria-hidden="true"
                            className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 truncate">{patron.email}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="flex items-center gap-3 text-xs text-brand-dark/70 dark:text-brand-cream/70">
                        <span className="flex items-center gap-1">
                          <BookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                          {patron.current_checkouts || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bookmark aria-hidden="true" className="w-3.5 h-3.5" />
                          {patron.current_holds || 0}
                        </span>
                      </div>
                      {patron.fines_balance > 0 && (
                        <span className="text-xs font-medium text-brand-accent dark:text-brand-accent-light">
                          ${patron.fines_balance.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* Standard patron list for small datasets */
        <div className="divide-y divide-brand-border dark:divide-earth-700">
          {filteredPatrons.map((patron, index) => (
            <div
              key={patron.id}
              className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                selectedPatron?.id === patron.id
                  ? "bg-brand-cream dark:bg-brand-surface/30"
                  : isBulkSelected(patron.id)
                  ? "bg-brand-accent/10 dark:bg-brand-accent/20"
                  : "hover:bg-brand-cream dark:hover:bg-brand-surface/50"
              }`}
            >
              {isBulkMode && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onBulkSelectionToggle(patron.id, index, allPatronIds, e.shiftKey)
                  }}
                  className="flex-shrink-0 p-1 rounded hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors"
                  aria-label={
                    isBulkSelected(patron.id) ? "Deselect patron" : "Select patron. Hold Shift to select range"
                  }
                >
                  {isBulkSelected(patron.id) ? (
                    <CheckSquare
                      className="w-5 h-5 text-brand-accent dark:text-brand-accent-light"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                onClick={() => !isBulkMode && onSelectPatron(patron)}
                className="flex-1 flex items-center gap-3 min-w-0"
                disabled={isBulkMode}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    patron.is_active ? "bg-brand-cream dark:bg-brand-surface/30" : "bg-red-100 dark:bg-red-900/30"
                  }`}
                >
                  <User
                    className={`w-5 h-5 ${
                      patron.is_active
                        ? "text-brand-accent dark:text-brand-accent-light"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-brand-dark dark:text-brand-cream truncate">
                      {patron.first_name} {patron.last_name}
                    </p>
                    {!patron.is_active && (
                      <Ban aria-hidden="true" className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 truncate">{patron.email}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="flex items-center gap-3 text-xs text-brand-dark/70 dark:text-brand-cream/70">
                    <span className="flex items-center gap-1">
                      <BookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                      {patron.current_checkouts || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bookmark aria-hidden="true" className="w-3.5 h-3.5" />
                      {patron.current_holds || 0}
                    </span>
                  </div>
                  {patron.fines_balance > 0 && (
                    <span className="text-xs font-medium text-brand-accent dark:text-brand-accent-light">
                      ${patron.fines_balance.toFixed(2)}
                    </span>
                  )}
                </div>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
