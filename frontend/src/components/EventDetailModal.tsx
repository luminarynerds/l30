import { useId, useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import FocusTrap from 'focus-trap-react'
import { X, Calendar, MapPin, Users, Download, UserPlus, Timer, Star, Sparkles, Tag, AlertTriangle, MessageSquare, Clock, ArrowRight, ExternalLink, ChevronDown } from 'lucide-react'
import { getRelatedEvents, type Event } from '@/api/api'
import EventReviewForm from './EventReviewForm'
import ShareButton from './ShareButton'
import { downloadICalEvent, generateGoogleCalendarUrl, generateOutlookCalendarUrl } from '@/utils/calendarExport'

// Helper to check if event is new (created within last 7 days)
function isNewThisWeek(createdAt: string): boolean {
  const created = new Date(createdAt)
  const now = new Date()
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  return created >= sevenDaysAgo
}

// Helper to get capacity urgency info
function getCapacityUrgency(spotsRemaining: number | null, maxAttendees: number | null): {
  message: string | null
  level: 'critical' | 'urgent' | 'warning' | 'normal' | 'full'
  ariaLabel: string | null
} {
  if (spotsRemaining === null || maxAttendees === null) {
    return { message: null, level: 'normal', ariaLabel: null }
  }

  if (spotsRemaining === 0) {
    return {
      message: 'Event Full - Join Waitlist',
      level: 'full',
      ariaLabel: 'This event is full. You can join the waitlist.'
    }
  }

  if (spotsRemaining === 1) {
    return {
      message: 'Last Spot Available!',
      level: 'critical',
      ariaLabel: 'Only one spot remaining. Register now!'
    }
  }

  if (spotsRemaining < 5) {
    return {
      message: `Almost Full - Only ${spotsRemaining} spots left!`,
      level: 'urgent',
      ariaLabel: `Only ${spotsRemaining} spots remaining. Register soon!`
    }
  }

  return {
    message: `${spotsRemaining} of ${maxAttendees} spots available`,
    level: 'normal',
    ariaLabel: `${spotsRemaining} of ${maxAttendees} spots are available`
  }
}

interface EventDetailModalProps {
  event: Event
  onClose: () => void
  onRegister: (event: Event) => void
  onEventClick?: (event: Event) => void
}

// Category color configuration - matching EventsPage
type CategoryColorConfig = {
  bg: string
  bgDark: string
  text: string
  textDark: string
  headerBg: string
  headerBgDark: string
}

const categoryColors: Record<string, CategoryColorConfig> = {
  'Business': {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    bgDark: 'dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-300',
    textDark: 'dark:text-blue-300',
    headerBg: 'from-blue-600 to-blue-700',
    headerBgDark: 'dark:from-blue-800 dark:to-blue-900',
  },
  'Makerspace': {
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    bgDark: 'dark:bg-purple-900/30',
    text: 'text-purple-700 dark:text-purple-300',
    textDark: 'dark:text-purple-300',
    headerBg: 'from-purple-600 to-purple-700',
    headerBgDark: 'dark:from-purple-800 dark:to-purple-900',
  },
  'Workshop': {
    bg: 'bg-green-100 dark:bg-green-900/30',
    bgDark: 'dark:bg-green-900/30',
    text: 'text-green-700 dark:text-green-300',
    textDark: 'dark:text-green-300',
    headerBg: 'from-green-600 to-green-700',
    headerBgDark: 'dark:from-green-800 dark:to-green-900',
  },
  'Storytime': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    textDark: 'dark:text-pink-300',
    headerBg: 'from-pink-500 to-pink-600',
    headerBgDark: 'dark:from-pink-700 dark:to-pink-800',
  },
  'Story Time': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    textDark: 'dark:text-pink-300',
    headerBg: 'from-pink-500 to-pink-600',
    headerBgDark: 'dark:from-pink-700 dark:to-pink-800',
  },
  'Book Club': {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    bgDark: 'dark:bg-amber-900/30',
    text: 'text-amber-700 dark:text-amber-300',
    textDark: 'dark:text-amber-300',
    headerBg: 'from-amber-500 to-amber-600',
    headerBgDark: 'dark:from-amber-700 dark:to-amber-800',
  },
  'Tech Class': {
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    bgDark: 'dark:bg-cyan-900/30',
    text: 'text-cyan-700 dark:text-cyan-300',
    textDark: 'dark:text-cyan-300',
    headerBg: 'from-cyan-600 to-cyan-700',
    headerBgDark: 'dark:from-cyan-800 dark:to-cyan-900',
  },
  'Community': {
    bg: 'bg-teal-100 dark:bg-teal-900/30',
    bgDark: 'dark:bg-teal-900/30',
    text: 'text-teal-700 dark:text-teal-300',
    textDark: 'dark:text-teal-300',
    headerBg: 'from-teal-600 to-teal-700',
    headerBgDark: 'dark:from-teal-800 dark:to-teal-900',
  },
  'Reading': {
    bg: 'bg-indigo-100 dark:bg-indigo-900/30',
    bgDark: 'dark:bg-indigo-900/30',
    text: 'text-indigo-700 dark:text-indigo-300',
    textDark: 'dark:text-indigo-300',
    headerBg: 'from-indigo-600 to-indigo-700',
    headerBgDark: 'dark:from-indigo-800 dark:to-indigo-900',
  },
}

