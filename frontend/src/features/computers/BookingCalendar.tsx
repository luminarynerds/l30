import React, { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useAvailability } from './useAvailability'

interface BookingCalendarProps {
  computerId?: number
  onSlotSelect?: (startTime: string, endTime: string) => void
}

export function BookingCalendar({ computerId, onSlotSelect }: BookingCalendarProps) {
  const { slots, loading, fetchAvailability } = useAvailability()
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    fetchAvailability(selectedDate, computerId)
  }, [selectedDate, computerId, fetchAvailability])

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Book a Computer</CardTitle>
      </CardHeader>
      <CardContent>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          className="w-full p-2 border rounded mb-4"
        />
        {loading ? (
          <div className="animate-pulse space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 rounded" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {slots.map((slot, i) => (
              <button
                key={i}
                disabled={!slot.is_available}
                onClick={() => onSlotSelect?.(slot.start_time, slot.end_time)}
                className={`p-2 rounded text-sm text-center ${
                  slot.is_available
                    ? 'bg-green-50 border border-green-200 hover:bg-green-100 cursor-pointer'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
