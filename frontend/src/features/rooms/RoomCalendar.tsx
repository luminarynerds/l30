import React, { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import api from '../../api/client'
import { logger } from '@/utils/logger'
import { API_BASE } from '@/api/types'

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
    api.get(`${API_BASE}/rooms/${roomId}/availability?date=${date}`)
      .then((data) => setSlots(data.slots || []))
      .catch((error) => {
        logger.error('Failed to fetch room slots:', error)
        setSlots([])
      })
      .finally(() => setLoading(false))
  }, [roomId, date])

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Room Availability</CardTitle>
      </CardHeader>
      <CardContent>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="w-full p-2 border border-earth-200 dark:border-earth-700 rounded mb-4 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50" />
        {loading ? (
          <div className="animate-pulse space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-8 bg-earth-100 dark:bg-earth-800 rounded" />)}</div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot, i) => (
              <button key={i} disabled={!slot.is_available} onClick={() => onSlotSelect?.(slot.start_time, slot.end_time)} className={`p-2 rounded text-xs ${slot.is_available ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30 text-earth-900 dark:text-earth-50' : 'bg-earth-100 dark:bg-earth-800 text-earth-400 dark:text-earth-500 cursor-not-allowed'}`}>
                {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}