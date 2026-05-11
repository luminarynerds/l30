/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import { CheckCircle2, AlertTriangle, Loader2, Truck, Package, Users } from 'lucide-react'
import { useBookmobileRoute } from '@/hooks/useBookmobileRoute'

interface RoutePrepProps {
  branchId: number
  branchName?: string
}

export function RoutePrep({ branchId, branchName }: RoutePrepProps) {
  const {
    status,
    itemsCached,
    patronsCached,
    syncedOperations,
    error,
    prepare,
    depart,
    reset,
  } = useBookmobileRoute(branchId)

  const [confirmDepart, setConfirmDepart] = useState(false)

  const name = branchName || 'Bookmobile'

  if (status === 'synced') {
    return (
      <div className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
          <span className="font-semibold text-green-900 dark:text-green-200">Route complete</span>
        </div>
        <p className="text-sm text-green-800 dark:text-green-300 mb-3">
          {syncedOperations} operations synced successfully.
        </p>
        <button
          onClick={reset}
          className="px-3 py-1.5 text-sm font-medium rounded bg-green-100 dark:bg-green-800 text-green-900 dark:text-green-100 hover:bg-green-200 dark:hover:bg-green-700 transition-colors"
        >
          Done
        </button>
      </div>
    )
  }

  if (status === 'departed') {
    return (
      <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Truck className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <span className="font-semibold text-amber-900 dark:text-amber-200">On Route (Offline)</span>
        </div>
        <div className="flex gap-4 text-sm text-amber-800 dark:text-amber-300 mb-3">
          <span className="flex items-center gap-1"><Package className="w-4 h-4" /> {itemsCached} items</span>
          <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {patronsCached} patrons</span>
        </div>
        <button
          onClick={reset}
          className="px-3 py-1.5 text-sm font-medium rounded bg-amber-100 dark:bg-amber-800 text-amber-900 dark:text-amber-100 hover:bg-amber-200 dark:hover:bg-amber-700 transition-colors"
        >
          Return &amp; Sync
        </button>
      </div>
    )
  }

  if (status === 'returned') {
    return (
      <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4">
        <div className="flex items-center gap-2">
          <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
          <span className="font-semibold text-blue-900 dark:text-blue-200">
            Syncing {syncedOperations} operations...
          </span>
        </div>
      </div>
    )
  }

  // idle / preparing / ready
  const isPreparing = status === 'preparing'
  const isReady = status === 'ready'

  return (
    <div className="rounded-lg border border-lsc-border bg-white dark:bg-lsc-brown p-4">
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
        Prepare {name} for Route
      </h3>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm">
          {itemsCached > 0 ? (
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          ) : (
            <div className="w-4 h-4 rounded-full border-2 border-lsc-border" />
          )}
          <span className="text-lsc-dark dark:text-lsc-cream">
            Items cached
            {itemsCached > 0 && <span className="text-lsc-dark/60 dark:text-lsc-cream/60 ml-1">({itemsCached})</span>}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          {patronsCached > 0 ? (
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          ) : (
            <div className="w-4 h-4 rounded-full border-2 border-lsc-border" />
          )}
          <span className="text-lsc-dark dark:text-lsc-cream">
            Patrons cached
            {patronsCached > 0 && <span className="text-lsc-dark/60 dark:text-lsc-cream/60 ml-1">({patronsCached})</span>}
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-2 mb-3 rounded bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800">
          <AlertTriangle className="w-4 h-4 text-status-danger-600 mt-0.5 shrink-0" />
          <span className="text-sm text-status-danger-800 dark:text-status-danger-300">{error}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={prepare}
          disabled={isPreparing || isReady}
          className="px-3 py-1.5 text-sm font-medium rounded bg-earth-700 hover:bg-earth-800 text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isPreparing ? (
            <span className="flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Preparing...</span>
          ) : (
            'Prepare for Route'
          )}
        </button>

        {isReady && !confirmDepart && (
          <button
            onClick={() => setConfirmDepart(true)}
            className="px-3 py-1.5 text-sm font-medium rounded bg-amber-600 hover:bg-amber-700 text-white transition-colors"
          >
            Depart
          </button>
        )}

        {isReady && confirmDepart && (
          <>
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Confirm departure?</span>
            <button
              onClick={() => { depart(); setConfirmDepart(false) }}
              className="px-3 py-1.5 text-sm font-medium rounded bg-status-danger-600 hover:bg-status-danger-700 text-white transition-colors"
            >
              Yes, Depart
            </button>
            <button
              onClick={() => setConfirmDepart(false)}
              className="px-3 py-1.5 text-sm font-medium rounded border border-lsc-border text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/10 transition-colors"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default RoutePrep
