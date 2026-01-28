import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Cpu,
  ExternalLink,
  Box,
  Scissors,
  Zap,
  Video,
  Calendar,
  Clock,
  MapPin,
  Users,
  Wrench,
  Info,
  Loader2,
} from 'lucide-react'
import { getEvents, type Event } from '@/services/api'
import RegistrationModal from '@/components/RegistrationModal'

type TabId = 'equipment' | 'booking' | 'workshops'

interface QuickLink {
  name: string
  url: string
}

interface QuickAccessSection {
  title: string
  icon: React.ReactNode
  links: QuickLink[]
}

const quickAccessSections: QuickAccessSection[] = [
  {
    title: '3D Printing',
    icon: <Box aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Getting Started Guide', url: '#' },
      { name: 'File Preparation Tips', url: '#' },
      { name: 'Material Guidelines', url: '#' },
    ],
  },
  {
    title: 'Laser Cutting',
    icon: <Scissors aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Safety Certification', url: '#' },
      { name: 'Design Templates', url: '#' },
      { name: 'Material Compatibility', url: '#' },
    ],
  },
  {
    title: 'Electronics Lab',
    icon: <Zap aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Arduino Starter Guide', url: '#' },
      { name: 'Soldering Basics', url: '#' },
      { name: 'Component Library', url: '#' },
    ],
  },
  {
    title: 'Media Studio',
    icon: <Video aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Studio Booking', url: '#' },
      { name: 'Equipment List', url: '#' },
      { name: 'Recording Tips', url: '#' },
    ],
  },
]

interface Equipment {
  id: string
  name: string
  category: string
  description: string
  availability: 'available' | 'in-use' | 'maintenance'
  requiresCertification: boolean
}

const equipmentList: Equipment[] = [
  {
    id: '1',
    name: 'Prusa MK4',
    category: '3D Printing',
    description: 'High-quality FDM 3D printer with automatic bed leveling and filament sensor.',
    availability: 'available',
    requiresCertification: false,
  },
  {
    id: '2',
    name: 'Bambu Lab X1',
    category: '3D Printing',
    description: 'Fast, multi-color capable 3D printer with AI-assisted monitoring.',
    availability: 'in-use',
    requiresCertification: false,
  },
  {
    id: '3',
    name: 'Glowforge Pro',
    category: 'Laser Cutting',
    description: '45W CO2 laser cutter for wood, acrylic, leather, and more.',
    availability: 'available',
    requiresCertification: true,
  },
  {
    id: '4',
    name: 'Cricut Maker',
    category: 'Vinyl Cutting',
    description: 'Precision cutting machine for vinyl, paper, fabric, and more.',
    availability: 'available',
    requiresCertification: false,
  },
  {
    id: '5',
    name: 'Electronics Workbench',
    category: 'Electronics',
    description: 'Soldering station, multimeter, oscilloscope, and Arduino kits.',
    availability: 'available',
    requiresCertification: false,
  },
  {
    id: '6',
    name: 'Media Studio',
    category: 'Media Production',
    description: 'Green screen, podcast mics, lighting, and video recording equipment.',
    availability: 'maintenance',
    requiresCertification: true,
  },
  {
    id: '7',
    name: 'Brother Sewing Machine',
    category: 'Textile Arts',
    description: 'Computerized sewing machine with embroidery capabilities.',
    availability: 'available',
    requiresCertification: false,
  },
  {
    id: '8',
    name: 'Serger Machine',
    category: 'Textile Arts',
    description: 'Professional overlock machine for finished seams.',
    availability: 'available',
    requiresCertification: true,
  },
]

// Workshops are now fetched dynamically from the events API

const timeSlots = [
  '9:00 AM - 11:00 AM',
  '11:00 AM - 1:00 PM',
  '1:00 PM - 3:00 PM',
  '3:00 PM - 5:00 PM',
  '5:00 PM - 7:00 PM',
]

