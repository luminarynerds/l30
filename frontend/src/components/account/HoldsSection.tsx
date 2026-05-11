/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Holds Tab
 * Displays user's holds on library items with cancel functionality
 */
import React, { useState } from 'react'
import {
  RefreshCw,
  Loader2,
  Clock,
  Calendar,
  AlertCircle,
  Users,
} from 'lucide-react'
import { Hold } from '../../api/api'
import ConfirmDialog from '../ConfirmDialog'

interface HoldsSectionProps {
  holds: Hold[]
  loading: boolean
  cancellingId: number | null
  onRefresh: () => void
  onCancel: (holdId: number) => void
}

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const HoldsSection: React.FC<HoldsSectionProps> = ({
  holds,
  loading,
  cancellingId,
  onRefresh,
  onCancel,
}) => {
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null)
  const holdToCancel = holds.find((h) => h.id === confirmCancelId)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          My Holds
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : holds.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active holds</p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 max-w-sm mx-auto">
            When you place a hold, your spot is guaranteed. We'll notify you by email when it's your turn.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {holds.map((hold) => (
            <div
              key={hold.id}
              className="p-4 rounded-xl border-2 border-sage/20 dark:border-earth-700 bg-cream dark:bg-earth-800"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start gap-3">
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
                      {hold.item_title}
                    </h3>
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${
                        hold.status === 'ready'
                          ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300'
                          : hold.status === 'pending'
                          ? 'bg-amber/20 dark:bg-status-warning-900/30 text-amber dark:text-status-warning-300'
                          : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                    >
                      {hold.status}
                    </span>
                  </div>
                  {hold.item_author && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">by {hold.item_author}</p>
                  )}
                  {/* Queue Position - Prominent display for pending holds */}
                  {hold.status === 'pending' && hold.position && (
                    <div className="mt-3">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber/10 dark:bg-status-warning-900/20 border-2 border-amber/30 dark:border-status-warning-700/30">
                        <Users className="w-5 h-5 text-amber dark:text-status-warning-300" />
                        <span className="text-lg font-bold text-amber dark:text-status-warning-300">
                          #{hold.position}
                        </span>
                        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          in queue
                        </span>
                      </div>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1.5 ml-1">
                        Your place is saved automatically.
                        {hold.position <= 3
                          ? ' You\'re near the front - we\'ll notify you when it\'s ready!'
                          : ' We\'ll email you as soon as it\'s your turn.'}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Placed: {formatDate(hold.created_at)}</span>
                    </div>
                    {hold.status === 'ready' && hold.expires_at && (
                      <div className="flex items-center gap-1 text-amber dark:text-status-warning-300 font-medium">
                        <AlertCircle className="w-4 h-4" />
                        <span>Pick up by {formatDate(hold.expires_at)}</span>
                      </div>
                    )}
                  </div>
                  {hold.status === 'ready' && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-3">
                      Available at the holds shelf - just bring your library card.
                    </p>
                  )}
                </div>
                {(hold.status === 'pending' || hold.status === 'ready') && (
                  <button
                    onClick={() => setConfirmCancelId(hold.id)}
                    disabled={cancellingId === hold.id}
                    className="ml-4 px-4 py-2 bg-status-danger-600 text-white rounded-xl hover:bg-status-danger-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {cancellingId === hold.id ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      'Cancel'
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmCancelId !== null}
        title="Cancel this hold?"
        message={
          holdToCancel
            ? `This will cancel your hold on "${holdToCancel.item_title}"${
                holdToCancel.position ? ` (position #${holdToCancel.position} in queue)` : ''
              }. You would need to place a new hold to get back in line.`
            : 'This will cancel your hold. You would need to place a new hold to get back in line.'
        }
        confirmText="Yes, cancel hold"
        cancelText="Keep hold"
        confirmVariant="danger"
        onConfirm={() => {
          if (confirmCancelId !== null) {
            onCancel(confirmCancelId)
          }
          setConfirmCancelId(null)
        }}
        onCancel={() => setConfirmCancelId(null)}
      />
    </div>
  )
}
