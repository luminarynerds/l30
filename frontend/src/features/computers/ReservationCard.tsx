import React from 'react'

interface ReservationCardProps {
  reservation: {
    id: number
    computer_id: number
    reserved_start_time: string
    reserved_end_time: string
    status: string
    created_at: string
  }
  onCancel?: (id: number) => void
  onCheckIn?: (id: number) => void
}

export function ReservationCard({ reservation, onCancel, onCheckIn }: ReservationCardProps) {
  const start = new Date(reservation.reserved_start_time)
  const end = new Date(reservation.reserved_end_time)
  const canCancel = !['completed', 'cancelled', 'no_show'].includes(reservation.status)
  const canCheckIn = reservation.status === 'confirmed'

  return (
    <div className="p-4 border rounded-lg">
      <div className="flex justify-between items-start">
        <div>
          <div className="font-medium">Computer #{reservation.computer_id}</div>
          <div className="text-sm text-gray-500">
            {start.toLocaleDateString()} {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${
            reservation.status === 'confirmed' ? 'bg-green-100 text-green-800' :
            reservation.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
            'bg-gray-100 text-gray-600'
          }`}>
            {reservation.status}
          </span>
        </div>
        <div className="flex gap-2">
          {canCheckIn && (
            <button onClick={() => onCheckIn?.(reservation.id)} className="px-3 py-1 bg-green-600 text-white text-sm rounded">
              Check In
            </button>
          )}
          {canCancel && (
            <button onClick={() => onCancel?.(reservation.id)} className="px-3 py-1 border text-red-600 text-sm rounded">
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