const defaultCategoryColor: CategoryColorConfig = {
  bg: 'bg-lsc-cream',
  bgDark: 'dark:bg-lsc-dark',
  text: 'text-lsc-orange',
  textDark: 'dark:text-lsc-border',
  headerBg: 'from-lsc-orange to-lsc-orange',
  headerBgDark: 'dark:from-lsc-orange dark:to-lsc-orange',
}

function getCategoryColorClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.bg} ${defaultCategoryColor.bgDark} ${defaultCategoryColor.text} ${defaultCategoryColor.textDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.bg} ${colors.bgDark} ${colors.text} ${colors.textDark}`
}

function getCategoryHeaderGradient(category: string | null): string {
  if (!category) return `${defaultCategoryColor.headerBg} ${defaultCategoryColor.headerBgDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.headerBg} ${colors.headerBgDark}`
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
    const interval = setInterval(calculateTimeLeft, 60000)

    return () => clearInterval(interval)
  }, [startTime])

  return { timeLeft, isUrgent }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Get friendly "Who's Going" message
function getWhosGoingMessage(count: number): string {
  if (count === 0) return 'Be the first to register!'
  if (count === 1) return '1 person is going'
  if (count < 5) return `${count} people are going`
  if (count < 10) return `${count} people are going - join them!`
  return `${count} people are going - popular event!`
}

// Avatar placeholder colors
const avatarColors = [
  'bg-blue-500',
  'bg-green-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-amber-500',
  'bg-teal-500',
  'bg-indigo-500',
  'bg-red-500',
]

// Share button component
function ShareButtons({ event }: { event: Event }) {
  const eventUrl = `${window.location.origin}/events?event=${event.id}`
  const startDate = new Date(event.start_time)
  const formattedDate = startDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <ShareButton
      resourceType="event"
      resourceId={event.id}
      title={event.title}
      description={event.description || undefined}
      date={formattedDate}
      imageUrl={event.image_url || undefined}
      customUrl={eventUrl}
      variant="default"
      showCount={true}
      platforms={['copy_link', 'facebook', 'twitter', 'email']}
    />
  )
}

// Who's Going component with avatar placeholders
function WhosGoing({ count }: { count: number }) {
  const displayCount = Math.min(count, 5)
  const remaining = count - displayCount

  return (
    <div className="flex items-center gap-3">
      {/* Avatar stack */}
      {count > 0 && (
        <div className="flex -space-x-2" aria-hidden="true">
          {Array.from({ length: displayCount }).map((_, i) => (
            <div
              key={i}
              className={`w-8 h-8 rounded-full ${avatarColors[i % avatarColors.length]} border-2 border-lsc-cream dark:border-lsc-dark flex items-center justify-center`}
            >
              <Users className="w-4 h-4 text-white" />
            </div>
          ))}
          {remaining > 0 && (
            <div className="w-8 h-8 rounded-full bg-lsc-dark dark:bg-lsc-cream border-2 border-lsc-cream dark:border-lsc-dark flex items-center justify-center">
              <span className="text-xs font-medium text-lsc-cream dark:text-lsc-dark">+{remaining}</span>
            </div>
          )}
        </div>
      )}
      {/* Message */}
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        {getWhosGoingMessage(count)}
      </p>
    </div>
  )
}

// Star rating display
function StarRating({ rating, reviewCount }: { rating: number | null; reviewCount: number }) {
  if (rating === null || reviewCount === 0) return null

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= Math.round(rating)
                ? 'text-amber-400 fill-amber-400'
                : 'text-earth-300 dark:text-earth-300'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
        {rating.toFixed(1)} ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
      </span>
    </div>
  )
}

// Related Events Section - shows similar events based on category/audience
function RelatedEventsSection({
  eventId,
  onEventClick,
}: {
  eventId: number
  onEventClick: (event: Event) => void
}): React.ReactElement | null {
  const { data, isLoading } = useQuery({
    queryKey: ['related-events', eventId],
    queryFn: () => getRelatedEvents(eventId, 3),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  if (isLoading) {
    return (
      <div className="border-t border-lsc-border dark:border-earth-700 pt-6" role="status" aria-live="polite" aria-label="Loading related events">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">You May Also Like</h3>
        <div className="space-y-3" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="motion-safe:animate-pulse motion-reduce:animate-none flex gap-3 p-3 bg-lsc-cream/50 dark:bg-earth-800/50 rounded-xl">
              <div className="w-12 h-12 bg-lsc-border dark:bg-earth-700 rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-lsc-border dark:bg-earth-700 rounded w-3/4" />
                <div className="h-3 bg-lsc-border dark:bg-earth-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!data || data.items.length === 0) return null

  const formatRelatedTime = (dateStr: string): string => {
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  return (
    <section className="border-t border-lsc-border dark:border-earth-700 pt-6" aria-label="Related Events">
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        <Star className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
        You May Also Like
      </h3>
      <div className="space-y-3">
        {data.items.map((relatedEvent) => (
          <div
            key={relatedEvent.id}
            className="flex items-center gap-3 p-3 bg-lsc-cream/50 dark:bg-earth-800/50 rounded-xl hover:bg-lsc-cream dark:hover:bg-earth-800 cursor-pointer transition-colors group"
            onClick={() => onEventClick(relatedEvent)}
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(relatedEvent); } }}
            role="article"
            aria-label={`Related event: ${relatedEvent.title}`}
          >
            {/* Date badge */}
            <div className="w-12 h-12 flex-shrink-0 bg-lsc-white dark:bg-earth-700 rounded-lg flex flex-col items-center justify-center">
              <span className="text-[10px] text-lsc-orange dark:text-lsc-orange-light font-medium leading-none">
                {new Date(relatedEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream leading-none">
                {new Date(relatedEvent.start_time).getDate()}
              </span>
            </div>

            {/* Event info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream line-clamp-1 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">
                {relatedEvent.title}
              </h4>
              <div className="flex items-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                <span className="flex items-center gap-1">
                  <Clock aria-hidden="true" className="w-3 h-3" />
                  {formatRelatedTime(relatedEvent.start_time)}
                </span>
                {relatedEvent.category && (
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${getCategoryColorClasses(relatedEvent.category)}`}>
                    {relatedEvent.category}
                  </span>
                )}
              </div>
            </div>

            {/* Arrow indicator */}
            <ArrowRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors" aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  )
}

