/**
 * ReservationCalendar Component - Visual calendar showing room bookings
 * Currently a placeholder for FullCalendar integration
 */

import React from 'react'
import { CalendarDays } from 'lucide-react'

export function ReservationCalendar(): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Room Schedule Calendar</h3>
      <div className="aspect-video bg-lsc-cream dark:bg-earth-700/50 rounded-lg flex items-center justify-center">
        <div className="text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          <CalendarDays className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="font-medium">Calendar View</p>
          <p className="text-sm">Visual calendar showing all room bookings</p>
          <p className="text-xs mt-2 text-lsc-dark/40 dark:text-lsc-cream/70">
            Coming soon - Integration with FullCalendar
          </p>
        </div>
      </div>
    </div>
  )
}
