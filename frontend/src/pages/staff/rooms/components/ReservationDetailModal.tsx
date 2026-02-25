import { useQuery } from "@tanstack/react-query"
import { Loader2, DoorOpen, Clock, Users, FileText, Check, X, LogIn, XCircle } from "lucide-react"
import { getReservationDetails } from "../../../../api/staff-rooms-api"
import { getStatusColor, formatStatus, formatDateTime } from "../constants"

interface ReservationDetailModalProps {
  reservationId: number | null
  token: string
  locale: string
  onClose: () => void
  onAction: () => void
  onApprove: (approved: boolean) => void
  onCancel: () => void
  onCheckIn: () => void
  approvePending: boolean
  cancelPending: boolean
  checkInPending: boolean
}

export function ReservationDetailModal({
  reservationId,
  token,
  locale,
  onClose,
  onAction,
  onApprove,
  onCancel,
  onCheckIn,
  approvePending,
  cancelPending,
  checkInPending,
}: ReservationDetailModalProps) {
  const { data: reservation, isLoading } = useQuery({
    queryKey: ["staff-reservation-detail", reservationId],
    queryFn: () => getReservationDetails(token, reservationId!),
    enabled: !!token && !!reservationId,
  })

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8">
          <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
        </div>
      </div>
    )
  }

  if (!reservation) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Reservation Details
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              #{reservation.id}
            </p>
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
                {reservation.room_name || `Room #{reservation.room_id}`}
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
                {reservation.patron_name || reservation.contact_name || "Unknown"}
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
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                {reservation.internal_notes}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="pt-4 border-t border-lsc-border dark:border-earth-700 flex flex-wrap gap-2">
            {reservation.status === "pending" && (
              <>
                <button
                  onClick={() => onApprove(true)}
                  disabled={approvePending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
                >
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={() => onApprove(false)}
                  disabled={approvePending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </>
            )}

            {reservation.status === "confirmed" && (
              <>
                <button
                  onClick={onCheckIn}
                  disabled={checkInPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  <LogIn className="w-4 h-4" /> Check In
                </button>
                <button
                  onClick={onCancel}
                  disabled={cancelPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                >
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              </>
            )}

            {!["cancelled", "completed", "no_show", "rejected"].includes(reservation.status) && (
              <button
                onClick={onCancel}
                disabled={cancelPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg text-sm"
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