export default function EventDetailModal({ event, onClose, onRegister, onEventClick }: EventDetailModalProps): React.ReactElement {
  const titleId = useId()
  const [imageError, setImageError] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showCalendarMenu, setShowCalendarMenu] = useState(false)
  const calendarMenuRef = useRef<HTMLDivElement>(null)
  const calendarButtonRef = useRef<HTMLButtonElement>(null)
  const { timeLeft, isUrgent } = useCountdown(event.start_time)

  // Handle keyboard navigation for calendar dropdown menu
  const handleCalendarMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = calendarMenuRef.current?.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLElement> | undefined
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
        setShowCalendarMenu(false)
        calendarButtonRef.current?.focus()
        break
    }
  }

  // Handle related event click
  const handleRelatedEventClick = (relatedEvent: Event) => {
    if (onEventClick) {
      onEventClick(relatedEvent)
    }
  }

  // Handle add to calendar
  const handleAddToCalendar = (service: 'google' | 'outlook' | 'ical') => {
    switch (service) {
      case 'google':
        window.open(generateGoogleCalendarUrl(event), '_blank', 'noopener,noreferrer')
        break
      case 'outlook':
        window.open(generateOutlookCalendarUrl(event), '_blank', 'noopener,noreferrer')
        break
      case 'ical':
        downloadICalEvent(event)
        break
    }
    setShowCalendarMenu(false)
  }

  const isPastEvent = new Date(event.start_time) < new Date()
  const isNew = event.created_at && isNewThisWeek(event.created_at) && !isPastEvent
  const capacityInfo = getCapacityUrgency(event.spots_remaining, event.max_attendees)
  const isFull = capacityInfo.level === 'full'

  const spotsInfo = event.max_attendees !== null
    ? capacityInfo.message || 'Unlimited capacity'
    : 'Unlimited capacity'

  const canRegister = event.registration_required

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const headerGradient = getCategoryHeaderGradient(event.category)

  return (
    <>
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={handleBackdropClick}
      >
        <div className="bg-lsc-cream dark:bg-lsc-dark rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Event Image Banner */}
          {event.image_url && !imageError ? (
            <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden">
              <img
                src={event.image_url}
                alt={`Image for ${event.title}`}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
              {/* Gradient overlay for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              {/* Close button on image */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-black/30 hover:bg-black/50 rounded-full transition-colors"
                aria-label="Close"
              >
                <X className="w-6 h-6 text-white" />
              </button>
              {/* Title overlay on image */}
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="flex items-start gap-2 mb-2">
                  <h2 id={titleId} className="text-2xl font-serif font-bold text-white">
                    {event.title}
                  </h2>
                  {/* New This Week Badge */}
                  {isNew && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm motion-safe:animate-pulse"
                      role="status"
                      aria-label="New event added this week"
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      New!
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {event.category && (
                    <span className="text-xs px-3 py-1 rounded-full font-medium bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream backdrop-blur-sm">
                      {event.category}
                    </span>
                  )}
                  {event.audience && (
                    <span className="text-xs px-3 py-1 bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream rounded-full backdrop-blur-sm font-medium">
                      {event.audience}
                    </span>
                  )}
                  {isPastEvent && (
                    <span className="text-xs px-3 py-1 bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream rounded-full backdrop-blur-sm font-medium">
                      Past Event
                    </span>
                  )}
                  {/* Event Tags */}
                  {event.tags && event.tags.length > 0 && event.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream backdrop-blur-sm font-medium"
                    >
                      <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Header without image */
            <div className={`sticky top-0 bg-gradient-to-r ${headerGradient} p-6 rounded-t-2xl`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start gap-2 mb-2">
                    <h2 id={titleId} className="text-2xl font-serif font-bold text-white">
                      {event.title}
                    </h2>
                    {/* New This Week Badge */}
                    {isNew && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm motion-safe:animate-pulse"
                        role="status"
                        aria-label="New event added this week"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        New!
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {event.category && (
                      <span className="text-xs px-3 py-1 bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream rounded-full font-medium">
                        {event.category}
                      </span>
                    )}
                    {event.audience && (
                      <span className="text-xs px-3 py-1 bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream rounded-full font-medium">
                        {event.audience}
                      </span>
                    )}
                    {isPastEvent && (
                      <span className="text-xs px-3 py-1 bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream rounded-full font-medium">
                        Past Event
                      </span>
                    )}
                    {/* Event Tags */}
                    {event.tags && event.tags.length > 0 && event.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white/90 dark:bg-earth-800/70 text-lsc-dark dark:text-lsc-cream font-medium"
                      >
                        <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/20 dark:bg-earth-800/10 rounded-full transition-colors"
                  aria-label="Close"
                >
                  <X className="w-6 h-6 text-white" />
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Rating for past events */}
            {isPastEvent && event.average_rating !== undefined && (
              <StarRating rating={event.average_rating} reviewCount={event.review_count || 0} />
            )}

            {/* Who's Going section for upcoming events */}
            {!isPastEvent && event.registration_count > 0 && (
              <div className="p-4 bg-lsc-cream/50 dark:bg-earth-800/50 rounded-xl">
                <WhosGoing count={event.registration_count} />
              </div>
            )}

            {/* Countdown Timer */}
            {timeLeft && (
              <div
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold ${
                  isUrgent
                    ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 motion-safe:animate-pulse motion-reduce:animate-none'
                    : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                }`}
                role="timer"
                aria-live="polite"
              >
                <Timer aria-hidden="true" className="w-5 h-5" />
                <span>Event starts in {timeLeft}!</span>
              </div>
            )}

            {/* Enhanced Capacity Urgency Alert */}
            {!isPastEvent && (capacityInfo.level === 'critical' || capacityInfo.level === 'urgent') && (
              <div
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold ${
                  capacityInfo.level === 'critical'
                    ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 motion-safe:animate-pulse'
                    : 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300'
                }`}
                role="status"
                aria-live="polite"
                aria-label={capacityInfo.ariaLabel || undefined}
              >
                <AlertTriangle aria-hidden="true" className="w-5 h-5" />
                <span>{capacityInfo.message}</span>
              </div>
            )}

            {/* Date & Time */}
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    {formatDate(event.start_time)}
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    {formatTime(event.start_time)}
                    {event.end_time && ` - ${formatTime(event.end_time)}`}
                  </p>
                </div>
              </div>

              {/* Location */}
              {event.location && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Location</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{event.location}</p>
                    {event.is_virtual && (
                      <span className="inline-block mt-1 text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                        Virtual Event
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Capacity */}
              {event.max_attendees !== null && (
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Capacity</p>
                    <p className={`text-sm ${
                      !isPastEvent && (capacityInfo.level === 'critical' || capacityInfo.level === 'urgent')
                        ? capacityInfo.level === 'critical'
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : 'text-orange-600 dark:text-orange-400 font-medium'
                        : capacityInfo.level === 'full'
                        ? 'text-earth-600 dark:text-earth-300 font-medium'
                        : 'text-lsc-dark/70 dark:text-lsc-cream/80'
                    }`}>
                      {spotsInfo}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            {event.description && (
              <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">About This Event</h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>
            )}

            {/* Related Events Section */}
            {!isPastEvent && (
              <RelatedEventsSection
                eventId={event.id}
                onEventClick={handleRelatedEventClick}
              />
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 border-t border-lsc-border dark:border-earth-700 pt-6">
              {canRegister && !isPastEvent && (
                <button
                  onClick={() => onRegister(event)}
                  aria-label={isFull ? "Join event waitlist" : "Register for this event"}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-colors ${
                    isFull
                      ? 'bg-lsc-cream hover:bg-lsc-cream/90 dark:bg-lsc-dark/30 dark:hover:bg-lsc-dark/50 text-lsc-orange dark:text-lsc-orange-light border-2 border-lsc-orange'
                      : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                  }`}
                >
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                  {isFull ? 'Join Waitlist' : 'Register for Event'}
                </button>
              )}

              {!isPastEvent && (
                <div className="relative">
                  <button
                    ref={calendarButtonRef}
                    onClick={() => setShowCalendarMenu(!showCalendarMenu)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-brown dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-lsc-cream transition-colors"
                    aria-expanded={showCalendarMenu}
                    aria-haspopup="menu"
                    aria-label="Add to calendar"
                  >
                    <Calendar className="w-5 h-5" aria-hidden="true" />
                    Add to Calendar
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {showCalendarMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowCalendarMenu(false)}
                        aria-hidden="true"
                      />
                      <div
                        ref={calendarMenuRef}
                        className="absolute left-0 bottom-full mb-2 bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 p-1 z-20 min-w-[200px]"
                        role="menu"
                        aria-label="Calendar options"
                        onKeyDown={handleCalendarMenuKeyDown}
                      >
                        <button
                          onClick={() => handleAddToCalendar('google')}
                          className="w-full text-left px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-lsc-orange/10"
                          role="menuitem"
                          tabIndex={-1}
                          aria-label="Add to Google Calendar"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          Google Calendar
                        </button>
                        <button
                          onClick={() => handleAddToCalendar('outlook')}
                          className="w-full text-left px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-lsc-orange/10"
                          role="menuitem"
                          tabIndex={-1}
                          aria-label="Add to Outlook Calendar"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          Outlook Calendar
                        </button>
                        <button
                          onClick={() => handleAddToCalendar('ical')}
                          className="w-full text-left px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:bg-lsc-orange/10"
                          role="menuitem"
                          tabIndex={-1}
                          aria-label="Download iCal file"
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                          Download .ics File
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Leave a Review button for past events */}
              {isPastEvent && (
                <button
                  onClick={() => setShowReviewForm(true)}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium bg-lsc-orange hover:bg-lsc-orange/90 text-white transition-colors"
                  aria-label="Leave a review for this event"
                >
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                  Leave a Review
                </button>
              )}

              <ShareButtons event={event} />
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>

    {/* Review Form Modal (outside FocusTrap to avoid multiple children error) */}
    {showReviewForm && (
      <EventReviewForm
        event={event}
        onClose={() => setShowReviewForm(false)}
      />
    )}
    </>
  )
}
