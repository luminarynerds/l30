import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Calendar, MapPin, List, Users, Clock, UserPlus, ImageOff, Timer, Printer, History, Image, Sparkles, Tag, AlertTriangle, Star, Zap, Repeat, Bookmark, Settings, CalendarDays, LayoutList, ChevronDown, Download } from 'lucide-react'
import { getEvents, getEventTags, cancelRegistration, type Event, type EventFilters as Filters, type Registration } from '@/api/api'
import { getEventCategories, getEventAudiences } from '@/api/events-api'
import { useTranslation } from '@/i18n/I18nContext'
import RegistrationModal from '@/components/RegistrationModal'
import EventDetailModal from '@/components/EventDetailModal'
import EventFilters from '@/components/EventFilters'
import EventCalendarView, { type CalendarViewMode } from '@/components/EventCalendarView'
import EventAgendaView from '@/components/EventAgendaView'
import PrintableCalendar from '@/components/PrintableCalendar'
import { EventCardSkeletonList } from '@/components/skeletons/EventCardSkeleton'
import { useEventPersonalization, type StoredRegistration } from '@/hooks/useEventPersonalization'
import { MyEventsSection, SavedEventsSection, RecommendedEventsSection, EventPreferencesModal } from '@/components/events'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { downloadICalFeed } from '@/utils/calendarExport'
import { EMPTY_STATE_MESSAGES, getRandomLoadingMessage } from '@/constants/brandMessages'

// Helper to check if event is happening today
function isToday(dateStr: string): boolean {
  const eventDate = new Date(dateStr)
  const today = new Date()
  return (
    eventDate.getFullYear() === today.getFullYear() &&
    eventDate.getMonth() === today.getMonth() &&
    eventDate.getDate() === today.getDate()
  )
}

// Helper to check if event is happening this week
function isThisWeek(dateStr: string): boolean {
  const eventDate = new Date(dateStr)
  const today = new Date()
  const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
  return eventDate >= today && eventDate <= weekFromNow
}

// Helper to group events by series
interface SeriesGroup {
  series_id: string
  series_name: string
  events: Event[]
}

function groupEventsBySeries(events: Event[]): { standalone: Event[]; series: SeriesGroup[] } {
  const seriesMap = new Map<string, Event[]>()
  const standalone: Event[] = []

  for (const event of events) {
    if (event.series_id) {
      const existing = seriesMap.get(event.series_id) || []
      existing.push(event)
      seriesMap.set(event.series_id, existing)
    } else {
      standalone.push(event)
    }
  }

  const series: SeriesGroup[] = []
  for (const [series_id, groupEvents] of seriesMap.entries()) {
    // Only group if there are 2+ events in the series
    if (groupEvents.length >= 2) {
      const firstEvent = groupEvents[0]
      if (firstEvent) {
        series.push({
          series_id,
          series_name: firstEvent.series_name || 'Event Series',
          events: groupEvents.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()),
        })
      }
    } else {
      // Single event in series treated as standalone
      standalone.push(...groupEvents)
    }
  }

  return { standalone, series }
}

// Helper to check if event is new (created within last 7 days)
function isNewThisWeek(createdAt: string): boolean {
  const created = new Date(createdAt)
  const now = new Date()
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  return created >= sevenDaysAgo
}

// Helper to get capacity urgency info
function getCapacityUrgency(
  spotsRemaining: number | null,
  maxAttendees: number | null,
  t: (key: string, params?: Record<string, unknown>) => string
): {
  message: string | null
  level: 'critical' | 'urgent' | 'warning' | 'normal' | 'full'
  ariaLabel: string | null
} {
  if (spotsRemaining === null || maxAttendees === null) {
    return { message: null, level: 'normal', ariaLabel: null }
  }

  if (spotsRemaining === 0) {
    return {
      message: t('events.capacityFull'),
      level: 'full',
      ariaLabel: t('events.capacityFullAria')
    }
  }

  if (spotsRemaining === 1) {
    return {
      message: t('events.capacityLast'),
      level: 'critical',
      ariaLabel: t('events.capacityLastAria')
    }
  }

  if (spotsRemaining < 5) {
    return {
      message: t('events.capacityUrgent', { count: spotsRemaining }),
      level: 'urgent',
      ariaLabel: t('events.capacityUrgentAria', { count: spotsRemaining })
    }
  }

  return {
    message: t('events.capacityNormal', { remaining: spotsRemaining, total: maxAttendees }),
    level: 'normal',
    ariaLabel: t('events.capacityNormalAria', { remaining: spotsRemaining, total: maxAttendees })
  }
}


// View modes: list, calendar-month, calendar-week, agenda
type ViewMode = 'list' | 'calendar-month' | 'calendar-week' | 'agenda'

// View Toggle Button Component
interface ViewToggleProps {
  viewMode: ViewMode
  onChange: (mode: ViewMode) => void
}

