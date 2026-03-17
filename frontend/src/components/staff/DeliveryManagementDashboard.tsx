/**
 * Staff Delivery Request Management Dashboard
 *
 * Displays delivery requests queue with approval/decline workflow.
 * Accessible only to staff members.
 */

import React, { useState, useEffect } from 'react'
import {
  AlertCircle,
  Loader2,
  Package,
  CheckCircle,
  XCircle,
  Truck,
  Clock,
} from 'lucide-react'
import {
  DeliveryRequest,
  DeliveryRequestStatus,
  listDeliveryRequests,
  approveDeliveryRequest,
  declineDeliveryRequest,
  markInDelivery,
  markDelivered,
} from '@/api/delivery-request-api'
import { clean } from '@/lib/utils'

interface DeliveryManagementDashboardProps {
  token: string
}

const STATUS_COLORS = {
  pending: 'bg-amber/10 text-amber border-amber/30',
  approved: 'bg-green/10 text-green border-green/30',
  declined: 'bg-rose/10 text-rose border-rose/30',
  in_delivery: 'bg-blue/10 text-blue border-blue/30',
  completed: 'bg-green/10 text-green border-green/30',
  cancelled: 'bg-lsc-dark/10 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream border-lsc-dark/20 dark:border-earth-500',
}

export const DeliveryManagementDashboard: React.FC<
  DeliveryManagementDashboardProps
