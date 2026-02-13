import { Loader2, Calendar, Eye } from "lucide-react"
import type { Reservation } from "../../../../api/staff-rooms-api"
import { getStatusColor, formatStatus, formatDateTime } from "../constants"

interface ReservationListProps {
  reservations: Reservation[] | undefined
  isLoading: boolean
  locale: string
  onViewReservation: (id: number) => void
}

export function ReservationList({
  reservations,
  isLoading,
  locale,
  onViewReservation,
}: ReservationListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!reservations || reservations.length === 0) {
    return (
      <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
        <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No reservations found</p>
      </div>
    )
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
              <th className="py-3 px-4 font-medium">Room</th>
              <th className="py-3 px-4 font-medium">Patron</th>
              <th className="py-3 px-4 font-medium">Date/Time</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
            {reservations.map((reservation) => (
              <tr
                key={reservation.id}
                className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
              >
                <td className="py-3 px-4 text-lsc-dark dark:text-lsc-cream">
                  {reservation.room_name || `Room #{reservation.room_id}`}
                </td>
                <td className="py-3 px-4 text-lsc-dark/80 dark:text-lsc-cream/80">
                  {reservation.patron_name || reservation.contact_name || "Unknown"}
                </td>
                <td className="py-3 px-4 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                  {formatDateTime(reservation.start_time, locale)}
                </td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(reservation.status)}`}>
                    {formatStatus(reservation.status)}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => onViewReservation(reservation.id)}
                    className="flex items-center gap-1 text-sm text-lsc-orange hover:underline"
                  >
                    <Eye className="w-3 h-3" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
