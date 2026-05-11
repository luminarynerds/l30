/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useRoomBookings } from './useRoomBookings'

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300',
  confirmed: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300',
  cancelled: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70',
  rejected: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300',
  completed: 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light',
}

export function MyBookings() {
  const { bookings, fetchBookings, cancelBooking } = useRoomBookings()

  useEffect(() => { fetchBookings() }, [fetchBookings])

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>My Room Bookings</CardTitle></CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">No bookings yet</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div key={booking.id} className="p-3 border border-lsc-border dark:border-earth-700 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-lsc-dark dark:text-lsc-cream">Room #{booking.room_id}</div>
                    <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {new Date(booking.start_time).toLocaleString()} - {new Date(booking.end_time).toLocaleTimeString()}
                    </div>
                    {booking.purpose && <div className="text-sm text-earth-600 dark:text-earth-400">{booking.purpose}</div>}
                    {booking.rejection_reason && <div className="text-sm text-status-danger-500">Reason: {booking.rejection_reason}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[booking.status] || 'bg-earth-100 dark:bg-earth-700'}`}>{booking.status}</span>
                    {['pending', 'confirmed'].includes(booking.status) && (
                      <button onClick={() => cancelBooking(booking.id)} className="px-2 py-1 border border-lsc-border dark:border-earth-700 text-status-danger-600 dark:text-status-danger-400 text-xs rounded">Cancel</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
