import React, { useState, useMemo, useCallback } from 'react'
import { API_BASE } from '@/api/types';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
} from 'lucide-react'
import type { Event } from '@/api/api'
import { clsx } from '@/utils/helpers'
import { downloadICalFeed } from '@/utils/calendarExport'
import { useLanguage } from '@/i18n/I18nContext'
import { getLocale } from '@/i18n/localization'

// Types
export type CalendarViewMode = 'month' | 'week'

interface EventCalendarViewProps {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
  viewMode?: CalendarViewMode
  showMiniCalendar?: boolean
  onDateSelect?: (date: Date) => void
  selectedDate?: Date | null
}

interface MiniCalendarProps {
  currentDate: Date
  selectedDate: Date | null
  onDateSelect: (date: Date) => void
  onMonthChange: (date: Date) => void
  eventDates: Set<string>
  locale: string
}

// Utility functions
const getDaysInMonth = (year: number, month: number): number =>
  new Date(year, month + 1, 0).getDate()

const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

const getEndOfWeek = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() + (6 - day))
  d.setHours(23, 59, 59, 999)
  return d
}

const formatDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const isSameDay = (date1: Date, date2: Date): boolean =>
  date1.getFullYear() === date2.getFullYear() &&
  date1.getMonth() === date2.getMonth() &&
  date1.getDate() === date2.getDate()

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_OF_WEEK_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

