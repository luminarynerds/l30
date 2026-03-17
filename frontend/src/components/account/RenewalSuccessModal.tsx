/**
 * Renewal Success Modal Component
 * Displays confirmation when an item is successfully renewed
 * Shows new due date, renewal count, and options to continue
 */

import React from 'react'
import { CheckCircle2, RefreshCw } from 'lucide-react'
import { Modal } from '../ui/Modal'

export interface RenewalSuccessData {
  checkout: any // Checkout type from API
  newDueDate: string
  renewalsRemaining: number
  itemTitle: string
}

export interface RenewalSuccessModalProps {
  isOpen: boolean
  onClose: () => void
  renewalData: RenewalSuccessData
  onRenewAnother: () => void
}

export const RenewalSuccessModal: React.FC<RenewalSuccessModalProps> = ({
  isOpen,
  onClose,
  renewalData,
  onRenewAnother,
}) => {
  if (!renewalData) return null

  const { itemTitle, newDueDate, renewalsRemaining } = renewalData

  // Format due date for display
  const dueDate = new Date(newDueDate)
  const formattedDueDate = dueDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  // Determine renewal count text
  const renewalCountText =
    renewalsRemaining === 1
      ? '1 renewal remaining'
      : `${renewalsRemaining} renewals remaining`

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Renewed Successfully"
      size="md"
      dismissible={true}
    >
      <div className="text-center py-4">
        {/* Success checkmark icon */}
        <div className="flex justify-center mb-4">
          <div className="relative">
            <CheckCircle2
              data-testid="success-icon"
              className="w-16 h-16 text-green-600 dark:text-green-400"
            />
          </div>
        </div>

        {/* Item title */}
        <h3 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
          {itemTitle}
        </h3>

        {/* Success message */}
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Your item has been renewed
        </p>

        {/* New due date section */}
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-4">
          <p className="text-xs font-semibold text-green-700 dark:text-green-300 uppercase tracking-wide mb-1">
            New Due Date
          </p>
          <p className="text-lg font-bold text-green-700 dark:text-green-300">
            {formattedDueDate}
          </p>
        </div>

        {/* Renewals remaining */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-3">
          <p className="text-sm font-medium text-brand-accent dark:text-brand-accent-light">
            {renewalCountText}
          </p>
        </div>
      </div>

      {/* Footer with action buttons */}
      <div className="flex gap-3 border-t border-brand-border dark:border-earth-700 mt-6 pt-6">
        <button
          onClick={onClose}
          className="flex-1 px-4 py-2 text-brand-dark dark:text-brand-cream border border-brand-border dark:border-earth-500 rounded-lg hover:bg-cream dark:hover:bg-earth-700 transition-colors font-medium focus:outline-none focus:ring-2 focus:ring-brand-accent"
        >
          Done
        </button>
        <button
          onClick={onRenewAnother}
          className="flex-1 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors font-medium flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-earth-800"
        >
          <RefreshCw className="w-4 h-4" />
          Renew Another Item
        </button>
      </div>
    </Modal>
  )
}

export default RenewalSuccessModal