function ViewToggle({ viewMode, onChange }: ViewToggleProps): React.ReactElement {
  const { t } = useTranslation()
  const [showCalendarOptions, setShowCalendarOptions] = useState(false)
  const calendarMenuRef = useRef<HTMLDivElement>(null)
  const calendarTriggerRef = useRef<HTMLButtonElement>(null)

  const isCalendarView = viewMode === 'calendar-month' || viewMode === 'calendar-week'

  const handleCalendarMenuKeyDown = (e: React.KeyboardEvent) => {
    if (!showCalendarOptions) return

    const items = calendarMenuRef.current?.querySelectorAll('[role="menuitemradio"]') as NodeListOf<HTMLElement> | undefined
    if (!items?.length) return

    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement)

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault()
        const nextItem = items[(currentIndex + 1) % items.length]
        nextItem?.focus()
        break
      }
      case 'ArrowUp': {
        e.preventDefault()
        const prevItem = items[(currentIndex - 1 + items.length) % items.length]
        prevItem?.focus()
        break
      }
      case 'Home': {
        e.preventDefault()
        const firstItem = items[0]
        firstItem?.focus()
        break
      }
      case 'End': {
        e.preventDefault()
        const lastItem = items[items.length - 1]
        lastItem?.focus()
        break
      }
      case 'Escape':
        e.preventDefault()
        setShowCalendarOptions(false)
        calendarTriggerRef.current?.focus()
        break
    }
  }

  const buttonBaseClass =
    'flex items-center gap-2 px-3 sm:px-4 py-2 min-h-[44px] rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation'
  const activeClass = 'bg-lsc-orange text-white font-semibold'
  const inactiveClass =
    'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown'

  return (
    <div className="flex gap-2" role="group" aria-label={t('events.viewMode')}>
      {/* List View */}
      <button
        onClick={() => onChange('list')}
        className={clsx(buttonBaseClass, viewMode === 'list' ? activeClass : inactiveClass)}
        aria-pressed={viewMode === 'list'}
        aria-label={t('events.listView')}
      >
        <List className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('events.list')}</span>
      </button>

      {/* Calendar View with dropdown */}
      <div className="relative" onKeyDown={handleCalendarMenuKeyDown}>
        <button
          ref={calendarTriggerRef}
          onClick={() => {
            if (isCalendarView) {
              setShowCalendarOptions(!showCalendarOptions)
            } else {
              onChange('calendar-month')
            }
          }}
          className={clsx(buttonBaseClass, isCalendarView ? activeClass : inactiveClass)}
          aria-pressed={isCalendarView}
          aria-haspopup={isCalendarView ? 'menu' : undefined}
          aria-expanded={showCalendarOptions}
          aria-label={t('events.calendarView')}
        >
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">
            {viewMode === 'calendar-week' ? t('events.week') : t('events.month')}
          </span>
          {isCalendarView && <ChevronDown className="w-3 h-3 ml-0.5" aria-hidden="true" />}
        </button>

        {showCalendarOptions && isCalendarView && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowCalendarOptions(false)}
              aria-hidden="true"
            />
            <div
              ref={calendarMenuRef}
              className="absolute right-0 top-full mt-1 bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 p-1 z-20 min-w-[140px]"
              role="menu"
              aria-label={t('events.calendarViewOptions')}
            >
              <button
                onClick={() => {
                  onChange('calendar-month')
                  setShowCalendarOptions(false)
                }}
                className={clsx(
                  'w-full text-left px-3 py-2 text-sm rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-lsc-orange/10',
                  viewMode === 'calendar-month'
                    ? 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light font-medium'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown'
                )}
                role="menuitemradio"
                tabIndex={-1}
                aria-checked={viewMode === 'calendar-month'}
              >
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                {t('events.monthView')}
              </button>
              <button
                onClick={() => {
                  onChange('calendar-week')
                  setShowCalendarOptions(false)
                }}
                className={clsx(
                  'w-full text-left px-3 py-2 text-sm rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-lsc-orange/10',
                  viewMode === 'calendar-week'
                    ? 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light font-medium'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown'
                )}
                role="menuitemradio"
                tabIndex={-1}
                aria-checked={viewMode === 'calendar-week'}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                {t('events.weekView')}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Agenda View */}
      <button
        onClick={() => onChange('agenda')}
        className={clsx(buttonBaseClass, viewMode === 'agenda' ? activeClass : inactiveClass)}
        aria-pressed={viewMode === 'agenda'}
        aria-label={t('events.agendaView')}
      >
        <LayoutList className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('events.agenda')}</span>
      </button>
    </div>
  )
}

// Export All Events Button
function ExportEventsButton({ events }: { events: Event[] }): React.ReactElement {
  const { t } = useTranslation()
  const handleExport = () => {
    downloadICalFeed(events, 'library-events.ics')
  }

  return (
    <button
      onClick={handleExport}
      className="flex items-center gap-2 px-3 py-2 min-h-[44px] text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
      aria-label={t('events.exportAllEvents')}
    >
      <Download className="w-4 h-4" aria-hidden="true" />
      <span className="hidden sm:inline">{t('events.export')}</span>
    </button>
  )
}

// Category color configuration with WCAG-compliant colors
type CategoryColorConfig = {
  bg: string
  bgDark: string
  text: string
  textDark: string
  border: string
  borderDark: string
}

