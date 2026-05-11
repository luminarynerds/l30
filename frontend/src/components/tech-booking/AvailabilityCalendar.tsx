/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Real-time Availability Calendar
 *
 * Visual calendar showing available time slots by staff/day.
 */

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Check, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  addDays,
  addWeeks,
  startOfWeek,
  format,
  isToday,
  differenceInDays,
} from 'date-fns'

interface TimeSlot {
  time: string
  available: boolean
  staffName?: string
  topic?: string
}

interface AvailabilityCalendarProps {
  onSlotSelect: (date: Date, time: string) => void
}

export function AvailabilityCalendar({
  onSlotSelect,
}: AvailabilityCalendarProps) {
  const [currentWeek, setCurrentWeek] = useState(startOfWeek(new Date()))
  const [selectedSlot, setSelectedSlot] = useState<{ date: Date; time: string } | null>(null)

  const weekDays = Array.from({ length: 7 }).map((_, i) =>
    addDays(currentWeek, i)
  )

  // Mock availability data - in real app, this would come from API
  const getTimeSlots = (date: Date): TimeSlot[] => {
    const dayOfWeek = date.getDay()

    // Mock slots - show some availability
    return [
      { time: '09:00', available: dayOfWeek !== 0 && dayOfWeek !== 6 },
      { time: '10:00', available: dayOfWeek !== 0 && dayOfWeek !== 6 },
      { time: '11:00', available: dayOfWeek !== 0 },
      { time: '13:00', available: true },
      { time: '14:00', available: true },
      { time: '15:00', available: dayOfWeek !== 0 && dayOfWeek !== 6 },
      { time: '16:00', available: dayOfWeek !== 0 && dayOfWeek !== 6 },
    ]
  }

  const handleSlotSelect = (date: Date, time: string) => {
    setSelectedSlot({ date, time })
    const selectedDate = new Date(date)
    const [hours = '0', minutes = '0'] = time.split(':')
    selectedDate.setHours(parseInt(hours), parseInt(minutes))
    onSlotSelect(selectedDate, time)
  }

  const goToPreviousWeek = () => {
    if (differenceInDays(currentWeek, new Date()) > 0) {
      setCurrentWeek(addWeeks(currentWeek, -1))
    }
  }

  const goToNextWeek = () => {
    setCurrentWeek(addWeeks(currentWeek, 1))
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Select Available Slot</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={goToPreviousWeek}
              disabled={differenceInDays(currentWeek, new Date()) <= 0}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="min-w-64 text-center text-sm font-semibold">
              {format(currentWeek, 'MMM d')} - {format(addDays(currentWeek, 6), 'MMM d, yyyy')}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={goToNextWeek}
              disabled={differenceInDays(addDays(currentWeek, 7), new Date()) > 90}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4 overflow-x-auto">
          {/* Day Columns */}
          <div className="grid grid-cols-7 gap-2 min-w-[28rem]">
            {weekDays.map((date) => (
              <div key={date.toISOString()} className="space-y-2">
                {/* Day Header */}
                <div
                  className={`text-center p-2 rounded-lg ${
                    isToday(date)
                      ? 'bg-earth-100 dark:bg-earth-800/20 border border-lsc-rose/50'
                      : 'bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    {format(date, 'EEE')}
                  </div>
                  <div className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">
                    {format(date, 'd')}
                  </div>
                  {isToday(date) && (
                    <Badge className="text-xs mt-1">Today</Badge>
                  )}
                </div>

                {/* Time Slots */}
                <div className="space-y-1">
                  {getTimeSlots(date).map((slot) => (
                    <button
                      key={`${date.toISOString()}-${slot.time}`}
                      onClick={() =>
                        slot.available && handleSlotSelect(date, slot.time)
                      }
                      disabled={!slot.available}
                      className={`w-full py-2 px-1 rounded text-xs font-medium transition-all ${
                        slot.available
                          ? selectedSlot?.date.toDateString() === date.toDateString() &&
                            selectedSlot?.time === slot.time
                            ? 'bg-status-success-500 text-white border border-status-success-600'
                            : 'bg-status-success-50 dark:bg-status-success-900/20 text-status-success-700 dark:text-status-success-300 border border-status-success-200 dark:border-status-success-800 hover:bg-status-success-100 dark:hover:bg-status-success-900/40 cursor-pointer'
                          : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        {slot.available ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {slot.time}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-4 text-xs mt-6 pt-4 border-t">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800" />
              <span>Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-earth-100 dark:bg-earth-700 border border-lsc-border dark:border-earth-700" />
              <span>Fully Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-earth-100 dark:bg-earth-800/30 border border-lsc-rose/50" />
              <span>Today</span>
            </div>
          </div>

          {/* Selected Slot Display */}
          {selectedSlot && (
            <div className="p-3 bg-status-success-50 dark:bg-status-success-900/20 rounded border border-status-success-200 dark:border-status-success-800 text-sm">
              <div className="font-semibold text-status-success-900 dark:text-status-success-100">Selected Time:</div>
              <div className="text-status-success-800 dark:text-status-success-200">
                {format(selectedSlot.date, 'EEEE, MMMM d, yyyy')} at {selectedSlot.time}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default AvailabilityCalendar
