/**
 * ReservationDetail Component - Reservation detail modal
 */

import React from 'react'
import {
  DoorOpen, Clock, Users, FileText, Loader2, Check, X, LogIn, XCircle,
} from 'lucide-react'
import { StaffReservationDetail } from '../../../../api/staff-rooms-api'
import { formatDateTime, formatStatus, getStatusColor } from '../utils'

interface ReservationDetailProps {
  reservation: StaffReservationDetail | null
  isLoading: boolean
  locale: string
  onClose: () => void
  onApprove: () => void
  onReject: () => void
  onCheckIn: () => void
  onCancel: () => void
  isApproving?: boolean
  isCancelling?: boolean
  isCheckingIn?: boolean
}

export function ReservationDetail({
  reservation,
  isLoading,
  locale,
  onClose,
  onApprove,
  onReject,
  onCheckIn,
  onCancel,
  isApproving = false,
  isCancelling = false,
  isCheckingIn = false,
}: ReservationDetailProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8">
          <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
        </div>
      </div>
    )
  }

  if (!reservation) return <></>

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Reservation Details
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">#{reservation.id}</p>
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(reservation.status)}`}>
            {formatStatus(reservation.status)}
          </span>
        </div>

        <div className="p-6 space-y-4">
          {/* Room Info */}
          <div className="flex items-start gap-3">
            <DoorOpen className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {reservation.room_name || `Room #${reservation.room_id}`}
              </p>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="text-lsc-dark dark:text-lsc-cream">
                {formatDateTime(reservation.start_time, locale)}
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                to {formatDateTime(reservation.end_time, locale)}
              </p>
            </div>
          </div>

          {/* Contact */}
          <div className="flex items-start gap-3">
            <Users className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {reservation.patron_name || reservation.contact_name || 'Unknown'}
              </p>
              {reservation.contact_email && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {reservation.contact_email}
                </p>
              )}
              {reservation.attendee_count && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {reservation.attendee_count} attendees
                </p>
              )}
            </div>
          </div>

          {/* Purpose */}
          {reservation.purpose && (
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-lsc-orange mt-0.5" />
              <div>
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Purpose</p>
                <p className="text-lsc-dark dark:text-lsc-cream">{reservation.purpose}</p>
              </div>
            </div>
          )}

          {/* Internal Notes */}
          {reservation.internal_notes && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400 mb-1">
                Internal Notes
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">{reservation.internal_notes}</p>
            </div>
          )}

          {/* Actions based on status */}
          <div className="pt-4 border-t border-lsc-border dark:border-earth-700 flex flex-wrap gap-2">
            {reservation.status === 'pending' && (
              <>
                <button
                  onClick={onApprove}
                  disabled={isApproving}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={onReject}
                  disabled={isApproving}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </>
            )}

            {reservation.status === 'confirmed' && (
              <>
                <button
                  onClick={onCheckIn}
                  disabled={isCheckingIn}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" /> Check In
                </button>
                <button
                  onClick={onCancel}
                  disabled={isCancelling}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              </>
            )}

            {!['cancelled', 'completed', 'no_show', 'rejected'].includes(reservation.status) && (
              <button
                onClick={onCancel}
                disabled={isCancelling}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" /> Cancel Reservation
              </button>
            )}

            <button
              onClick={onClose}
              className="ml-auto px-3 py-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
