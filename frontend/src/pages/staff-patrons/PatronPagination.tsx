import type { ReactElement } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface PatronPaginationProps {
  currentPage: number
  totalPages: number
  onPrevious: () => void
  onNext: () => void
}

export function PatronPagination({ currentPage, totalPages, onPrevious, onNext }: PatronPaginationProps): ReactElement {
  if (totalPages <= 1) return <></>

  return (
    <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
      <button
        onClick={onPrevious}
        disabled={currentPage === 1}
        className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ChevronLeft aria-hidden="true" className="w-4 h-4" />
        Prev
      </button>
      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        Page {currentPage} of {totalPages}
      </span>
      <button
        onClick={onNext}
        disabled={currentPage === totalPages}
        className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next
        <ChevronRight aria-hidden="true" className="w-4 h-4" />
      </button>
    </div>
  )
}
