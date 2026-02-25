import { Calendar, Clock, Users, MapPin, Phone, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'

export default function RoomBookingPage() {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [guestCount, setGuestCount] = useState('2')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const rooms = [
    {
      id: 'study-1',
      name: 'Study Room A',
      capacity: 4,
      description: 'Quiet study space with table and whiteboard',
      features: ['Whiteboard', 'Large table', 'Power outlets'],
    },
    {
      id: 'study-2',
      name: 'Study Room B',
      capacity: 4,
      description: 'Quiet study space with table and whiteboard',
      features: ['Whiteboard', 'Large table', 'Power outlets'],
    },
    {
      id: 'meeting-1',
      name: 'Meeting Room',
      capacity: 8,
      description: 'For group meetings and projects',
      features: ['Whiteboard', 'Large conference table', 'WiFi', 'Power outlets'],
    },
    {
      id: 'collaborative',
      name: 'Collaborative Space',
      capacity: 12,
      description: 'Flexible space for group work and presentations',
      features: ['Moveable furniture', 'Display screens', 'WiFi', 'Presentation tech'],
    },
  ]

  const timeSlots = [
    '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
    '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedRoom || !selectedDate || !selectedTime || !name || !email) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500))

      setSubmitted(true)
      toast.success('Room reservation submitted!')

      // Reset form
      setTimeout(() => {
        setSelectedRoom(null)
        setSelectedDate('')
        setSelectedTime('')
        setGuestCount('2')
        setName('')
        setEmail('')
        setPhone('')
        setSubmitted(false)
      }, 3000)
    } catch (error) {
      toast.error('Failed to submit reservation')
    } finally {
      setLoading(false)
    }
  }

  const selectedRoomData = rooms.find(r => r.id === selectedRoom)

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="p-8 bg-green-50 dark:bg-green-950/20 rounded-xl border border-green-200 dark:border-green-900/30">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-green-900 dark:text-green-100 mb-3">Reservation Confirmed!</h2>
          <p className="text-green-700 dark:text-green-200 mb-4">
            Your room reservation has been submitted. A confirmation email will be sent to <strong>{email}</strong> shortly.
          </p>
          <p className="text-sm text-green-600 dark:text-green-300">
            You can manage your reservations from your account dashboard. If you need to cancel or modify, please visit the front desk or call us.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="p-3 bg-lsc-orange/10 rounded-full">
            <Calendar className="w-8 h-8 text-lsc-orange" />
          </div>
          <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream">Book a Study Room</h1>
        </div>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Reserve a quiet space for studying, meetings, or group work. All rooms are free for library patrons.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Room Selection */}
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Select a Room *</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {rooms.map(room => (
              <label
                key={room.id}
                className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                  selectedRoom === room.id
                    ? 'border-lsc-orange bg-lsc-orange/5'
                    : 'border-lsc-border dark:border-earth-700 hover:border-lsc-orange/50'
                }`}
              >
                <input
                  type="radio"
                  name="room"
                  value={room.id}
                  checked={selectedRoom === room.id}
                  onChange={e => setSelectedRoom(e.target.value)}
                  className="mr-3"
                />
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{room.name}</span>
                <div className="flex items-center gap-2 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <Users className="w-4 h-4" />
                  Up to {room.capacity} people
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{room.description}</p>
              </label>
            ))}
          </div>
        </div>

        {/* Room Details */}
        {selectedRoomData && (
          <div className="bg-lsc-cream/30 dark:bg-lsc-dark/30 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Room Features</h3>
            <div className="flex flex-wrap gap-2">
              {selectedRoomData.features.map(feature => (
                <span
                  key={feature}
                  className="px-3 py-1 bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light rounded-full text-sm font-medium"
                >
                  ✓ {feature}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Date & Time */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              <Calendar className="w-4 h-4 inline mr-2" />
              Date *
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              required
            />
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              <Clock className="w-4 h-4 inline mr-2" />
              Time *
            </label>
            <select
              value={selectedTime}
              onChange={e => setSelectedTime(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              required
            >
              <option value="">Select a time</option>
              {timeSlots.map(time => (
                <option key={time} value={time}>{time} (2 hour slot)</option>
              ))}
            </select>
          </div>
        </div>

        {/* Guest Count */}
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            <Users className="w-4 h-4 inline mr-2" />
            Number of People
          </label>
          <input
            type="number"
            min="1"
            max={selectedRoomData?.capacity || 12}
            value={guestCount}
            onChange={e => setGuestCount(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          />
          {selectedRoomData && parseInt(guestCount) > selectedRoomData.capacity && (
            <p className="text-sm text-red-600 mt-2">Exceeds room capacity of {selectedRoomData.capacity}</p>
          )}
        </div>

        {/* Contact Information */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">Your Information *</h2>

          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              required
            />
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="john@example.com"
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              required
            />
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Phone (optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="(555) 123-4567"
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
        </div>

        {/* Info */}
        <div className="bg-blue-50 dark:bg-blue-950/20 rounded-xl p-4 border border-blue-200 dark:border-blue-900/30 flex gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>Reservation Policy:</strong> Rooms are reserved for 2-hour slots. Please arrive 5 minutes early. Reservations cancelled within 24 hours may forfeit future bookings.
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !selectedRoom || !selectedDate || !selectedTime}
          className="w-full py-3 px-6 bg-lsc-orange text-white font-semibold rounded-lg hover:bg-lsc-orange/90 disabled:bg-earth-400 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Submitting...
            </>
          ) : (
            'Reserve Room'
          )}
        </button>
      </form>

      {/* Questions */}
      <div className="mt-12 p-6 bg-lsc-cream/30 dark:bg-lsc-dark/30 rounded-xl border border-lsc-border dark:border-earth-700">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Questions about room reservations?
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
          Contact the front desk at <strong>(555) 123-4567</strong> or visit us in person at <strong>123 Main Street</strong>.
        </p>
        <a href="/contact" className="text-lsc-orange hover:text-lsc-orange/80 font-semibold">
          Contact us →
        </a>
      </div>
    </div>
  )
}