// Mini Calendar Component
const MiniCalendar = React.memo(function MiniCalendar({
  currentDate,
  selectedDate,
  onDateSelect,
  onMonthChange,
  eventDates,
  locale,
}: MiniCalendarProps) {
  const { t } = useTranslation()
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = getDaysInMonth(year, month)
  const startingDay = firstDay.getDay()
  const today = new Date()

  const handlePrevMonth = () => onMonthChange(new Date(year, month - 1, 1))
  const handleNextMonth = () => onMonthChange(new Date(year, month + 1, 1))

  const handleKeyDown = (e: React.KeyboardEvent, day: number) => {
    const currentDay = selectedDate?.getDate() || today.getDate()
    let newDay = currentDay

    switch (e.key) {
      case 'ArrowLeft':
        newDay = Math.max(1, currentDay - 1)
        e.preventDefault()
        break
      case 'ArrowRight':
        newDay = Math.min(daysInMonth, currentDay + 1)
        e.preventDefault()
        break
      case 'ArrowUp':
        newDay = Math.max(1, currentDay - 7)
        e.preventDefault()
        break
      case 'ArrowDown':
        newDay = Math.min(daysInMonth, currentDay + 7)
        e.preventDefault()
        break
      case 'Enter':
      case ' ':
        onDateSelect(new Date(year, month, day))
        e.preventDefault()
        return
      default:
        return
    }

    onDateSelect(new Date(year, month, newDay))
  }

  const days: React.ReactElement[] = []

  // Empty cells for days before the first
  for (let i = 0; i < startingDay; i++) {
    days.push(<div key={`empty-${i}`} className="w-7 h-7" aria-hidden="true" />)
  }

  // Day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const dateKey = formatDateKey(date)
    const isToday = isSameDay(date, today)
    const isSelected = selectedDate && isSameDay(date, selectedDate)
    const hasEvents = eventDates.has(dateKey)

    days.push(
      <button
        key={day}
        onClick={() => onDateSelect(date)}
        onKeyDown={(e) => handleKeyDown(e, day)}
        className={clsx(
          'w-7 h-7 text-xs rounded-full flex items-center justify-center relative transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-1',
          isSelected
            ? 'bg-brand-accent text-white font-semibold'
            : isToday
              ? 'bg-brand-cream dark:bg-brand-surface ring-1 ring-brand-accent text-brand-accent dark:text-brand-accent-light font-semibold'
              : 'hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark dark:text-brand-cream'
        )}
        aria-label={`${date.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}${hasEvents ? ', has events' : ''}`}
        aria-pressed={isSelected || undefined}
        tabIndex={isSelected || (day === 1 && !selectedDate) ? 0 : -1}
      >
        {day}
        {hasEvents && !isSelected && (
          <span
            className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-accent dark:bg-brand-accent-light"
            aria-hidden="true"
          />
        )}
      </button>
    )
  }

  const monthName = currentDate.toLocaleDateString(locale, { month: 'short', year: 'numeric' })

  return (
    <div
      className="bg-white dark:bg-earth-800 rounded-xl p-3 shadow-sm border border-brand-border dark:border-earth-700"
      role="application"
      aria-label={t('components.eventCalendarView.miniCalendarForDateNavigation')}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={handlePrevMonth}
          className="p-1 rounded hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4 text-brand-dark dark:text-brand-cream" />
        </button>
        <span className="text-sm font-semibold text-brand-dark dark:text-brand-cream">
          {monthName}
        </span>
        <button
          onClick={handleNextMonth}
          className="p-1 rounded hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4 text-brand-dark dark:text-brand-cream" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAYS_OF_WEEK_SHORT.map((day, i) => (
          <div
            key={day + i}
            className="w-7 h-6 flex items-center justify-center text-[10px] font-medium text-brand-dark/70 dark:text-brand-cream/70"
            aria-hidden="true"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5" role="grid" aria-label="Calendar days">
        {days}
      </div>

      {/* Today button */}
      <button
        onClick={() => {
          const now = new Date()
          onMonthChange(now)
          onDateSelect(now)
        }}
        className="mt-2 w-full text-xs text-center text-brand-accent dark:text-brand-accent-light hover:underline focus:outline-none focus:ring-2 focus:ring-brand-accent rounded py-1"
      >
        Today
      </button>
    </div>
  )
})

// Calendar Export Menu Component
interface CalendarExportMenuProps {
  events: Event[]
  onClose: () => void
}

const CalendarExportMenu = React.memo(function CalendarExportMenu({
  events,
  onClose,
}: CalendarExportMenuProps) {
  const menuRef = React.useRef<HTMLDivElement>(null)

  const handleExportAll = () => {
    downloadICalFeed(events, 'library-events.ics')
    onClose()
  }

  const handleCopySubscriptionUrl = () => {
    // In a real app, this would be a URL to an API endpoint that serves the iCal feed
    const subscriptionUrl = `${window.location.origin}${API_BASE}/events/calendar.ics`
    navigator.clipboard.writeText(subscriptionUrl)
    onClose()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = menuRef.current?.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLElement> | undefined
    if (!items?.length) return

    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement)

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        items[(currentIndex + 1) % items.length]!.focus()
        break
      case 'ArrowUp':
        e.preventDefault()
        items[(currentIndex - 1 + items.length) % items.length]!.focus()
        break
      case 'Home':
        e.preventDefault()
        items[0]!.focus()
        break
      case 'End':
        e.preventDefault()
        items[items.length - 1]!.focus()
        break
      case 'Escape':
        e.preventDefault()
        onClose()
        break
    }
  }

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-full mt-1 bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-brand-border dark:border-earth-700 p-2 z-20 min-w-[200px]"
      role="menu"
      aria-label="Calendar export options"
      onKeyDown={handleKeyDown}
    >
      <button
        onClick={handleExportAll}
        className="w-full text-left px-3 py-2 text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-brand-accent/10"
        role="menuitem"
        tabIndex={-1}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        Download all events (.ics)
      </button>
      <button
        onClick={handleCopySubscriptionUrl}
        className="w-full text-left px-3 py-2 text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-brand-accent/10"
        role="menuitem"
        tabIndex={-1}
      >
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
        Copy subscription URL
      </button>
      <div className="border-t border-brand-border dark:border-earth-700 my-1" role="separator" />
      <p className="px-3 py-1 text-xs text-brand-dark/70 dark:text-brand-cream/70">
        Subscribe in Google Calendar or Outlook to stay updated
      </p>
    </div>
  )
})

// Single Event Card for Calendar
interface EventCardProps {
  event: Event
  onClick: () => void
  compact?: boolean
  locale: string
}

