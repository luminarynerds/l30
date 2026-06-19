/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Calendar, Clock, Users, AlertCircle, CheckCircle2, Loader2, Info, X, LogIn, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import api from '@/lib/api-client'
import { useRoomBookings } from '../features/rooms/useRoomBookings'
import type { Room, Booking } from '../features/rooms/useRoomBookings'
import { API_BASE } from '@/api/types'
import { useTranslation} from '@/i18n'
import { friendlyErrorMessage } from '@/utils/friendlyError'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'
import { useAuth } from '@/contexts/AuthContext'
import PageContainer from '@/components/layout/PageContainer'

interface AvailabilitySlot {
  start_time: string
  end_time: string
  duration_minutes: number
  max_available_minutes?: number
}

interface RoomAvailability {
  room_id: number
  room_name: string
  date: string
  available_slots: AvailabilitySlot[]
  reservations: { id: number; start_time: string; end_time: string; status: string }[]
}

const ROOM_TYPE_LABELS: Record<string, string> = {
  study_room: 'Study Room',
  meeting_room: 'Meeting Room',
  computer_lab: 'Computer Lab',
  event_space: 'Event Space',
  makerspace: 'Makerspace',
  workshop: 'Workshop',
  teen_space: 'Teen Space',
  quiet_room: 'Quiet Room',
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300',
  confirmed: 'bg-status-info-100 dark:bg-status-info-900/30 text-status-info-700 dark:text-status-info-300',
  checked_in: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300',
  completed: 'bg-earth-100 dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70',
  cancelled: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300',
  no_show: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-600 dark:text-status-danger-400',
  rejected: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending Approval',
  confirmed: 'Confirmed',
  checked_in: 'Checked In',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
  rejected: 'Rejected',
}

// Human-readable labels for amenity enum values stored on rooms.
// Covers every value present in the rooms table; unknown values fall back
// to a title-cased version so a new amenity never renders as a raw enum.
const AMENITY_LABELS: Record<string, string> = {
  children_furniture: "Children's furniture",
  computers: 'Computers',
  craft_supplies: 'Craft supplies',
  display_screen: 'Display screen',
  kitchenette: 'Kitchenette',
  podium: 'Podium',
  power_outlets: 'Power outlets',
  printer: 'Printer',
  projector: 'Projector',
  scanner: 'Scanner',
  screen: 'Screen',
  sound_system: 'Sound system',
  whiteboard: 'Whiteboard',
}

