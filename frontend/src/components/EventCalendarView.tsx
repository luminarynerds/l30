import React, { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import type { Event } from '@/services/api'

interface EventCalendarViewProps {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}

const EventCalendarView = React.memo(function EventCalendarView({
  events,
  onEventClick,
  onRegister: _onRegister
}: EventCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startingDayOfWeek = firstDay.getDay()

  const goToPreviousMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const goToNextMonth = () => setCurrentDate(new Date(year, month + 1, 1))
  const goToToday = () => setCurrentDate(new Date())

  const eventsByDay = useMemo(() =>
    events.reduce((acc, event) => {
      const eventDate = new Date(event.start_time)
      if (eventDate.getFullYear() === year && eventDate.getMonth() === month) {
        const day = eventDate.getDate()
        if (!acc[day]) acc[day] = []
        acc[day].push(event)
      }
      return acc
    }, {} as Record<number, Event[]>),
    [events, year, month]
  )

  const calendarDays = []
  const today = new Date()
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month

  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(<div key={'empty-' + i} className="p-2" />)
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = isCurrentMonth && today.getDate() === day
    const dayEvents = eventsByDay[day] || []
    const hasEvents = dayEvents.length > 0

    const cellClass = 'p-1.5 sm:p-2 min-h-[80px] sm:min-h-[100px] border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors ' +
      (isToday ? 'bg-lsc-cream dark:bg-lsc-dark/20 ring-2 ring-lsc-orange dark:ring-lsc-orange ' : '') +
      (hasEvents ? 'bg-lsc-cream dark:bg-lsc-brown/10' : 'bg-white dark:bg-earth-800')

    const dayClass = 'text-sm font-semibold mb-1 ' +
      (isToday ? 'text-lsc-orange dark:text-lsc-orange-light' : 'text-lsc-dark dark:text-lsc-cream/80')

    calendarDays.push(
      <div key={day} className={cellClass}>
        <div className={dayClass}>{day}</div>
        <div className="space-y-1">
          {dayEvents.map((event) => (
            <button
              key={event.id}
              onClick={() => onEventClick(event)}
              className="w-full text-left p-1.5 rounded text-xs bg-lsc-cream dark:bg-lsc-dark hover:bg-lsc-border dark:hover:bg-lsc-orange border border-lsc-300 dark:border-lsc-600 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label={`View event: ${event.title} at ${new Date(event.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
            >
              <div className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                {event.title}
              </div>
              <div className="text-lsc-dark/70 dark:text-lsc-cream/80 flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {new Date(event.start_time).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-sm p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {monthName}
        </h2>
        <div className="flex items-center gap-1 sm:gap-2">
          <button onClick={goToToday} className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange">
            Today
          </button>
          <button onClick={goToPreviousMonth} aria-label="Previous month" className="p-1.5 sm:p-2 rounded-lg text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange">
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button onClick={goToNextMonth} aria-label="Next month" className="p-1.5 sm:p-2 rounded-lg text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange">
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Mobile hint */}
      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mb-2 sm:hidden">
        Swipe to see full calendar →
      </p>

      {/* Scrollable calendar wrapper for mobile */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="min-w-[480px] sm:min-w-0">
          <div className="grid grid-cols-7 gap-0 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="p-1.5 sm:p-2 text-center text-xs sm:text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/80">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0 border-t border-l border-lsc-border dark:border-earth-700">
            {calendarDays}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-lsc-dark/60 dark:text-lsc-cream/80">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-lsc-cream dark:bg-lsc-dark/20 ring-2 ring-lsc-orange dark:ring-lsc-orange rounded" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-lsc-cream dark:bg-lsc-brown/10 border border-lsc-border dark:border-earth-700 rounded" />
          <span>Has events</span>
        </div>
      </div>
    </div>
  )
})

export default EventCalendarView
