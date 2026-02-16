import React, { useState } from "react"
import { DollarSign } from "lucide-react"
import { Patron } from "../../../api/api"
import { FinePaymentModal } from "./FinePaymentModal"
import { WaiveFineModal } from './WaiveFineModal'
import { PatronFinesList } from './PatronFinesList'

interface PatronFinesTabProps {
  selectedPatron: Patron | null
  onFineUpdated?: () => void
}

export function PatronFinesTab({ selectedPatron, onFineUpdated }: PatronFinesTabProps) {
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [selectedFineId, setSelectedFineId] = useState<number | null>(null)
  const [isWaiveModalOpen, setIsWaiveModalOpen] = useState(false)
  const [selectedFineIdForWaive, setSelectedFineIdForWaive] = useState<number | null>(null)

  if (!selectedPatron) return null

  const handleOpenPaymentModal = (fineId: number) => {
    setSelectedFineId(fineId)
    setIsPaymentModalOpen(true)
  }

  const handlePaymentSuccess = () => {
    setIsPaymentModalOpen(false)
    onFineUpdated?.()
  }

  const handleOpenWaiveModal = (fineId: number) => {
    setSelectedFineIdForWaive(fineId)
    setIsWaiveModalOpen(true)
  }

  const handleWaiveSuccess = () => {
    setIsWaiveModalOpen(false)
    setSelectedFineIdForWaive(null)
    onFineUpdated?.()
  }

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
        <PatronFinesList
          patronId={selectedPatron.id}
          onPayClick={(fineId, balance) => {
            setSelectedFineId(fineId)
            setIsPaymentModalOpen(true)
          }}
          onWaiveClick={(fineId, balance) => {
            setSelectedFineIdForWaive(fineId)
            setIsWaiveModalOpen(true)
          }}
        />
      )}

      {selectedFineId && (
        <FinePaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onPaymentSuccess={handlePaymentSuccess}
          balance={selectedPatron.fines_balance}
          patronId={selectedPatron.id}
          fineId={selectedFineId}
        />
      )}

      {selectedFineIdForWaive && (
        <WaiveFineModal
          isOpen={isWaiveModalOpen}
          onClose={() => setIsWaiveModalOpen(false)}
          onWaiveSuccess={handleWaiveSuccess}
          balance={selectedPatron.fines_balance}
          patronId={selectedPatron.id}
          fineId={selectedFineIdForWaive}
        />
      )}
    </div>
  )
}