function amenityLabel(value: string): string {
  if (AMENITY_LABELS[value]) return AMENITY_LABELS[value]
  // Fallback: turn snake_case into a capitalized phrase.
  const words = value.replace(/_/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// Turn a duration in minutes into plain language, e.g. 240 -> "up to 4 hours".
function durationToPlainLanguage(minutes: number): string {
  if (minutes < 60) return `up to ${minutes} minutes`
  const hours = Math.floor(minutes / 60)
  const rem = minutes % 60
  const hourLabel = hours === 1 ? '1 hour' : `${hours} hours`
  if (rem === 0) return `up to ${hourLabel}`
  return `up to ${hourLabel} ${rem} min`
}

// Pull a rate line out of a room description if one is present.
// Rates are stored only as free text (e.g. "Rates: \$125/hr standard, \$50/hr non-profit.");
// there is no structured cost column on the room, so we surface what exists
// rather than invent a price. Returns null when the description has no rate.
function extractRate(description: string | null): string | null {
  if (!description) return null
  const match = description.match(/Rates?:\s*([^\n]+)/i)
  if (!match || !match[1]) return null
  return match[1].trim().replace(/\.$/, '')
}

// One plain, scannable cost + approval summary per room.
// Combines the structured requires_approval flag with any rate text.
function costApprovalSummary(room: Room): string {
  const rate = extractRate(room.description)
  const cost = rate ? rate : 'Free'
  if (room.requires_approval) {
    return `${cost}. Staff approves within 1 business day.`
  }
  return `${cost}. Books instantly, no approval needed.`
}

function formatSlotTime(isoString: string) {
  return new Date(isoString).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function formatDateTime(isoString: string) {
  const d = new Date(isoString)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' at ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function canCheckIn(booking: Booking): boolean {
  if (booking.status !== 'confirmed') return false
  const start = new Date(booking.start_time)
  const now = new Date()
  const fifteenMinBefore = new Date(start.getTime() - 15 * 60 * 1000)
  const fifteenMinAfter = new Date(start.getTime() + 15 * 60 * 1000)
  return now >= fifteenMinBefore && now <= fifteenMinAfter
}

function canCancel(booking: Booking): boolean {
  return ['pending', 'confirmed'].includes(booking.status)
}

// Inline amenity expand toggle shown on room cards when there are more than 4 amenities.
function AmenitiesExpand({ amenities }: { amenities: string[] }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? amenities : amenities.slice(0, 4)
  const hiddenCount = amenities.length - 4

  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {visible.map(amenity => (
        <span key={amenity} className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          {amenityLabel(amenity)}
        </span>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={e => { e.preventDefault(); e.stopPropagation(); setExpanded(v => !v) }}
          aria-expanded={expanded}
          className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs text-lsc-rose hover:underline focus-visible:outline-2 focus-visible:outline-lsc-rose rounded"
        >
          {expanded ? (
            <><ChevronUp className="w-3 h-3" aria-hidden="true" />Show less</>
          ) : (
            <><ChevronDown className="w-3 h-3" aria-hidden="true" />+{hiddenCount} more</>
          )}
        </button>
      )}
    </div>
  )
}

// eslint-disable-next-line complexity
export default function RoomBookingPage() {
  const branding = useBranding()
  const { user } = useAuth()
  usePageTitle('Book a Room', `Reserve meeting rooms and study spaces at ${branding.library_short_name}. Free for community groups and individuals.`)
  const { t } = useTranslation()
  const { rooms, bookings, loading: roomsLoading, error: roomsError, fetchRooms, fetchBookings, cancelBooking, checkInBooking } = useRoomBookings()

  const [activeTab, setActiveTab] = useState<'book' | 'reservations'>('book')
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null)
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null)
  const [selectedDuration, setSelectedDuration] = useState<number>(30)
  const [guestCount, setGuestCount] = useState('1')
  const [purpose, setPurpose] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submittedStatus, setSubmittedStatus] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [hideApprovalRequired, setHideApprovalRequired] = useState(false)

  const [availability, setAvailability] = useState<RoomAvailability | null>(null)
  const [loadingAvailability, setLoadingAvailability] = useState(false)
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)
  const [retryAvailabilityKey, setRetryAvailabilityKey] = useState(0)

  // Time-first flow: when a date is chosen, count free slots per room for that
  // day so each room card can show whether it has openings before you pick it.
  // Keyed by room id. undefined = not yet checked for the current date.
  const [dayAvailabilityByRoom, setDayAvailabilityByRoom] = useState<Record<number, number>>({})
  const [loadingDayAvailability, setLoadingDayAvailability] = useState(false)

  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [checkingInId, setCheckingInId] = useState<number | null>(null)
  const [loadingBookings, setLoadingBookings] = useState(false)

  // Inline form-level error shown when submit validation fails
  const [formError, setFormError] = useState('')
  const formErrorRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  // Track missing-required-field state for aria-invalid on contact fields
  const [nameInvalid, setNameInvalid] = useState(false)
  const [emailInvalid, setEmailInvalid] = useState(false)

  // Announcement text for the aria-live region (room selection / availability changes)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')

  // Focus the inline error when it appears
  useEffect(() => {
    if (formError && formErrorRef.current) {
      formErrorRef.current.focus()
    }
  }, [formError])

  // Load rooms on mount
  useEffect(() => {
    fetchRooms()
  }, [fetchRooms])

  // Auto-fill contact info from logged-in user
  useEffect(() => {
    if (user) {
      if (!name) setName(user.full_name || `${user.first_name} ${user.last_name}`.trim())
      if (!email) setEmail(user.email || '')
      if (!phone && user.phone) setPhone(user.phone)
    }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch bookings when switching to reservations tab
  useEffect(() => {
    if (activeTab === 'reservations') {
      setLoadingBookings(true)
      fetchBookings().finally(() => setLoadingBookings(false))
    }
  }, [activeTab, fetchBookings])

  // Fetch availability when room and date change
  useEffect(() => {
    if (!selectedRoom || !selectedDate) {
      setAvailability(null)
      setSelectedSlot(null)
      setSelectedStartTime(null)
      setAvailabilityError(null)
      return
    }

    let cancelled = false

    const loadAvailability = async () => {
      setLoadingAvailability(true)
      setSelectedSlot(null)
      setSelectedStartTime(null)
      setAvailabilityError(null)
      try {
        const data: RoomAvailability = await api.get(
          `${API_BASE}/rooms/${selectedRoom}/availability?date=${selectedDate}`
        )
        if (!cancelled) {
          setAvailability(data)
          setAvailabilityError(null)
          const count = data.available_slots.length
          setLiveAnnouncement(
            count > 0
              ? `${count} time slot${count === 1 ? '' : 's'} available for the selected room and date.`
              : 'No available time slots for the selected room and date.'
          )
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const errorMessage = friendlyErrorMessage(err)
          setAvailabilityError(errorMessage)
          toast.error(errorMessage)
          setAvailability(null)
          setLiveAnnouncement('Could not load availability. Please try again.')
        }
      } finally {
        if (!cancelled) setLoadingAvailability(false)
      }
    }

    loadAvailability()
    return () => { cancelled = true }
  }, [selectedRoom, selectedDate, retryAvailabilityKey])

  // Time-first: when a date is picked, ask the multi-room endpoint how many
  // slots each room has free that day. Lets cards show availability up front
  // so patrons pick a time first, then a room that is actually open.
  useEffect(() => {
    if (!selectedDate || rooms.length === 0) {
      setDayAvailabilityByRoom({})
      return
    }

    let cancelled = false
    const loadDayAvailability = async () => {
      setLoadingDayAvailability(true)
      try {
        const start = new Date(selectedDate + 'T00:00:00')
        const end = new Date(start.getTime() + 86400000)
        const endDate = end.toISOString().split('T')[0]
        const roomIds = rooms.map(r => r.id).join(',')
        const data: Record<string, RoomAvailability[]> = await api.get(
          `${API_BASE}/rooms/availability/multi?room_ids=${roomIds}&start_date=${selectedDate}&end_date=${endDate}`
        )
        if (cancelled) return
        const counts: Record<number, number> = {}
        for (const room of rooms) {
          const days = data[String(room.id)] || []
          const day = days.find(d => d.date === selectedDate) || days[0]
          counts[room.id] = day ? day.available_slots.length : 0
        }
        setDayAvailabilityByRoom(counts)
      } catch {
        // Non-fatal: cards just fall back to showing no availability hint.
        if (!cancelled) setDayAvailabilityByRoom({})
      } finally {
        if (!cancelled) setLoadingDayAvailability(false)
      }
    }

    loadDayAvailability()
    return () => { cancelled = true }
  }, [selectedDate, rooms])

  const selectedRoomData: Room | undefined = rooms.find(r => r.id === selectedRoom)

  // Reset duration to room's minimum when room changes
  useEffect(() => {
    if (selectedRoomData) {
      setSelectedDuration(selectedRoomData.min_duration_minutes)
      setLiveAnnouncement(`${selectedRoomData.name} selected.`)
    }
  }, [selectedRoomData?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const filteredRooms = rooms.filter(room => {
    if (typeFilter && room.room_type !== typeFilter) return false
    if (hideApprovalRequired && room.requires_approval) return false
    return true
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setNameInvalid(false)
    setEmailInvalid(false)

    if (!selectedRoom || !selectedSlot || !name || !email) {
      const missing: string[] = []
      if (!selectedRoom) missing.push('a room')
      if (!selectedSlot) missing.push('a time slot')
      if (!name) { setNameInvalid(true); missing.push('your name') }
      if (!email) { setEmailInvalid(true); missing.push('your email') }
      const msg = `Please provide ${missing.join(', ')} to continue.`
      setFormError(msg)
      toast.error(t('roomBooking.pleaseFillInAllRequired'))
      // Focus the first missing contact field if applicable
      if (!name) nameRef.current?.focus()
      else if (!email) emailRef.current?.focus()
      return
    }

    if (selectedRoomData && parseInt(guestCount) > selectedRoomData.capacity) {
      toast.error(t('toast.roomBooking.guestCountExceedsRoomCapacity', { capacity: selectedRoomData.capacity }))
      return
    }

    setSubmitting(true)
    try {
      const result = await api.post<{ status: string }>(`${API_BASE}/rooms/${selectedRoom}/reservations`, {
        room_id: selectedRoom,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        purpose: purpose || undefined,
        attendee_count: parseInt(guestCount) || 1,
        contact_name: name,
        contact_email: email,
        contact_phone: phone || undefined,
      })

      setSubmittedStatus(result.status)
      setSubmitted(true)

      if (result.status === 'confirmed') {
        toast.success(t('toast.roomBooking.roomReservationConfirmed'))
      } else {
        toast.success(t('roomBooking.roomReservationSubmittedForApproval'))
      }
    } catch (err: unknown) {
      const httpErr = err as { status?: number; message?: string }
      if (httpErr.status === 409) {
        toast.error(t('roomBooking.thisTimeSlotIsNo'))
        // Refresh availability
        try {
          const data: RoomAvailability = await api.get(
            `${API_BASE}/rooms/${selectedRoom}/availability?date=${selectedDate}`
          )
          setAvailability(data)
          setSelectedSlot(null)
          setSelectedStartTime(null)
        } catch { /* ignore */ }
      } else if (httpErr.status === 401) {
        toast.error(t('roomBooking.pleaseLogInToMake'))
      } else {
        toast.error(httpErr.message || t('toast.roomBooking.failedToSubmitReservation'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId)
    try {
      await cancelBooking(bookingId)
      toast.success(t('toast.computers.reservationCancelled'))
    } catch (err: unknown) {
      toast.error(friendlyErrorMessage(err))
    } finally {
      setCancellingId(null)
    }
  }

  const handleCheckIn = async (bookingId: number) => {
    setCheckingInId(bookingId)
    try {
      await checkInBooking(bookingId)
      toast.success(t('toast.roomBooking.checkedInSuccessfully'))
    } catch (err: unknown) {
      toast.error(friendlyErrorMessage(err))
    } finally {
      setCheckingInId(null)
    }
  }

  const resetForm = () => {
    setSelectedRoom(null)
    setSelectedDate('')
    setSelectedSlot(null)
    setSelectedStartTime(null)
    setSelectedDuration(30)
    setGuestCount('1')
    setPurpose('')
    setName('')
    setEmail('')
    setPhone('')
    setSubmitted(false)
    setSubmittedStatus('')
    setAvailability(null)
    setAvailabilityError(null)
    setFormError('')
    setNameInvalid(false)
    setEmailInvalid(false)
    setLiveAnnouncement('')
  }

  // ── Success screen ──────────────────────────────────────────────
  if (submitted) {
    const isPending = submittedStatus === 'pending'
    return (
      <PageContainer className="py-12 text-center">
        <div className={`p-8 rounded-xl border ${
          isPending
            ? 'bg-status-warning-50 dark:bg-status-warning-900/20 border-status-warning-200 dark:border-status-warning-900/30'
            : 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-900/30'
        }`}>
          <CheckCircle2 className={`w-16 h-16 mx-auto mb-4 ${isPending ? 'text-status-warning-600' : 'text-status-success-600'}`} />
          <h2 className={`text-2xl font-serif font-bold mb-3 ${
            isPending ? 'text-status-warning-900 dark:text-status-warning-100' : 'text-status-success-900 dark:text-status-success-100'
          }`}>
            {isPending ? 'Reservation Submitted for Approval' : 'Reservation Confirmed!'}
          </h2>
          <p className={`mb-4 ${isPending ? 'text-status-warning-700 dark:text-status-warning-200' : 'text-status-success-700 dark:text-status-success-200'}`}>
            {isPending
              ? <>Your reservation for <strong>{selectedRoomData?.name}</strong> requires staff approval. You'll receive an email at <strong>{email}</strong> once it's been reviewed.</>
              : <>{t('roomBooking.yourRoomReservationHasBeen')} <strong>{email}</strong> shortly.</>
            }
          </p>
          {isPending && (
            <p className="text-sm text-status-warning-600 dark:text-status-warning-300 mb-4">
              Meeting rooms and event spaces require approval. Most requests are reviewed within 24 hours.
            </p>
          )}
          <p className={`text-sm ${isPending ? 'text-status-warning-600 dark:text-status-warning-300' : 'text-status-success-600 dark:text-status-success-300'}`}>
            You can manage your reservations from the My Reservations tab.
          </p>
          <div className="flex gap-3 justify-center mt-6">
            <button
              onClick={() => { resetForm(); setActiveTab('reservations') }}
              className="px-6 py-2 border-2 border-lsc-rose text-lsc-rose font-semibold rounded-lg hover:bg-lsc-rose/10 transition"
            >
              View My Reservations
            </button>
            <button
              onClick={resetForm}
              className="px-6 py-2 bg-lsc-rose text-white font-semibold rounded-lg hover:bg-lsc-rose/90 transition"
            >
              Book Another Room
            </button>
          </div>
        </div>
      </PageContainer>
    )
  }

  // ── Main layout ───────────────────────────────────────────────────
  return (
    <PageContainer className="py-8">
      {/* Polite live region for dynamic announcements (room selection, availability) */}
      <div aria-live="polite" aria-atomic="true" className="sr-only" role="status">
        {liveAnnouncement}
      </div>

      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="p-3 bg-lsc-rose/10 rounded-full">
            <Calendar className="w-8 h-8 text-lsc-rose" />
          </div>
          <h1 className="font-serif text-4xl font-bold text-lsc-dark dark:text-lsc-cream">Book a Room</h1>
        </div>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Reserve a quiet space for studying, meetings, or group work. Study rooms are free for library patrons. Meeting and event spaces may have rental fees.
        </p>
      </div>

      {/* Tab Navigation */}
      <div role="tablist" aria-label={t('aria.roomBooking.roomBookingSections')} className="flex gap-1 mb-8 border-b border-lsc-border dark:border-earth-700">
        <button
          role="tab"
          id="tab-book"
          aria-selected={activeTab === 'book'}
          aria-controls="tabpanel-book"
          onClick={() => setActiveTab('book')}
          className={`px-6 py-3 font-semibold text-sm transition border-b-2 -mb-px ${
            activeTab === 'book'
              ? 'border-lsc-rose text-lsc-rose'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          }`}
        >
          Book a Room
        </button>
        <button
          role="tab"
          id="tab-reservations"
          aria-selected={activeTab === 'reservations'}
          aria-controls="tabpanel-reservations"
          onClick={() => setActiveTab('reservations')}
          className={`px-6 py-3 font-semibold text-sm transition border-b-2 -mb-px ${
            activeTab === 'reservations'
              ? 'border-lsc-rose text-lsc-rose'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          }`}
        >
          My Reservations
        </button>
      </div>

      {/* ── My Reservations Tab ─────────────────────────────────── */}
      {activeTab === 'reservations' && (
        <div role="tabpanel" id="tabpanel-reservations" aria-labelledby="tab-reservations">
          {loadingBookings && (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose mx-auto mb-2" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading your reservations...</p>
            </div>
          )}

          {!loadingBookings && bookings.length === 0 && (
            <div className="bg-earth-50 dark:bg-earth-800/20 rounded-xl p-8 text-center border border-lsc-border dark:border-earth-700">
              <Calendar className="w-12 h-12 text-earth-600 mx-auto mb-4 opacity-50" />
              <p className="text-lsc-dark dark:text-lsc-cream font-medium">No reservations yet</p>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">Book a room to see your reservations here.</p>
              <button
                onClick={() => setActiveTab('book')}
                className="mt-4 px-6 py-2 bg-lsc-rose text-white font-semibold rounded-lg hover:bg-lsc-rose/90 transition"
              >
                Book a Room
              </button>
            </div>
          )}

          {!loadingBookings && bookings.length > 0 && (
            <div className="space-y-4">
              {bookings.map(booking => (
                <div
                  key={booking.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={booking.room_name || `Room #${booking.room_id}`}>
                          {booking.room_name || `Room #${booking.room_id}`}
                        </h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLES[booking.status] || 'bg-earth-100 text-earth-600'}`}>
                          {STATUS_LABELS[booking.status] || booking.status}
                        </span>
                      </div>
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
                        <p>
                          <Clock className="w-3.5 h-3.5 inline mr-1" />
                          {formatDateTime(booking.start_time)} — {formatSlotTime(booking.end_time)}
                        </p>
                        {booking.purpose && (
                          <p className="truncate" title={`Purpose: ${booking.purpose}`}>Purpose: {booking.purpose}</p>
                        )}
                        {booking.attendee_count > 1 && (
                          <p>
                            <Users className="w-3.5 h-3.5 inline mr-1" />
                            {booking.attendee_count} people
                          </p>
                        )}
                        {booking.rejection_reason && (
                          <p className="text-status-danger-600 dark:text-status-danger-400">
                            Reason: {booking.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 flex-shrink-0">
                      {canCheckIn(booking) && (
                        <button
                          onClick={() => handleCheckIn(booking.id)}
                          disabled={checkingInId === booking.id}
                          className="px-3 py-1.5 bg-status-success-600 text-white text-sm font-medium rounded-lg hover:bg-status-success-700 disabled:opacity-50 transition flex items-center gap-1"
                        >
                          {checkingInId === booking.id ? (
                            <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />
                          ) : (
                            <LogIn className="w-3.5 h-3.5" />
                          )}
                          Check In
                        </button>
                      )}
                      {canCancel(booking) && (
                        <button
                          onClick={() => {
                            setSelectedRoom(booking.room_id)
                            setActiveTab('book')
                            toast('Select a new date and time. Your current reservation remains active until you cancel it.', { duration: 5000 })
                          }}
                          className="px-3 py-1.5 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream text-sm font-medium rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700/50 transition flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reschedule
                        </button>
                      )}
                      {canCancel(booking) && (
                        <button
                          onClick={() => handleCancel(booking.id)}
                          disabled={cancellingId === booking.id}
                          className="px-3 py-1.5 border border-status-danger-300 dark:border-status-danger-700 text-status-danger-600 dark:text-status-danger-400 text-sm font-medium rounded-lg hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 disabled:opacity-50 transition flex items-center gap-1"
                        >
                          {cancellingId === booking.id ? (
                            <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />
                          ) : (
                            <X className="w-3.5 h-3.5" />
                          )}
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Book a Room Tab ──────────────────────────────────────── */}
      {activeTab === 'book' && (
        <div role="tabpanel" id="tabpanel-book" aria-labelledby="tab-book">
          {/* Loading / Error states */}
          {roomsLoading && (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose mx-auto mb-2" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading available rooms...</p>
            </div>
          )}

          {roomsError && !roomsLoading && (
            <div className="bg-status-danger-50 dark:bg-status-danger-900/20 rounded-xl p-4 border border-status-danger-200 dark:border-status-danger-900/30 mb-6 flex items-center justify-between">
              <span className="text-status-danger-700 dark:text-status-danger-300 text-sm">{roomsError}</span>
              <button
                onClick={() => fetchRooms()}
                className="text-sm font-medium text-lsc-rose hover:underline ml-4 shrink-0"
              >
                Try again
              </button>
            </div>
          )}

          {!roomsLoading && !roomsError && rooms.length === 0 && (
            <div className="bg-earth-50 dark:bg-earth-800/20 rounded-xl p-8 text-center border border-lsc-border dark:border-earth-700">
              <Calendar className="w-12 h-12 text-earth-600 mx-auto mb-4 opacity-50" />
              <p className="text-lsc-dark dark:text-lsc-cream font-medium">{t('roomBooking.noRoomsAvailableAtThis')}</p>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">{t('roomBooking.pleaseCheckBackLaterOr')}</p>
            </div>
          )}

          {!roomsLoading && rooms.length > 0 && (
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Required fields legend */}
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Fields marked <span aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required.
              </p>

              {/* When do you need a space? (time-first) */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  <Calendar className="w-5 h-5 inline mr-2 text-lsc-rose" aria-hidden="true" />
                  When do you need a space?
                </h2>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                  Pick a date first. Each room below shows whether it has open times that day.
                </p>
                <label htmlFor="room-date" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  id="room-date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full sm:max-w-xs px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  required
                />
                {selectedDate && loadingDayAvailability && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                    Checking which rooms are open that day...
                  </p>
                )}
              </div>

              {/* Room Selection */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Choose a room *</h2>
                <div className="flex flex-wrap gap-3 mb-4">
                  <label htmlFor="room-type-filter" className="sr-only">Filter by room type</label>
                  <select
                    id="room-type-filter"
                    value={typeFilter}
                    onChange={e => setTypeFilter(e.target.value)}
                    aria-label="Filter by room type"
                    className="px-3 py-1.5 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All room types</option>
                    {[...new Set(rooms.map(r => r.room_type))].map(type => (
                      <option key={type} value={type}>{ROOM_TYPE_LABELS[type] || type}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideApprovalRequired}
                      onChange={e => setHideApprovalRequired(e.target.checked)}
                      className="rounded"
                    />
                    No approval needed
                  </label>
                </div>
                {/* Single-column below sm, two-column above */}
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2" role="radiogroup" aria-label={t('aria.roomBooking.selectARoom')}>
                  {filteredRooms.map(room => {
                    const isSelected = selectedRoom === room.id
                    const slotCount = dayAvailabilityByRoom[room.id]
                    const descNoRate = room.description
                      ? room.description.replace(/Rates?:[^\n]*/i, '').trim()
                      : null
                    return (
                    <label
                      key={room.id}
                      className={`relative block p-4 rounded-lg border-2 cursor-pointer transition focus-within:ring-2 focus-within:ring-lsc-rose focus-within:ring-offset-2 dark:focus-within:ring-offset-earth-900 ${
                        isSelected
                          ? 'border-lsc-rose bg-lsc-rose/5'
                          : 'border-lsc-border dark:border-earth-700 hover:border-lsc-rose/50'
                      }`}
                    >
                      {/* Real radio, visually hidden but keyboard- and SR-accessible.
                          The wrapping label makes the whole card the click target. */}
                      <input
                        type="radio"
                        name="room"
                        required
                        id={`room-${room.id}`}
                        value={room.id}
                        checked={isSelected}
                        onChange={() => setSelectedRoom(room.id)}
                        className="sr-only"
                      />
                      {/* Visible selected indicator */}
                      {isSelected && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 text-xs font-semibold text-lsc-rose">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Selected
                        </span>
                      )}
                      {room.image_url && (
                        <img src={room.image_url} alt="" className="w-full h-32 object-cover rounded-lg mb-3" />
                      )}

                      {/* Room name + type badge — primary content, full weight */}
                      <div className="flex flex-wrap items-center gap-1.5 pr-20">
                        <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{room.name}</span>
                        {!room.name.toLowerCase().includes((ROOM_TYPE_LABELS[room.room_type] || room.room_type).toLowerCase()) && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                            {ROOM_TYPE_LABELS[room.room_type] || room.room_type}
                          </span>
                        )}
                      </div>

                      {/* Use-case description — secondary, normal weight */}
                      {descNoRate && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{descNoRate}</p>
                      )}

                      {/* Capacity */}
                      <div className="flex items-center gap-2 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <Users className="w-4 h-4" aria-hidden="true" />
                        Up to {room.capacity} people
                      </div>

                      {/* Availability for the chosen date (time-first hint) */}
                      {selectedDate && slotCount !== undefined && (
                        <p className={`text-sm mt-1 font-medium ${slotCount > 0 ? 'text-status-success-700 dark:text-status-success-300' : 'text-lsc-dark/60 dark:text-lsc-cream/60'}`}>
                          {slotCount > 0
                            ? `${slotCount} time${slotCount === 1 ? '' : 's'} open on this date`
                            : 'Fully booked on this date'}
                        </p>
                      )}

                      {/* Cost + approval — secondary weight */}
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-2">
                        {costApprovalSummary(room)}
                      </p>

                      <p id={`room-${room.id}-hint`} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        Book {durationToPlainLanguage(room.max_duration_minutes)} at a time
                      </p>

                      {room.amenities && room.amenities.length > 0 && (
                        <AmenitiesExpand amenities={room.amenities} />
                      )}
                    </label>
                    )
                  })}
                </div>
              </div>

              {/* Room Amenities */}
              {selectedRoomData?.amenities && selectedRoomData.amenities.length > 0 && (
                <div className="bg-lsc-cream/30 dark:bg-lsc-dark/30 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Room Amenities</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedRoomData.amenities.map(amenity => (
                      <span
                        key={amenity}
                        className="px-3 py-1 bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light rounded-full text-sm font-medium"
                      >
                        ✓ {amenityLabel(amenity)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedRoom && (<>
              {selectedRoomData && selectedDate && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 -mt-4">
                  {selectedRoomData.name} can be booked up to {selectedRoomData.advance_booking_days} days in advance.
                </p>
              )}

              {/* Available Time Slots */}
              {selectedRoom && selectedDate && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <p
                    id="time-slots-label"
                    className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3"
                  >
                    <Clock className="w-4 h-4 inline mr-2" aria-hidden="true" />
                    Available Time Slots *
                  </p>

                  {loadingAvailability && (
                    <div className="text-center py-6">
                      <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose mx-auto mb-2" />
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Checking availability...</p>
                    </div>
                  )}

                  {!loadingAvailability && availabilityError && (
                    <div
                      id="availability-error"
                      role="alert"
                      className="bg-status-danger-50 dark:bg-status-danger-900/20 rounded-lg p-4 border border-status-danger-200 dark:border-status-danger-900/30"
                    >
                      <div className="flex gap-3">
                        <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex-1">
                          <p className="text-sm text-status-danger-700 dark:text-status-danger-300 font-medium">Unable to load time slots</p>
                          <p className="text-sm text-status-danger-600 dark:text-status-danger-400 mt-1">{availabilityError}</p>
                          <button
                            type="button"
                            onClick={() => { setAvailabilityError(null); setRetryAvailabilityKey(k => k + 1) }}
                            className="text-sm font-medium text-lsc-rose hover:underline mt-2"
                          >
                            Try again
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {!loadingAvailability && !availabilityError && availability && availability.available_slots.length > 0 && (
                    <>
                    {/* Start Time */}
                    <p id="time-slots-hint" className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">Pick a start time</p>
                    <div
                      className="grid gap-2 grid-cols-3 sm:grid-cols-4 md:grid-cols-6"
                      role="group"
                      aria-labelledby="time-slots-label"
                      aria-describedby="time-slots-hint"
                    >
                      {availability.available_slots.map((slot, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedStartTime(slot.start_time)
                            const maxAvail = slot.max_available_minutes || selectedDuration
                            const dur = Math.min(selectedDuration, maxAvail)
                            setSelectedDuration(dur)
                            const start = new Date(slot.start_time)
                            const end = new Date(start.getTime() + dur * 60000)
                            setSelectedSlot({
                              start_time: slot.start_time,
                              end_time: end.toISOString(),
                              duration_minutes: dur,
                              max_available_minutes: slot.max_available_minutes,
                            })
                          }}
                          aria-pressed={selectedStartTime === slot.start_time}
                          className={`p-2 rounded-lg border-2 text-center transition text-sm ${
                            selectedStartTime === slot.start_time
                              ? 'border-lsc-rose bg-lsc-rose/10 text-lsc-rose font-semibold'
                              : 'border-lsc-border dark:border-earth-700 hover:border-lsc-rose/50 text-lsc-dark dark:text-lsc-cream'
                          }`}
                        >
                          <div className="font-medium">{formatSlotTime(slot.start_time)}</div>
                        </button>
                      ))}
                    </div>

                    {/* Duration picker */}
                    {selectedStartTime && selectedRoomData && (
                      <div className="mt-4">
                        <label htmlFor="room-duration" className="block text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
                          How long do you need?
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {Array.from(
                            { length: Math.floor((selectedRoomData.max_duration_minutes - selectedRoomData.min_duration_minutes) / 30) + 1 },
                            (_, i) => selectedRoomData.min_duration_minutes + i * 30
                          ).filter(dur => {
                            const maxAvail = selectedSlot?.max_available_minutes
                            return !maxAvail || dur <= maxAvail
                          }).map(dur => {
                            const label = dur >= 60 ? `${Math.floor(dur / 60)}h${dur % 60 ? ` ${dur % 60}m` : ''}` : `${dur}m`
                            return (
                              <button
                                key={dur}
                                type="button"
                                onClick={() => {
                                  setSelectedDuration(dur)
                                  const start = new Date(selectedStartTime)
                                  const end = new Date(start.getTime() + dur * 60000)
                                  setSelectedSlot({
                                    start_time: selectedStartTime,
                                    end_time: end.toISOString(),
                                    duration_minutes: dur,
                                    max_available_minutes: selectedSlot?.max_available_minutes,
                                  })
                                }}
                                aria-pressed={selectedDuration === dur}
                                className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition ${
                                  selectedDuration === dur
                                    ? 'border-lsc-rose bg-lsc-rose/10 text-lsc-rose'
                                    : 'border-lsc-border dark:border-earth-700 hover:border-lsc-rose/50 text-lsc-dark dark:text-lsc-cream'
                                }`}
                              >
                                {label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {selectedSlot && (
                      <div className="mt-4 p-3 bg-lsc-rose/5 border border-lsc-rose/20 rounded-lg text-sm text-lsc-dark dark:text-lsc-cream">
                        <strong>Selected:</strong> {formatSlotTime(selectedSlot.start_time)} &mdash; {formatSlotTime(selectedSlot.end_time)} ({selectedSlot.duration_minutes} minutes)
                      </div>
                    )}
                    </>
                  )}

                  {!loadingAvailability && !availabilityError && availability && availability.available_slots.length === 0 && (
                    <div className="text-center py-6 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" aria-hidden="true" />
                      <p>{t('roomBooking.noAvailableTimeSlotsFor')}</p>
                      <p className="text-sm mt-1">{t('roomBooking.trySelectingADifferentDate')}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Guest Count */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <label htmlFor="room-guests" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                  <Users className="w-4 h-4 inline mr-2" aria-hidden="true" />
                  Number of People *
                </label>
                <input
                  type="number"
                  id="room-guests"
                  min="1"
                  required
                  max={selectedRoomData?.capacity || 12}
                  value={guestCount}
                  onChange={e => setGuestCount(e.target.value)}
                  aria-describedby={selectedRoomData && parseInt(guestCount) > selectedRoomData.capacity ? 'room-guests-error' : undefined}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
                {selectedRoomData && parseInt(guestCount) > selectedRoomData.capacity && (
                  <p id="room-guests-error" role="alert" className="text-sm text-status-danger-600 mt-2">Exceeds room capacity of {selectedRoomData.capacity}</p>
                )}
              </div>

              {/* Purpose */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <label htmlFor="room-purpose" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Purpose (optional)</label>
                <input
                  type="text"
                  id="room-purpose"
                  value={purpose}
                  onChange={e => setPurpose(e.target.value)}
                  placeholder={t('placeholder.roomBooking.egStudyGroupTeam')}
                  maxLength={500}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              {/* Contact Information */}
              <div className="space-y-4">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Your Information</h2>

                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <label htmlFor="room-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Full Name *</label>
                  <input
                    ref={nameRef}
                    type="text"
                    id="room-name"
                    value={name}
                    onChange={e => { setName(e.target.value); if (nameInvalid) setNameInvalid(false) }}
                    placeholder={t('placeholder.roomBooking.johnDoe')}
                    autoComplete="name"
                    aria-required="true"
                    aria-invalid={nameInvalid}
                    aria-describedby={nameInvalid ? 'room-form-error' : undefined}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    required
                  />
                </div>

                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <label htmlFor="room-email" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Email *</label>
                  <input
                    ref={emailRef}
                    type="email"
                    id="room-email"
                    value={email}
                    onChange={e => { setEmail(e.target.value); if (emailInvalid) setEmailInvalid(false) }}
                    placeholder={t('placeholder.registrationModal.johnexamplecom')}
                    autoComplete="email"
                    aria-required="true"
                    aria-invalid={emailInvalid}
                    aria-describedby={emailInvalid ? 'room-form-error' : undefined}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    required
                  />
                </div>

                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <label htmlFor="room-phone" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Phone (optional)</label>
                  <input
                    type="tel"
                    id="room-phone"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder={t('placeholder.guestPassForm.5551234567')}
                    autoComplete="tel"
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              {/* Inline form error (shown when required fields are missing on submit) */}
              {formError && (
                <div
                  ref={formErrorRef}
                  id="room-form-error"
                  tabIndex={-1}
                  role="alert"
                  className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-500 dark:border-status-danger-700 rounded-xl text-sm text-status-danger-700 dark:text-status-danger-300"
                >
                  {formError}
                </div>
              )}

              {/* Approval notice */}
              {selectedRoomData?.requires_approval && (
                <div className="bg-status-warning-50 dark:bg-status-warning-900/20 rounded-xl p-4 border border-status-warning-200 dark:border-status-warning-900/30 flex gap-3">
                  <Info className="w-5 h-5 text-status-warning-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-status-warning-900 dark:text-status-warning-100">
                    <strong>Approval Required:</strong> This room type requires staff approval. You will be notified by email once your reservation is reviewed.
                  </p>
                </div>
              )}

              {/* Reservation Policy */}
              <div className="bg-earth-50 dark:bg-earth-900/20 rounded-xl p-4 border border-lsc-border dark:border-earth-800/30 flex gap-3">
                <AlertCircle className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-earth-900 dark:text-earth-200">
                  <strong>Reservation Policy:</strong> Please arrive on time. Check in within 15 minutes of your start time or the reservation may be marked as a no-show.
                </p>
              </div>

              {/* Submit Button */}
              {(() => {
                const isFormReady = !!selectedRoom && !!selectedSlot && !submitting
                return (
                  <button
                    type="submit"
                    disabled={!isFormReady}
                    aria-disabled={!isFormReady}
                    className={`w-full py-3 px-6 font-semibold rounded-lg transition flex items-center justify-center gap-2 ${
                      isFormReady
                        ? 'bg-lsc-rose text-white hover:bg-lsc-rose/90 cursor-pointer'
                        : 'bg-earth-200 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                    }`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      selectedRoomData?.requires_approval ? 'Submit for Approval' : 'Reserve Room'
                    )}
                  </button>
                )
              })()}
            </>)}
            </form>
          )}


          {/* Questions */}
          <div className="mt-12 p-6 bg-lsc-cream/30 dark:bg-lsc-dark/30 rounded-xl border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
              Questions about room reservations?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              Contact us at <a href={`mailto:${branding.contact_email}`} className="text-lsc-rose hover:underline font-semibold">{branding.contact_email}</a> for help with room reservations.
            </p>
            <a href="/contact" className="text-lsc-rose hover:text-lsc-rose/80 font-semibold">
              Contact us &rarr;
            </a>
          </div>
        </div>
      )}
    </PageContainer>
  )
}