const EventCard = React.memo(function EventCard({ event, onClick, compact = false, locale }: EventCardProps) {
  const time = new Date(event.start_time).toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  })

  if (compact) {
    return (
      <button
        onClick={onClick}
        className="w-full text-left p-1.5 rounded text-xs bg-brand-cream dark:bg-brand-dark hover:bg-brand-border dark:hover:bg-brand-accent border border-earth-300 dark:border-earth-500 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
        aria-label={`View event: ${event.title} at ${time}`}
      >
        <div className="font-semibold text-brand-dark dark:text-brand-cream truncate">
          {event.title}
        </div>
        <div className="text-brand-dark/70 dark:text-brand-cream/80 flex items-center gap-1">
          <Clock className="w-3 h-3" aria-hidden="true" />
          {time}
        </div>
      </button>
    )
  }

  return (
    <button
      onClick={onClick}
      className="w-full text-left p-2 rounded-lg bg-brand-cream dark:bg-brand-dark hover:bg-brand-border dark:hover:bg-brand-accent/80 border border-brand-border dark:border-earth-500 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
      aria-label={`View event: ${event.title} at ${time}`}
    >
      <div className="font-semibold text-sm text-brand-dark dark:text-brand-cream truncate">
        {event.title}
      </div>
      <div className="text-brand-dark/70 dark:text-brand-cream/80 flex items-center gap-1 text-xs mt-1">
        <Clock className="w-3 h-3" aria-hidden="true" />
        {time}
      </div>
      {event.location && (
        <div className="text-brand-dark/70 dark:text-brand-cream/70 text-xs truncate mt-0.5">
          {event.location}
        </div>
      )}
    </button>
  )
})

// Month View Component
interface MonthViewProps {
  currentDate: Date
  events: Event[]
  onEventClick: (event: Event) => void
  selectedDate: Date | null
  onDateSelect: (date: Date) => void
  locale: string
}