const categoryColors: Record<string, CategoryColorConfig> = {
  'Business': {
    bg: 'bg-blue-100',
    bgDark: 'dark:bg-blue-900/30',
    text: 'text-blue-700',
    textDark: 'dark:text-blue-300',
    border: 'border-blue-300',
    borderDark: 'dark:border-blue-700',
  },
  'Makerspace': {
    bg: 'bg-purple-100',
    bgDark: 'dark:bg-purple-900/30',
    text: 'text-purple-700',
    textDark: 'dark:text-purple-300',
    border: 'border-purple-300',
    borderDark: 'dark:border-purple-700',
  },
  'Workshop': {
    bg: 'bg-green-100',
    bgDark: 'dark:bg-green-900/30',
    text: 'text-green-700',
    textDark: 'dark:text-green-300',
    border: 'border-green-300',
    borderDark: 'dark:border-green-700',
  },
  'Storytime': {
    bg: 'bg-pink-100',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700',
    textDark: 'dark:text-pink-300',
    border: 'border-pink-300',
    borderDark: 'dark:border-pink-700',
  },
  'Story Time': {
    bg: 'bg-pink-100',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700',
    textDark: 'dark:text-pink-300',
    border: 'border-pink-300',
    borderDark: 'dark:border-pink-700',
  },
  'Book Club': {
    bg: 'bg-amber-100',
    bgDark: 'dark:bg-amber-900/30',
    text: 'text-amber-700',
    textDark: 'dark:text-amber-300',
    border: 'border-amber-300',
    borderDark: 'dark:border-amber-700',
  },
  'Tech Class': {
    bg: 'bg-cyan-100',
    bgDark: 'dark:bg-cyan-900/30',
    text: 'text-cyan-700',
    textDark: 'dark:text-cyan-300',
    border: 'border-cyan-300',
    borderDark: 'dark:border-cyan-700',
  },
  'Community': {
    bg: 'bg-teal-100',
    bgDark: 'dark:bg-teal-900/30',
    text: 'text-teal-700',
    textDark: 'dark:text-teal-300',
    border: 'border-teal-300',
    borderDark: 'dark:border-teal-700',
  },
  'Reading': {
    bg: 'bg-indigo-100',
    bgDark: 'dark:bg-indigo-900/30',
    text: 'text-indigo-700',
    textDark: 'dark:text-indigo-300',
    border: 'border-indigo-300',
    borderDark: 'dark:border-indigo-700',
  },
}

const defaultCategoryColor: CategoryColorConfig = {
  bg: 'bg-lsc-cream',
  bgDark: 'dark:bg-lsc-dark',
  text: 'text-lsc-orange',
  textDark: 'dark:text-lsc-border',
  border: 'border-lsc-border',
  borderDark: 'dark:border-lsc-brown',
}

function getCategoryColorClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.bg} ${defaultCategoryColor.bgDark} ${defaultCategoryColor.text} ${defaultCategoryColor.textDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.bg} ${colors.bgDark} ${colors.text} ${colors.textDark}`
}

function getCategoryBorderClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.border} ${defaultCategoryColor.borderDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.border} ${colors.borderDark}`
}

