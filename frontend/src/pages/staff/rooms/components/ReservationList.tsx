/**
 * ReservationList Component - Displays reservations table
 */

import React from 'react'
import { AlertTriangle, Calendar, Eye, Loader2 } from 'lucide-react'
import { StaffReservation } from '../../../../api/staff-rooms-api'
import { formatDateTime, formatStatus, getStatusColor } from '../utils'
import { RESERVATION_STATUS_OPTIONS } from '../constants'

interface ReservationListProps {
  reservations: StaffReservation[]
  pendingReservations: StaffReservation[]
  isLoading: boolean
  reservationStatus: string
  reservationDateFrom: string
  reservationDateTo: string
  locale: string
  onStatusFilterChange: (value: string) => void
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
  onViewReservation: (reservationId: number) => void
}

export function ReservationList({
  reservations,
  pendingReservations,
  isLoading,
  reservationStatus,
  reservationDateFrom,
  reservationDateTo,
  locale,
  onStatusFilterChange,
  onDateFromChange,
  onDateToChange,
  onViewReservation,
}: ReservationListProps): React.ReactElement {
  return (
    <div className="space-y-6">
      {/* Pending Approvals Section */}
      {pendingReservations && pendingReservations.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">
              Pending Approvals ({pendingReservations.length})
            </h3>
          </div>
          <div className="space-y-2">
            {pendingReservations.slice(0, 5).map((reservation) => (
              <div
                key={reservation.id}
                className="flex items-center justify-between p-3 bg-white dark:bg-earth-800 rounded-lg"
              >
                <div>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {reservation.room_name || `Room #${reservation.room_id}`}
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {reservation.patron_name || reservation.contact_name} -{' '}
                    {formatDateTime(reservation.start_time, locale)}
                  </p>
                </div>
                <button
                  onClick={() => onViewReservation(reservation.id)}
                  className="px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                >
                  Review
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={reservationStatus}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          aria-label="Filter by reservation status"
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
        >
          <option value="">All Statuses</option>
          {RESERVATION_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={reservationDateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
          placeholder="From Date"
        />

        <input
          type="date"
          value={reservationDateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
          placeholder="To Date"
        />
      </div>

      {/* Reservations Table */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
          </div>
        ) : reservations && reservations.length > 0 ? (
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
                      {reservation.room_name || `Room #${reservation.room_id}`}
                    </td>
                    <td className="py-3 px-4 text-lsc-dark/80 dark:text-lsc-cream/80">
                      {reservation.patron_name || reservation.contact_name || 'Unknown'}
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
        ) : (
          <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No reservations found</p>
          </div>
        )}
      </div>
    </div>
  )
}
