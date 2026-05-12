/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import { CheckCircle2, AlertTriangle, XCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { type SyncResult } from '@/lib/offlineCheckoutQueue'

interface SyncResultsProps {
  results: SyncResult[]
  onDismiss: () => void
}

export function SyncResults({ results, onDismiss }: SyncResultsProps) {
  const [showDetails, setShowDetails] = useState(false)

  const synced = results.filter(r => r.success && !r.conflict).length
  const conflicts = results.filter(r => r.conflict).length
  const failed = results.filter(r => !r.success && !r.conflict).length

  const detailItems = results.filter(r => r.conflict || !r.success)

  return (
    <div className="rounded-lg border border-lsc-border bg-lsc-white dark:bg-lsc-brown p-4">
      <div className="flex items-start gap-3 mb-3">
        <div className="flex gap-4 flex-1 flex-wrap">
          {synced > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-status-success-700 dark:text-status-success-400">
              <CheckCircle2 className="w-4 h-4" />
              {synced} synced
            </span>
          )}
          {conflicts > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-status-warning-700 dark:text-status-warning-400">
              <AlertTriangle className="w-4 h-4" />
              {conflicts} conflicts
            </span>
          )}
          {failed > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-status-danger-700 dark:text-status-danger-400">
              <XCircle className="w-4 h-4" />
              {failed} failed
            </span>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="text-xs px-2.5 py-1 rounded border border-lsc-border text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/10 transition-colors"
        >
          Dismiss
        </button>
      </div>

      {detailItems.length > 0 && (
        <>
          <button
            onClick={() => setShowDetails(v => !v)}
            className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors mb-2"
          >
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {showDetails ? 'Hide' : 'Show'} details
          </button>

          {showDetails && (
            <ul className="space-y-1.5">
              {detailItems.map(r => (
                <li
                  key={r.operation.id}
                  className={`text-xs rounded p-2 border ${
                    r.conflict
                      ? 'bg-status-warning-50 dark:bg-status-warning-900/20 border-status-warning-200 dark:border-status-warning-800'
                      : 'bg-status-danger-50 dark:bg-status-danger-900/20 border-status-danger-200 dark:border-status-danger-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {r.conflict ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-status-warning-600 dark:text-status-warning-400 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-status-danger-600 dark:text-status-danger-400 shrink-0" />
                    )}
                    <span className="font-mono font-semibold text-lsc-dark dark:text-lsc-cream">
                      {r.operation.itemBarcode}
                    </span>
                    <span className="text-lsc-dark/60 dark:text-lsc-cream/60 uppercase">{r.operation.type}</span>
                  </div>
                  {r.error && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 pl-5">{r.error}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export default SyncResults
