import React from "react"
import { Loader2, CheckCircle, AlertTriangle } from "lucide-react"
import { CheckInException, EXCEPTION_TYPES, getExceptionTypeLabel } from "@/api/book-drop-api"

interface BookDropExceptionsPanelProps {
  exceptions: CheckInException[]
  isLoading: boolean
  filter: string
  onFilterChange: (filter: string) => void
  onResolve: (exception: CheckInException) => void
}

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return "N/A"
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export const BookDropExceptionsPanel: React.FC<BookDropExceptionsPanelProps> = ({
  exceptions,
  isLoading,
  filter,
  onFilterChange,
  onResolve,
}) => {
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <select
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
          className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
        >
          <option value="all">All Exception Types</option>
          {EXCEPTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
          </div>
        ) : exceptions.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
              No Pending Exceptions
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              All check-in exceptions have been resolved
            </p>
          </div>
        ) : (
          <div className="divide-y divide-brand-border dark:divide-earth-700">
            {exceptions.map((exception) => (
              <div
                key={exception.id}
                className="p-4 flex items-center justify-between hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">
                      {exception.barcode}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      {getExceptionTypeLabel(exception.exception_type)}
                    </p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      {exception.message} | {formatDate(exception.created_at)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onResolve(exception)}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  Resolve
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