const MonthView = React.memo(function MonthView({
  currentDate,
  events,
  onEventClick,
  selectedDate,
  onDateSelect,
  locale,
}: MonthViewProps) {
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = getDaysInMonth(year, month)
  const startingDayOfWeek = firstDay.getDay()
  const today = new Date()
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month

  const eventsByDay = useMemo(
    () =>
      events.reduce(
        (acc, event) => {
          const eventDate = new Date(event.start_time)
          if (eventDate.getFullYear() === year && eventDate.getMonth() === month) {
            const day = eventDate.getDate()
            if (!acc[day]) acc[day] = []
            acc[day]!.push(event)
          }
          return acc
        },
        {} as Record<number, Event[]>
      ),
    [events, year, month]
  )

  const calendarDays: React.ReactElement[] = []

  // Empty cells before first day
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(<div key={`empty-${i}`} className="p-1.5 sm:p-2 min-h-[80px] sm:min-h-[100px]" />)
  }

  // Day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = isCurrentMonth && today.getDate() === day
    const dayEvents = eventsByDay[day] || []
    const hasEvents = dayEvents.length > 0
    const isSelected = selectedDate && selectedDate.getDate() === day &&
      selectedDate.getMonth() === month && selectedDate.getFullYear() === year

    const cellClass = clsx(
      'p-1.5 sm:p-2 min-h-[80px] sm:min-h-[100px] border border-brand-border dark:border-earth-700 transition-colors cursor-pointer',
      isSelected
        ? 'bg-brand-accent/10 dark:bg-brand-accent/20 ring-2 ring-brand-accent'
        : isToday
          ? 'bg-brand-cream dark:bg-brand-dark/20 ring-2 ring-brand-accent dark:ring-brand-accent'
          : hasEvents
            ? 'bg-brand-cream dark:bg-brand-surface/10 hover:bg-brand-border dark:hover:bg-brand-surface/20'
            : 'bg-white dark:bg-earth-800 hover:bg-brand-cream dark:hover:bg-brand-surface/10'
    )

    const dayClass = clsx(
      'text-sm font-semibold mb-1',
      isToday
        ? 'text-brand-accent dark:text-brand-accent-light'
        : 'text-brand-dark dark:text-brand-cream/80'
    )

    calendarDays.push(
      <div
        key={day}
        className={cellClass}
        onClick={() => onDateSelect(new Date(year, month, day))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onDateSelect(new Date(year, month, day))
          }
        }}
        role="gridcell"
        aria-label={`${new Date(year, month, day).toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}${hasEvents ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`}
        tabIndex={isToday || isSelected ? 0 : -1}
      >
        <div className={dayClass}>{day}</div>
        <div className="space-y-1">
          {dayEvents.slice(0, 3).map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onClick={() => onEventClick(event)}
              compact
              locale={locale}
            />
          ))}
          {dayEvents.length > 3 && (
            <div className="text-xs text-brand-accent dark:text-brand-accent-light font-medium">
              +{dayEvents.length - 3} more
            </div>
          )}
        </div>
      </div>
    )
  }

  // Build mobile list data: days with events, sorted by date
  const mobileDays = useMemo(() => {
    const days: { day: number; date: Date; events: Event[] }[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dayEvents = eventsByDay[d]
      if (dayEvents && dayEvents.length > 0) {
        days.push({ day: d, date: new Date(year, month, d), events: dayEvents })
      }
    }
    return days
  }, [eventsByDay, daysInMonth, year, month])

  return (
    <>
      {/* Mobile: list view grouped by date */}
      <div className="block sm:hidden">
        {mobileDays.length === 0 ? (
          <div className="text-center py-8 text-brand-dark/60 dark:text-brand-cream/70 text-sm">
            No events this month
          </div>
        ) : (
          <div className="space-y-4">
            {mobileDays.map(({ day, date, events: dayEvents }) => {
              const isToday = isCurrentMonth && today.getDate() === day
              const isSelected = selectedDate && selectedDate.getDate() === day &&
                selectedDate.getMonth() === month && selectedDate.getFullYear() === year

              return (
                <div key={day}>
                  <button
                    onClick={() => onDateSelect(new Date(year, month, day))}
                    className={clsx(
                      'w-full text-left px-3 py-2 rounded-lg font-semibold text-sm flex items-center gap-2 transition-colors',
                      isSelected
                        ? 'bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent dark:text-brand-accent-light'
                        : isToday
                          ? 'bg-brand-cream dark:bg-brand-dark/20 text-brand-accent dark:text-brand-accent-light'
                          : 'text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface/10'
                    )}
                  >
                    <span className={clsx(
                      'inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold',
                      isSelected
                        ? 'bg-brand-accent text-white'
                        : isToday
                          ? 'ring-2 ring-brand-accent'
                          : ''
                    )}>
                      {day}
                    </span>
                    <span>
                      {date.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' })}
                    </span>
                    <span className="ml-auto text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      {dayEvents.length} event{dayEvents.length !== 1 ? 's' : ''}
                    </span>
                  </button>
                  <div className="mt-1 space-y-1 pl-2">
                    {dayEvents.map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        onClick={() => onEventClick(event)}
                        locale={locale}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Desktop: full calendar grid */}
      <div className="hidden sm:block">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-0 mb-2" role="row">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="p-2 text-center text-sm font-semibold text-brand-dark/70 dark:text-brand-cream/80"
              role="columnheader"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div
          className="grid grid-cols-7 gap-0 border-t border-l border-brand-border dark:border-earth-700"
          role="grid"
          aria-label="Month calendar grid"
        >
          {calendarDays}
        </div>
      </div>
    </>
  )
})

// Week View Component
interface WeekViewProps {
  currentDate: Date
  events: Event[]
  onEventClick: (event: Event) => void
  selectedDate: Date | null
  locale: string
}

const WeekView = React.memo(function WeekView({
  currentDate,
  events,
  onEventClick,
  selectedDate,
  locale,
}: WeekViewProps) {
  const weekStart = getStartOfWeek(currentDate)
  const today = new Date()

  const weekDays = useMemo(() => {
    const days: Date[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart)
      d.setDate(weekStart.getDate() + i)
      days.push(d)
    }
    return days
  }, [weekStart])

  const eventsByDay = useMemo(() => {
    const map: Record<string, Event[]> = {}
    const weekEnd = getEndOfWeek(currentDate)

    events.forEach((event) => {
      const eventDate = new Date(event.start_time)
      if (eventDate >= weekStart && eventDate <= weekEnd) {
        const key = formatDateKey(eventDate)
        if (!map[key]) map[key] = []
        map[key]!.push(event)
      }
    })

    // Sort events by time within each day
    Object.keys(map).forEach((key) => {
      const events = map[key]
      if (events) {
        events.sort(
          (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
        )
      }
    })

    return map
  }, [events, weekStart, currentDate])

  return (
    <>
      {/* Mobile: vertical day-by-day list */}
      <div className="block sm:hidden space-y-4">
        {weekDays.map((day) => {
          const key = formatDateKey(day)
          const dayEvents = eventsByDay[key] || []
          const isToday = isSameDay(day, today)
          const isSelected = selectedDate && isSameDay(day, selectedDate)

          return (
            <div key={key}>
              <div
                className={clsx(
                  'flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-sm',
                  isSelected
                    ? 'bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent dark:text-brand-accent-light'
                    : isToday
                      ? 'bg-brand-cream dark:bg-brand-dark/20 text-brand-accent dark:text-brand-accent-light'
                      : 'text-brand-dark dark:text-brand-cream'
                )}
              >
                <span className={clsx(
                  'inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold',
                  isSelected
                    ? 'bg-brand-accent text-white'
                    : isToday
                      ? 'ring-2 ring-brand-accent'
                      : ''
                )}>
                  {day.getDate()}
                </span>
                <span>{day.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
              </div>
              {dayEvents.length === 0 ? (
                <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 text-center py-3">
                  No events
                </div>
              ) : (
                <div className="mt-1 space-y-1 pl-2">
                  {dayEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onClick={() => onEventClick(event)}
                      locale={locale}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Desktop: full 7-column grid */}
      <div className="hidden sm:block">
        {/* Day headers with dates */}
        <div className="grid grid-cols-7 gap-2 mb-3" role="row">
          {weekDays.map((day) => {
            const isToday = isSameDay(day, today)
            const isSelected = selectedDate && isSameDay(day, selectedDate)

            return (
              <div
                key={day.toISOString()}
                className={clsx(
                  'text-center p-2 rounded-lg transition-colors',
                  isSelected
                    ? 'bg-brand-accent text-white'
                    : isToday
                      ? 'bg-brand-cream dark:bg-brand-surface ring-1 ring-brand-accent'
                      : ''
                )}
                role="columnheader"
              >
                <div
                  className={clsx(
                    'text-xs font-medium',
                    isSelected
                      ? 'text-white/80'
                      : 'text-brand-dark/70 dark:text-brand-cream/70'
                  )}
                >
                  {day.toLocaleDateString(locale, { weekday: 'short' })}
                </div>
                <div
                  className={clsx(
                    'text-lg font-bold',
                    isSelected
                      ? 'text-white'
                      : isToday
                        ? 'text-brand-accent dark:text-brand-accent-light'
                        : 'text-brand-dark dark:text-brand-cream'
                  )}
                >
                  {day.getDate()}
                </div>
              </div>
            )
          })}
        </div>

        {/* Events grid */}
        <div
          className="grid grid-cols-7 gap-2"
          role="grid"
          aria-label="Week calendar grid"
        >
          {weekDays.map((day) => {
            const key = formatDateKey(day)
            const dayEvents = eventsByDay[key] || []

            return (
              <div
                key={key}
                className="min-h-[200px] bg-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-2 space-y-2"
                role="gridcell"
                aria-label={`${day.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}, ${dayEvents.length} events`}
              >
                {dayEvents.length === 0 ? (
                  <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 text-center py-4">
                    No events
                  </div>
                ) : (
                  dayEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onClick={() => onEventClick(event)}
                      locale={locale}
                    />
                  ))
                )}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
})

// Main Calendar Component
const EventCalendarView = React.memo(function EventCalendarView({
  events,
  onEventClick,
  onRegister: _onRegister,
  viewMode = 'month',
  showMiniCalendar = false,
  onDateSelect,
  selectedDate: externalSelectedDate,
}: EventCalendarViewProps) {
  const { language } = useLanguage()
  const locale = getLocale(language)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date | null>(null)
  const [showExportMenu, setShowExportMenu] = useState(false)

  const selectedDate = externalSelectedDate ?? internalSelectedDate

  const handleDateSelect = useCallback(
    (date: Date) => {
      setInternalSelectedDate(date)
      if (onDateSelect) {
        onDateSelect(date)
      }
      // Navigate to the month/week containing the selected date
      setCurrentDate(date)
    },
    [onDateSelect]
  )

  const eventDates = useMemo(() => {
    const dates = new Set<string>()
    events.forEach((event) => {
      const date = new Date(event.start_time)
      dates.add(formatDateKey(date))
    })
    return dates
  }, [events])

  const goToPrevious = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
    } else {
      const newDate = new Date(currentDate)
      newDate.setDate(currentDate.getDate() - 7)
      setCurrentDate(newDate)
    }
  }

  const goToNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
    } else {
      const newDate = new Date(currentDate)
      newDate.setDate(currentDate.getDate() + 7)
      setCurrentDate(newDate)
    }
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentDate(today)
    handleDateSelect(today)
  }

  const getHeaderTitle = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    } else {
      const weekStart = getStartOfWeek(currentDate)
      const weekEnd = getEndOfWeek(currentDate)
      const startMonth = weekStart.toLocaleDateString(locale, { month: 'short' })
      const endMonth = weekEnd.toLocaleDateString(locale, { month: 'short' })
      const year = weekEnd.getFullYear()

      if (startMonth === endMonth) {
        return `${startMonth} ${weekStart.getDate()}-${weekEnd.getDate()}, ${year}`
      }
      return `${startMonth} ${weekStart.getDate()} - ${endMonth} ${weekEnd.getDate()}, ${year}`
    }
  }

  return (
    <div className={clsx('flex gap-4', showMiniCalendar ? 'flex-col lg:flex-row' : '')}>
      {/* Mini Calendar Sidebar */}
      {showMiniCalendar && (
        <div className="w-full lg:w-auto lg:flex-shrink-0">
          <MiniCalendar
            currentDate={currentDate}
            selectedDate={selectedDate}
            onDateSelect={handleDateSelect}
            onMonthChange={setCurrentDate}
            eventDates={eventDates}
            locale={locale}
          />
        </div>
      )}

      {/* Main Calendar */}
      <div className="flex-1 bg-white dark:bg-earth-800 rounded-xl shadow-sm p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 flex-wrap gap-2">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            {getHeaderTitle()}
          </h2>
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Export button */}
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="p-1.5 sm:p-2 rounded-lg text-brand-dark dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
                aria-label="Export calendar"
                aria-expanded={showExportMenu}
                aria-haspopup="menu"
              >
                <Download className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowExportMenu(false)}
                    aria-hidden="true"
                  />
                  <CalendarExportMenu events={events} onClose={() => setShowExportMenu(false)} />
                </>
              )}
            </div>

            <button
              onClick={goToToday}
              className="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-dark/20 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
            >
              Today
            </button>
            <button
              onClick={goToPrevious}
              aria-label={viewMode === 'month' ? 'Previous month' : 'Previous week'}
              className="p-1.5 sm:p-2 rounded-lg text-brand-dark dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={goToNext}
              aria-label={viewMode === 'month' ? 'Next month' : 'Next week'}
              className="p-1.5 sm:p-2 rounded-lg text-brand-dark dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Calendar Content */}
        {viewMode === 'month' ? (
          <MonthView
            currentDate={currentDate}
            events={events}
            onEventClick={onEventClick}
            selectedDate={selectedDate}
            onDateSelect={handleDateSelect}
            locale={locale}
          />
        ) : (
          <WeekView
            currentDate={currentDate}
            events={events}
            onEventClick={onEventClick}
            selectedDate={selectedDate}
            locale={locale}
          />
        )}

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-brand-dark/70 dark:text-brand-cream/80">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-brand-cream dark:bg-brand-dark/20 ring-2 ring-brand-accent dark:ring-brand-accent rounded" />
            <span>Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-brand-cream dark:bg-brand-surface/10 border border-brand-border dark:border-earth-700 rounded" />
            <span>Has events</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-brand-accent/10 dark:bg-brand-accent/20 ring-2 ring-brand-accent rounded" />
            <span>Selected</span>
          </div>
        </div>
      </div>
    </div>
  )
})

export default EventCalendarView

// Export additional calendar utilities for use in other components
export {
  downloadICalEvent,
  downloadICalFeed,
  generateGoogleCalendarUrl,
} from '@/utils/calendarExport'
import { useTranslation } from '@/i18n'