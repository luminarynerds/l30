/**
 * Hold-On-Checkin Interrupt Modal
 *
 * Prevents accidental check-in when patron has ready holds.
 * Blocks staff from proceeding without explicitly acknowledging holds.
 *
 * Features:
 * - Shows patron name
 * - Displays count of ready holds
 * - Cannot be dismissed without acknowledgment
 * - Provides option to view hold details
 * - Tracks interruptions for statistics
 */

import React, { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface HoldOnCheckinModalProps {
  patronId: number
  patronName: string
  holdsCount: number
  onAcknowledge: () => void
  onViewHolds?: () => void
  isLoading?: boolean
}

export const HoldOnCheckinModal: React.FC<HoldOnCheckinModalProps> = ({
  patronId,
  patronName,
  holdsCount,
  onAcknowledge,
  onViewHolds,
  isLoading = false,
}) => {
  const { t } = useTranslation()
  const [isAcknowledged, setIsAcknowledged] = useState(false)

  const handleAcknowledge = () => {
    setIsAcknowledged(true)
    // Small delay to provide visual feedback
    setTimeout(() => {
      onAcknowledge()
    }, 200)
  }

  // Cannot use close button (X) - must acknowledge
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="hold-checkin-modal-title">
      <div className="w-full max-w-md bg-white dark:bg-earth-800 rounded-lg shadow-lg border-2 border-amber-500">
        {/* Header */}
        <div className="bg-amber-50 dark:bg-amber-900/30 border-b-2 border-amber-500 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle aria-hidden="true" className="w-6 h-6 text-amber-600 flex-shrink-0" />
            <h2 id="hold-checkin-modal-title" className="text-lg font-bold text-amber-900 dark:text-amber-200">{t('components.holdOnCheckin.holdsReadyForPickup')}</h2>
          </div>
        </div>

        {/* Content */}
        <div className="pt-6 px-6 pb-6 space-y-6">
          {/* Alert Message */}
          <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4 flex gap-3">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                {patronName} has {holdsCount} item{holdsCount !== 1 ? 's' : ''} ready for pickup.
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                Did they want to pick up their hold{holdsCount !== 1 ? 's' : ''} before checking out?
              </p>
            </div>
          </div>

          {/* Patron and Holds Info */}
          <div className="space-y-2 bg-earth-50 dark:bg-earth-900 rounded-lg p-4">
            <div className="flex justify-between items-start">
              <span className="text-sm text-earth-600 dark:text-earth-300">Patron:</span>
              <span className="font-semibold text-earth-900 dark:text-earth-50">{patronName}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-sm text-earth-600 dark:text-earth-300">Ready holds:</span>
              <span className="font-bold text-lg text-amber-600">{holdsCount}</span>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-3">
            <p className="text-sm text-earth-900 dark:text-lsc-orange-light/80">
              <strong>Action required:</strong> You must acknowledge that you are aware of the ready holds before proceeding.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-4 border-t dark:border-earth-700">
            {/* View Holds Button (Optional) */}
            {onViewHolds && (
              <button
                onClick={onViewHolds}
                disabled={isLoading || isAcknowledged}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg text-earth-900 dark:text-earth-50 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                View Hold Details
              </button>
            )}

            {/* Acknowledge Button (Required) */}
            <button
              onClick={handleAcknowledge}
              disabled={isLoading || isAcknowledged}
              className="w-full px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition"
            >
              {isAcknowledged ? (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle2 aria-hidden="true" className="w-4 h-4" />
                  Acknowledged
                </span>
              ) : (
                'I acknowledge the ready holds'
              )}
            </button>
          </div>

          {/* Accessibility note */}
          <p className="text-xs text-earth-600 dark:text-earth-300 text-center pt-2">
            This modal cannot be closed without acknowledging the holds.
          </p>
        </div>
      </div>
    </div>
  )
}

export default HoldOnCheckinModal
