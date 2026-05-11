/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Delivery Requests Section for Account Page
 *
 * Displays patron's delivery requests with status and actions.
 */

import React, { useState, useEffect } from 'react'
import {
  AlertCircle,
  Loader2,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
} from 'lucide-react'
import {
  DeliveryRequest,
  getMyDeliveryRequests,
  cancelDeliveryRequest,
} from '@/api/delivery-request-api'

interface DeliveryRequestsSectionProps {
  token: string
}

const STATUS_ICONS = {
  pending: <Clock className="w-5 h-5 text-amber" />,
  approved: <CheckCircle className="w-5 h-5 text-green" />,
  declined: <XCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400" />,
  in_delivery: <Truck className="w-5 h-5 text-blue" />,
  completed: <CheckCircle className="w-5 h-5 text-green" />,
  cancelled: <XCircle className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />,
}

const STATUS_LABELS = {
  pending: 'Pending Review',
  approved: 'Approved',
  declined: 'Declined',
  in_delivery: 'In Delivery',
  completed: 'Delivered',
  cancelled: 'Cancelled',
}

export const DeliveryRequestsSection: React.FC<
  DeliveryRequestsSectionProps
> = ({ token }) => {
  const [requests, setRequests] = useState<DeliveryRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  useEffect(() => {
    loadRequests()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const loadRequests = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyDeliveryRequests(token)
      setRequests(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load delivery requests'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (requestId: number) => {
    if (
      !confirm(
        'Are you sure you want to cancel this delivery request? This action cannot be undone.'
      )
    ) {
      return
    }

    setCancellingId(requestId)
    try {
      const updated = await cancelDeliveryRequest(token, requestId)
      setRequests(
        requests.map((r) => (r.id === requestId ? updated : r))
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to cancel request'
      )
    } finally {
      setCancellingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-start gap-3 p-4 bg-status-danger-50 dark:bg-status-danger-900 border border-status-danger-200 dark:border-status-danger-800 rounded-lg">
        <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-status-danger-600 dark:text-status-danger-400 mb-1">Error</p>
          <p className="text-sm text-status-danger-600/80 dark:text-status-danger-400/8080">{error}</p>
        </div>
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-sage/30 mx-auto mb-3" />
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          No delivery requests yet
        </p>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          Request items from the catalog to have them delivered to your home
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {requests.map((request) => (
        <div
          key={request.id}
          className="p-4 rounded-xl border-2 border-sage/20 dark:border-earth-700 bg-cream dark:bg-earth-800"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-start gap-3">
                <div>{STATUS_ICONS[request.status]}</div>
                <div>
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                    {request.item_title || 'Unknown Item'}
                  </h3>
                  {request.item_author && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      by {request.item_author}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-block px-2 py-1 text-xs font-medium rounded bg-sage/20 text-sage">
                      {STATUS_LABELS[request.status]}
                    </span>
                    <span className="inline-block px-2 py-1 text-xs font-medium rounded bg-lsc-dark/10 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream capitalize">
                      {request.frequency === 'on_demand' ? 'On-demand' : request.frequency}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <p>
                      Requested:{' '}
                      {new Date(request.created_at).toLocaleDateString()}
                    </p>
                    {request.delivery_notes && (
                      <p>Notes: {request.delivery_notes}</p>
                    )}
                    {request.preferred_window && (
                      <p>Preferred: {request.preferred_window}</p>
                    )}
                    {request.declined_at && request.decline_reason && (
                      <p className="text-status-danger-600 dark:text-status-danger-400">Reason: {request.decline_reason}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            {['pending', 'approved'].includes(request.status) && (
              <button
                onClick={() => handleCancel(request.id)}
                disabled={cancellingId === request.id}
                className="ml-4 px-3 py-1 text-sm rounded-lg border border-status-danger-200 dark:border-status-danger-800 text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-50 dark:bg-status-danger-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {cancellingId === request.id ? (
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
  )
}
