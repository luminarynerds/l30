import React, { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useRoomBookings } from './useRoomBookings'

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-600',
  rejected: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800',
}

export function MyBookings() {
  const { bookings, fetchBookings, cancelBooking } = useRoomBookings()

  useEffect(() => { fetchBookings() }, [fetchBookings])

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>My Room Bookings</CardTitle></CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No bookings yet</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div key={booking.id} className="p-3 border rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">Room #{booking.room_id}</div>
                    <div className="text-sm text-gray-500">
                      {new Date(booking.start_time).toLocaleString()} - {new Date(booking.end_time).toLocaleTimeString()}
                    </div>
                    {booking.purpose && <div className="text-sm text-gray-400">{booking.purpose}</div>}
                    {booking.rejection_reason && <div className="text-sm text-red-500">Reason: {booking.rejection_reason}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[booking.status] || 'bg-gray-100'}`}>{booking.status}</span>
                    {['pending', 'confirmed'].includes(booking.status) && (
                      <button onClick={() => cancelBooking(booking.id)} className="px-2 py-1 border text-red-600 text-xs rounded">Cancel</button>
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
