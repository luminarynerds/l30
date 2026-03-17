import React, { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useRoomBookings } from './useRoomBookings'

interface BookingFormProps {
  roomId: number
  roomName: string
  startTime?: string
  endTime?: string
  onSuccess?: () => void
}

export function BookingForm({ roomId, roomName, startTime, endTime, onSuccess }: BookingFormProps) {
  const { createBooking } = useRoomBookings()
  const [purpose, setPurpose] = useState('')
  const [attendees, setAttendees] = useState(1)
  const [start, setStart] = useState(startTime || '')
  const [end, setEnd] = useState(endTime || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await createBooking({ room_id: roomId, start_time: start, end_time: end, purpose, attendee_count: attendees })
      onSuccess?.()
    } catch (err: any) {
      setError(err.message || 'Failed to create booking')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Book: {roomName}</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Start Time</label>
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required className="w-full p-2 border border-brand-border dark:border-earth-600 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">End Time</label>
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} required className="w-full p-2 border border-brand-border dark:border-earth-600 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Purpose</label>
            <input type="text" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Meeting purpose" maxLength={500} className="w-full p-2 border border-brand-border dark:border-earth-600 rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Number of Attendees</label>
            <input type="number" min="1" value={attendees} onChange={(e) => setAttendees(parseInt(e.target.value) || 1)} className="w-full p-2 border border-brand-border dark:border-earth-600 rounded" />
          </div>
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <button type="submit" disabled={submitting} className="w-full py-2 bg-brand-accent text-white rounded hover:bg-brand-accent/90 disabled:opacity-50">
            {submitting ? 'Booking...' : 'Request Booking'}
          </button>
        </form>
      </CardContent>
    </Card>
  )
}