export default function MakerspacePage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('equipment')
  const [selectedEquipment, setSelectedEquipment] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

  // Fetch makerspace workshops from the events API
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', 'makerspace'],
    queryFn: () => getEvents({ category: 'Makerspace', upcoming: true, per_page: 10 }),
  })

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'equipment', label: 'Equipment', icon: <Wrench aria-hidden="true" className="w-4 h-4" /> },
    { id: 'booking', label: 'Book a Session', icon: <Calendar aria-hidden="true" className="w-4 h-4" /> },
    { id: 'workshops', label: 'Workshops', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
  ]

  const getAvailabilityBadge = (availability: Equipment['availability']) => {
    switch (availability) {
      case 'available':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
            Available
          </span>
        )
      case 'in-use':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light">
            In Use
          </span>
        )
      case 'maintenance':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
            Maintenance
          </span>
        )
    }
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Cpu aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Makerspace v3.0
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                Create, innovate, and learn with our maker equipment and workshops
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Quick Access to Maker Resources
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickAccessSections.map((section) => (
              <div
                key={section.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {section.icon}
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange flex items-center gap-1"
                      >
                        {link.name}
                        <ExternalLink aria-hidden="true" className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <nav className="flex gap-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-lsc-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'equipment' && (
          <div>
            {/* Info Banner */}
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <Info aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
                <div>
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                    <strong>First time using the Makerspace?</strong> Some equipment requires a brief certification course before use.
                    Check the requirements below and sign up for a workshop to get certified!
                  </p>
                </div>
              </div>
            </div>

            {/* Equipment Grid */}
            <div className="grid md:grid-cols-2 gap-4">
              {equipmentList.map((equipment) => (
                <div
                  key={equipment.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">
                        {equipment.name}
                      </h3>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">{equipment.category}</p>
                    </div>
                    {getAvailabilityBadge(equipment.availability)}
                  </div>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
                    {equipment.description}
                  </p>
                  <div className="flex items-center justify-between">
                    {equipment.requiresCertification && (
                      <span className="text-xs text-lsc-orange dark:text-lsc-orange-light flex items-center gap-1">
                        <Info aria-hidden="true" className="w-3 h-3" />
                        Certification required
                      </span>
                    )}
                    {!equipment.requiresCertification && <span />}
                    <button
                      disabled={equipment.availability !== 'available'}
                      className={`px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
                        equipment.availability === 'available'
                          ? 'bg-lsc-orange hover:bg-lsc-orange text-white'
                          : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                      }`}
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'booking' && (
          <div>
            {/* Booking Form */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-6">
                Reserve Equipment Time
              </h3>

              <div className="space-y-6">
                {/* Equipment Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Equipment
                  </label>
                  <select
                    value={selectedEquipment}
                    onChange={(e) => setSelectedEquipment(e.target.value)}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="">Choose equipment...</option>
                    {equipmentList
                      .filter((e) => e.availability === 'available')
                      .map((equipment) => (
                        <option key={equipment.id} value={equipment.id}>
                          {equipment.name} - {equipment.category}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Date Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>

                {/* Time Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Time Slot
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelectedTime(slot)}
                        className={`px-3 py-2 rounded-2xl text-sm font-medium border transition-colors ${
                          selectedTime === slot
                            ? 'bg-lsc-orange text-white border-lsc-600'
                            : 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-lsc-400'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Booking Rules */}
                <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-4">
                  <h4 className="font-medium text-lsc-dark dark:text-earth-50 mb-2">Booking Guidelines</h4>
                  <ul className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 space-y-1">
                    <li>Sessions are limited to 2 hours</li>
                    <li>Cancel at least 24 hours in advance</li>
                    <li>Bring your own materials or purchase from library</li>
                    <li>Library card required for all bookings</li>
                  </ul>
                </div>

                {/* Submit Button */}
                <button
                  disabled={!selectedEquipment || !selectedDate || !selectedTime}
                  className={`w-full px-6 py-3 rounded-2xl font-medium transition-colors ${
                    selectedEquipment && selectedDate && selectedTime
                      ? 'bg-lsc-orange hover:bg-lsc-orange text-white'
                      : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                  }`}
                >
                  Confirm Booking
                </button>
              </div>
            </div>

            {/* My Bookings Section */}
            <div className="mt-8">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
                Your Upcoming Bookings
              </h3>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Calendar aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80">
                  No upcoming bookings. Reserve equipment time above!
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'workshops' && (
          <div className="space-y-4">
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
                <strong>All workshops are free!</strong> Registration is required as space is limited.
                Some workshops provide certification for equipment use.
              </p>
            </div>

            {eventsLoading ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80">Loading workshops...</p>
              </div>
            ) : eventsData?.items && eventsData.items.length > 0 ? (
              eventsData.items.map((event) => (
                <div
                  key={event.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">
                          {event.title}
                        </h3>
                        {event.audience && (
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              event.audience === 'Beginner'
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {event.audience}
                          </span>
                        )}
                      </div>
                      <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{event.description}</p>
                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                        <span className="flex items-center gap-1">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                          {event.end_time && (
                            <>
                              {' - '}
                              {new Date(event.end_time).toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </>
                          )}
                        </span>
                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin aria-hidden="true" className="w-4 h-4" />
                            {event.location}
                          </span>
                        )}
                        {event.spots_remaining !== null && (
                          <span className="flex items-center gap-1">
                            <Users aria-hidden="true" className="w-4 h-4" />
                            {event.spots_remaining > 0
                              ? `${event.spots_remaining} spots left`
                              : 'Waitlist available'}
                          </span>
                        )}
                      </div>
                    </div>
                    {event.registration_required ? (
                      <button
                        onClick={() => setSelectedEvent(event)}
                        className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        {event.spots_remaining === 0 ? 'Join Waitlist' : 'Register'}
                      </button>
                    ) : (
                      <span className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-2xl text-sm font-medium whitespace-nowrap">
                        No Registration Required
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Calendar className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-2">
                  No upcoming makerspace workshops scheduled.
                </p>
                <p className="text-sm text-lsc-dark/40 dark:text-lsc-cream/60">
                  Check back soon or contact us at (613) 555-1234 for more information.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}