> = ({ token }) => {
  const [requests, setRequests] = useState<DeliveryRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<DeliveryRequestStatus | null>(
    'pending'
  )
  const [actioningId, setActioningId] = useState<number | null>(null)
  const [declineReason, setDeclineReason] = useState<Record<number, string>>({})
  const [showDeclineForm, setShowDeclineForm] = useState<number | null>(null)

  useEffect(() => {
    loadRequests()
  }, [token, statusFilter])

  const loadRequests = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listDeliveryRequests(token, clean({
        status: statusFilter || undefined,
        limit: 100,
      }))
      setRequests(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load requests'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (requestId: number) => {
    setActioningId(requestId)
    try {
      const updated = await approveDeliveryRequest(token, requestId)
      setRequests(requests.map((r) => (r.id === requestId ? updated : r)))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to approve request'
      )
    } finally {
      setActioningId(null)
    }
  }

  const handleDecline = async (requestId: number) => {
    const reason = declineReason[requestId] || 'Not specified'
    setActioningId(requestId)
    try {
      const updated = await declineDeliveryRequest(token, requestId, {
        reason,
      })
      setRequests(requests.map((r) => (r.id === requestId ? updated : r)))
      setShowDeclineForm(null)
      setDeclineReason({ ...declineReason, [requestId]: '' })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to decline request'
      )
    } finally {
      setActioningId(null)
    }
  }

  const handleMarkInDelivery = async (requestId: number) => {
    setActioningId(requestId)
    try {
      const updated = await markInDelivery(token, requestId)
      setRequests(requests.map((r) => (r.id === requestId ? updated : r)))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update status'
      )
    } finally {
      setActioningId(null)
    }
  }

  const handleMarkDelivered = async (requestId: number) => {
    setActioningId(requestId)
    try {
      const updated = await markDelivered(token, requestId)
      setRequests(requests.map((r) => (r.id === requestId ? updated : r)))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update status'
      )
    } finally {
      setActioningId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Delivery Request Queue
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Manage patron delivery requests and track fulfillment
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {[
          { value: null, label: 'All Requests' },
          { value: 'pending' as DeliveryRequestStatus, label: 'Pending' },
          { value: 'approved' as DeliveryRequestStatus, label: 'Approved' },
          { value: 'in_delivery' as DeliveryRequestStatus, label: 'In Delivery' },
          { value: 'completed' as DeliveryRequestStatus, label: 'Completed' },
          { value: 'declined' as DeliveryRequestStatus, label: 'Declined' },
        ].map((filter) => (
          <button
            key={filter.value || 'all'}
            onClick={() => setStatusFilter(filter.value)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              statusFilter === filter.value
                ? 'bg-sage text-white'
                : 'bg-lsc-dark/10 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-dark/20 dark:hover:bg-earth-600'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-rose/10 border border-rose/30 rounded-lg">
          <AlertCircle className="w-5 h-5 text-rose flex-shrink-0 mt-0.5" />
          <p className="text-sm text-rose/80">{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      )}

      {/* Empty State */}
      {!loading && requests.length === 0 && (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No delivery requests found
          </p>
        </div>
      )}

      {/* Request List */}
      {!loading && requests.length > 0 && (
        <div className="space-y-4">
          {requests.map((request) => (
            <div
              key={request.id}
              className={`p-4 rounded-xl border-2 ${
                STATUS_COLORS[request.status]
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-bold text-lg">
                    {request.item_title || 'Unknown Item'}
                  </h3>
                  {request.item_author && (
                    <p className="text-sm opacity-75">by {request.item_author}</p>
                  )}
                </div>
                <span className="px-2 py-1 text-xs font-bold rounded capitalize">
                  {request.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-3">
                <div>
                  <p className="opacity-75">Patron</p>
                  <p className="font-medium">{request.patron_name}</p>
                </div>
                <div>
                  <p className="opacity-75">Frequency</p>
                  <p className="font-medium capitalize">
                    {request.frequency === 'on_demand'
                      ? 'On-demand'
                      : request.frequency}
                  </p>
                </div>
                <div>
                  <p className="opacity-75">Requested</p>
                  <p className="font-medium">
                    {new Date(request.created_at).toLocaleDateString()}
                  </p>
                </div>
                {request.preferred_window && (
                  <div>
                    <p className="opacity-75">Preferred Window</p>
                    <p className="font-medium">{request.preferred_window}</p>
                  </div>
                )}
              </div>

              {request.delivery_notes && (
                <div className="mb-3 p-2 bg-black/10 rounded text-sm">
                  <p className="opacity-75">Notes</p>
                  <p>{request.delivery_notes}</p>
                </div>
              )}

              {request.decline_reason && (
                <div className="mb-3 p-2 bg-black/10 rounded text-sm">
                  <p className="opacity-75">Decline Reason</p>
                  <p>{request.decline_reason}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 flex-wrap">
                {request.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleApprove(request.id)}
                      disabled={actioningId === request.id}
                      className="flex items-center gap-1 px-3 py-1 text-sm bg-green text-white rounded-lg hover:bg-green/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {actioningId === request.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      Approve
                    </button>
                    {showDeclineForm === request.id ? (
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={declineReason[request.id] || ''}
                          onChange={(e) =>
                            setDeclineReason({
                              ...declineReason,
                              [request.id]: e.target.value,
                            })
                          }
                          placeholder="Reason for decline"
                          className="px-2 py-1 text-sm rounded bg-white dark:bg-earth-800/20 border border-black/20"
                        />
                        <button
                          onClick={() => handleDecline(request.id)}
                          disabled={actioningId === request.id}
                          className="px-2 py-1 text-sm bg-rose text-white rounded hover:bg-rose/90 disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setShowDeclineForm(null)}
                          className="px-2 py-1 text-sm border border-black/20 rounded hover:bg-black/10"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowDeclineForm(request.id)}
                        className="px-3 py-1 text-sm border border-black/20 rounded hover:bg-black/10 transition-colors"
                      >
                        Decline
                      </button>
                    )}
                  </>
                )}

                {request.status === 'approved' && (
                  <button
                    onClick={() => handleMarkInDelivery(request.id)}
                    disabled={actioningId === request.id}
                    className="flex items-center gap-1 px-3 py-1 text-sm bg-blue text-white rounded-lg hover:bg-blue/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {actioningId === request.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Truck className="w-4 h-4" />
                    )}
                    Mark In Delivery
                  </button>
                )}

                {request.status === 'in_delivery' && (
                  <button
                    onClick={() => handleMarkDelivered(request.id)}
                    disabled={actioningId === request.id}
                    className="flex items-center gap-1 px-3 py-1 text-sm bg-green text-white rounded-lg hover:bg-green/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {actioningId === request.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    Mark Delivered
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
