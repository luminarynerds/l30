import React, { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import api from '../../api/client'

interface RoomCalendarProps {
  roomId: number
  onSlotSelect?: (start: string, end: string) => void
}

export function RoomCalendar({ roomId, onSlotSelect }: RoomCalendarProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [slots, setSlots] = useState<{ start_time: string; end_time: string; is_available: boolean }[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get(`/api/v1/rooms/${roomId}/availability?date=${date}`)
      .then((data) => setSlots(data.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false))
  }, [roomId, date])

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Room Availability</CardTitle>
      </CardHeader>
      <CardContent>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="w-full p-2 border rounded mb-4" />
        {loading ? (
          <div className="animate-pulse space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-8 bg-gray-100 rounded" />)}</div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot, i) => (
              <button key={i} disabled={!slot.is_available} onClick={() => onSlotSelect?.(slot.start_time, slot.end_time)} className={`p-2 rounded text-xs ${slot.is_available ? 'bg-green-50 border border-green-200 hover:bg-green-100' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
