import { useState, useEffect } from 'react'
import { useTranslation } from '../i18n/I18nContext'
import toast from 'react-hot-toast'

interface ConsultationSlot {
  id: string
  librarian: string
  date: string
  time: string
  type: string
  duration: number
  available: boolean
  schoolId: string
}

interface ConsultationBooking {
  id: string
  slotId: string
  librarian: string
  date: string
  time: string
  type: string
  teacherName: string
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled'
  notes: string
}

export default function LibrarianConsultationPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [slots, setSlots] = useState<ConsultationSlot[]>([])
  const [bookings, setBookings] = useState<ConsultationBooking[]>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('')
  const [schools, setSchools] = useState<Array<{ id: string; name: string }>>([])
  const [selectedSlot, setSelectedSlot] = useState<ConsultationSlot | null>(null)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [bookingNotes, setBookingNotes] = useState('')
  const [view, setView] = useState<'available' | 'booked'>('available')
  const [filterType, setFilterType] = useState('')
  const [filterDate, setFilterDate] = useState('')

  useEffect(() => {
    fetchSchools()
  }, [])

  useEffect(() => {
    if (selectedSchoolId) {
      fetchSlots()
      fetchBookings()
    }
  }, [selectedSchoolId])

  const fetchSchools = async () => {
    try {
      const response = await fetch('/api/v1/school-partnerships/schools')
      if (response.ok) {
        const data = await response.json()
        setSchools(data.schools || [])
        if (data.schools && data.schools.length > 0) {
          setSelectedSchoolId(data.schools[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching schools:', error)
      toast.error('Failed to load schools')
    }
  }

  const fetchSlots = async () => {
    if (!selectedSchoolId) return
    setLoading(true)
    try {
      const response = await fetch(`/api/v1/school-partnerships/consultation-slots/${selectedSchoolId}`)
      if (response.ok) {
        const data = await response.json()
        setSlots(data.slots || [])
      }
    } catch (error) {
      console.error('Error fetching slots:', error)
      toast.error('Failed to load consultation slots')
    } finally {
      setLoading(false)
    }
  }

  const fetchBookings = async () => {
    if (!selectedSchoolId) return
    try {
      const response = await fetch(`/api/v1/school-partnerships/consultation-slots/${selectedSchoolId}/bookings`)
      if (response.ok) {
        const data = await response.json()
        setBookings(data.bookings || [])
      }
    } catch (error) {
      console.error('Error fetching bookings:', error)
    }
  }

  const handleBookSlot = async () => {
    if (!selectedSlot || !selectedSchoolId) return

    try {
      const response = await fetch(`/api/v1/school-partnerships/consultation-slots/${selectedSlot.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: selectedSchoolId,
          notes: bookingNotes,
        }),
      })

      if (response.ok) {
        toast.success('Consultation booked successfully!')
        setShowBookingModal(false)
        setSelectedSlot(null)
        setBookingNotes('')
        fetchSlots()
        fetchBookings()
      }
    } catch (error) {
      console.error('Error booking consultation:', error)
      toast.error('Failed to book consultation')
    }
  }

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/v1/school-partnerships/consultation-slots/bookings/${bookingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Booking cancelled')
        fetchBookings()
        fetchSlots()
      }
    } catch (error) {
      console.error('Error cancelling booking:', error)
      toast.error('Failed to cancel booking')
    }
  }

  const consultationTypes = [...new Set(slots.map((s) => s.type))]
  const availableDates = [...new Set(slots.filter((s) => s.available).map((s) => s.date))]

  const filteredSlots = slots.filter((slot) => {
    return (
      slot.available &&
      (filterType === '' || slot.type === filterType) &&
      (filterDate === '' || slot.date === filterDate)
    )
  })

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-4">
            Librarian Consultations
          </h1>
          <p className="text-earth-600 dark:text-earth-400">
            Schedule one-on-one consultations with our librarians
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                School
              </label>
              <select
                value={selectedSchoolId}
                onChange={(e) => setSelectedSchoolId(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- Choose a school --</option>
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Consultation Type
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- All Types --</option>
                {consultationTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Date
              </label>
              <select
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- Any Date --</option>
                {availableDates.map((date) => (
                  <option key={date} value={date}>
                    {new Date(date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={() => setView('available')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  view === 'available'
                    ? 'bg-earth-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50'
                }`}
              >
                Available
              </button>
              <button
                onClick={() => setView('booked')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition relative ${
                  view === 'booked'
                    ? 'bg-earth-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50'
                }`}
              >
                My Bookings
                {bookings.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {bookings.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Available Slots */}
        {view === 'available' && (
          <div className="space-y-6">
            {loading ? (
              <div className="text-center py-12 text-earth-600 dark:text-earth-400">
                Loading consultation slots...
              </div>
            ) : filteredSlots.length === 0 ? (
              <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
                <p className="text-earth-600 dark:text-earth-400">
                  No available consultation slots matching your criteria.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition"
                  >
                    <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-3">
                      {slot.librarian}
                    </h3>

                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between">
                        <span className="text-earth-600 dark:text-earth-400">Type:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {slot.type}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-earth-600 dark:text-earth-400">Date:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {new Date(slot.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-earth-600 dark:text-earth-400">Time:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {slot.time}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-earth-600 dark:text-earth-400">Duration:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {slot.duration} min
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedSlot(slot)
                        setShowBookingModal(true)
                      }}
                      className="w-full px-4 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 transition font-medium"
                    >
                      Book Consultation
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Bookings */}
        {view === 'booked' && (
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
            {bookings.length === 0 ? (
              <div className="p-12 text-center text-earth-600 dark:text-earth-400">
                No consultation bookings yet. Book a consultation to get started!
              </div>
            ) : (
              <div className="space-y-4 p-6">
                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 transition"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-400">Librarian</p>
                        <p className="font-semibold text-earth-900 dark:text-earth-50">
                          {booking.librarian}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-400">Date & Time</p>
                        <p className="font-semibold text-earth-900 dark:text-earth-50">
                          {new Date(booking.date).toLocaleDateString()} @ {booking.time}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-400">Type</p>
                        <p className="font-semibold text-earth-900 dark:text-earth-50">
                          {booking.type}
                        </p>
                      </div>
                      <div>
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            booking.status === 'completed'
                              ? 'bg-green-100 text-green-900'
                              : booking.status === 'confirmed'
                                ? 'bg-blue-100 text-blue-900'
                                : booking.status === 'pending'
                                  ? 'bg-yellow-100 text-yellow-900'
                                  : 'bg-red-100 text-red-900'
                          }`}
                        >
                          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                        </span>
                      </div>
                      <div className="text-right">
                        {booking.status !== 'completed' && booking.status !== 'cancelled' && (
                          <button
                            onClick={() => handleCancelBooking(booking.id)}
                            className="px-3 py-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition text-sm"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                    {booking.notes && (
                      <p className="text-sm text-earth-600 dark:text-earth-400 mt-2 italic">
                        Notes: {booking.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Booking Modal */}
        {showBookingModal && selectedSlot && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-2xl max-w-md w-full p-8">
              <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4">
                Book Consultation
              </h2>

              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-400">Librarian</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-50">
                    {selectedSlot.librarian}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-400">Date & Time</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-50">
                    {new Date(selectedSlot.date).toLocaleDateString()} @ {selectedSlot.time}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-400">Type</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-50">{selectedSlot.type}</p>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Any specific topics you'd like to discuss?"
                  rows={4}
                  className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100 placeholder-earth-500"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setShowBookingModal(false)
                    setSelectedSlot(null)
                    setBookingNotes('')
                  }}
                  className="flex-1 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-900 dark:text-earth-50 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBookSlot}
                  className="flex-1 px-4 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 transition font-medium"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