// Hook for countdown timer
function useCountdown(startTime: string): { timeLeft: string | null; isUrgent: boolean } {
  const [timeLeft, setTimeLeft] = useState<string | null>(null)
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date()
      const eventStart = new Date(startTime)
      const diff = eventStart.getTime() - now.getTime()

      // Only show countdown for events within 24 hours
      if (diff <= 0 || diff > 24 * 60 * 60 * 1000) {
        setTimeLeft(null)
        setIsUrgent(false)
        return
      }

      const hours = Math.floor(diff / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      // Urgent if less than 2 hours
      setIsUrgent(hours < 2)

      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`)
      } else {
        setTimeLeft(`${minutes}m`)
      }
    }

    calculateTimeLeft()
    const interval = setInterval(calculateTimeLeft, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [startTime])

  return { timeLeft, isUrgent }
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

// Quick-view popover component for desktop hover
function QuickViewPopover({ event, isVisible }: { event: Event; isVisible: boolean }): React.ReactElement | null {
  const { t } = useTranslation()
  if (!isVisible) return null

  return (
    <div
      role="tooltip"
      className="absolute left-full top-0 ml-4 z-50 w-80 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 p-4 hidden lg:block pointer-events-none"
      style={{ opacity: isVisible ? 1 : 0, transition: 'opacity 150ms ease-in-out' }}
    >
      {/* Event Image in Popover */}
      {event.image_url && (
        <div className="mb-3 rounded-lg overflow-hidden">
          <img
            src={event.image_url}
            alt={`Image for ${event.title}`}
            className="w-full h-32 object-cover"
          />
        </div>
      )}

      <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        {event.title}
      </h4>

      <div className="space-y-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        <p className="flex items-center gap-2">
          <Calendar aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
          {formatFullDate(event.start_time)}
        </p>
        <p className="flex items-center gap-2">
          <Clock aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
          {formatTime(event.start_time)}
          {event.end_time && ` - ${formatTime(event.end_time)}`}
        </p>
        {event.location && (
          <p className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
            {event.location}
          </p>
        )}
        {event.max_attendees !== null && (
          <p className="flex items-center gap-2">
            <Users aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
            {event.spots_remaining === 0
              ? t('events.eventIsFull')
              : t('events.spotsOfTotal', { remaining: event.spots_remaining, total: event.max_attendees })}
          </p>
        )}
      </div>

      {event.description && (
        <p className="mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-3">
          {event.description}
        </p>
      )}

      <p className="mt-3 text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
        {t('events.clickToViewDetails')}
      </p>
    </div>
  )
}

// Placeholder component for missing event images
function EventImagePlaceholder({ category }: { category: string | null }): React.ReactElement {
  const colorClasses = getCategoryColorClasses(category)
  return (
    <div className={`w-full h-full flex items-center justify-center ${colorClasses}`}>
      <ImageOff className="w-8 h-8 opacity-40" aria-hidden="true" />
    </div>
  )
}

interface EventCardProps {
  event: Event
  onRegister: (event: Event) => void
  onClick: () => void
  isPast?: boolean
  isBookmarked?: boolean
  onToggleBookmark?: (eventId: number) => void
  isRegistered?: boolean
}

function EventCard({ event, onRegister, onClick, isPast = false, isBookmarked = false, onToggleBookmark, isRegistered = false }: EventCardProps): React.ReactElement {
  const { t } = useTranslation()
  const [showQuickView, setShowQuickView] = useState(false)
  const [imageError, setImageError] = useState(false)
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const { timeLeft, isUrgent } = useCountdown(event.start_time)

  // Check if event is new (created within last 7 days)
  const isNew = event.created_at && isNewThisWeek(event.created_at)

  // Get capacity urgency info
  const capacityInfo = getCapacityUrgency(event.spots_remaining, event.max_attendees, t)
  const isFull = capacityInfo.level === 'full'

  const handleMouseEnter = useCallback(() => {
    // Only show quick view on desktop (lg and above)
    if (window.innerWidth >= 1024) {
      hoverTimeoutRef.current = setTimeout(() => {
        setShowQuickView(true)
      }, 300) // Small delay to prevent accidental triggers
    }
  }, [])

  const handleMouseLeave = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }
    setShowQuickView(false)
  }, [])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div
      ref={cardRef}
      className={`group relative bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden border-l-4 ${getCategoryBorderClasses(event.category)}`}
      onClick={onClick}
      onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(e as unknown as React.MouseEvent); } }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
      tabIndex={0}
      role="article"
      aria-label={t('events.eventLabel', { title: event.title })}
    >
      {/* Bookmark button - positioned at top right */}
      {onToggleBookmark && !isPast && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleBookmark(event.id)
          }}
          className={`absolute top-3 right-3 z-10 p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
            isBookmarked
              ? 'bg-lsc-orange/20 text-lsc-orange hover:bg-lsc-orange/30'
              : 'bg-lsc-white/80 dark:bg-earth-800/80 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-orange hover:bg-lsc-white dark:hover:bg-earth-800 opacity-0 group-hover:opacity-100 focus:opacity-100'
          }`}
          aria-label={isBookmarked ? t('events.removeFromSaved', { title: event.title }) : t('events.saveForLater', { title: event.title })}
          aria-pressed={isBookmarked}
        >
          <Bookmark
            aria-hidden="true"
            className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
          />
        </button>
      )}

      <div className="flex flex-col sm:flex-row">
        {/* Event Image Thumbnail */}
        <div className="sm:w-32 md:w-40 h-32 sm:h-auto flex-shrink-0">
          {event.image_url && !imageError ? (
            <img
              src={event.image_url}
              alt={`Image for ${event.title}`}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
              loading="lazy"
            />
          ) : (
            <EventImagePlaceholder category={event.category} />
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Date badge + Content */}
            <div className="flex gap-4 flex-1 min-w-0">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-lsc-cream dark:bg-earth-700 rounded-xl flex flex-col items-center justify-center">
                  <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                    {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-lg sm:text-xl font-bold text-lsc-orange dark:text-lsc-cream">
                    {new Date(event.start_time).getDate()}
                  </span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <h3 className="font-serif font-semibold text-base sm:text-lg text-lsc-dark dark:text-lsc-cream">
                    {event.title}
                  </h3>
                  {/* New This Week Badge */}
                  {isNew && !isPast && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm motion-safe:animate-pulse"
                      role="status"
                      aria-label={t('events.newEventLabel')}
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      {t('events.new')}
                    </span>
                  )}
                </div>

                {/* Countdown Timer */}
                {timeLeft && (
                  <div
                    className={`inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      isUrgent
                        ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 animate-pulse'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                    }`}
                    role="timer"
                    aria-live="polite"
                    aria-label={t('events.eventStartsIn', { time: timeLeft })}
                  >
                    <Timer aria-hidden="true" className="w-3.5 h-3.5" />
                    {t('events.startsIn', { time: timeLeft })}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 sm:gap-3 mt-2 text-xs sm:text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <span className="flex items-center gap-1">
                    <Clock aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    {formatTime(event.start_time)}
                  </span>
                  {event.location && (
                    <span className="flex items-center gap-1">
                      <MapPin aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="truncate max-w-[180px] sm:max-w-none">{event.location}</span>
                    </span>
                  )}
                  {event.audience && (
                    <span className="flex items-center gap-1">
                      <Users aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      {event.audience}
                    </span>
                  )}
                </div>
                {event.description && (
                  <p className="text-xs sm:text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 line-clamp-2">
                    {event.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {/* Past event badge */}
                  {isPast && (
                    <span className="text-xs px-2 py-1 rounded font-semibold bg-earth-200 dark:bg-earth-700 text-earth-600 dark:text-earth-300 flex items-center gap-1">
                      <History aria-hidden="true" className="w-3 h-3" />
                      {t('events.pastEvent')}
                    </span>
                  )}
                  {/* Color-coded category badge */}
                  {event.category && (
                    <span className={`text-xs px-2 py-1 rounded font-medium ${getCategoryColorClasses(event.category)}`}>
                      {event.category}
                    </span>
                  )}

                  {/* Event Tags Pills */}
                  {event.tags && event.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1" role="list" aria-label="Event tags">
                      {event.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-sage-100 dark:bg-sage-900/30 text-sage-700 dark:text-sage-300 border border-sage-200 dark:border-sage-700"
                          role="listitem"
                        >
                          <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                          {tag}
                        </span>
                      ))}
                      {event.tags.length > 3 && (
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                          +{event.tags.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Enhanced Capacity Urgency Messaging */}
                  {!isPast && capacityInfo.message && (
                    <span
                      className={`text-xs px-2 py-1 rounded font-medium flex items-center gap-1 ${
                        capacityInfo.level === 'critical'
                          ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 font-bold motion-safe:animate-pulse'
                          : capacityInfo.level === 'urgent'
                          ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 font-semibold'
                          : capacityInfo.level === 'full'
                          ? 'bg-earth-200 dark:bg-earth-700 text-earth-700 dark:text-earth-300 font-semibold'
                          : 'bg-lsc-cream dark:bg-earth-700/50 text-lsc-dark/70 dark:text-lsc-cream/80'
                      }`}
                      role="status"
                      aria-live="polite"
                      aria-label={capacityInfo.ariaLabel || undefined}
                    >
                      {(capacityInfo.level === 'critical' || capacityInfo.level === 'urgent') && (
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      )}
                      {capacityInfo.message}
                    </span>
                  )}

                  {event.registration_count > 0 && (
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                      {t('events.registeredCount', { count: event.registration_count })}
                    </span>
                  )}
                  {isRegistered && (
                    <span className="text-xs px-2 py-1 rounded font-semibold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                      {t('events.registered')}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {/* Register button - full width on mobile, inline on desktop (only for upcoming events) */}
            {!isPast && event.registration_required && (
              <div className="flex-shrink-0 sm:self-start">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onRegister(event)
                  }}
                  className={`flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] rounded-xl text-sm font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all touch-manipulation ${
                    isFull
                      ? 'bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-dark/30 dark:hover:bg-lsc-dark/50 text-lsc-orange dark:text-lsc-orange-light border-2 border-lsc-orange'
                      : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                  }`}
                >
                  <UserPlus aria-hidden="true" className="w-4 h-4" />
                  {isFull ? t('events.waitlist') : t('events.register')}
                </button>
              </div>
            )}
            {/* Photos/recap indicator for past events */}
            {isPast && event.image_url && (
              <div className="flex-shrink-0 sm:self-start">
                <div className="flex items-center gap-2 px-3 py-2 bg-lsc-cream dark:bg-earth-700 rounded-xl text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  <Image aria-hidden="true" className="w-4 h-4" />
                  {t('events.photosAvailable')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick View Popover */}
      <QuickViewPopover event={event} isVisible={showQuickView} />
    </div>
  )
}

// Featured Events Section - prominently displays featured events with special styling
function FeaturedEventsSection({
  events,
  onEventClick,
  onRegister,
}: {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement | null {
  const { t } = useTranslation()
  const featuredEvents = events.filter((e) => e.is_featured)

  if (featuredEvents.length === 0) return null

  return (
    <section className="mb-8" aria-label={t('events.featuredEvents')}>
      <div className="bg-gradient-to-r from-lsc-orange/10 via-amber-50 to-lsc-orange/10 dark:from-lsc-orange/20 dark:via-earth-800 dark:to-lsc-orange/20 rounded-xl p-6 border-2 border-lsc-orange/30 dark:border-lsc-orange/40">
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-6 h-6 text-lsc-orange fill-lsc-orange" aria-hidden="true" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('events.featuredEvents')}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featuredEvents.map((event) => (
            <div
              key={event.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-md hover:shadow-lg transition-all cursor-pointer border-l-4 border-lsc-orange"
              onClick={() => onEventClick(event)}
              tabIndex={0}
              onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
              role="article"
              aria-label={t('events.featuredEventLabel', { title: event.title })}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-lsc-orange text-white">
                      <Star className="w-3 h-3" aria-hidden="true" />
                      {t('events.featured')}
                    </span>
                    {event.category && (
                      <span className={`text-xs px-2 py-0.5 rounded ${getCategoryColorClasses(event.category)}`}>
                        {event.category}
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2 line-clamp-2">
                    {event.title}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                    <span className="flex items-center gap-1">
                      <Calendar aria-hidden="true" className="w-3.5 h-3.5" />
                      {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock aria-hidden="true" className="w-3.5 h-3.5" />
                      {formatTime(event.start_time)}
                    </span>
                  </div>
                  {event.description && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>
              </div>
              {event.registration_required && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onRegister(event)
                  }}
                  className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-lsc-orange hover:bg-lsc-orange/90 text-white transition-colors"
                >
                  <UserPlus aria-hidden="true" className="w-4 h-4" />
                  {event.spots_remaining === 0 ? t('events.waitlist') : t('events.registerNow')}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Happening Now Section - shows events happening today and this week
function HappeningNowSection({
  events,
  onEventClick,
  onRegister,
}: {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement | null {
  const { t } = useTranslation()
  const todayEvents = events.filter((e) => isToday(e.start_time))
  const thisWeekEvents = events.filter((e) => isThisWeek(e.start_time) && !isToday(e.start_time))

  if (todayEvents.length === 0 && thisWeekEvents.length === 0) return null

  return (
    <section className="mb-8 space-y-4" aria-label={t('events.upcomingEvents')}>
      {/* Today's Events */}
      {todayEvents.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 via-orange-50 to-amber-50 dark:from-red-900/20 dark:via-orange-900/20 dark:to-amber-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800/50">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-5 h-5 text-red-500 dark:text-red-400" aria-hidden="true" />
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('events.happeningToday')}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-500 text-white">
              {t('events.eventCount', { count: todayEvents.length })}
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {todayEvents.map((event) => (
              <div
                key={event.id}
                className="flex-1 min-w-[250px] max-w-md bg-lsc-white dark:bg-earth-800 rounded-xl p-3 shadow-sm hover:shadow-md transition-all cursor-pointer"
                onClick={() => onEventClick(event)}
                tabIndex={0}
                onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
                role="article"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 flex-shrink-0 bg-red-100 dark:bg-red-900/40 rounded-lg flex items-center justify-center">
                    <span className="text-lg font-bold text-red-600 dark:text-red-400">
                      {formatTime(event.start_time).split(':')[0]}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream line-clamp-1">
                      {event.title}
                    </h3>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      {formatTime(event.start_time)} {event.location && `at ${event.location}`}
                    </p>
                    {event.registration_required && event.spots_remaining !== null && (
                      <span className={`text-xs ${event.spots_remaining === 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}`}>
                        {event.spots_remaining === 0 ? t('events.waitlistAvailable') : t('events.spotsLeft', { count: event.spots_remaining })}
                      </span>
                    )}
                  </div>
                  {event.registration_required && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onRegister(event)
                      }}
                      className="flex-shrink-0 px-2 py-1 rounded-lg text-xs font-medium bg-lsc-orange text-white hover:bg-lsc-orange/90"
                    >
                      {t('events.register')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* This Week Events */}
      {thisWeekEvents.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-900/20 dark:via-indigo-900/20 dark:to-purple-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/50">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-5 h-5 text-blue-500 dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('events.thisWeek')}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500 text-white">
              {t('events.eventCount', { count: thisWeekEvents.length })}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {thisWeekEvents.slice(0, 6).map((event) => (
              <div
                key={event.id}
                className="flex items-center gap-2 bg-lsc-white dark:bg-earth-800 rounded-lg px-3 py-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
                onClick={() => onEventClick(event)}
                tabIndex={0}
                onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
                role="article"
              >
                <div className="text-center">
                  <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    {new Date(event.start_time).toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">
                    {new Date(event.start_time).getDate()}
                  </div>
                </div>
                <div className="border-l border-lsc-border dark:border-earth-600 pl-2">
                  <h3 className="font-medium text-xs text-lsc-dark dark:text-lsc-cream line-clamp-1 max-w-[150px]">
                    {event.title}
                  </h3>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatTime(event.start_time)}
                  </p>
                </div>
              </div>
            ))}
            {thisWeekEvents.length > 6 && (
              <div className="flex items-center px-3 py-2 text-sm text-blue-600 dark:text-blue-400 font-medium">
                {t('events.more', { count: thisWeekEvents.length - 6 })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

// Series Event Group Card - displays a group of related events
function SeriesEventGroup({
  group,
  onEventClick,
  onRegister,
}: {
  group: SeriesGroup
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
}): React.ReactElement {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const displayedEvents = isExpanded ? group.events : group.events.slice(0, 2)

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border-2 border-dashed border-lsc-orange/30 dark:border-lsc-orange/40 overflow-hidden">
      {/* Series Header */}
      <div className="bg-gradient-to-r from-lsc-orange/5 to-amber-50/50 dark:from-lsc-orange/10 dark:to-earth-700/50 px-5 py-3 border-b border-lsc-border dark:border-earth-600">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {group.series_name}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/20 text-lsc-orange dark:bg-lsc-orange/30 dark:text-lsc-orange-light">
              {t('events.eventsInSeries', { count: group.events.length })}
            </span>
          </div>
          {group.events.length > 2 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
            >
              {isExpanded ? t('events.showLess') : t('events.showAll', { count: group.events.length })}
            </button>
          )}
        </div>
      </div>

      {/* Series Events */}
      <div className="divide-y divide-lsc-border/50 dark:divide-earth-600/50">
        {displayedEvents.map((event) => (
          <div
            key={event.id}
            className="flex items-center gap-4 p-4 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/30 cursor-pointer transition-colors"
            onClick={() => onEventClick(event)}
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event); } }}
            role="article"
          >
            <div className="w-12 h-12 flex-shrink-0 bg-lsc-cream dark:bg-earth-700 rounded-lg flex flex-col items-center justify-center">
              <span className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium">
                {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                {new Date(event.start_time).getDate()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream line-clamp-1">
                {event.title}
              </h4>
              <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                <span className="flex items-center gap-1">
                  <Clock aria-hidden="true" className="w-3 h-3" />
                  {formatTime(event.start_time)}
                </span>
                {event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin aria-hidden="true" className="w-3 h-3" />
                    {event.location}
                  </span>
                )}
              </div>
            </div>
            {event.registration_required && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onRegister(event)
                }}
                className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-lsc-orange text-white hover:bg-lsc-orange/90"
              >
                {event.spots_remaining === 0 ? t('events.waitlist') : t('events.register')}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function EventsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { seriesSlug } = useParams<{ seriesSlug?: string }>()
  const queryClient = useQueryClient()
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [detailEvent, setDetailEvent] = useState<Event | null>(null)
  const [filters, setFilters] = useState<Filters>(() =>
    seriesSlug ? { series_id: seriesSlug } : {}
  )
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [showPastEvents, setShowPastEvents] = useState(false)
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [showPreferencesModal, setShowPreferencesModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showMiniCalendar, setShowMiniCalendar] = useState(false)

  // Event personalization hook for local storage of registrations, bookmarks, and preferences
  const personalization = useEventPersonalization()

  // Update filters when URL series slug changes
  useEffect(() => {
    if (seriesSlug) {
      setFilters(prev => ({ ...prev, series_id: seriesSlug }))
    } else {
      setFilters(prev => {
        const { series_id, ...rest } = prev
        return rest
      })
    }
  }, [seriesSlug])

  // Cancel registration mutation
  const cancelRegistrationMutation = useMutation({
    mutationFn: ({ eventId, registrationId, email }: { eventId: number; registrationId: number; email: string }) =>
      cancelRegistration(eventId, registrationId, email),
    onSuccess: (_, { eventId }) => {
      personalization.removeRegistration(eventId)
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success('Registration cancelled successfully')
    },
    onError: () => {
      toast.error('Failed to cancel registration. Please try again.')
    },
  })

  // Handler for successful registration - stores in localStorage
  const handleRegistrationSuccess = useCallback((registration: Registration, event: Event) => {
    const storedRegistration: StoredRegistration = {
      registrationId: registration.id,
      eventId: event.id,
      eventTitle: event.title,
      eventStartTime: event.start_time,
      eventLocation: event.location,
      registeredAt: registration.registered_at,
      status: registration.status,
      reminderRequested: registration.reminder_requested,
    }
    personalization.addRegistration(storedRegistration)
    personalization.setUserEmail(registration.patron_email)
  }, [personalization])

  // Handler for cancelling a registration
  const handleCancelRegistration = useCallback((eventId: number, registrationId: number) => {
    if (!personalization.userEmail) {
      toast.error('Email not found. Please register again.')
      return
    }
    cancelRegistrationMutation.mutate({
      eventId,
      registrationId,
      email: personalization.userEmail,
    })
  }, [cancelRegistrationMutation, personalization.userEmail])

  const handleDateSelect = useCallback((date: Date) => {
    setSelectedDate(date)
  }, [])

  // Get calendar view mode for EventCalendarView
  const calendarViewMode: CalendarViewMode = viewMode === 'calendar-week' ? 'week' : 'month'

  // Determine if we should show the mini calendar toggle
  const isCalendarView = viewMode === 'calendar-month' || viewMode === 'calendar-week'

  // Fetch available tags for filtering
  const { data: availableTags = [] } = useQuery({
    queryKey: ['event-tags'],
    queryFn: getEventTags,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Fetch available categories for filtering
  const { data: availableCategories = [] } = useQuery({
    queryKey: ['event-categories'],
    queryFn: getEventCategories,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Fetch available audiences for filtering
  const { data: availableAudiences = [] } = useQuery({
    queryKey: ['event-audiences'],
    queryFn: getEventAudiences,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Compute effective filters based on past events toggle
  const effectiveFilters = useMemo(() => ({
    ...filters,
    upcoming: !showPastEvents,
  }), [filters, showPastEvents])

  const { data, isLoading, error } = useQuery({
    queryKey: ['events', effectiveFilters],
    queryFn: () => getEvents(effectiveFilters),
  })

  // Determine if an event is in the past
  const isPastEvent = useCallback((event: Event) => {
    return new Date(event.start_time) < new Date()
  }, [])

  return (
    <div className="space-y-6 events-page-container">
      {/* Page header with title and utility controls */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            {showPastEvents ? t('events.pastEventsArchive') : t('events.pageTitle')}
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            {showPastEvents
              ? t('events.pageSubtitlePast')
              : t('events.pageSubtitle')}
          </p>
        </div>

        {/* Utility controls */}
        <div className="flex flex-wrap items-center gap-2 justify-center md:justify-end">
          {/* Export button */}
          {data && data.data.length > 0 && <ExportEventsButton events={data.data} />}

          {/* Print button */}
          <button
            onClick={() => setShowPrintModal(true)}
            className="flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-sm font-medium bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation"
            aria-label={t('events.printCalendar')}
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('events.printCalendar')}</span>
          </button>

          {/* Preferences button */}
          <button
            onClick={() => setShowPreferencesModal(true)}
            className="flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-sm font-medium bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation"
            aria-label={t('events.preferences')}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('events.preferences')}</span>
          </button>

          {/* Saved events indicator */}
          {personalization.bookmarksCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">
              <Bookmark className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{t('events.saved', { count: personalization.bookmarksCount })}</span>
            </div>
          )}

        </div>
      </div>

      {/* View controls row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Mini calendar toggle for calendar views */}
          {isCalendarView && (
            <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer mr-2">
              <input
                type="checkbox"
                checked={showMiniCalendar}
                onChange={(e) => setShowMiniCalendar(e.target.checked)}
                className="w-4 h-4 rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="hidden sm:inline">{t('events.miniCalendar')}</span>
              <span className="sm:hidden">{t('events.miniCalShort')}</span>
            </label>
          )}
        </div>

        {/* View toggle */}
        <ViewToggle viewMode={viewMode} onChange={setViewMode} />
      </div>

      {/* Filters */}
      <EventFilters
        filters={filters}
        onChange={setFilters}
        showPastEvents={showPastEvents}
        onTogglePastEvents={setShowPastEvents}
        availableTags={availableTags}
        availableCategories={availableCategories}
        availableAudiences={availableAudiences}
      />

      {/* Personalized Sections - only show when not viewing past events */}
      {!showPastEvents && !isLoading && data && (
        <div className="space-y-6">
          {/* My Events Section - shows registered events */}
          <MyEventsSection
            registrations={personalization.registrations}
            events={data.data}
            onCancelRegistration={handleCancelRegistration}
            onViewEvent={setDetailEvent}
            userEmail={personalization.userEmail}
          />

          {/* Recommended Events Section - based on preferences */}
          <RecommendedEventsSection
            events={data.data}
            preferences={personalization.preferences}
            matchesPreferences={personalization.matchesPreferences}
            onToggleBookmark={personalization.toggleBookmark}
            isBookmarked={personalization.isBookmarked}
            onViewEvent={setDetailEvent}
            onRegister={setSelectedEvent}
            isRegistered={personalization.isRegistered}
            onOpenPreferences={() => setShowPreferencesModal(true)}
          />

          {/* Saved Events Section - bookmarked events */}
          <SavedEventsSection
            bookmarkedEventIds={personalization.bookmarks}
            events={data.data}
            onToggleBookmark={personalization.toggleBookmark}
            onViewEvent={setDetailEvent}
            onRegister={setSelectedEvent}
            isRegistered={personalization.isRegistered}
          />
        </div>
      )}

      {/* Screen reader announcement for event results and filter changes */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isLoading
          ? 'Loading events...'
          : data
            ? `${data.data.length} ${data.data.length === 1 ? 'event' : 'events'} found`
            : ''}
      </div>

      {isLoading && (
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{getRandomLoadingMessage()}</p>
          <EventCardSkeletonList count={5} />
        </div>
      )}

      {error && (
        <div className="text-center text-red-500 dark:text-red-400 py-12" role="alert">
          <p className="mb-2">{t('events.loadError')}</p>
          <p className="text-sm">{t('events.loadErrorHelp')}</p>
        </div>
      )}

      {!isLoading && data && data.data.length > 0 && (
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
          {/* List View */}
          {viewMode === 'list' && (
            <>
              {/* Featured Events Section - only for upcoming events */}
              {!showPastEvents && (
                <FeaturedEventsSection
                  events={data.data}
                  onEventClick={setDetailEvent}
                  onRegister={setSelectedEvent}
                />
              )}

              {/* Happening Today/This Week Section - only for upcoming events */}
              {!showPastEvents && (
                <HappeningNowSection
                  events={data.data}
                  onEventClick={setDetailEvent}
                  onRegister={setSelectedEvent}
                />
              )}

              {/* Series Groups and Standalone Events */}
              <div className="space-y-4">
                {(() => {
                  const { standalone, series } = groupEventsBySeries(data.data)
                  // Filter out events already shown in featured for non-past view
                  const nonFeaturedStandalone = showPastEvents
                    ? standalone
                    : standalone.filter((e) => !e.is_featured)

                  return (
                    <>
                      {/* Series Groups */}
                      {series.map((group) => (
                        <SeriesEventGroup
                          key={group.series_id}
                          group={group}
                          onEventClick={setDetailEvent}
                          onRegister={setSelectedEvent}
                        />
                      ))}

                      {/* Standalone Events */}
                      {nonFeaturedStandalone.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          onRegister={setSelectedEvent}
                          onClick={() => setDetailEvent(event)}
                          isPast={showPastEvents || isPastEvent(event)}
                          isBookmarked={personalization.isBookmarked(event.id)}
                          onToggleBookmark={personalization.toggleBookmark}
                          isRegistered={personalization.isRegistered(event.id)}
                        />
                      ))}
                    </>
                  )
                })()}
              </div>
            </>
          )}

          {/* Calendar Views (Month & Week) */}
          {(viewMode === 'calendar-month' || viewMode === 'calendar-week') && (
            <EventCalendarView
              events={data.data}
              onEventClick={setDetailEvent}
              onRegister={setSelectedEvent}
              viewMode={calendarViewMode}
              showMiniCalendar={showMiniCalendar}
              selectedDate={selectedDate}
              onDateSelect={handleDateSelect}
            />
          )}

          {/* Agenda View */}
          {viewMode === 'agenda' && (
            <EventAgendaView
              events={data.data}
              onEventClick={setDetailEvent}
              onRegister={setSelectedEvent}
              showPastEvents={showPastEvents}
            />
          )}
        </div>
      )}

      {data && data.data.length === 0 && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
          <Calendar aria-hidden="true" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {Object.keys(filters).length > 0 || showPastEvents
              ? EMPTY_STATE_MESSAGES.events.noEvents.message
              : EMPTY_STATE_MESSAGES.events.noUpcoming.message}
          </h3>
          <p className="text-sm max-w-md mx-auto mb-4">
            {Object.keys(filters).length > 0 || showPastEvents
              ? EMPTY_STATE_MESSAGES.events.noEvents.suggestion
              : EMPTY_STATE_MESSAGES.events.noUpcoming.suggestion}
          </p>
          {(Object.keys(filters).length > 0 || showPastEvents) && (
            <button
              onClick={() => {
                setFilters({})
                setShowPastEvents(false)
              }}
              className="px-4 py-2 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 transition-colors"
            >
              {EMPTY_STATE_MESSAGES.events.noEvents.ctaText}
            </button>
          )}
        </div>
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onRegister={(event) => {
            setDetailEvent(null)
            setSelectedEvent(event)
          }}
          onEventClick={(event) => {
            // Switch to viewing the related event
            setDetailEvent(event)
          }}
        />
      )}

      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onRegistrationSuccess={handleRegistrationSuccess}
        />
      )}

      {/* Printable Calendar Modal */}
      <PrintableCalendar
        events={data?.data || []}
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        month={new Date()}
      />

      {/* Event Preferences Modal */}
      <EventPreferencesModal
        isOpen={showPreferencesModal}
        onClose={() => setShowPreferencesModal(false)}
        preferences={personalization.preferences}
        onToggleCategory={personalization.toggleCategory}
        onToggleAudience={personalization.toggleAudience}
        onClearPreferences={() => personalization.setPreferences({ categories: [], audiences: [] })}
        availableCategories={availableCategories}
        availableAudiences={availableAudiences}
      />
    </div>
  )
}
