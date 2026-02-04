import React from "react"
import { DollarSign } from "lucide-react"
import { Patron } from "../../../services/api"

interface PatronFinesTabProps {
  selectedPatron: Patron | null
}

export function PatronFinesTab({ selectedPatron }: PatronFinesTabProps) {
  if (!selectedPatron) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Fines & Fees
        </h3>
        <div className="text-right">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Balance</p>
          <p
            className={`text-xl font-bold ${
              selectedPatron.fines_balance > 0
                ? "text-lsc-orange dark:text-lsc-orange-light"
                : "text-lsc-orange dark:text-lsc-orange-light"
            }`}
          >
            ${selectedPatron.fines_balance?.toFixed(2) || "0.00"}
          </p>
        </div>
      </div>
      {selectedPatron.fines_balance === 0 ? (
        <div className="text-center py-8">
          <DollarSign aria-hidden="true" className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-orange-light mx-auto mb-3" />
          <p className="text-lsc-orange dark:text-lsc-orange-light">No outstanding fines</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-4 bg-lsc-cream dark:bg-lsc-dark/20 rounded-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">Outstanding Balance</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Overdue fines</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lsc-orange dark:text-lsc-orange-light">
                  ${selectedPatron.fines_balance?.toFixed(2)}
                </span>
                <button className="px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors">
                  Pay
                </button>
                <button className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors">
                  Waive
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
