import React, { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import api from '../../api/client'
import { API_BASE } from '@/api/types'

interface PendingBooking {
  id: number
  room_id: number
  patron_id: number
  start_time: string
  end_time: string
  purpose: string | null
  attendee_count: number
  contact_name: string | null
  contact_email: string | null
  created_at: string
}

export function RoomApprovalQueue() {
  const [bookings, setBookings] = useState<PendingBooking[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPending = async () => {
    setLoading(true)
    try {
      const data = await api.get(`${API_BASE}/staff/rooms/bookings/pending`)
      setBookings(data.items || [])
    } catch { /* ignore */ } finally { setLoading(false) }
  }

  useEffect(() => { fetchPending() }, [])

  const handleApprove = async (id: number) => {
    await api.post(`${API_BASE}/staff/rooms/bookings/${id}/approve`, {})
    await fetchPending()
  }

  const handleDeny = async (id: number) => {
    const reason = prompt('Denial reason:')
    if (!reason) return
    await api.post(`${API_BASE}/staff/rooms/bookings/${id}/deny`, { reason })
    await fetchPending()
  }

  if (loading) return <div className="animate-pulse h-32 bg-earth-100 dark:bg-earth-800 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Pending Room Approvals ({bookings.length})</CardTitle></CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <p className="text-earth-600 dark:text-earth-300 text-center py-4">No pending approvals</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b.id} className="p-3 border border-earth-200 dark:border-earth-700 rounded-lg">
                <div className="flex justify-between">
                  <div>
                    <div className="font-medium text-earth-900 dark:text-earth-50">Room #{b.room_id} | {b.attendee_count} attendees</div>
                    <div className="text-sm text-earth-600 dark:text-earth-300">{new Date(b.start_time).toLocaleString()} - {new Date(b.end_time).toLocaleTimeString()}</div>
                    {b.purpose && <div className="text-sm">{b.purpose}</div>}
                    {b.contact_name && <div className="text-xs text-earth-500 dark:text-earth-400">{b.contact_name} ({b.contact_email})</div>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleApprove(b.id)} className="px-3 py-1 bg-green-600 text-white text-sm rounded">Approve</button>
                    <button onClick={() => handleDeny(b.id)} className="px-3 py-1 border border-earth-200 dark:border-earth-700 text-red-600 dark:text-red-400 text-sm rounded">Deny</button>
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